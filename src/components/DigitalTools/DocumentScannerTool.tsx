import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ScanLine,
  Upload,
  Download,
  Printer,
  RotateCw,
  FileText,
  RefreshCw,
  AlertCircle,
  Crop,
  Check,
  Plus,
  Trash2,
  Sparkles,
  Copy,
  CheckCircle2,
  CreditCard,
  LayoutGrid,
  Wand2,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  ArrowLeftRight,
} from 'lucide-react';
import { SmartUploadZone } from './SmartUploadZone';
import { PDFDocument } from 'pdf-lib';
import {
  downloadDataUrl,
  downloadBlob,
  dataUrlToUint8Array,
  loadImage,
} from '../../utils/imageProcessors';
import {
  Point2D,
  applyAdaptiveScanFilter,
  warpPerspectiveCanvas,
  autoStraightenCanvas,
  rotateCanvasStraight,
  snapQuadToImageEdges,
} from '../../utils/documentScanMath';
import { prepareImageForAi, runAiOcr, runAiDetectDoc } from '../../utils/aiClient';
import { useLanguage } from '../../i18n/LanguageContext';

type WorkspaceTab = 'scan' | 'idcard' | 'a4page';
type FilterMode = 'original' | 'magic' | 'xerox' | 'color' | 'restore';
type IdLayoutMode = 'side-by-side' | 'stacked' | 'two-sets' | 'four-sets';
type IdSizePreset = 'cr80' | 'medium' | 'large';
type IdVerticalAlign = 'top' | 'center';
type A4MultiLayout = 1 | 2 | 4;

interface ScanQueueItem {
  id: string;
  name: string;
  dataUrl: string;
}

interface IdCardSideState {
  rawSrc: string;
  straightSrc: string;
  outputSrc: string;
  name: string;
  rotateDeg: number;
  corners: [Point2D, Point2D, Point2D, Point2D];
  autoDetected: boolean;
}

const DEFAULT_CORNERS: [Point2D, Point2D, Point2D, Point2D] = [
  { x: 0.05, y: 0.05 },
  { x: 0.95, y: 0.05 },
  { x: 0.95, y: 0.95 },
  { x: 0.05, y: 0.95 },
];

const A4_W_MM = 210;
const A4_H_MM = 297;
const MM_TO_PT = 72 / 25.4;

const ID_SIZE_MAP: Record<IdSizePreset, { label: string; sub: string; wMm: number; hMm: number }> = {
  cr80: { label: 'मूळ कार्ड साईझ', sub: '85.6 × 54 mm', wMm: 85.6, hMm: 54 },
  medium: { label: 'मोठे स्पष्ट', sub: '98 × 62 mm', wMm: 98, hMm: 62 },
  large: { label: 'खूप मोठे', sub: '112 × 70.5 mm', wMm: 112, hMm: 70.5 },
};

const FILTER_PRESETS: Array<{ id: FilterMode; label: string; sub: string }> = [
  { id: 'magic', label: 'मॅजिक क्लीन', sub: 'सावली काढून पांढरा' },
  { id: 'restore', label: 'खराब कागद दुरुस्त', sub: 'जुना / पिवळा / अस्पष्ट' },
  { id: 'color', label: 'कलर एन्हान्स', sub: 'आधार / पॅन / स्टॅम्प' },
  { id: 'xerox', label: 'झेरॉक्स B&W', sub: 'Crisp काळा-पांढरा' },
  { id: 'original', label: 'मूळ फोटो', sub: 'बदल नाही' },
];

const CR80_ASPECT = 85.6 / 54;
const ID_DOC_TYPES = new Set(['aadhaar_front', 'aadhaar_back', 'pan', 'voter', 'dl', 'id_card']);

function getPresetDefaults(mode: FilterMode) {
  if (mode === 'original') return { brightness: 100, contrast: 100, shadowRemoval: 0, sharpen: 0, threshold: 16 };
  if (mode === 'magic') return { brightness: 102, contrast: 124, shadowRemoval: 80, sharpen: 35, threshold: 16 };
  if (mode === 'restore') return { brightness: 106, contrast: 132, shadowRemoval: 95, sharpen: 52, threshold: 16 };
  if (mode === 'xerox') return { brightness: 100, contrast: 130, shadowRemoval: 90, sharpen: 0, threshold: 16 };
  return { brightness: 102, contrast: 112, shadowRemoval: 38, sharpen: 24, threshold: 16 };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('फाईल वाचता आली नाही.'));
    reader.readAsDataURL(file);
  });
}

async function dataUrlToCanvas(src: string, maxDim = 1600): Promise<HTMLCanvasElement> {
  const img = await loadImage(src);
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.width * scale));
  c.height = Math.max(1, Math.round(img.height * scale));
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
  }
  return c;
}

function drawImageContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  pad = 0
) {
  const innerX = x + pad;
  const innerY = y + pad;
  const innerW = Math.max(1, w - pad * 2);
  const innerH = Math.max(1, h - pad * 2);
  const ratio = Math.min(innerW / img.width, innerH / img.height);
  const dw = img.width * ratio;
  const dh = img.height * ratio;
  ctx.drawImage(img, innerX + (innerW - dw) / 2, innerY + (innerH - dh) / 2, dw, dh);
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const ratio = Math.max(w / img.width, h / img.height);
  const dw = img.width * ratio;
  const dh = img.height * ratio;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
}

interface IdSlotRect {
  xMm: number;
  yMm: number;
  wMm: number;
  hMm: number;
  side: 'front' | 'back';
  label: string;
}

function computeIdCardSlots(
  layout: IdLayoutMode,
  sizePreset: IdSizePreset,
  vAlign: IdVerticalAlign,
  gapMm: number,
  hasFront: boolean,
  hasBack: boolean
): IdSlotRect[] {
  const size = ID_SIZE_MAP[sizePreset];
  let wMm = size.wMm;
  let hMm = size.hMm;
  const slots: IdSlotRect[] = [];

  const maxSideBySideW = (A4_W_MM - 16 - gapMm) / 2;
  if ((layout === 'side-by-side' || layout === 'two-sets' || layout === 'four-sets') && wMm > maxSideBySideW) {
    const scale = maxSideBySideW / wMm;
    wMm = wMm * scale;
    hMm = hMm * scale;
  }

  const pushPairRow = (rowY: number, showBackOnlyWhenMissing = false) => {
    const totalW = hasFront && hasBack ? wMm * 2 + gapMm : wMm;
    const startX = (A4_W_MM - totalW) / 2;
    if (hasFront) {
      slots.push({ xMm: startX, yMm: rowY, wMm, hMm, side: 'front', label: 'पुढची बाजू (FRONT)' });
    }
    if (hasBack) {
      const bx = hasFront ? startX + wMm + gapMm : startX;
      slots.push({ xMm: bx, yMm: rowY, wMm, hMm, side: 'back', label: 'मागची बाजू (BACK)' });
    } else if (!hasFront && !showBackOnlyWhenMissing) {
      slots.push({ xMm: startX, yMm: rowY, wMm, hMm, side: 'front', label: 'पुढची बाजू (FRONT)' });
    }
  };

  if (layout === 'side-by-side') {
    const y = vAlign === 'top' ? 18 : (A4_H_MM - hMm) / 2;
    pushPairRow(y);
    return slots;
  }

  if (layout === 'stacked') {
    const count = hasFront && hasBack ? 2 : 1;
    const totalH = count * hMm + (count - 1) * gapMm;
    let y = vAlign === 'top' ? 18 : (A4_H_MM - totalH) / 2;
    if (hasFront) {
      slots.push({ xMm: (A4_W_MM - wMm) / 2, yMm: y, wMm, hMm, side: 'front', label: 'पुढची बाजू (FRONT)' });
      y += hMm + gapMm;
    }
    if (hasBack) {
      slots.push({ xMm: (A4_W_MM - wMm) / 2, yMm: y, wMm, hMm, side: 'back', label: 'मागची बाजू (BACK)' });
    }
    return slots;
  }

  const rows = layout === 'two-sets' ? 2 : 4;
  const maxRowStep = (A4_H_MM - 24) / rows;
  if (hMm + 8 > maxRowStep) {
    const s = (maxRowStep - 8) / hMm;
    wMm *= s;
    hMm *= s;
  }
  const rowGap = Math.max(8, Math.min(20, (A4_H_MM - 28 - rows * hMm) / Math.max(1, rows - 1)));
  const totalH = rows * hMm + (rows - 1) * rowGap;
  let startY = vAlign === 'top' ? 14 : Math.max(12, (A4_H_MM - totalH) / 2);
  for (let r = 0; r < rows; r++) {
    pushPairRow(startY, true);
    startY += hMm + rowGap;
  }
  return slots;
}

function printA4DataUrls(dataUrls: string[], title = 'A4 Document Print', onDone?: (msg: string) => void) {
  if (!dataUrls.length) return;
  const old = document.getElementById('mauli-doc-print-frame');
  if (old) old.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'mauli-doc-print-frame';
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '210mm';
  iframe.style.height = '297mm';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  iframe.style.border = '0';
  iframe.style.zIndex = '-1';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    iframe.remove();
    onDone?.('प्रिंट विंडो उघडता आली नाही. कृपया पुन्हा प्रयत्न करा.');
    return;
  }

  const pagesHtml = dataUrls
    .map(
      (url, i) =>
        `<div class="page${i < dataUrls.length - 1 ? ' page-break' : ''}"><img src="${url}" alt="Page ${i + 1}" /></div>`
    )
    .join('');

  doc.open();
  doc.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${title.replace(/</g, '&lt;')}</title>
  <style>
    @page { size: A4 portrait; margin: 0mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body { margin: 0; padding: 0; background: #fff; width: 210mm; }
    .page { width: 210mm; height: 297mm; display: flex; align-items: center; justify-content: center; overflow: hidden; background: #fff; }
    .page-break { page-break-after: always; break-after: page; }
    img { width: 210mm; height: 297mm; object-fit: contain; display: block; }
  </style>
</head>
<body>${pagesHtml}</body>
</html>`);
  doc.close();

  const imgs = Array.from(doc.querySelectorAll('img'));
  const waits = imgs.map(
    (img) =>
      new Promise<void>((resolve) => {
        if (img.complete) return resolve();
        img.onload = () => resolve();
        img.onerror = () => resolve();
      })
  );

  Promise.race([Promise.all(waits), new Promise((r) => window.setTimeout(r, 2000))]).finally(() => {
    window.setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        onDone?.('प्रिंट विंडोमध्ये Paper: A4, Margins: None आणि Scale: 100% ठेवा.');
      } catch {
        onDone?.('प्रिंट करताना अडचण आली. कृपया PDF डाउनलोड करून प्रिंट करा.');
      } finally {
        window.setTimeout(() => iframe.remove(), 60000);
      }
    }, 120);
  });
}

async function processCardSideImage(
  straightSrc: string,
  rotateDeg: number,
  mode: FilterMode,
  brightness: number,
  contrast: number,
  shadowRemoval: number,
  sharpen: number,
  threshold: number
): Promise<string> {
  if (!straightSrc) return '';
  const img = await loadImage(straightSrc);
  const maxDim = 920;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return straightSrc;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const rotated = rotateDeg !== 0 ? rotateCanvasStraight(c, rotateDeg) : c;
  const enhanced = applyAdaptiveScanFilter(rotated, {
    mode,
    brightness,
    contrast,
    shadowRemoval,
    sharpen,
    threshold,
  });
  return enhanced.toDataURL('image/jpeg', 0.92);
}

export const DocumentScannerTool: React.FC = () => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('scan');

  // Common feedback
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [infoMsg, setInfoMsg] = useState<string>('');

  // Auto-straighten toggle
  const [autoStraightenOnUpload, setAutoStraightenOnUpload] = useState<boolean>(true);

  // Single Scan tab state
  const [rawSourceSrc, setRawSourceSrc] = useState<string>('');
  const [sourceSrc, setSourceSrc] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [outputSrc, setOutputSrc] = useState<string>('');
  const [filterMode, setFilterMode] = useState<FilterMode>('magic');
  const [brightness, setBrightness] = useState<number>(102);
  const [contrast, setContrast] = useState<number>(126);
  const [shadowRemoval, setShadowRemoval] = useState<number>(82);
  const [sharpen, setSharpen] = useState<number>(35);
  const [threshold, setThreshold] = useState<number>(16);
  const [rotateDeg, setRotateDeg] = useState<number>(0);
  const [busy, setBusy] = useState<boolean>(false);
  const [busyText, setBusyText] = useState<string>('प्रोसेस होत आहे...');
  const [showOriginalPreview, setShowOriginalPreview] = useState<boolean>(false);
  const [detectedBadge, setDetectedBadge] = useState<string>('');

  // 4-Corner Perspective Crop (shared UI pattern for Single Scan or ID Side!)
  const [isCropping, setIsCropping] = useState<boolean>(false);
  const [corners, setCorners] = useState<[Point2D, Point2D, Point2D, Point2D]>(DEFAULT_CORNERS);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const cropBoxRef = useRef<HTMLDivElement | null>(null);

  // ID Card Front & Back tab state
  const [idFront, setIdFront] = useState<IdCardSideState | null>(null);
  const [idBack, setIdBack] = useState<IdCardSideState | null>(null);
  const [idFilterMode, setIdFilterMode] = useState<FilterMode>('color');
  const [idShadowRemoval, setIdShadowRemoval] = useState<number>(38);
  const [idContrast, setIdContrast] = useState<number>(112);
  const [idBrightness, setIdBrightness] = useState<number>(102);
  const [idLayout, setIdLayout] = useState<IdLayoutMode>('side-by-side');
  const [idSizePreset, setIdSizePreset] = useState<IdSizePreset>('cr80');
  const [idVerticalAlign, setIdVerticalAlign] = useState<IdVerticalAlign>('top');
  const [idGapMm, setIdGapMm] = useState<number>(10);
  const [idShowCutLine, setIdShowCutLine] = useState<boolean>(true);
  const [idShowOutline, setIdShowOutline] = useState<boolean>(true);
  const [idShowLabels, setIdShowLabels] = useState<boolean>(false);
  const [idFillCardBox, setIdFillCardBox] = useState<boolean>(false);
  const [idBusy, setIdBusy] = useState<boolean>(false);
  const [idPreviewUrl, setIdPreviewUrl] = useState<string>('');
  const [idCroppingSide, setIdCroppingSide] = useState<'front' | 'back' | null>(null);
  const [idCropCorners, setIdCropCorners] = useState<[Point2D, Point2D, Point2D, Point2D]>(DEFAULT_CORNERS);
  const idCropBoxRef = useRef<HTMLDivElement | null>(null);
  const [idDragIdx, setIdDragIdx] = useState<number | null>(null);

  // Multi-Page A4 Queue & Layout state
  const [scanQueue, setScanQueue] = useState<ScanQueueItem[]>([]);
  const [a4MultiLayout, setA4MultiLayout] = useState<A4MultiLayout>(2);
  const [a4MarginMm, setA4MarginMm] = useState<number>(10);
  const [a4ShowBorder, setA4ShowBorder] = useState<boolean>(true);
  const [a4PreviewUrls, setA4PreviewUrls] = useState<string[]>([]);
  const [a4ActivePage, setA4ActivePage] = useState<number>(0);
  const [a4Busy, setA4Busy] = useState<boolean>(false);

  // Gemini AI OCR state
  const [isRunningOcr, setIsRunningOcr] = useState<boolean>(false);
  const [ocrText, setOcrText] = useState<string>('');
  const [ocrError, setOcrError] = useState<string>('');
  const [copiedOcr, setCopiedOcr] = useState<boolean>(false);

  const smartDetectAndCrop = useCallback(
    async (rawSrc: string, hint: 'document' | 'id_card') => {
      const fullCanvas = await dataUrlToCanvas(rawSrc, 1400);

      // 1. Primary: Fast Gemini Vision semantic 4-corner detection + upright rotation + edge snap
      try {
        const prepared = await prepareImageForAi(rawSrc, 640, 0.72);
        const aiRes = await runAiDetectDoc(prepared.dataUrl, prepared.mimeType, hint, 4500);
        if (aiRes && aiRes.found && aiRes.confidence >= 45) {
          const snappedCorners = snapQuadToImageEdges(fullCanvas, aiRes.corners, 0.004);
          const isCard = hint === 'id_card' || ID_DOC_TYPES.has(aiRes.docType);
          let warped = warpPerspectiveCanvas(
            fullCanvas,
            snappedCorners,
            isCard ? CR80_ASPECT : undefined
          );
          if (aiRes.rotationDeg) {
            warped = rotateCanvasStraight(warped, aiRes.rotationDeg);
          }
          return {
            straightSrc: warped.toDataURL('image/jpeg', 0.95),
            corners: snappedCorners,
            detected: true,
            usedAi: true,
            rotationDeg: aiRes.rotationDeg,
            docType: aiRes.docType,
            note: aiRes.note || (isCard ? 'ID कार्ड' : 'कागदपत्र'),
            confidence: aiRes.confidence,
            method: 'ai' as const,
            skewAngleDeg: aiRes.rotationDeg,
          };
        }
      } catch {
        // Offline / AI unavailable -> smoothly fall back to local edge/deskew detector
      }

      // 2. Fallback: Local client-side quad + deskew detector
      const { canvas, result } = autoStraightenCanvas(fullCanvas);
      return {
        straightSrc: canvas.toDataURL('image/jpeg', 0.94),
        corners: result.corners,
        detected: result.detected,
        usedAi: false,
        rotationDeg: 0,
        docType: hint === 'id_card' ? 'id_card' : 'document',
        note: hint === 'id_card' ? 'ID कार्ड' : 'कागदपत्र',
        confidence: Math.round(result.confidence * 100),
        method: result.method,
        skewAngleDeg: result.skewAngleDeg,
      };
    },
    []
  );

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('कृपया JPG, PNG किंवा WEBP फोटो निवडा.');
      return;
    }
    setErrorMsg('');
    setInfoMsg('');
    setOcrText('');
    setOcrError('');
    setShowOriginalPreview(false);
    setDetectedBadge('');
    setIsCropping(false);
    setRotateDeg(0);
    setFileName(file.name);
    setBusy(true);
    setBusyText('AI ने अचूक ४ कोन शोधत आहे...');
    try {
      const raw = await readFileAsDataUrl(file);
      setRawSourceSrc(raw);
      setSourceSrc(raw); // show photo instantly with zero blank delay
      if (autoStraightenOnUpload) {
        const res = await smartDetectAndCrop(raw, 'document');
        setCorners(res.corners);
        if (res.detected) {
          setSourceSrc(res.straightSrc);
          const rotSuffix = res.rotationDeg ? ` • ${res.rotationDeg}° सरळ` : '';
          setDetectedBadge(
            res.usedAi
              ? `AI क्रॉप: ${res.note}${rotSuffix}`
              : res.method === 'deskew'
                ? `कोन दुरुस्त: ${Math.abs(res.skewAngleDeg)}°`
                : 'ऑटो क्रॉप पूर्ण'
          );
          setInfoMsg(
            res.usedAi
              ? `AI ने ${res.note} चे अचूक ४ कोन शोधून सरळ क्रॉप केले!${rotSuffix} (तपासा किंवा "४-कोन" ने बदला)`
              : res.method === 'deskew'
                ? `वाकलेला मजकूर ${Math.abs(res.skewAngleDeg)}° ने सरळ केला. अचूक क्रॉपसाठी "४-कोन" वापरा.`
                : 'कागदपत्र सरळ करून क्रॉप केले. अचूकतेसाठी "४-कोन" तपासा.'
          );
        } else {
          setSourceSrc(raw);
          setIsCropping(true);
          setInfoMsg('अचूक कोन निश्चित झाले नाहीत — कृपया निळे ४ गोल कागदपत्राच्या कोपऱ्यांवर ठेवून सेव्ह करा.');
        }
      } else {
        setCorners(DEFAULT_CORNERS);
        setSourceSrc(raw);
      }
    } catch {
      setErrorMsg('फोटो लोड करताना त्रुटी आली.');
    } finally {
      setBusy(false);
      setBusyText('प्रोसेस होत आहे...');
    }
  };

  const handleManualAutoStraighten = async () => {
    if (!rawSourceSrc) return;
    setBusy(true);
    setBusyText('AI ने अचूक ४ कोन शोधत आहे...');
    setErrorMsg('');
    setShowOriginalPreview(false);
    try {
      const res = await smartDetectAndCrop(rawSourceSrc, 'document');
      setCorners(res.corners);
      setRotateDeg(0);
      if (res.detected) {
        setIsCropping(false);
        setSourceSrc(res.straightSrc);
        const rotSuffix = res.rotationDeg ? ` • ${res.rotationDeg}° सरळ` : '';
        setDetectedBadge(res.usedAi ? `AI क्रॉप: ${res.note}${rotSuffix}` : 'ऑटो क्रॉप पूर्ण');
        setInfoMsg(
          res.usedAi
            ? `AI ने ${res.note} अचूक क्रॉप करून सरळ केले!${rotSuffix}`
            : res.method === 'deskew'
              ? `ऑटो सरळ झाले (${Math.abs(res.skewAngleDeg)}° कोन दुरुस्त)!`
              : 'ऑटो ४-कोन शोधून कागदपत्र / ID कार्ड सरळ केले!'
        );
      } else {
        setSourceSrc(rawSourceSrc);
        setIsCropping(true);
        setInfoMsg('बॉर्डर स्पष्ट दिसली नाही — कृपया निळे गोल कागदपत्राच्या ४ कोपऱ्यांवर ठेवा.');
      }
    } catch {
      setErrorMsg('ऑटो सरळ करताना त्रुटी आली.');
    } finally {
      setBusy(false);
      setBusyText('प्रोसेस होत आहे...');
    }
  };

  const handleAutoDetectCropCorners = async () => {
    if (!rawSourceSrc) return;
    setBusy(true);
    setBusyText('AI कोन शोधत आहे...');
    try {
      const res = await smartDetectAndCrop(rawSourceSrc, 'document');
      setCorners(res.corners);
      if (res.detected) {
        setInfoMsg(
          res.usedAi
            ? `AI ने ${res.note} चे ४ कोन सेट केले. तपासून "सरळ करून सेव्ह" दाबा.`
            : 'कागदपत्राचे ४ कोन सेट केले. तपासून "सरळ करून सेव्ह" दाबा.'
        );
      } else {
        setInfoMsg('कृपया निळे गोल कागदपत्राच्या ४ कोपऱ्यांवर ठेवा.');
      }
    } finally {
      setBusy(false);
      setBusyText('प्रोसेस होत आहे...');
    }
  };

  const applyPreset = (mode: FilterMode) => {
    setFilterMode(mode);
    const d = getPresetDefaults(mode);
    setBrightness(d.brightness);
    setContrast(d.contrast);
    setShadowRemoval(d.shadowRemoval);
    setSharpen(d.sharpen);
    setThreshold(d.threshold);
  };

  const processScan = useCallback(async () => {
    if (!sourceSrc) return;
    setBusy(true);
    try {
      const img = await loadImage(sourceSrc);
      const maxDim = 1000;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));

      const rad = (rotateDeg * Math.PI) / 180;
      const sin = Math.abs(Math.sin(rad));
      const cos = Math.abs(Math.cos(rad));
      const baseCanvas = document.createElement('canvas');
      baseCanvas.width = Math.max(1, Math.round(w * cos + h * sin));
      baseCanvas.height = Math.max(1, Math.round(w * sin + h * cos));
      const bCtx = baseCanvas.getContext('2d');
      if (!bCtx) return;
      bCtx.fillStyle = '#ffffff';
      bCtx.fillRect(0, 0, baseCanvas.width, baseCanvas.height);
      bCtx.translate(baseCanvas.width / 2, baseCanvas.height / 2);
      bCtx.rotate(rad);
      bCtx.drawImage(img, -w / 2, -h / 2, w, h);

      const enhanced = applyAdaptiveScanFilter(baseCanvas, {
        mode: filterMode,
        brightness,
        contrast,
        threshold,
        sharpen,
        shadowRemoval,
      });

      setOutputSrc(enhanced.toDataURL('image/jpeg', 0.92));
    } catch {
      setErrorMsg('डॉक्युमेंट प्रोसेस करताना त्रुटी आली.');
    } finally {
      setBusy(false);
    }
  }, [sourceSrc, brightness, contrast, shadowRemoval, sharpen, rotateDeg, filterMode, threshold]);

  useEffect(() => {
    if (!sourceSrc || isCropping) return;
    const t = window.setTimeout(() => {
      void processScan();
    }, 90);
    return () => window.clearTimeout(t);
  }, [sourceSrc, isCropping, processScan]);

  // Pointer handlers for 4-corner perspective dragging (Single Scan)
  const handleCornerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingIdx === null || !cropBoxRef.current) return;
    const rect = cropBoxRef.current.getBoundingClientRect();
    const nx = Math.max(0.01, Math.min(0.99, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0.01, Math.min(0.99, (e.clientY - rect.top) / rect.height));
    setCorners((prev) => {
      const next = [...prev] as [Point2D, Point2D, Point2D, Point2D];
      next[draggingIdx] = { x: nx, y: ny };
      return next;
    });
  };

  const handleApplyPerspectiveCrop = async () => {
    if (!rawSourceSrc) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const c = await dataUrlToCanvas(rawSourceSrc, 1600);
      const warped = warpPerspectiveCanvas(c, corners);
      setSourceSrc(warped.toDataURL('image/jpeg', 0.95));
      setRotateDeg(0);
      setIsCropping(false);
      setInfoMsg('४-कोन सरळ करून कागदपत्र अचूक सपाट केले!');
    } catch {
      setErrorMsg('कोन क्रॉप करताना त्रुटी आली.');
    } finally {
      setBusy(false);
    }
  };

  // Send cleaned single scan to ID card slots or A4 queue
  const handleSendToIdSide = async (side: 'front' | 'back') => {
    if (!outputSrc && !sourceSrc) return;
    const raw = rawSourceSrc || sourceSrc;
    const straight = sourceSrc || outputSrc;
    const newState: IdCardSideState = {
      rawSrc: raw,
      straightSrc: straight,
      outputSrc: outputSrc || straight,
      name: fileName || (side === 'front' ? 'ID Front' : 'ID Back'),
      rotateDeg: 0,
      corners,
      autoDetected: true,
    };
    if (side === 'front') setIdFront(newState);
    else setIdBack(newState);
    setInfoMsg(`ID कार्डची ${side === 'front' ? 'पुढची (Front)' : 'मागची (Back)'} बाजू ऑटो A4 सेटअपमध्ये जोडली!`);
    setActiveTab('idcard');
  };

  const handleAddToQueue = () => {
    if (!outputSrc) return;
    setScanQueue((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: fileName || `पान ${prev.length + 1}`,
        dataUrl: outputSrc,
      },
    ]);
    setInfoMsg(`पान #${scanQueue.length + 1} A4 पेज यादीत जोडले!`);
  };

  // ============================================================
  // ID CARD FRONT & BACK AUTO-STRAIGHTEN + A4 COMPOSITION ENGINE
  // ============================================================
  const uploadIdCardFile = async (file: File, side: 'front' | 'back') => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('कृपया JPG, PNG किंवा WEBP फोटो निवडा.');
      return;
    }
    setIdBusy(true);
    setErrorMsg('');
    try {
      const raw = await readFileAsDataUrl(file);
      let straightSrc = raw;
      let detectedCorners: [Point2D, Point2D, Point2D, Point2D] = DEFAULT_CORNERS;
      let autoDetected = false;
      let usedAi = false;
      let note = 'ID कार्ड';
      if (autoStraightenOnUpload) {
        const res = await smartDetectAndCrop(raw, 'id_card');
        detectedCorners = res.corners;
        if (res.detected) {
          straightSrc = res.straightSrc;
          autoDetected = true;
          usedAi = res.usedAi;
          note = res.note;
        }
      }
      const processed = await processCardSideImage(
        straightSrc,
        0,
        idFilterMode,
        idBrightness,
        idContrast,
        idShadowRemoval,
        idFilterMode === 'restore' ? 50 : 24,
        16
      );
      const nextSide: IdCardSideState = {
        rawSrc: raw,
        straightSrc,
        outputSrc: processed,
        name: file.name,
        rotateDeg: 0,
        corners: detectedCorners,
        autoDetected,
      };
      if (side === 'front') setIdFront(nextSide);
      else setIdBack(nextSide);
      setInfoMsg(
        autoDetected
          ? `${usedAi ? 'AI ने ' : ''}${note} (${side === 'front' ? 'Front' : 'Back'}) अचूक क्रॉप करून A4 वर सेट केले!`
          : `ID ${side === 'front' ? 'Front' : 'Back'} जोडली. अचूक क्रॉपसाठी "४-कोन" वापरा.`
      );
    } catch {
      setErrorMsg('ID कार्ड फोटो लोड करताना त्रुटी आली.');
    } finally {
      setIdBusy(false);
    }
  };

  const handleIdSideInput = async (e: React.ChangeEvent<HTMLInputElement>, side: 'front' | 'back') => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    if (files.length >= 2) {
      await uploadIdCardFile(files[0], 'front');
      await uploadIdCardFile(files[1], 'back');
    } else {
      await uploadIdCardFile(files[0], side);
    }
  };

  const handleIdFilterChange = (mode: FilterMode) => {
    setIdFilterMode(mode);
    const d = getPresetDefaults(mode);
    setIdBrightness(d.brightness);
    setIdContrast(d.contrast);
    setIdShadowRemoval(d.shadowRemoval);
  };

  // Re-filter both ID sides when filter/sliders change
  useEffect(() => {
    if (!idFront && !idBack) return;
    let cancelled = false;
    const t = window.setTimeout(async () => {
      setIdBusy(true);
      try {
        if (idFront) {
          const out = await processCardSideImage(
            idFront.straightSrc,
            idFront.rotateDeg,
            idFilterMode,
            idBrightness,
            idContrast,
            idShadowRemoval,
            idFilterMode === 'restore' ? 50 : 28,
            16
          );
          if (!cancelled) {
            setIdFront((prev) => (prev && prev.straightSrc === idFront.straightSrc && prev.rotateDeg === idFront.rotateDeg ? { ...prev, outputSrc: out } : prev));
          }
        }
        if (idBack) {
          const out = await processCardSideImage(
            idBack.straightSrc,
            idBack.rotateDeg,
            idFilterMode,
            idBrightness,
            idContrast,
            idShadowRemoval,
            idFilterMode === 'restore' ? 50 : 28,
            16
          );
          if (!cancelled) {
            setIdBack((prev) => (prev && prev.straightSrc === idBack.straightSrc && prev.rotateDeg === idBack.rotateDeg ? { ...prev, outputSrc: out } : prev));
          }
        }
      } finally {
        if (!cancelled) setIdBusy(false);
      }
    }, 100);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idFilterMode, idBrightness, idContrast, idShadowRemoval, idFront?.straightSrc, idFront?.rotateDeg, idBack?.straightSrc, idBack?.rotateDeg]);

  const handleAutoStraightenIdSide = async (side: 'front' | 'back') => {
    const target = side === 'front' ? idFront : idBack;
    if (!target) return;
    setIdBusy(true);
    try {
      const res = await smartDetectAndCrop(target.rawSrc, 'id_card');
      const setter = side === 'front' ? setIdFront : setIdBack;
      setter((prev) =>
        prev
          ? {
              ...prev,
              straightSrc: res.detected ? res.straightSrc : prev.rawSrc,
              corners: res.corners,
              autoDetected: res.detected,
              rotateDeg: 0,
            }
          : prev
      );
      setInfoMsg(
        res.detected
          ? `${res.usedAi ? 'AI ने ' : ''}${res.note} (${side === 'front' ? 'Front' : 'Back'}) अचूक क्रॉप केले!`
          : 'बॉर्डर स्पष्ट दिसली नाही — कृपया "४-कोन" ने मॅन्युअल निवडा.'
      );
    } finally {
      setIdBusy(false);
    }
  };

  const handleAutoDetectIdCropCorners = async () => {
    if (!idCroppingSide) return;
    const target = idCroppingSide === 'front' ? idFront : idBack;
    if (!target) return;
    setIdBusy(true);
    try {
      const res = await smartDetectAndCrop(target.rawSrc, 'id_card');
      setIdCropCorners(res.corners);
      setInfoMsg(
        res.detected
          ? `AI ने ${res.note} चे ४ कोन सेट केले. तपासून सेव्ह करा.`
          : 'कृपया निळे ४ गोल कार्डाच्या कोपऱ्यांवर ठेवा.'
      );
    } finally {
      setIdBusy(false);
    }
  };

  const openIdCornerCrop = (side: 'front' | 'back') => {
    const target = side === 'front' ? idFront : idBack;
    if (!target) return;
    setIdCropCorners(target.corners || DEFAULT_CORNERS);
    setIdCroppingSide(side);
  };

  const handleApplyIdCornerCrop = async () => {
    if (!idCroppingSide) return;
    const target = idCroppingSide === 'front' ? idFront : idBack;
    if (!target) return;
    setIdBusy(true);
    try {
      const c = await dataUrlToCanvas(target.rawSrc, 1800);
      const warped = warpPerspectiveCanvas(c, idCropCorners, CR80_ASPECT);
      const straightSrc = warped.toDataURL('image/jpeg', 0.95);
      const setter = idCroppingSide === 'front' ? setIdFront : setIdBack;
      setter((prev) =>
        prev ? { ...prev, straightSrc, corners: idCropCorners, rotateDeg: 0, autoDetected: true } : prev
      );
      setIdCroppingSide(null);
      setInfoMsg(`ID ${idCroppingSide === 'front' ? 'Front' : 'Back'} चे ४-कोन अचूक सरळ करून A4 वर सेट केले!`);
    } finally {
      setIdBusy(false);
    }
  };

  const handleIdCornerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (idDragIdx === null || !idCropBoxRef.current) return;
    const rect = idCropBoxRef.current.getBoundingClientRect();
    const nx = Math.max(0.01, Math.min(0.99, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0.01, Math.min(0.99, (e.clientY - rect.top) / rect.height));
    setIdCropCorners((prev) => {
      const next = [...prev] as [Point2D, Point2D, Point2D, Point2D];
      next[idDragIdx] = { x: nx, y: ny };
      return next;
    });
  };

  const renderIdA4Canvas = useCallback(
    async (pxPerMm: number): Promise<HTMLCanvasElement> => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(A4_W_MM * pxPerMm);
      canvas.height = Math.round(A4_H_MM * pxPerMm);
      const ctx = canvas.getContext('2d');
      if (!ctx) return canvas;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const frontImg = idFront?.outputSrc ? await loadImage(idFront.outputSrc) : null;
      const backImg = idBack?.outputSrc ? await loadImage(idBack.outputSrc) : null;

      const slots = computeIdCardSlots(
        idLayout,
        idSizePreset,
        idVerticalAlign,
        idGapMm,
        Boolean(frontImg),
        Boolean(backImg)
      );

      for (const slot of slots) {
        const img = slot.side === 'front' ? frontImg : backImg;
        if (!img) continue;
        const x = slot.xMm * pxPerMm;
        const y = slot.yMm * pxPerMm;
        const w = slot.wMm * pxPerMm;
        const h = slot.hMm * pxPerMm;

        // Pure white card backing
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, y, w, h);

        if (idFillCardBox) {
          drawImageCover(ctx, img, x, y, w, h);
        } else {
          drawImageContain(ctx, img, x, y, w, h, Math.max(1, pxPerMm * 0.6));
        }

        if (idShowOutline) {
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = Math.max(1, pxPerMm * 0.25);
          ctx.setLineDash([]);
          ctx.strokeRect(x, y, w, h);
        }

        if (idShowCutLine) {
          const pad = pxPerMm * 1.4;
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = Math.max(1, pxPerMm * 0.22);
          ctx.setLineDash([pxPerMm * 1.8, pxPerMm * 1.4]);
          ctx.strokeRect(x - pad, y - pad, w + pad * 2, h + pad * 2);
          ctx.setLineDash([]);
        }

        if (idShowLabels) {
          ctx.fillStyle = '#475569';
          ctx.font = `700 ${Math.max(10, Math.round(pxPerMm * 2.4))}px "Noto Sans Devanagari", sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(slot.label, x + w / 2, y - pxPerMm * 2.2);
        }
      }
      return canvas;
    },
    [idFront, idBack, idLayout, idSizePreset, idVerticalAlign, idGapMm, idShowCutLine, idShowOutline, idShowLabels, idFillCardBox]
  );

  useEffect(() => {
    if (!idFront?.outputSrc && !idBack?.outputSrc) {
      setIdPreviewUrl('');
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const canvas = await renderIdA4Canvas(3.2); // crisp instant preview
        if (!cancelled) setIdPreviewUrl(canvas.toDataURL('image/jpeg', 0.9));
      } catch {
        // ignore transient errors
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [renderIdA4Canvas, idFront?.outputSrc, idBack?.outputSrc]);

  const handleDownloadIdA4Jpg = async () => {
    if (!idFront?.outputSrc && !idBack?.outputSrc) return;
    setIdBusy(true);
    try {
      const canvas = await renderIdA4Canvas(7); // crisp A4 JPG
      downloadDataUrl(canvas.toDataURL('image/jpeg', 0.94), 'ID_Card_Front_Back_A4.jpg');
    } finally {
      setIdBusy(false);
    }
  };

  const handleDownloadIdA4Pdf = async () => {
    if (!idFront?.outputSrc && !idBack?.outputSrc) return;
    setIdBusy(true);
    try {
      const canvas = await renderIdA4Canvas(7); // crisp A4 PDF
      const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
      const pdf = await PDFDocument.create();
      const jpg = await pdf.embedJpg(dataUrlToUint8Array(dataUrl));
      const page = pdf.addPage([A4_W_MM * MM_TO_PT, A4_H_MM * MM_TO_PT]);
      page.drawImage(jpg, { x: 0, y: 0, width: A4_W_MM * MM_TO_PT, height: A4_H_MM * MM_TO_PT });
      const bytes = await pdf.save();
      downloadBlob(
        new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }),
        'ID_Card_Front_Back_A4.pdf'
      );
    } catch {
      setErrorMsg('ID A4 PDF तयार करताना त्रुटी आली.');
    } finally {
      setIdBusy(false);
    }
  };

  const handlePrintIdA4 = async () => {
    if (!idFront?.outputSrc && !idBack?.outputSrc) return;
    setIdBusy(true);
    try {
      const canvas = await renderIdA4Canvas(7);
      const url = canvas.toDataURL('image/jpeg', 0.95);
      printA4DataUrls([url], 'ID Card Front & Back A4 Print', (msg) => setInfoMsg(msg));
    } finally {
      setIdBusy(false);
    }
  };

  // ============================================================
  // MULTI-DOCUMENT A4 PAGE COMPOSER
  // ============================================================
  const handleBatchUploadToA4 = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setA4Busy(true);
    setErrorMsg('');
    try {
      const added: ScanQueueItem[] = [];
      let idx = 0;
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        idx++;
        setInfoMsg(`AI ने कागदपत्र क्रॉप होत आहे (${idx}/${files.length})...`);
        const raw = await readFileAsDataUrl(file);
        let straightSrc = raw;
        if (autoStraightenOnUpload) {
          const res = await smartDetectAndCrop(raw, 'document');
          if (res.detected) straightSrc = res.straightSrc;
        }
        const cleaned = await processCardSideImage(
          straightSrc,
          0,
          filterMode,
          brightness,
          contrast,
          shadowRemoval,
          sharpen,
          threshold
        );
        added.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          dataUrl: cleaned,
        });
      }
      if (added.length > 0) {
        setScanQueue((prev) => [...prev, ...added]);
        setInfoMsg(`${added.length} कागदपत्रे AI ने अचूक क्रॉप करून A4 पानावर जोडली!`);
      }
    } catch {
      setErrorMsg('कागदपत्रे जोडताना त्रुटी आली.');
    } finally {
      setA4Busy(false);
    }
  };

  const renderMultiDocA4Canvases = useCallback(
    async (pxPerMm: number): Promise<HTMLCanvasElement[]> => {
      if (!scanQueue.length) return [];
      const pages: HTMLCanvasElement[] = [];
      const cw = Math.round(A4_W_MM * pxPerMm);
      const ch = Math.round(A4_H_MM * pxPerMm);
      const m = a4MarginMm * pxPerMm;
      const g = 6 * pxPerMm;

      for (let i = 0; i < scanQueue.length; i += a4MultiLayout) {
        const chunk = scanQueue.slice(i, i + a4MultiLayout);
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cw, ch);

        const cols = a4MultiLayout === 4 ? 2 : 1;
        const rows = a4MultiLayout === 1 ? 1 : 2;
        const cellW = (cw - m * 2 - (cols - 1) * g) / cols;
        const cellH = (ch - m * 2 - (rows - 1) * g) / rows;

        for (let k = 0; k < chunk.length; k++) {
          const item = chunk[k];
          const img = await loadImage(item.dataUrl);
          const col = k % cols;
          const row = Math.floor(k / cols);
          const x = m + col * (cellW + g);
          const y = m + row * (cellH + g);

          drawImageContain(ctx, img, x, y, cellW, cellH, a4ShowBorder ? pxPerMm * 1.2 : 0);
          if (a4ShowBorder) {
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = Math.max(1, pxPerMm * 0.25);
            ctx.strokeRect(x, y, cellW, cellH);
          }
        }
        pages.push(canvas);
      }
      return pages;
    },
    [scanQueue, a4MultiLayout, a4MarginMm, a4ShowBorder]
  );

  useEffect(() => {
    if (activeTab !== 'a4page' || !scanQueue.length) {
      if (!scanQueue.length) setA4PreviewUrls([]);
      return;
    }
    let cancelled = false;
    void (async () => {
      const canvases = await renderMultiDocA4Canvases(3.0);
      if (!cancelled) {
        const urls = canvases.map((c) => c.toDataURL('image/jpeg', 0.88));
        setA4PreviewUrls(urls);
        setA4ActivePage((prev) => Math.min(prev, Math.max(0, urls.length - 1)));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeTab, scanQueue, renderMultiDocA4Canvases]);

  const handleDownloadPdf = async (useQueue = false) => {
    if (useQueue && scanQueue.length > 0) {
      setA4Busy(true);
      try {
        const canvases = await renderMultiDocA4Canvases(6.5);
        const pdf = await PDFDocument.create();
        for (const c of canvases) {
          const jpg = await pdf.embedJpg(dataUrlToUint8Array(c.toDataURL('image/jpeg', 0.93)));
          const page = pdf.addPage([A4_W_MM * MM_TO_PT, A4_H_MM * MM_TO_PT]);
          page.drawImage(jpg, { x: 0, y: 0, width: A4_W_MM * MM_TO_PT, height: A4_H_MM * MM_TO_PT });
        }
        const bytes = await pdf.save();
        downloadBlob(
          new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }),
          `scanned_${canvases.length}_pages_A4.pdf`
        );
      } catch {
        setErrorMsg('A4 PDF तयार करताना त्रुटी आली.');
      } finally {
        setA4Busy(false);
      }
      return;
    }

    if (!outputSrc) return;
    try {
      const pdf = await PDFDocument.create();
      const pageW = A4_W_MM * MM_TO_PT;
      const pageH = A4_H_MM * MM_TO_PT;
      const margin = 16;
      const availW = pageW - margin * 2;
      const availH = pageH - margin * 2;
      const jpg = await pdf.embedJpg(dataUrlToUint8Array(outputSrc));
      const ratio = Math.min(availW / jpg.width, availH / jpg.height);
      const drawW = jpg.width * ratio;
      const drawH = jpg.height * ratio;
      const page = pdf.addPage([pageW, pageH]);
      page.drawImage(jpg, {
        x: (pageW - drawW) / 2,
        y: (pageH - drawH) / 2,
        width: drawW,
        height: drawH,
      });
      const bytes = await pdf.save();
      const base = (fileName || 'scanned_doc').replace(/\.[^.]+$/, '');
      downloadBlob(
        new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }),
        `${base}_clean_A4.pdf`
      );
    } catch {
      setErrorMsg('A4 PDF तयार करताना त्रुटी आली.');
    }
  };

  const handlePrintMultiA4 = async () => {
    if (!scanQueue.length) return;
    setA4Busy(true);
    try {
      const canvases = await renderMultiDocA4Canvases(6.5);
      const urls = canvases.map((c) => c.toDataURL('image/jpeg', 0.94));
      printA4DataUrls(urls, 'A4 Documents Print', (msg) => setInfoMsg(msg));
    } finally {
      setA4Busy(false);
    }
  };

  const handlePrintSingle = () => {
    if (!outputSrc) return;
    printA4DataUrls([outputSrc], fileName || 'Document Print', (msg) => setInfoMsg(msg));
  };

  const moveQueueItem = (index: number, delta: -1 | 1) => {
    setScanQueue((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  // ============================================================
  // AI OCR
  // ============================================================
  const handleRunAiOcr = async () => {
    const imgToRead = outputSrc || sourceSrc;
    if (!imgToRead) return;
    setIsRunningOcr(true);
    setOcrError('');
    setCopiedOcr(false);
    try {
      const prepared = await prepareImageForAi(imgToRead, 1600, 0.88);
      const text = await runAiOcr(prepared.dataUrl, prepared.mimeType, 'structured_doc');
      setOcrText(text || 'या फोटोत वाचण्यायोग्य मजकूर सापडला नाही.');
    } catch (err) {
      setOcrError(err instanceof Error ? err.message : 'AI OCR अयशस्वी.');
    } finally {
      setIsRunningOcr(false);
    }
  };

  const handleCopyOcr = async () => {
    if (!ocrText) return;
    await navigator.clipboard.writeText(ocrText);
    setCopiedOcr(true);
    window.setTimeout(() => setCopiedOcr(false), 2000);
  };

  const handleDownloadOcrWord = () => {
    if (!ocrText) return;
    const escaped = ocrText
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br/>');
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:"Noto Sans Devanagari",Arial,sans-serif;line-height:1.65;font-size:13pt;}</style></head><body>${escaped}</body></html>`;
    downloadBlob(
      new Blob(['\ufeff', html], { type: 'application/msword' }),
      `${(fileName || 'ocr_text').replace(/\.[^.]+$/, '')}.doc`
    );
  };

  const svgPoints = corners.map((c) => `${c.x * 100},${c.y * 100}`).join(' ');
  const idSvgPoints = idCropCorners.map((c) => `${c.x * 100},${c.y * 100}`).join(' ');
  const hasIdCard = Boolean(idFront?.outputSrc || idBack?.outputSrc);

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-2.5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              {t.scanner.title}
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 border border-indigo-200 inline-flex items-center gap-1">
              <Wand2 className="w-3 h-3" /> {t.scanner.badge}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {t.scanner.subtitle}
          </p>
        </div>

        {/* Contextual Action Bar */}
        {activeTab === 'scan' && outputSrc && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRunAiOcr}
              disabled={isRunningOcr}
              className="px-3 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              {isRunningOcr ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              AI OCR
            </button>
            <button
              type="button"
              onClick={handleAddToQueue}
              className="px-3 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {t.scanner.queueBtn} ({scanQueue.length})
            </button>
            <button
              type="button"
              onClick={() => downloadDataUrl(outputSrc, `${(fileName || 'doc').replace(/\.[^.]+$/, '')}_clean.jpg`)}
              className="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              JPG
            </button>
            <button
              type="button"
              onClick={() => handleDownloadPdf(false)}
              className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              A4 PDF
            </button>
            <button
              type="button"
              onClick={handlePrintSingle}
              className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              {t.scanner.printBtn}
            </button>
          </div>
        )}

        {activeTab === 'idcard' && hasIdCard && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadIdA4Jpg}
              disabled={idBusy}
              className="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              A4 JPG
            </button>
            <button
              type="button"
              onClick={handleDownloadIdA4Pdf}
              disabled={idBusy}
              className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              A4 PDF
            </button>
            <button
              type="button"
              onClick={handlePrintIdA4}
              disabled={idBusy}
              className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              {t.scanner.a4DirectPrint}
            </button>
          </div>
        )}

        {activeTab === 'a4page' && scanQueue.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {a4PreviewUrls[a4ActivePage] && (
              <button
                type="button"
                onClick={async () => {
                  const canvases = await renderMultiDocA4Canvases(6.5);
                  if (canvases[a4ActivePage]) {
                    downloadDataUrl(
                      canvases[a4ActivePage].toDataURL('image/jpeg', 0.94),
                      `A4_Page_${a4ActivePage + 1}.jpg`
                    );
                  }
                }}
                className="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {t.scanner.pageJpg}
              </button>
            )}
            <button
              type="button"
              onClick={() => handleDownloadPdf(true)}
              disabled={a4Busy}
              className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              {t.scanner.allPagesPdf}
            </button>
            <button
              type="button"
              onClick={handlePrintMultiA4}
              disabled={a4Busy}
              className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              {t.scanner.allPrint}
            </button>
          </div>
        )}
      </div>

      {/* Clean Mode Tabs + Auto-Straighten Toggle */}
      <div className="px-4 py-1.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveTab('scan');
              setIdCroppingSide(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === 'scan'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-400'
            }`}
          >
            <ScanLine className="w-3.5 h-3.5" />
            {t.scanner.tabScan}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('idcard');
              setIsCropping(false);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === 'idcard'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-indigo-400'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            {t.scanner.tabId}
            {(idFront || idBack) && (
              <span className="ml-0.5 text-[10px] px-1 rounded bg-white/25 font-extrabold">
                {(idFront ? 1 : 0) + (idBack ? 1 : 0)}/2
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('a4page');
              setIsCropping(false);
              setIdCroppingSide(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === 'a4page'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-emerald-400'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            {t.scanner.tabA4}
            {scanQueue.length > 0 && (
              <span className="ml-0.5 text-[10px] px-1 rounded bg-white/25 font-extrabold">
                {scanQueue.length}
              </span>
            )}
          </button>
        </div>

        <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={autoStraightenOnUpload}
            onChange={(e) => setAutoStraightenOnUpload(e.target.checked)}
            className="accent-indigo-600 w-3.5 h-3.5"
          />
          <span>{t.scanner.autoOnUpload}</span>
        </label>
      </div>

      {/* Notices */}
      {errorMsg && (
        <div className="mx-5 mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button type="button" onClick={() => setErrorMsg('')} className="text-[11px] font-bold hover:underline cursor-pointer">
            {t.scanner.close}
          </button>
        </div>
      )}

      {infoMsg && !errorMsg && (
        <div className="mx-5 mt-4 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{infoMsg}</span>
          </div>
          <button type="button" onClick={() => setInfoMsg('')} className="text-[11px] font-bold hover:underline cursor-pointer">
            {t.scanner.ok}
          </button>
        </div>
      )}

      {/* ====================================================================
          TAB 1: SINGLE SCAN + AUTO STRAIGHTEN + RESTORE + OCR
         ==================================================================== */}
      {activeTab === 'scan' && (
        <div className="studio-editor-grid p-2.5 sm:p-3 grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Left Controls */}
          <div className="studio-control-panel lg:col-span-4 space-y-2.5">

            {rawSourceSrc && (
              <div className="space-y-2">
                {!isCropping ? (
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={handleManualAutoStraighten}
                      disabled={busy}
                      className="py-2 px-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-[11px] font-bold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Wand2 className="w-3.5 h-3.5 shrink-0" />
                      {t.scanner.autoStraighten}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCropping(true)}
                      className="py-2 px-1.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-900 text-[11px] font-bold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Crop className="w-3.5 h-3.5 shrink-0" />
                      {t.scanner.corners4}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSourceSrc(rawSourceSrc);
                        setRotateDeg(0);
                        setInfoMsg('मूळ फोटो परत आणला.');
                      }}
                      className="py-2 px-1.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-[11px] font-bold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      {t.scanner.original}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={handleApplyPerspectiveCrop}
                        className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {t.scanner.saveStraight}
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsCropping(false)}
                        className="px-3 py-2 bg-slate-200 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
                      >
                        {t.scanner.cancel}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleAutoDetectCropCorners}
                      className="w-full py-1.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-900 text-[11px] font-bold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      {t.scanner.autoCorners}
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-900">{t.scanner.filterTitle}</div>
              <div className="grid grid-cols-3 gap-1.5">
                {FILTER_PRESETS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => applyPreset(m.id)}
                    className={`px-2 py-1.5 rounded-lg border text-left cursor-pointer ${
                      filterMode === m.id
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-slate-400'
                    }`}
                  >
                    <div className="text-[11px] font-bold leading-tight">{m.label}</div>
                    <div className={`text-[9px] leading-tight ${filterMode === m.id ? 'text-slate-300' : 'text-slate-500'}`}>
                      {m.sub}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-200 text-xs">
              {filterMode !== 'original' && (
                <label className="block space-y-1">
                  <div className="flex justify-between font-medium text-slate-700">
                    <span>{t.scanner.shadowLabel}</span>
                    <span className="font-mono">{shadowRemoval}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={shadowRemoval}
                    onChange={(e) => setShadowRemoval(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </label>
              )}

              <label className="block space-y-1">
                <div className="flex justify-between font-medium text-slate-700">
                  <span>{t.scanner.brightnessLabel}</span>
                  <span className="font-mono">{brightness}%</span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={175}
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="w-full accent-slate-900"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between font-medium text-slate-700">
                  <span>{t.scanner.contrastLabel}</span>
                  <span className="font-mono">{contrast}%</span>
                </div>
                <input
                  type="range"
                  min={70}
                  max={200}
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  className="w-full accent-slate-900"
                />
              </label>

              {filterMode === 'xerox' ? (
                <label className="block space-y-1">
                  <div className="flex justify-between font-medium text-slate-700">
                    <span>{t.scanner.thresholdLabel}</span>
                    <span className="font-mono">{threshold}</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={42}
                    value={threshold}
                    onChange={(e) => setThreshold(Number(e.target.value))}
                    className="w-full accent-slate-900"
                  />
                </label>
              ) : (
                filterMode !== 'original' && (
                  <label className="block space-y-1">
                    <div className="flex justify-between font-medium text-slate-700">
                      <span>{t.scanner.sharpenLabel}</span>
                      <span className="font-mono">{sharpen}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={90}
                      value={sharpen}
                      onChange={(e) => setSharpen(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </label>
                )
              )}

              <div className="space-y-1 pt-1">
                <div className="flex items-center justify-between font-medium text-slate-700">
                  <span>{t.scanner.rotateLabel}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono">{rotateDeg}°</span>
                    <button
                      type="button"
                      onClick={() => setRotateDeg((d) => (d + 90) % 360)}
                      className="px-2 py-0.5 border border-slate-300 rounded text-[11px] bg-white hover:bg-slate-50 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCw className="w-3 h-3" /> 90°
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={-20}
                  max={20}
                  step={0.5}
                  value={rotateDeg > 20 ? 0 : rotateDeg}
                  onChange={(e) => setRotateDeg(Number(e.target.value))}
                  className="w-full accent-slate-900"
                />
              </div>
            </div>

            {/* Quick Send to ID / A4 */}
            {outputSrc && (
              <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                <div className="text-[11px] font-bold text-indigo-950">पुढे थेट A4 वर सेट करा:</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSendToIdSide('front')}
                    className="py-1.5 px-2 bg-white hover:bg-indigo-100 border border-indigo-300 text-indigo-900 text-[11px] font-bold rounded-lg cursor-pointer"
                  >
                    ID Front ठेवा
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSendToIdSide('back')}
                    className="py-1.5 px-2 bg-white hover:bg-indigo-100 border border-indigo-300 text-indigo-900 text-[11px] font-bold rounded-lg cursor-pointer"
                  >
                    ID Back ठेवा
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    handleAddToQueue();
                    setActiveTab('a4page');
                  }}
                  className="w-full py-1.5 px-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-lg cursor-pointer"
                >
                  A4 पेज सेटअपमध्ये जोडा
                </button>
              </div>
            )}

            {outputSrc && (
              <div className="studio-panel-footer">
                <button type="button" onClick={() => downloadDataUrl(outputSrc, `${(fileName || 'doc').replace(/\.[^.]+$/, '')}_clean.jpg`)} className="studio-panel-footer-btn bg-white border border-slate-300 text-slate-800">
                  <Download className="w-3.5 h-3.5" /> JPG
                </button>
                <button type="button" onClick={() => handleDownloadPdf(false)} className="studio-panel-footer-btn bg-slate-900 text-white">
                  <FileText className="w-3.5 h-3.5" /> A4 PDF
                </button>
                <button type="button" onClick={handlePrintSingle} className="studio-panel-footer-btn bg-emerald-600 text-white">
                  <Printer className="w-3.5 h-3.5" /> {t.scanner.printBtn}
                </button>
              </div>
            )}
          </div>

          {/* Right Canvas + OCR */}
          <div className="studio-preview-stage lg:col-span-8 space-y-3">

            {!isCropping && outputSrc && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  {detectedBadge && (
                    <span className="px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-[11px] inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {detectedBadge}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setShowOriginalPreview(false)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                      !showOriginalPreview ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    क्रॉप व स्वच्छ
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowOriginalPreview(true)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                      showOriginalPreview ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    मूळ फोटो पहा
                  </button>
                </div>
              </div>
            )}

            <div className={`scanner-preview-box rounded-xl flex min-h-[300px] lg:min-h-[400px] relative ${outputSrc || isCropping ? 'bg-slate-100 border border-slate-200 items-center justify-center p-3' : 'flex-col items-stretch justify-stretch'}`}>
              {(outputSrc || isCropping) && (
                <div className="absolute top-3 left-3 z-20">
                  <SmartUploadZone
                    variant="replace"
                    accent="indigo"
                    title={t.scanner.uploadTitle}
                    buttonLabel="फोटो बदला"
                    fileSummary={fileName || undefined}
                    accept="image/*"
                    onInputChange={handleUpload}
                  />
                </div>
              )}
              {busy && (
                <div className="absolute top-3 right-3 z-20 bg-white border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-800 flex items-center gap-1.5 shadow-sm">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                  {busyText}
                </div>
              )}

              {isCropping && rawSourceSrc ? (
                <div className="space-y-2 text-center">
                  <p className="text-xs font-bold text-indigo-900 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-lg inline-block">
                    कागदपत्राच्या ४ कोपऱ्यांवर निळे गोल ठेवा आणि &quot;सरळ करून सेव्ह&quot; दाबा
                  </p>
                  <div
                    ref={cropBoxRef}
                    onPointerMove={handleCornerPointerMove}
                    onPointerUp={() => setDraggingIdx(null)}
                    onPointerLeave={() => setDraggingIdx(null)}
                    className="relative inline-block select-none touch-none shadow-lg border border-slate-400"
                  >
                    <img
                      src={rawSourceSrc}
                      alt="Perspective source"
                      className="max-h-[520px] max-w-full block pointer-events-none"
                    />
                    <svg
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      className="absolute inset-0 w-full h-full pointer-events-none"
                    >
                      <polygon
                        points={svgPoints}
                        fill="rgba(79,70,229,0.18)"
                        stroke="#4f46e5"
                        strokeWidth="0.65"
                      />
                    </svg>
                    {corners.map((c, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          (e.target as HTMLElement).setPointerCapture(e.pointerId);
                          setDraggingIdx(idx);
                        }}
                        className="absolute w-7 h-7 -ml-3.5 -mt-3.5 rounded-full bg-indigo-600/90 border-[3px] border-white shadow-lg ring-2 ring-indigo-600/40 cursor-grab active:cursor-grabbing"
                        style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%` }}
                        aria-label={`Corner ${idx + 1}`}
                      />
                    ))}
                  </div>
                </div>
              ) : outputSrc ? (
                <img
                  src={showOriginalPreview ? rawSourceSrc : outputSrc}
                  alt={showOriginalPreview ? 'Original uploaded photo' : 'Cleaned scanned document'}
                  className="max-h-[540px] object-contain bg-white shadow-md border border-slate-300"
                />
              ) : (
                <SmartUploadZone
                  variant="stage"
                  accent="indigo"
                  icon={<ScanLine className="w-7 h-7" />}
                  title="वाकडे आधार कार्ड किंवा कागदपत्र अपलोड करा"
                  subtitle="अपलोड होताच AI ने अचूक ४ कोन शोधून सरळ क्रॉप होईल, सावली/पिवळेपणा निघेल व Front-Back ID किंवा A4 वर थेट सेट करता येईल."
                  formats="JPG · PNG · WEBP"
                  buttonLabel="फोटो निवडा / अपलोड करा"
                  accept="image/*"
                  onInputChange={handleUpload}
                  trailing={
                    <button
                      type="button"
                      onClick={() => setActiveTab('idcard')}
                      className="px-3.5 min-h-[40px] rounded-xl bg-[#081426] hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-md"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      ID Front &amp; Back A4 सेटअप उघडा
                    </button>
                  }
                />
              )}
            </div>

            {ocrError && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{ocrError}</span>
              </div>
            )}

            {ocrText && (
              <div className="border border-purple-200 bg-purple-50/40 rounded-xl p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-purple-950 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-purple-600" />
                    AI ने वाचलेला मजकूर (मराठी / हिंदी / English)
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyOcr}
                      className="px-2.5 py-1 bg-white border border-purple-300 rounded-lg text-xs font-bold text-purple-900 flex items-center gap-1 cursor-pointer"
                    >
                      {copiedOcr ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedOcr ? 'कॉपी झाले!' : 'कॉपी करा'}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadOcrWord}
                      className="px-2.5 py-1 bg-indigo-600 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Word (.doc)
                    </button>
                  </div>
                </div>
                <textarea
                  rows={8}
                  value={ocrText}
                  onChange={(e) => setOcrText(e.target.value)}
                  className="w-full p-3 border border-purple-200 rounded-lg bg-white text-xs sm:text-sm font-sans leading-relaxed text-slate-900"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 2: ID CARD FRONT & BACK (AUTO STRAIGHTEN + AUTO A4 LAYOUT)
         ==================================================================== */}
      {activeTab === 'idcard' && (
        <div className="studio-editor-grid p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Controls */}
          <div className="studio-control-panel lg:col-span-4 space-y-3">
            {(idFront || idBack) && (
              <button
                type="button"
                onClick={() => {
                  const prevF = idFront;
                  const prevB = idBack;
                  setIdFront(prevB);
                  setIdBack(prevF);
                  setInfoMsg('Front आणि Back बाजूंची अदलाबदल केली.');
                }}
                className="w-full py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-900 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                Front ↔ Back अदलाबदल करा
              </button>
            )}

            {/* Layout Presets */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-900">१. A4 वरील रचना निवडा</div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'side-by-side', label: 'शेजारी-शेजारी', sub: '१ सेट (Front | Back)' },
                    { id: 'stacked', label: 'एकाखाली एक', sub: '१ सेट (उभे)' },
                    { id: 'two-sets', label: '१ पानावर २ सेट', sub: '४ कार्ड (बचत)' },
                    { id: 'four-sets', label: '१ पानावर ४ सेट', sub: '८ कार्ड (झेरॉक्स)' },
                  ] as Array<{ id: IdLayoutMode; label: string; sub: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setIdLayout(item.id)}
                    className={`p-2 rounded-lg border text-left cursor-pointer ${
                      idLayout === item.id
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-indigo-400'
                    }`}
                  >
                    <div className="text-xs font-bold">{item.label}</div>
                    <div className={`text-[10px] ${idLayout === item.id ? 'text-indigo-100' : 'text-slate-500'}`}>
                      {item.sub}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Card Size & Position */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-900">२. कार्ड साईझ व जागा</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['cr80', 'medium', 'large'] as IdSizePreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setIdSizePreset(p)}
                    className={`p-2 rounded-lg border text-center cursor-pointer ${
                      idSizePreset === p
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-slate-400'
                    }`}
                  >
                    <div className="text-[11px] font-bold">{ID_SIZE_MAP[p].label}</div>
                    <div className={`text-[9.5px] ${idSizePreset === p ? 'text-slate-300' : 'text-slate-500'}`}>
                      {ID_SIZE_MAP[p].sub}
                    </div>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIdVerticalAlign('top')}
                  className={`py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                    idVerticalAlign === 'top'
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  पानाच्या वरच्या भागात
                </button>
                <button
                  type="button"
                  onClick={() => setIdVerticalAlign('center')}
                  className={`py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                    idVerticalAlign === 'center'
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  पानाच्या मधोमध
                </button>
              </div>
            </div>

            {/* Card Filter */}
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <div className="text-xs font-bold text-slate-900">३. कार्ड स्वच्छता फिल्टर</div>
              <div className="flex flex-wrap gap-1.5">
                {FILTER_PRESETS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleIdFilterChange(m.id)}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                      idFilterMode === m.id
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              {idFilterMode !== 'original' && (
                <div className="grid grid-cols-2 gap-3 pt-1 text-[11px]">
                  <label className="block space-y-0.5">
                    <div className="flex justify-between font-medium text-slate-700">
                      <span>सावली काढा</span>
                      <span className="font-mono">{idShadowRemoval}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={idShadowRemoval}
                      onChange={(e) => setIdShadowRemoval(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between font-medium text-slate-700">
                      <span>कॉन्ट्रास्ट</span>
                      <span className="font-mono">{idContrast}%</span>
                    </div>
                    <input
                      type="range"
                      min={80}
                      max={190}
                      value={idContrast}
                      onChange={(e) => setIdContrast(Number(e.target.value))}
                      className="w-full accent-slate-900"
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Print Options */}
            <div className="space-y-2 pt-2 border-t border-slate-200 text-xs">
              <label className="block space-y-1">
                <div className="flex justify-between font-medium text-slate-700">
                  <span>दोन्ही कार्डमधील अंतर</span>
                  <span className="font-mono">{idGapMm} mm</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={20}
                  value={idGapMm}
                  onChange={(e) => setIdGapMm(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </label>
              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] font-semibold text-slate-700">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={idShowOutline} onChange={(e) => setIdShowOutline(e.target.checked)} className="accent-indigo-600" />
                  <span>कार्ड बॉर्डर रेषा</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={idShowCutLine} onChange={(e) => setIdShowCutLine(e.target.checked)} className="accent-indigo-600" />
                  <span>कटिंग लाईन (Dashed)</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={idShowLabels} onChange={(e) => setIdShowLabels(e.target.checked)} className="accent-indigo-600" />
                  <span>Front / Back नाव</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={idFillCardBox} onChange={(e) => setIdFillCardBox(e.target.checked)} className="accent-indigo-600" />
                  <span>पूर्ण फ्रेम भरा</span>
                </label>
              </div>
            </div>
          </div>

          {/* Right Live A4 Preview or 4-Corner Cropper */}
          <div className="studio-preview-stage lg:col-span-8 flex flex-col items-center">
            {(idFront || idBack) && (
            <div className="grid grid-cols-2 gap-3 w-full mb-3">
              {(['front', 'back'] as const).map((side) => {
                const state = side === 'front' ? idFront : idBack;
                const label = side === 'front' ? 'पुढची बाजू (Front)' : 'मागची बाजू (Back)';
                return (
                  <div
                    key={side}
                    className={`rounded-xl border-2 border-dashed p-2.5 flex flex-col gap-2 ${
                      state ? 'border-indigo-400 bg-indigo-50/40' : 'border-slate-300 bg-slate-50'
                    }`}
                  >
                    <div className="text-[11px] font-extrabold text-slate-800 text-center">{label}</div>
                    {state ? (
                      <>
                        <div className="bg-white rounded-lg border border-slate-200 p-1 h-24 flex items-center justify-center overflow-hidden">
                          <img src={state.outputSrc} alt={label} className="max-h-full max-w-full object-contain" />
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            onClick={() => handleAutoStraightenIdSide(side)}
                            className="py-1 px-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold rounded flex items-center justify-center gap-0.5 cursor-pointer"
                          >
                            <Wand2 className="w-3 h-3" /> ऑटो
                          </button>
                          <button
                            type="button"
                            onClick={() => openIdCornerCrop(side)}
                            className="py-1 px-1 bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-[10px] font-bold rounded flex items-center justify-center gap-0.5 cursor-pointer"
                          >
                            <Crop className="w-3 h-3" /> ४-कोन
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const setter = side === 'front' ? setIdFront : setIdBack;
                              setter((prev) => (prev ? { ...prev, rotateDeg: (prev.rotateDeg + 90) % 360 } : prev));
                            }}
                            className="py-1 px-1 bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-[10px] font-bold rounded flex items-center justify-center gap-0.5 cursor-pointer"
                          >
                            <RotateCw className="w-3 h-3" /> 90°
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (idCroppingSide === side) setIdCroppingSide(null);
                              if (side === 'front') setIdFront(null);
                              else setIdBack(null);
                            }}
                            className="py-1 px-1 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-[10px] font-bold rounded flex items-center justify-center gap-0.5 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" /> काढा
                          </button>
                        </div>
                        <label className="text-center text-[10px] font-bold text-indigo-700 hover:underline cursor-pointer">
                          दुसरा फोटो निवडा
                          <input type="file" accept="image/*" onChange={(e) => handleIdSideInput(e, side)} className="hidden" />
                        </label>
                      </>
                    ) : (
                      <label
                        className="h-32 flex flex-col items-center justify-center text-center cursor-pointer rounded-lg hover:bg-white/70 transition"
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const files = Array.from(e.dataTransfer.files || []);
                          if (files.length >= 2) {
                            void uploadIdCardFile(files[0], 'front');
                            void uploadIdCardFile(files[1], 'back');
                          } else if (files[0]) {
                            void uploadIdCardFile(files[0], side);
                          }
                        }}
                      >
                        <Upload className="w-5 h-5 text-indigo-600 mb-1" />
                        <span className="text-[11px] font-bold text-slate-700">फोटो अपलोड करा</span>
                        <span className="text-[10px] text-slate-500 mt-0.5">आपोआप सरळ होईल</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={(e) => handleIdSideInput(e, side)}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                );
              })}
            </div>
            )}

            <div className="w-full mb-2 flex items-center justify-between text-xs text-slate-600">
              <span className="font-bold">
                {idCroppingSide
                  ? `ID ${idCroppingSide === 'front' ? 'Front' : 'Back'} — ४-कोन अचूक सरळ करा`
                  : 'A4 लाईव्ह प्रिव्ह्यू (210 × 297 mm)'}
              </span>
              {idBusy && (
                <span className="inline-flex items-center gap-1 text-indigo-700 font-semibold">
                  <RefreshCw className="w-3 h-3 animate-spin" /> अपडेट होत आहे...
                </span>
              )}
            </div>

            {idCroppingSide && (idCroppingSide === 'front' ? idFront : idBack) ? (
              <div className="w-full bg-slate-100 border border-slate-200 rounded-xl p-4 space-y-3 text-center">
                <div
                  ref={idCropBoxRef}
                  onPointerMove={handleIdCornerPointerMove}
                  onPointerUp={() => setIdDragIdx(null)}
                  onPointerLeave={() => setIdDragIdx(null)}
                  className="relative inline-block select-none touch-none shadow-lg border border-slate-400"
                >
                  <img
                    src={(idCroppingSide === 'front' ? idFront : idBack)!.rawSrc}
                    alt="ID perspective source"
                    className="max-h-[460px] max-w-full block pointer-events-none"
                  />
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  >
                    <polygon
                      points={idSvgPoints}
                      fill="rgba(79,70,229,0.2)"
                      stroke="#4f46e5"
                      strokeWidth="0.7"
                    />
                  </svg>
                  {idCropCorners.map((c, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        (e.target as HTMLElement).setPointerCapture(e.pointerId);
                        setIdDragIdx(idx);
                      }}
                      className="absolute w-7 h-7 -ml-3.5 -mt-3.5 rounded-full bg-indigo-600/90 border-[3px] border-white shadow-lg ring-2 ring-indigo-600/40 cursor-grab active:cursor-grabbing"
                      style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%` }}
                      aria-label={`ID Corner ${idx + 1}`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleAutoDetectIdCropCorners}
                    disabled={idBusy}
                    className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 border border-indigo-300 text-indigo-900 text-xs font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    AI ऑटो कोन शोधा
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyIdCornerCrop}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    सरळ करून A4 वर सेट करा
                  </button>
                  <button
                    type="button"
                    onClick={() => setIdCroppingSide(null)}
                    className="px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-lg cursor-pointer"
                  >
                    रद्द
                  </button>
                </div>
              </div>
            ) : idPreviewUrl ? (
              <div className="w-full bg-slate-100 border border-slate-200 rounded-xl p-4 flex justify-center">
                <img
                  src={idPreviewUrl}
                  alt="ID Card A4 Sheet Preview"
                  className="max-h-[600px] w-auto bg-white shadow-lg border border-slate-300"
                />
              </div>
            ) : (
              <SmartUploadZone
                variant="stage"
                accent="indigo"
                icon={<CreditCard className="w-7 h-7" />}
                title="आधार / पॅन / मतदान कार्डचे Front व Back अपलोड करा"
                subtitle="वाकडे किंवा सावली असलेले मोबाईल फोटो आपोआप सरळ होऊन A4 पानावर अचूक CR80 मापात सेट होतील. दोन्ही बाजू एकत्र निवडू शकता."
                formats="JPG · PNG · WEBP"
                buttonLabel="Front व Back फोटो निवडा"
                accept="image/*"
                multiple
                onInputChange={(e) => handleIdSideInput(e, 'front')}
              />
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 3: MULTI-DOCUMENT A4 PAGE SETUP
         ==================================================================== */}
      {activeTab === 'a4page' && (
        <div className="studio-editor-grid p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Queue & Layout */}
          <div className="studio-control-panel lg:col-span-4 space-y-3">

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-900">एका A4 पानावर किती कागदपत्रे?</div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { n: 1 as A4MultiLayout, label: '१ पान', sub: 'Full A4' },
                    { n: 2 as A4MultiLayout, label: '२ कागदपत्रे', sub: 'एकाखाली एक' },
                    { n: 4 as A4MultiLayout, label: '४ कागदपत्रे', sub: '2×2 ग्रिड' },
                  ]
                ).map((item) => (
                  <button
                    key={item.n}
                    type="button"
                    onClick={() => setA4MultiLayout(item.n)}
                    className={`p-2 rounded-lg border text-center cursor-pointer ${
                      a4MultiLayout === item.n
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-emerald-400'
                    }`}
                  >
                    <div className="text-xs font-bold">{item.label}</div>
                    <div className={`text-[10px] ${a4MultiLayout === item.n ? 'text-emerald-100' : 'text-slate-500'}`}>
                      {item.sub}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 text-xs pt-2 border-t border-slate-200">
              <label className="block space-y-1">
                <div className="flex justify-between font-medium text-slate-700">
                  <span>बाजूचे मार्जिन</span>
                  <span className="font-mono">{a4MarginMm} mm</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={22}
                  value={a4MarginMm}
                  onChange={(e) => setA4MarginMm(Number(e.target.value))}
                  className="w-full accent-emerald-600"
                />
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={a4ShowBorder}
                  onChange={(e) => setA4ShowBorder(e.target.checked)}
                  className="accent-emerald-600"
                />
                <span>प्रत्येक कागदपत्राभोवती पातळ बॉर्डर ठेवा</span>
              </label>
            </div>

            {/* Document Queue List */}
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">जोडलेली कागदपत्रे ({scanQueue.length})</span>
                {scanQueue.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setScanQueue([])}
                    className="text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
                  >
                    सर्व काढा
                  </button>
                )}
              </div>
              {scanQueue.length === 0 ? (
                <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3 text-center">
                  अजून कोणतेही कागदपत्र जोडलेले नाही.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-[280px] overflow-y-auto pr-1">
                  {scanQueue.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-2.5 p-2 rounded-lg border border-slate-200 bg-white"
                    >
                      <img
                        src={item.dataUrl}
                        alt={item.name}
                        className="w-10 h-12 object-cover rounded border border-slate-200 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-slate-800 truncate">
                          #{idx + 1} · {item.name}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveQueueItem(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                          title="वर घ्या"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveQueueItem(idx, 1)}
                          disabled={idx === scanQueue.length - 1}
                          className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                          title="खाली घ्या"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setScanQueue((prev) => prev.filter((q) => q.id !== item.id))}
                          className="p-1 rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                          title="काढा"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Live A4 Sheet Preview */}
          <div className="studio-preview-stage lg:col-span-8 flex flex-col items-center">

            <div className="w-full mb-2 flex items-center justify-between text-xs text-slate-600">
              <span className="font-bold">
                A4 प्रिव्ह्यू {a4PreviewUrls.length > 0 ? `(पान ${a4ActivePage + 1} / ${a4PreviewUrls.length})` : ''}
              </span>
              {a4Busy && (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                  <RefreshCw className="w-3 h-3 animate-spin" /> तयार होत आहे...
                </span>
              )}
              {scanQueue.length > 0 && (
                <SmartUploadZone
                  variant="replace"
                  accent="emerald"
                  title="एकाच वेळी अनेक फोटो जोडा (ऑटो सरळ)"
                  buttonLabel="आणखी फोटो जोडा"
                  accept="image/*"
                  multiple
                  onInputChange={handleBatchUploadToA4}
                />
              )}
            </div>

            {a4PreviewUrls.length > 0 ? (
              <div className="w-full space-y-3">
                <div className="w-full bg-slate-100 border border-slate-200 rounded-xl p-4 flex justify-center">
                  <img
                    src={a4PreviewUrls[a4ActivePage] || a4PreviewUrls[0]}
                    alt={`A4 sheet ${a4ActivePage + 1}`}
                    className="max-h-[580px] w-auto bg-white shadow-lg border border-slate-300"
                  />
                </div>
                {a4PreviewUrls.length > 1 && (
                  <div className="flex items-center justify-center gap-1.5 flex-wrap">
                    {a4PreviewUrls.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setA4ActivePage(idx)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                          a4ActivePage === idx
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'bg-white border-slate-300 text-slate-700'
                        }`}
                      >
                        पान {idx + 1}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <SmartUploadZone
                variant="stage"
                accent="emerald"
                icon={<LayoutGrid className="w-7 h-7" />}
                title="A4 वर सेट करण्यासाठी कागदपत्रे अपलोड करा"
                subtitle="एकाच वेळी अनेक फोटो जोडा (ऑटो सरळ) — एकाच A4 पानावर १, २ किंवा ४ कागदपत्रे व्यवस्थित मांडून PDF डाउनलोड करा किंवा थेट प्रिंट काढा."
                formats="JPG · PNG · WEBP"
                buttonLabel="फोटो निवडा / अपलोड करा"
                accept="image/*"
                multiple
                loading={a4Busy}
                loadingText="कागदपत्रे AI ने क्रॉप होत आहेत..."
                onInputChange={handleBatchUploadToA4}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
