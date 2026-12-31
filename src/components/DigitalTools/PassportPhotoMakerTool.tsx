import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Download,
  Printer,
  Settings2,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ZoomIn,
  ShieldCheck,
  Crop,
  Focus,
  Eye,
  Eraser,
  RectangleVertical,
  RectangleHorizontal,
  FileText,
  Palette,
  Type,
  RotateCcw,
  SlidersHorizontal
} from 'lucide-react';
import { SmartUploadZone } from './SmartUploadZone';
import { loadImage, downloadBlob, downloadDataUrl } from '../../utils/imageProcessors';
import {
  AiSegmentationResult,
  exportCanvasToTargetKb,
  renderCompositeCanvas,
  segmentPersonAi,
} from '../../utils/aiBackgroundRemover';
import { applyUnblurEnhance, UNBLUR_PRESETS, UnblurPresetId } from '../../utils/photoUnblur';
import { AiPhotoCheckResult, prepareImageForAi, runAiPhotoCheck } from '../../utils/aiClient';
import { ImageCropModal } from '../ImageCropModal';
import { PDFDocument } from 'pdf-lib';
import {
  getPdfPageCount,
  isPdfPasswordError,
  renderPdfPageToDataUrl,
} from '../../utils/pdfWorker';

interface PhotoPreset {
  id: string;
  label: string;
  widthPx: number; // at 300 DPI
  heightPx: number;
  sub: string;
  aspectLabel: string;
}

const PHOTO_PRESETS: PhotoPreset[] = [
  { id: 'indian-passport', label: 'Indian Passport', widthPx: 413, heightPx: 531, sub: '3.5 × 4.5 cm', aspectLabel: '35 / 45' },
  { id: 'us-visa', label: 'US Visa / Square', widthPx: 600, heightPx: 600, sub: '2 × 2 inch', aspectLabel: '1 / 1' },
  { id: 'pan-card', label: 'PAN Card Size', widthPx: 295, heightPx: 413, sub: '2.5 × 3.5 cm', aspectLabel: '25 / 35' },
  { id: 'stamp-size', label: 'Stamp Size', widthPx: 236, heightPx: 295, sub: '2 × 2.5 cm', aspectLabel: '20 / 25' },
];

const BG_SWATCHES = [
  { id: 'orig', label: 'मूळ', hex: '' },
  { id: 'transparent', label: 'Transparent', hex: 'transparent' },
  { id: 'white', label: 'White', hex: '#ffffff' },
  { id: 'blue', label: 'Passport Blue', hex: '#2563eb' },
  { id: 'sky', label: 'Sky Blue', hex: '#87c3f5' },
  { id: 'grey', label: 'Grey', hex: '#e2e8f0' },
  { id: 'red', label: 'Red', hex: '#d72638' },
];

type PaperSizeId = '4x6' | '5x7' | 'a5' | 'a4';
type SheetOrientation = 'portrait' | 'landscape';

interface PaperSpec {
  id: PaperSizeId;
  label: string;
  shortLabel: string;
  portraitWPx: number;
  portraitHPx: number;
  portraitWPt: number;
  portraitHPt: number;
  portraitSizeText: string;
  landscapeSizeText: string;
  portraitCssSize: string;
  landscapeCssSize: string;
  defaultCount: number;
}

const PAPER_SPECS: PaperSpec[] = [
  {
    id: '4x6',
    label: '4×6 Photo',
    shortLabel: '4×6',
    portraitWPx: 1200,
    portraitHPx: 1800,
    portraitWPt: 288,
    portraitHPt: 432,
    portraitSizeText: '4×6 inch',
    landscapeSizeText: '6×4 inch',
    portraitCssSize: '4in 6in',
    landscapeCssSize: '6in 4in',
    defaultCount: 8,
  },
  {
    id: '5x7',
    label: '5×7 Photo',
    shortLabel: '5×7',
    portraitWPx: 1500,
    portraitHPx: 2100,
    portraitWPt: 360,
    portraitHPt: 504,
    portraitSizeText: '5×7 inch',
    landscapeSizeText: '7×5 inch',
    portraitCssSize: '5in 7in',
    landscapeCssSize: '7in 5in',
    defaultCount: 12,
  },
  {
    id: 'a5',
    label: 'A5 Sheet',
    shortLabel: 'A5',
    portraitWPx: 1748,
    portraitHPx: 2480,
    portraitWPt: 419.53,
    portraitHPt: 595.28,
    portraitSizeText: '148×210 mm',
    landscapeSizeText: '210×148 mm',
    portraitCssSize: 'A5 portrait',
    landscapeCssSize: 'A5 landscape',
    defaultCount: 12,
  },
  {
    id: 'a4',
    label: 'A4 Sheet',
    shortLabel: 'A4',
    portraitWPx: 2480,
    portraitHPx: 3508,
    portraitWPt: 595.28,
    portraitHPt: 841.89,
    portraitSizeText: '210×297 mm',
    landscapeSizeText: '297×210 mm',
    portraitCssSize: 'A4 portrait',
    landscapeCssSize: 'A4 landscape',
    defaultCount: 16,
  },
];

function getSheetDimensions(paperSize: PaperSizeId, orientation: SheetOrientation) {
  const spec = PAPER_SPECS.find((p) => p.id === paperSize) || PAPER_SPECS[0];
  const isLandscape = orientation === 'landscape';
  return {
    spec,
    sheetW: isLandscape ? spec.portraitHPx : spec.portraitWPx,
    sheetH: isLandscape ? spec.portraitWPx : spec.portraitHPx,
    pdfW: isLandscape ? spec.portraitHPt : spec.portraitWPt,
    pdfH: isLandscape ? spec.portraitWPt : spec.portraitHPt,
    sizeText: isLandscape ? spec.landscapeSizeText : spec.portraitSizeText,
    cssSize: isLandscape ? spec.landscapeCssSize : spec.portraitCssSize,
    orientationLabel: isLandscape ? 'आडवा (Landscape)' : 'उभा (Portrait)',
  };
}

export const PassportPhotoMakerTool: React.FC = () => {
  const [originalSrc, setOriginalSrc] = useState<string>('');
  const [croppedSrc, setCroppedSrc] = useState<string>('');
  const [bgProcessedSrc, setBgProcessedSrc] = useState<string>('');
  const [activePhotoSrc, setActivePhotoSrc] = useState<string>('');
  const segCacheRef = useRef<{ src: string; seg: AiSegmentationResult } | null>(null);

  // Crop modal state
  const [cropModalSrc, setCropModalSrc] = useState<string | null>(null);
  const [autoCropOnUpload, setAutoCropOnUpload] = useState<boolean>(true);

  // Background removal state
  const [isRemovingBg, setIsRemovingBg] = useState<boolean>(false);
  const [bgProgress, setBgProgress] = useState<string>('');
  const [bgHex, setBgHex] = useState<string>('');

  // Unblur / HD clarity state
  const [unblurPreset, setUnblurPreset] = useState<UnblurPresetId>('off');
  const [unblurAmount, setUnblurAmount] = useState<number>(0);
  const [denoiseAmount, setDenoiseAmount] = useState<number>(0);
  const [clarityAmount, setClarityAmount] = useState<number>(0);
  const [isUnblurring, setIsUnblurring] = useState<boolean>(false);
  const [compareOriginal, setCompareOriginal] = useState<boolean>(false);

  const [statusMsg, setStatusMsg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  // File / PDF upload state (JPG, JPEG, PNG, PDF)
  const [isLoadingFile, setIsLoadingFile] = useState<boolean>(false);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pdfFileName, setPdfFileName] = useState<string>('');
  const [pdfPageCount, setPdfPageCount] = useState<number>(0);
  const [pdfPageNum, setPdfPageNum] = useState<number>(1);

  // Studio UI navigation state
  type StudioTabId = 'crop' | 'bg' | 'label' | 'sheet';
  type PreviewModeId = 'both' | 'single' | 'sheet';
  const [activeTab, setActiveTab] = useState<StudioTabId>('crop');
  const [previewMode, setPreviewMode] = useState<PreviewModeId>('both');
  const [singlePreviewUrl, setSinglePreviewUrl] = useState<string>('');

  // Framing controls (aspect-ratio cover-fit prevents face squishing!)
  const [presetId, setPresetId] = useState<string>('indian-passport');
  const [zoom, setZoom] = useState<number>(1);
  const [offsetX, setOffsetX] = useState<number>(0); // -50..50
  const [offsetY, setOffsetY] = useState<number>(0); // -50..50
  const [brightness, setBrightness] = useState<number>(0);
  const [contrast, setContrast] = useState<number>(0);

  // SSC/MPSC/UPSC Name & Date strip
  const [addNameDate, setAddNameDate] = useState<boolean>(false);
  const [candidateName, setCandidateName] = useState<string>('');
  const [photoDate, setPhotoDate] = useState<string>(() => {
    const d = new Date();
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}-${mm}-${d.getFullYear()}`;
  });

  // Sheet settings
  const [paperSize, setPaperSize] = useState<PaperSizeId>('4x6');
  const [orientation, setOrientation] = useState<SheetOrientation>('landscape');
  const [photoCount, setPhotoCount] = useState<number>(8);
  const [hasBorder, setHasBorder] = useState<boolean>(true);
  const [hasCutLines, setHasCutLines] = useState<boolean>(true);
  const [gapMm, setGapMm] = useState<number>(3);
  const [singleTargetKb, setSingleTargetKb] = useState<number>(45);
  const [sheetPreviewUrl, setSheetPreviewUrl] = useState<string>('');

  // AI Quality check
  const [isCheckingAi, setIsCheckingAi] = useState<boolean>(false);
  const [aiCheck, setAiCheck] = useState<AiPhotoCheckResult | null>(null);
  const [aiError, setAiError] = useState<string>('');

  const preset = PHOTO_PRESETS.find((p) => p.id === presetId) || PHOTO_PRESETS[0];

  // Apply Unblur / HD clarity automatically whenever bgProcessedSrc or unblur sliders change
  useEffect(() => {
    const base = bgProcessedSrc || croppedSrc || originalSrc;
    if (!base) {
      setActivePhotoSrc('');
      return;
    }
    if (unblurAmount <= 0 && denoiseAmount <= 0 && clarityAmount <= 0) {
      setActivePhotoSrc(base);
      return;
    }
    let cancelled = false;
    setIsUnblurring(true);
    const timer = window.setTimeout(async () => {
      try {
        const enhanced = await applyUnblurEnhance(base, {
          amount: unblurAmount,
          denoise: denoiseAmount,
          clarity: clarityAmount,
          minWidth: 826,
        });
        if (!cancelled) setActivePhotoSrc(enhanced);
      } catch (err) {
        console.error(err);
        if (!cancelled) setActivePhotoSrc(base);
      } finally {
        if (!cancelled) setIsUnblurring(false);
      }
    }, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [bgProcessedSrc, croppedSrc, originalSrc, unblurAmount, denoiseAmount, clarityAmount]);

  const applyNewCroppedPhoto = (src: string, msg?: string) => {
    setCroppedSrc(src);
    setBgProcessedSrc(src);
    segCacheRef.current = null;
    setBgHex('');
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setCompareOriginal(false);
    setAiCheck(null);
    setErrorMsg('');
    setStatusMsg(msg || 'फोटो क्रॉप झाला! आता बॅकग्राउंड काढा किंवा Unblur (HD स्पष्ट) वापरा.');
  };

  const loadImageDataUrlIntoTool = (src: string, loadedMsg: string) => {
    setOriginalSrc(src);
    setUnblurPreset('off');
    setUnblurAmount(0);
    setDenoiseAmount(0);
    setClarityAmount(0);
    setCompareOriginal(false);
    setErrorMsg('');
    if (autoCropOnUpload) {
      setCropModalSrc(src);
    } else {
      applyNewCroppedPhoto(src, loadedMsg);
    }
  };

  const renderSelectedPdfPage = async (bytes: Uint8Array, pageNum: number, fileName: string) => {
    setIsLoadingFile(true);
    setErrorMsg('');
    setStatusMsg(`PDF (${fileName}) पृष्ठ ${pageNum} HD फोटोमध्ये रूपांतरित करत आहे...`);
    try {
      const rendered = await renderPdfPageToDataUrl(bytes, pageNum, 3.0, 'image/png', 1.0);
      setPdfPageNum(pageNum);
      loadImageDataUrlIntoTool(
        rendered.dataUrl,
        `PDF पृष्ठ ${pageNum} अचूक HD फोटोमध्ये लोड झाले! आता क्रॉप, बॅकग्राउंड Remove किंवा Unblur वापरा.`
      );
      if (autoCropOnUpload) {
        setStatusMsg(`PDF पृष्ठ ${pageNum} लोड झाले — कृपया फोटोचा भाग क्रॉप करा.`);
      }
    } catch (err) {
      console.error(err);
      const pwErr = isPdfPasswordError(err);
      if (pwErr) {
        setErrorMsg('ही PDF पासवर्डने लॉक आहे. कृपया अनलॉक केलेली PDF अपलोड करा.');
      } else {
        setErrorMsg('PDF मधील पृष्ठ फोटोमध्ये रूपांतरित करताना त्रुटी आली.');
      }
    } finally {
      setIsLoadingFile(false);
    }
  };

  const processUploadedFile = async (file: File) => {
    const lowerName = file.name.toLowerCase();
    const isPdf = file.type === 'application/pdf' || lowerName.endsWith('.pdf');
    const isImage =
      file.type.startsWith('image/') ||
      /\.(jpe?g|png|webp|bmp)$/i.test(lowerName);

    if (!isPdf && !isImage) {
      setErrorMsg('कृपया फक्त JPG, JPEG, PNG किंवा PDF फाईल निवडा.');
      return;
    }

    setErrorMsg('');

    if (isPdf) {
      setIsLoadingFile(true);
      setStatusMsg('PDF वाचत आहे व उच्च दर्जाच्या फोटोमध्ये रूपांतरित करत आहे...');
      try {
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer.slice(0));
        const count = await getPdfPageCount(bytes);
        setPdfBytes(bytes);
        setPdfFileName(file.name);
        setPdfPageCount(count);
        await renderSelectedPdfPage(bytes, 1, file.name);
      } catch (err) {
        console.error(err);
        setPdfBytes(null);
        setPdfFileName('');
        setPdfPageCount(0);
        const pwErr = isPdfPasswordError(err);
        if (pwErr) {
          setErrorMsg('ही PDF पासवर्डने लॉक आहे. कृपया आधी पासवर्ड काढलेली PDF अपलोड करा.');
        } else {
          setErrorMsg('PDF फाईल वाचता आली नाही. कृपया वैध PDF, JPG, JPEG किंवा PNG अपलोड करा.');
        }
        setIsLoadingFile(false);
      }
      return;
    }

    // Clear PDF state for regular image uploads
    setUploadedFileName(file.name);
    setPdfBytes(null);
    setPdfFileName('');
    setPdfPageCount(0);
    setPdfPageNum(1);

    const reader = new FileReader();
    reader.onload = () => {
      const src = reader.result as string;
      loadImageDataUrlIntoTool(
        src,
        'फोटो लोड झाला! आता उजवीकडील लाईव्ह प्रिव्ह्यू पाहत बदल करा.'
      );
    };
    reader.onerror = () => {
      setErrorMsg('फोटो वाचता आला नाही. कृपया दुसरी फाईल निवडा.');
    };
    reader.readAsDataURL(file);
  };

  const handleUploadedFiles = (files: File[]) => {
    const file = files[0];
    if (!file) return;
    void processUploadedFile(file);
  };

  const handleAiBgApply = async (hex: string) => {
    const baseForBg = croppedSrc || originalSrc;
    if (!baseForBg) return;
    setBgHex(hex);
    setErrorMsg('');
    if (!hex) {
      setBgProcessedSrc(baseForBg);
      setStatusMsg('मूळ बॅकग्राउंड परत आणले.');
      return;
    }

    setIsRemovingBg(true);
    setBgProgress('AI व्यक्ती ओळखून बॅकग्राउंड काढत आहे...');
    try {
      let seg: AiSegmentationResult;
      if (segCacheRef.current && segCacheRef.current.src === baseForBg) {
        seg = segCacheRef.current.seg;
      } else {
        seg = await segmentPersonAi(baseForBg, (lbl) => setBgProgress(lbl), 1100);
        segCacheRef.current = { src: baseForBg, seg };
      }

      const isTransparent = hex === 'transparent';
      const out = renderCompositeCanvas(seg, {
        bgMode: isTransparent ? 'transparent' : 'solid',
        bgColor: isTransparent ? '#ffffff' : hex,
        threshold: 0.5,
        feather: 1.8,
        decontaminate: 0.72,
      });
      setBgProcessedSrc(isTransparent ? out.toDataURL('image/png') : out.toDataURL('image/jpeg', 0.96));
      setStatusMsg(isTransparent ? 'बॅकग्राउंड काढून Transparent PNG तयार केले!' : 'AI बॅकग्राउंड यशस्वीरित्या बदलले!');
    } catch (err) {
      console.error(err);
      setErrorMsg('AI बॅकग्राउंड काढता आले नाही. कृपया इंटरनेट कनेक्शन तपासा.');
    } finally {
      setIsRemovingBg(false);
      setBgProgress('');
    }
  };

  const handleSelectUnblurPreset = (id: UnblurPresetId) => {
    const p = UNBLUR_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setUnblurPreset(id);
    setUnblurAmount(p.amount);
    setDenoiseAmount(p.denoise);
    setClarityAmount(p.clarity);
    setCompareOriginal(false);
    setStatusMsg(
      id === 'off' ? 'मूळ स्पष्टता परत आणली.' : `HD Unblur ("${p.label}") लागू होत आहे...`
    );
  };

  const handleAutoEnhance = () => {
    setBrightness(10);
    setContrast(12);
    setStatusMsg('Auto Studio Lighting लागू केले!');
  };

  /** Draws ONE passport photo with proper aspect-ratio cover-fit (NO squishing!) + optional Name/Date strip. */
  const drawSinglePassportCanvas = async (): Promise<HTMLCanvasElement> => {
    const outW = preset.widthPx;
    const outH = preset.heightPx;
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas उपलब्ध नाही.');

    const isTransparentBg = bgHex === 'transparent' && !compareOriginal;
    if (!isTransparentBg) {
      ctx.fillStyle = bgHex || '#ffffff';
      ctx.fillRect(0, 0, outW, outH);
    }

    const srcToDraw = compareOriginal ? (croppedSrc || originalSrc) : activePhotoSrc;
    if (!srcToDraw) return canvas;
    const img = await loadImage(srcToDraw);

    const stripH = addNameDate ? Math.round(outH * 0.17) : 0;
    const photoAreaH = outH - stripH;

    // Aspect-ratio cover fit math (prevents stretching/squishing faces!)
    const imgRatio = img.width / img.height;
    const boxRatio = outW / photoAreaH;
    let baseW = outW;
    let baseH = photoAreaH;
    if (imgRatio > boxRatio) {
      baseH = photoAreaH;
      baseW = baseH * imgRatio;
    } else {
      baseW = outW;
      baseH = baseW / imgRatio;
    }

    const drawW = baseW * zoom;
    const drawH = baseH * zoom;
    const maxShiftX = (drawW - outW) / 2 + outW * 0.25;
    const maxShiftY = (drawH - photoAreaH) / 2 + photoAreaH * 0.25;
    const dx = (outW - drawW) / 2 + (offsetX / 50) * maxShiftX;
    const dy = (photoAreaH - drawH) / 2 + (offsetY / 50) * maxShiftY;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, outW, photoAreaH);
    ctx.clip();
    const bVal = 100 + brightness;
    const cVal = 100 + contrast;
    ctx.filter = `brightness(${bVal}%) contrast(${cVal}%)`;
    ctx.drawImage(img, dx, dy, drawW, drawH);
    ctx.restore();

    // Name & Date strip (SSC / MPSC / UPSC / Police / NEET style)
    if (addNameDate) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, photoAreaH, outW, stripH);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1.5, Math.round(outW / 260));
      ctx.beginPath();
      ctx.moveTo(0, photoAreaH);
      ctx.lineTo(outW, photoAreaH);
      ctx.stroke();

      ctx.fillStyle = '#000000';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const nameText = (candidateName || 'CANDIDATE NAME').toUpperCase();
      const nameFont = Math.max(14, Math.round(stripH * 0.34));
      ctx.font = `bold ${nameFont}px "Noto Sans Devanagari", Arial, sans-serif`;
      ctx.fillText(nameText, outW / 2, photoAreaH + stripH * 0.34, outW - 12);

      const dateFont = Math.max(12, Math.round(stripH * 0.29));
      ctx.font = `bold ${dateFont}px Arial, sans-serif`;
      ctx.fillText(`DOP: ${photoDate || ''}`, outW / 2, photoAreaH + stripH * 0.72, outW - 12);
    }

    return canvas;
  };

  /** Generates exact 300 DPI printable sheet (4x6, 5x7, A5, or A4) in Portrait or Landscape with crisp cut marks. */
  const generatePassportSheetCanvas = async (): Promise<HTMLCanvasElement> => {
    const single = await drawSinglePassportCanvas();
    const photoW = single.width;
    const photoH = single.height;
    const gapPx = Math.round(gapMm * 11.811); // 300 DPI

    const { sheetW, sheetH } = getSheetDimensions(paperSize, orientation);
    const availW = sheetW - 90;
    const availH = sheetH - 90;

    let cols = 1;
    let rows = photoCount;

    if (paperSize === '4x6' && photoCount <= 6) {
      cols = orientation === 'landscape' ? 3 : 2;
      rows = orientation === 'landscape' ? 2 : 3;
    } else if (paperSize === '4x6' && photoCount <= 8) {
      cols = orientation === 'landscape' ? 4 : 2;
      rows = orientation === 'landscape' ? 2 : 4;
    } else {
      let bestScale = -1;
      let bestWaste = Infinity;
      for (let c = 1; c <= photoCount; c++) {
        const r = Math.ceil(photoCount / c);
        const gridW = c * photoW + (c - 1) * gapPx;
        const gridH = r * photoH + (r - 1) * gapPx;
        const scale = Math.min(1, availW / gridW, availH / gridH);
        const waste = c * r - photoCount;
        if (scale > bestScale + 0.001 || (Math.abs(scale - bestScale) <= 0.001 && waste < bestWaste)) {
          bestScale = scale;
          bestWaste = waste;
          cols = c;
          rows = r;
        }
      }
    }

    // Scale tile cleanly if selected preset + count exceeds sheet area
    const rawGridW = cols * photoW + (cols - 1) * gapPx;
    const rawGridH = rows * photoH + (rows - 1) * gapPx;
    const fitScale = Math.min(1, availW / rawGridW, availH / rawGridH);
    const tileW = Math.round(photoW * fitScale);
    const tileH = Math.round(photoH * fitScale);
    const tileGap = Math.round(gapPx * fitScale);

    const canvas = document.createElement('canvas');
    canvas.width = sheetW;
    canvas.height = sheetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sheetW, sheetH);

    const totalGridW = cols * tileW + (cols - 1) * tileGap;
    const totalGridH = rows * tileH + (rows - 1) * tileGap;
    const startX = Math.round((sheetW - totalGridW) / 2);
    const startY = Math.round((sheetH - totalGridH) / 2);

    let drawn = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (drawn >= photoCount) break;
        const x = startX + c * (tileW + tileGap);
        const y = startY + r * (tileH + tileGap);

        ctx.drawImage(single, x, y, tileW, tileH);

        if (hasBorder) {
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, tileW, tileH);
        }

        if (hasCutLines) {
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1.5;
          const m = 12;
          // Crisp corner crop marks
          ctx.beginPath();
          ctx.moveTo(x - m, y); ctx.lineTo(x - 3, y);
          ctx.moveTo(x, y - m); ctx.lineTo(x, y - 3);
          ctx.moveTo(x + tileW + 3, y); ctx.lineTo(x + tileW + m, y);
          ctx.moveTo(x + tileW, y - m); ctx.lineTo(x + tileW, y - 3);
          ctx.moveTo(x - m, y + tileH); ctx.lineTo(x - 3, y + tileH);
          ctx.moveTo(x, y + tileH + 3); ctx.lineTo(x, y + tileH + m);
          ctx.moveTo(x + tileW + 3, y + tileH); ctx.lineTo(x + tileW + m, y + tileH);
          ctx.moveTo(x + tileW, y + tileH + 3); ctx.lineTo(x + tileW, y + tileH + m);
          ctx.stroke();
        }
        drawn++;
      }
    }
    return canvas;
  };

  // Live accurate single + sheet preview directly from the exact export canvas (WYSIWYG!)
  useEffect(() => {
    if (!activePhotoSrc) {
      setSinglePreviewUrl('');
      setSheetPreviewUrl('');
      return;
    }
    let cancelled = false;
    const t = window.setTimeout(async () => {
      try {
        await document.fonts.ready;
        const [singleCanvas, sheetCanvas] = await Promise.all([
          drawSinglePassportCanvas(),
          generatePassportSheetCanvas(),
        ]);
        if (!cancelled) {
          setSinglePreviewUrl(
            bgHex === 'transparent' && !compareOriginal
              ? singleCanvas.toDataURL('image/png')
              : singleCanvas.toDataURL('image/jpeg', 0.9)
          );
          setSheetPreviewUrl(sheetCanvas.toDataURL('image/jpeg', 0.78));
        }
      } catch (e) {
        console.error(e);
      }
    }, 90);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [
    activePhotoSrc,
    presetId,
    zoom,
    offsetX,
    offsetY,
    brightness,
    contrast,
    addNameDate,
    candidateName,
    photoDate,
    paperSize,
    orientation,
    photoCount,
    hasBorder,
    hasCutLines,
    gapMm,
    bgHex,
    compareOriginal,
    croppedSrc,
  ]);

  const flattenCanvasOnWhite = (source: HTMLCanvasElement): HTMLCanvasElement => {
    const out = document.createElement('canvas');
    out.width = source.width;
    out.height = source.height;
    const ctx = out.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.drawImage(source, 0, 0);
    }
    return out;
  };

  const handleDownloadSingleKb = async () => {
    if (!activePhotoSrc) return;
    const single = await drawSinglePassportCanvas();
    if (bgHex === 'transparent') {
      downloadDataUrl(single.toDataURL('image/png'), `passport_transparent_single.png`);
      setStatusMsg('Transparent PNG सिंगल फोटो डाउनलोड झाला!');
      return;
    }
    const { dataUrl, kb } = exportCanvasToTargetKb(single, singleTargetKb, bgHex || '#ffffff');
    downloadDataUrl(dataUrl, `passport_single_${kb}kb.jpg`);
    setStatusMsg(`सिंगल पासपोर्ट फोटो (${kb} KB) डाउनलोड झाला!`);
  };

  const handleDownloadSingleFormat = async (format: 'jpg' | 'jpeg' | 'png' | 'pdf') => {
    if (!activePhotoSrc) return;
    try {
      const single = await drawSinglePassportCanvas();
      const baseName = `passport_single_${preset.id}`;

      if (format === 'png') {
        downloadDataUrl(single.toDataURL('image/png'), `${baseName}.png`);
        setStatusMsg('सिंगल पासपोर्ट फोटो (PNG) डाउनलोड झाला!');
        return;
      }

      const jpgCanvas = bgHex === 'transparent' ? flattenCanvasOnWhite(single) : single;
      const jpgDataUrl = jpgCanvas.toDataURL('image/jpeg', 0.96);

      if (format === 'jpg' || format === 'jpeg') {
        downloadDataUrl(jpgDataUrl, `${baseName}.${format}`);
        setStatusMsg(`सिंगल पासपोर्ट फोटो (${format.toUpperCase()}) डाउनलोड झाला!`);
        return;
      }

      // Exact physical dimensions at 300 DPI converted to PDF points (72 pt/in)
      const pdfW = Number(((single.width / 300) * 72).toFixed(2));
      const pdfH = Number(((single.height / 300) * 72).toFixed(2));
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([pdfW, pdfH]);
      const jpgImg = await pdfDoc.embedJpg(jpgDataUrl);
      page.drawImage(jpgImg, { x: 0, y: 0, width: pdfW, height: pdfH });
      const bytes = await pdfDoc.save();
      downloadBlob(
        new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }),
        `${baseName}.pdf`
      );
      setStatusMsg('सिंगल पासपोर्ट फोटो (PDF) डाउनलोड झाला!');
    } catch (e) {
      console.error(e);
      setErrorMsg(`सिंगल फोटो ${format.toUpperCase()} डाउनलोड करताना त्रुटी आली.`);
    }
  };

  const handleDownloadSheetFormat = async (format: 'jpg' | 'jpeg' | 'png' | 'pdf') => {
    if (!activePhotoSrc) return;
    try {
      const canvas = await generatePassportSheetCanvas();
      const baseName = `passport_${paperSize}_${orientation}_${photoCount}pcs`;

      if (format === 'png') {
        downloadDataUrl(canvas.toDataURL('image/png'), `${baseName}.png`);
        setStatusMsg('पासपोर्ट शीट (PNG) डाउनलोड झाली!');
        return;
      }

      if (format === 'jpg' || format === 'jpeg') {
        downloadDataUrl(canvas.toDataURL('image/jpeg', 0.96), `${baseName}.${format}`);
        setStatusMsg(`पासपोर्ट शीट (${format.toUpperCase()}) डाउनलोड झाली!`);
        return;
      }

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pdfDoc = await PDFDocument.create();
      const { pdfW, pdfH } = getSheetDimensions(paperSize, orientation);
      const page = pdfDoc.addPage([pdfW, pdfH]);
      const jpgImg = await pdfDoc.embedJpg(imgData);
      page.drawImage(jpgImg, { x: 0, y: 0, width: pdfW, height: pdfH });
      const bytes = await pdfDoc.save();
      downloadBlob(
        new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }),
        `${baseName}.pdf`
      );
      setStatusMsg('पासपोर्ट शीट (PDF) डाउनलोड झाली!');
    } catch (e) {
      console.error(e);
      setErrorMsg(`शीट ${format.toUpperCase()} तयार करताना त्रुटी आली.`);
    }
  };

  /** Clean sheet-only printing via hidden iframe (never prints the website UI!). */
  const handlePrintSheetOnly = async () => {
    if (!activePhotoSrc) return;
    const canvas = await generatePassportSheetCanvas();
    const imgUrl = canvas.toDataURL('image/jpeg', 0.96);
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) return;
    const { cssSize } = getSheetDimensions(paperSize, orientation);
    const sizeCss = cssSize;
    doc.open();
    doc.write(`
      <!doctype html>
      <html>
        <head>
          <title>Passport Photo Print</title>
          <style>
            @page { size: ${sizeCss}; margin: 0; }
            html, body { margin: 0; padding: 0; background: #fff; display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; }
            img { width: 100%; height: 100%; object-fit: contain; display: block; }
          </style>
        </head>
        <body>
          <img src="${imgUrl}" onload="setTimeout(function(){ window.focus(); window.print(); }, 150);" />
        </body>
      </html>
    `);
    doc.close();
    window.setTimeout(() => {
      iframe.remove();
    }, 60000);
  };

  const handleGeminiCheck = async () => {
    if (!activePhotoSrc) return;
    setIsCheckingAi(true);
    setAiError('');
    setAiCheck(null);
    try {
      const single = await drawSinglePassportCanvas();
      const prepared = await prepareImageForAi(single.toDataURL('image/jpeg', 0.92), 900, 0.88);
      const res = await runAiPhotoCheck(
        prepared.dataUrl,
        prepared.mimeType,
        presetId === 'pan-card' ? 'pan' : addNameDate ? 'exam' : 'passport'
      );
      setAiCheck(res);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI फोटो तपासणी अयशस्वी.');
    } finally {
      setIsCheckingAi(false);
    }
  };

  const handleResetAdjustments = () => {
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setBrightness(0);
    setContrast(0);
    setUnblurPreset('off');
    setUnblurAmount(0);
    setDenoiseAmount(0);
    setClarityAmount(0);
    setCompareOriginal(false);
    setAddNameDate(false);
    setBgHex('');
    setBgProcessedSrc(croppedSrc || originalSrc);
    setStatusMsg('सर्व एडिटिंग बदल रीसेट केले आहेत.');
  };

  const activeBgMeta = BG_SWATCHES.find((sw) => sw.hex === bgHex) || BG_SWATCHES[0];
  const sheetDims = getSheetDimensions(paperSize, orientation);
  const activeChanges: string[] = [
    `${preset.label} (${preset.sub})`,
    bgHex ? `BG: ${activeBgMeta.label}` : 'BG: मूळ',
    ...(unblurAmount > 0 || denoiseAmount > 0 || clarityAmount > 0
      ? [`HD Unblur: ${unblurAmount}%`]
      : []),
    ...(zoom !== 1 ? [`Zoom: ${Math.round(zoom * 100)}%`] : []),
    ...(brightness !== 0 ? [`Brightness: ${brightness > 0 ? '+' : ''}${brightness}`] : []),
    ...(contrast !== 0 ? [`Contrast: ${contrast > 0 ? '+' : ''}${contrast}`] : []),
    ...(addNameDate ? ['नाव व DOP चालू'] : []),
    `${sheetDims.spec.shortLabel} ${orientation === 'landscape' ? 'आडवा' : 'उभा'} · ${photoCount} फोटो`,
  ];
  const hasAnyEdits =
    zoom !== 1 ||
    offsetX !== 0 ||
    offsetY !== 0 ||
    brightness !== 0 ||
    contrast !== 0 ||
    unblurAmount > 0 ||
    denoiseAmount > 0 ||
    clarityAmount > 0 ||
    addNameDate ||
    Boolean(bgHex);

  const STUDIO_TABS: Array<{
    id: StudioTabId;
    label: string;
    hint: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'crop',
      label: 'साईझ व क्रॉप',
      hint: preset.sub,
      icon: <Crop className="w-3.5 h-3.5" />,
    },
    {
      id: 'bg',
      label: 'बॅकग्राउंड व रंग',
      hint: bgHex ? activeBgMeta.label : unblurAmount > 0 ? `HD ${unblurAmount}%` : 'मूळ',
      icon: <Palette className="w-3.5 h-3.5" />,
    },
    {
      id: 'label',
      label: 'नाव व बॉर्डर',
      hint: addNameDate ? 'DOP ON' : hasBorder ? 'बॉर्डर' : 'साधा',
      icon: <Type className="w-3.5 h-3.5" />,
    },
    {
      id: 'sheet',
      label: 'प्रिंट शीट',
      hint: `${sheetDims.spec.shortLabel} · ${photoCount}`,
      icon: <Settings2 className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
      {/* Compact Studio Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-slate-200">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-slate-900 text-amber-300 flex items-center justify-center shrink-0">
            <Camera className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
              AI पासपोर्ट फोटो स्टुडिओ (300 DPI)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 truncate">
              चेहरा न ताणता क्रॉप, AI बॅकग्राउंड, HD Unblur व 4×6 / A4 प्रिंट — सर्व बदल लगेच समोर दिसतात.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={!activePhotoSrc || isCheckingAi}
            onClick={handleGeminiCheck}
            className="px-3 min-h-[38px] bg-slate-100 hover:bg-slate-200 disabled:opacity-45 text-slate-800 font-bold text-xs rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            {isCheckingAi ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
            )}
            AI तपासणी
          </button>
          <button
            type="button"
            disabled={!activePhotoSrc}
            onClick={() => handleDownloadSheetFormat('jpg')}
            className="px-3 min-h-[38px] bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-bold text-xs rounded-lg inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            JPG
          </button>
          <button
            type="button"
            disabled={!activePhotoSrc}
            onClick={() => handleDownloadSheetFormat('png')}
            className="px-3 min-h-[38px] bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white font-bold text-xs rounded-lg inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            PNG
          </button>
          <button
            type="button"
            disabled={!activePhotoSrc}
            onClick={() => handleDownloadSheetFormat('pdf')}
            className="px-3 min-h-[38px] bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-bold text-xs rounded-lg inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            PDF
          </button>
          <button
            type="button"
            disabled={!activePhotoSrc}
            onClick={handlePrintSheetOnly}
            className="px-3.5 min-h-[38px] bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold text-xs rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            फक्त शीट प्रिंट
          </button>
        </div>
      </div>

      {/* Uniform Smart Upload Zone (Hero when empty, Compact bar when loaded) */}

      {/* Multi-page PDF selector when PDF is uploaded */}
      {pdfBytes && pdfPageCount > 1 && (
        <div className="px-3.5 py-2.5 bg-indigo-50 border border-indigo-200 rounded-xl flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-950 min-w-0">
            <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
            <span className="truncate">{pdfFileName}</span>
            <span className="text-indigo-700 font-normal">· पृष्ठ {pdfPageNum}/{pdfPageCount}</span>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {Array.from({ length: Math.min(pdfPageCount, 12) }, (_, idx) => idx + 1).map((p) => (
              <button
                key={p}
                type="button"
                disabled={isLoadingFile}
                onClick={() => void renderSelectedPdfPage(pdfBytes, p, pdfFileName)}
                className={`min-w-[30px] h-7 px-2 rounded-md text-xs font-bold border transition-colors cursor-pointer ${
                  pdfPageNum === p
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-indigo-900 border-indigo-200 hover:bg-indigo-100'
                }`}
              >
                {p}
              </button>
            ))}
            {pdfPageCount > 12 && (
              <div className="flex items-center gap-1 ml-1">
                <button
                  type="button"
                  disabled={isLoadingFile || pdfPageNum <= 1}
                  onClick={() => void renderSelectedPdfPage(pdfBytes, pdfPageNum - 1, pdfFileName)}
                  className="px-2 h-7 bg-white border border-indigo-200 rounded-md text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  ◀
                </button>
                <button
                  type="button"
                  disabled={isLoadingFile || pdfPageNum >= pdfPageCount}
                  onClick={() => void renderSelectedPdfPage(pdfBytes, pdfPageNum + 1, pdfFileName)}
                  className="px-2 h-7 bg-white border border-indigo-200 rounded-md text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  ▶
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Status / Error Feedback */}
      {errorMsg && (
        <div className="px-3.5 py-2.5 bg-red-50 border border-red-200 rounded-xl text-xs font-medium text-red-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {statusMsg && !errorMsg && (
        <div className="px-3.5 py-2 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Smart Sticky Side-by-Side Live Studio (Zero Long Scrolling!) */}
      <div className="studio-editor-grid grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT: Compact Tabbed Control Panel */}
        <div className="studio-control-panel studio-control-panel--flush lg:col-span-5 xl:col-span-4 rounded-2xl border border-slate-200 bg-slate-50/70 overflow-hidden">
          {/* 4-Tab Segmented Navigation */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 border-b border-slate-200 bg-white">
            {STUDIO_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 text-left transition-colors border-b-2 cursor-pointer min-h-[46px] ${
                    isActive
                      ? 'bg-slate-900 text-white border-amber-400'
                      : 'bg-white text-slate-700 border-transparent hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={isActive ? 'text-amber-300 shrink-0' : 'text-slate-500 shrink-0'}>
                      {tab.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-bold truncate leading-tight">
                        {tab.label}
                      </div>
                      <div
                        className={`text-[10px] truncate leading-tight mt-0.5 ${
                          isActive ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {tab.hint}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Tab Body (compact & immediately visible beside the sticky preview) */}
          <div className="p-4 space-y-4">
            {/* TAB 1: Size, Crop & Framing */}
            {activeTab === 'crop' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">फोटो साईज निवडा</span>
                  {originalSrc && (
                    <button
                      type="button"
                      onClick={() => setCropModalSrc(originalSrc)}
                      className="px-3 min-h-[34px] rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Crop className="w-3.5 h-3.5" />
                      <span>पुन्हा क्रॉप करा</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {PHOTO_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPresetId(p.id)}
                      className={`px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        presetId === p.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-800 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <div className="text-xs font-bold leading-tight">{p.label}</div>
                      <div
                        className={`text-[10.5px] mt-0.5 ${
                          presetId === p.id ? 'text-amber-300' : 'text-slate-500'
                        }`}
                      >
                        {p.sub}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="pt-3 border-t border-slate-200 space-y-3 text-xs font-semibold text-slate-700">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-bold text-slate-900">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
                      चेहरा पोझिशन अ‍ॅडजस्ट
                    </span>
                    {(zoom !== 1 || offsetX !== 0 || offsetY !== 0) && (
                      <button
                        type="button"
                        onClick={() => {
                          setZoom(1);
                          setOffsetX(0);
                          setOffsetY(0);
                        }}
                        className="text-[11px] font-bold text-indigo-700 hover:underline cursor-pointer"
                      >
                        मध्यभागी आणा
                      </button>
                    )}
                  </div>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="flex items-center gap-1">
                        <ZoomIn className="w-3.5 h-3.5" /> Zoom
                      </span>
                      <span className="font-mono font-bold text-slate-900">
                        {Math.round(zoom * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={80}
                      max={240}
                      value={Math.round(zoom * 100)}
                      onChange={(e) => setZoom(Number(e.target.value) / 100)}
                      className="w-full accent-slate-900"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span>डावी-उजवी (X)</span>
                        <span className="font-mono">{offsetX}</span>
                      </div>
                      <input
                        type="range"
                        min={-50}
                        max={50}
                        value={offsetX}
                        onChange={(e) => setOffsetX(Number(e.target.value))}
                        className="w-full accent-slate-900"
                      />
                    </label>
                    <label className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span>वर-खाली (Y)</span>
                        <span className="font-mono">{offsetY}</span>
                      </div>
                      <input
                        type="range"
                        min={-50}
                        max={50}
                        value={offsetY}
                        onChange={(e) => setOffsetY(Number(e.target.value))}
                        className="w-full accent-slate-900"
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: AI Background, Lighting & HD Unblur */}
            {activeTab === 'bg' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                    बॅकग्राउंड बदला
                  </span>
                  <button
                    type="button"
                    disabled={!originalSrc || isRemovingBg}
                    onClick={() =>
                      handleAiBgApply(bgHex && bgHex !== 'transparent' ? bgHex : 'transparent')
                    }
                    className="px-2.5 min-h-[32px] rounded-lg bg-purple-600 hover:bg-purple-700 disabled:opacity-45 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Eraser className="w-3 h-3" />
                    <span>BG काढा</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {BG_SWATCHES.map((sw) => (
                    <button
                      key={sw.id}
                      type="button"
                      disabled={!originalSrc || isRemovingBg}
                      onClick={() => handleAiBgApply(sw.hex)}
                      className={`px-2.5 min-h-[36px] rounded-lg border text-[11px] font-semibold flex items-center gap-2 bg-white disabled:opacity-50 cursor-pointer transition-colors ${
                        bgHex === sw.hex
                          ? 'ring-2 ring-slate-900 border-slate-900 font-bold'
                          : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-slate-300 shrink-0"
                        style={{
                          background:
                            sw.hex === 'transparent'
                              ? 'repeating-conic-gradient(#cbd5e1 0% 25%, #ffffff 0% 50%) 50% / 8px 8px'
                              : sw.hex || 'linear-gradient(135deg,#cbd5e1,#64748b)',
                        }}
                      />
                      <span className="truncate">{sw.label}</span>
                    </button>
                  ))}
                </div>

                {isRemovingBg && (
                  <p className="text-[11px] text-purple-700 font-semibold flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    {bgProgress || 'बॅकग्राउंड प्रोसेस होत आहे...'}
                  </p>
                )}

                {/* Brightness & Contrast */}
                <div className="pt-3 border-t border-slate-200 space-y-2.5 text-[11px] font-semibold text-slate-700">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">प्रकाश व रंग (Lighting)</span>
                    <button
                      type="button"
                      onClick={handleAutoEnhance}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-100 text-amber-950 hover:bg-amber-200 cursor-pointer transition-colors"
                    >
                      Auto Lighting
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1">
                      <div className="flex justify-between">
                        <span>Brightness</span>
                        <span className="font-mono font-bold text-slate-900">
                          {brightness > 0 ? `+${brightness}` : brightness}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-30}
                        max={35}
                        value={brightness}
                        onChange={(e) => setBrightness(Number(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </label>
                    <label className="space-y-1">
                      <div className="flex justify-between">
                        <span>Contrast</span>
                        <span className="font-mono font-bold text-slate-900">
                          {contrast > 0 ? `+${contrast}` : contrast}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-30}
                        max={35}
                        value={contrast}
                        onChange={(e) => setContrast(Number(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </label>
                  </div>
                </div>

                {/* Unblur / HD Face Clarity */}
                <div className="pt-3 border-t border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Focus className="w-3.5 h-3.5 text-sky-600" />
                      HD स्पष्ट करा (Unblur)
                    </span>
                    {(unblurAmount > 0 || denoiseAmount > 0 || clarityAmount > 0) && (
                      <button
                        type="button"
                        onClick={() => setCompareOriginal((v) => !v)}
                        className={`text-[10.5px] font-bold px-2 py-1 rounded-md border inline-flex items-center gap-1 cursor-pointer ${
                          compareOriginal
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-sky-800 border-sky-300'
                        }`}
                      >
                        <Eye className="w-3 h-3" />
                        {compareOriginal ? 'HD पहा' : 'मूळ पहा'}
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {UNBLUR_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        disabled={!originalSrc}
                        onClick={() => handleSelectUnblurPreset(p.id)}
                        className={`p-2 rounded-lg border text-left transition-colors disabled:opacity-50 cursor-pointer ${
                          unblurPreset === p.id
                            ? 'bg-sky-700 text-white border-sky-700'
                            : 'bg-white text-slate-800 border-slate-200 hover:border-sky-400'
                        }`}
                      >
                        <div className="text-[11px] font-bold leading-tight">{p.label}</div>
                        <div
                          className={`text-[10px] ${
                            unblurPreset === p.id ? 'text-sky-100' : 'text-slate-500'
                          }`}
                        >
                          {p.sub}
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1.5 text-[11px] font-semibold text-slate-700">
                    <label className="block">
                      <div className="flex justify-between">
                        <span>Sharpen</span>
                        <span className="font-mono">{unblurAmount}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={unblurAmount}
                        onChange={(e) => {
                          setUnblurPreset('medium');
                          setUnblurAmount(Number(e.target.value));
                        }}
                        className="w-full accent-sky-600"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label>
                        <div className="flex justify-between">
                          <span>Denoise</span>
                          <span className="font-mono">{denoiseAmount}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={denoiseAmount}
                          onChange={(e) => setDenoiseAmount(Number(e.target.value))}
                          className="w-full accent-sky-600"
                        />
                      </label>
                      <label>
                        <div className="flex justify-between">
                          <span>Clarity</span>
                          <span className="font-mono">{clarityAmount}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={clarityAmount}
                          onChange={(e) => setClarityAmount(Number(e.target.value))}
                          className="w-full accent-sky-600"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: Name/Date Strip & Print Borders */}
            {activeTab === 'label' && (
              <div className="space-y-4">
                <div className="space-y-2.5">
                  <label className="flex items-center gap-2.5 text-xs font-bold text-slate-900 cursor-pointer min-h-[38px] px-3 rounded-xl border border-slate-200 bg-white">
                    <input
                      type="checkbox"
                      checked={addNameDate}
                      onChange={(e) => setAddNameDate(e.target.checked)}
                      className="w-4 h-4 rounded accent-indigo-600"
                    />
                    <span>नाव आणि तारीख पट्टी (SSC / UPSC / MPSC)</span>
                  </label>

                  {addNameDate && (
                    <div className="space-y-2 pt-1">
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 block">
                          उमेदवाराचे नाव
                        </label>
                        <input
                          type="text"
                          placeholder="उदा. RAHUL PATIL"
                          value={candidateName}
                          onChange={(e) => setCandidateName(e.target.value)}
                          className="w-full px-3 min-h-[40px] text-xs font-semibold border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 block">
                          फोटो काढल्याची तारीख (DOP)
                        </label>
                        <input
                          type="text"
                          placeholder="DD-MM-YYYY"
                          value={photoDate}
                          onChange={(e) => setPhotoDate(e.target.value)}
                          className="w-full px-3 min-h-[40px] text-xs font-mono font-semibold border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-200 space-y-2">
                  <div className="text-xs font-bold text-slate-900">प्रिंट बॉर्डर व कापण्याचे मार्क्स</div>
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer min-h-[38px] px-3 rounded-xl border border-slate-200 bg-white">
                    <input
                      type="checkbox"
                      checked={hasBorder}
                      onChange={(e) => setHasBorder(e.target.checked)}
                      className="w-4 h-4 rounded accent-slate-900"
                    />
                    <span>प्रत्येक फोटोभोवती काळी पातळ बॉर्डर</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer min-h-[38px] px-3 rounded-xl border border-slate-200 bg-white">
                    <input
                      type="checkbox"
                      checked={hasCutLines}
                      onChange={(e) => setHasCutLines(e.target.checked)}
                      className="w-4 h-4 rounded accent-slate-900"
                    />
                    <span>कापण्यासाठी कोपरा मार्क्स (Crop Marks)</span>
                  </label>
                </div>
              </div>
            )}

            {/* TAB 4: Print Sheet & Single Photo Export */}
            {activeTab === 'sheet' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                    <span>पेपर साईज</span>
                    <span className="font-mono text-[11px] font-medium text-slate-500">
                      {sheetDims.sizeText}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PAPER_SPECS.map((spec) => (
                      <button
                        key={spec.id}
                        type="button"
                        onClick={() => {
                          setPaperSize(spec.id);
                          if (spec.id === '4x6' && photoCount > 12) setPhotoCount(8);
                          if (spec.id === 'a4' && photoCount < 12) setPhotoCount(16);
                        }}
                        className={`py-2 px-2.5 text-xs font-bold rounded-xl border transition-colors cursor-pointer ${
                          paperSize === spec.id
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                        }`}
                      >
                        <div>{spec.label}</div>
                        <div
                          className={`text-[10px] font-normal ${
                            paperSize === spec.id ? 'text-amber-300' : 'text-slate-500'
                          }`}
                        >
                          {orientation === 'landscape'
                            ? spec.landscapeSizeText
                            : spec.portraitSizeText}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setOrientation('portrait')}
                    className={`min-h-[38px] px-2 text-xs font-bold rounded-lg border flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      orientation === 'portrait'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-400'
                    }`}
                  >
                    <RectangleVertical className="w-4 h-4 shrink-0" />
                    <span>उभा</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrientation('landscape')}
                    className={`min-h-[38px] px-2 text-xs font-bold rounded-lg border flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      orientation === 'landscape'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-400'
                    }`}
                  >
                    <RectangleHorizontal className="w-4 h-4 shrink-0" />
                    <span>आडवा</span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-900">एकूण फोटो संख्या</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[6, 8, 12, 16, 24, 32].map((count) => (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setPhotoCount(count)}
                        className={`min-h-[34px] text-xs font-bold rounded-lg border cursor-pointer transition-colors ${
                          photoCount === count
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-400'
                        }`}
                      >
                        {count} फोटो
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block text-[11px] font-semibold text-slate-700 space-y-1">
                  <div className="flex justify-between">
                    <span>फोटोंमधील अंतर (Gap)</span>
                    <span className="font-mono font-bold text-slate-900">{gapMm} mm</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={8}
                    value={gapMm}
                    onChange={(e) => setGapMm(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </label>

                {activePhotoSrc && (
                  <div className="pt-3 border-t border-slate-200 space-y-2.5">
                    <div className="flex justify-between text-xs font-bold text-emerald-950">
                      <span>सिंगल फोटो (ऑनलाइन फॉर्म)</span>
                      <span className="font-mono">≤ {singleTargetKb} KB</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={100}
                      step={5}
                      value={singleTargetKb}
                      onChange={(e) => setSingleTargetKb(Number(e.target.value))}
                      className="w-full accent-emerald-600"
                    />
                    <button
                      type="button"
                      onClick={handleDownloadSingleKb}
                      className="w-full min-h-[38px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      सिंगल फोटो ≤ {singleTargetKb} KB डाउनलोड
                    </button>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(['jpg', 'jpeg', 'png', 'pdf'] as const).map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => handleDownloadSingleFormat(fmt)}
                          className="min-h-[34px] bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-[11px] font-bold rounded-lg uppercase cursor-pointer"
                        >
                          {fmt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Sticky Always-Visible Live Studio Preview */}
        <div className="studio-preview-stage lg:col-span-7 xl:col-span-8 space-y-3">

          {/* Active Changes Live Strip */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11.5px] font-medium text-slate-700 leading-relaxed min-w-0">
              {activeChanges.join(' · ')}
            </div>
            {hasAnyEdits && (
              <button
                type="button"
                onClick={handleResetAdjustments}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 hover:text-rose-800 shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>बदल रीसेट करा</span>
              </button>
            )}
          </div>

          {/* Preview Canvas Card */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
            {/* Inline Preview Mode Switcher */}
            <div className="px-4 py-2.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
              {originalSrc && (
                <SmartUploadZone
                  variant="replace"
                  accent="amber"
                  title="पासपोर्टसाठी फोटो किंवा PDF निवडा"
                  buttonLabel="फोटो बदला"
                  fileSummary={pdfFileName ? `${pdfFileName} (पृष्ठ ${pdfPageNum}/${pdfPageCount})` : uploadedFileName || 'पासपोर्ट फोटो लोड झाला आहे'}
                  accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                  loading={isLoadingFile}
                  onFiles={handleUploadedFiles}
                />
              )}
              <div className="text-xs font-semibold text-slate-300 truncate">
                {isUnblurring
                  ? 'HD स्पष्टता लागू होत आहे...'
                  : compareOriginal
                  ? 'मूळ फोटो तुलना मोड सुरू'
                  : `लाईव्ह प्रिव्ह्यू — 300 DPI · ${sheetDims.spec.label} (${sheetDims.sizeText})`}
              </div>
              </div>
              <div className="inline-flex rounded-lg bg-slate-800 p-0.5 text-[11px] font-bold">
                {(
                  [
                    { id: 'both', label: 'दोन्ही एकत्र' },
                    { id: 'single', label: 'सिंगल फोटो' },
                    { id: 'sheet', label: 'प्रिंट शीट' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setPreviewMode(mode.id)}
                    className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                      previewMode === mode.id
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={`min-h-[300px] lg:min-h-[400px] flex items-center justify-center ${activePhotoSrc ? 'p-3 sm:p-4' : 'p-0'}`}>
              {!activePhotoSrc ? (
                <SmartUploadZone
                  variant="stage"
                  accent="amber"
                  icon={<Camera className="w-7 h-7" />}
                  title="पासपोर्ट फोटो किंवा PDF येथे अपलोड करा"
                  subtitle="चेहरा आपोआप योग्य प्रमाणात बसतो — PDF अपलोड केल्यास उच्च दर्जाच्या फोटोमध्ये रूपांतरित होते. प्रत्येक बदल येथे लगेच लाईव्ह दिसेल."
                  formats="JPG · JPEG · PNG · PDF"
                  buttonLabel="फोटो निवडा / अपलोड करा"
                  accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                  loading={isLoadingFile}
                  loadingText="फाईल उच्च दर्जात लोड होत आहे..."
                  onFiles={handleUploadedFiles}
                  className="rounded-none"
                  trailing={
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={autoCropOnUpload}
                        onChange={(e) => setAutoCropOnUpload(e.target.checked)}
                        className="w-4 h-4 rounded accent-amber-600"
                      />
                      <span>अपलोडवर ऑटो क्रॉप उघडा</span>
                    </label>
                  }
                />
              ) : previewMode === 'single' ? (
                <div className="flex flex-col items-center gap-3">
                  <div
                    className="rounded-lg shadow-2xl border border-slate-600 overflow-hidden"
                    style={
                      bgHex === 'transparent' && !compareOriginal
                        ? {
                            background:
                              'repeating-conic-gradient(#cbd5e1 0% 25%, #ffffff 0% 50%) 50% / 14px 14px',
                          }
                        : { backgroundColor: '#ffffff' }
                    }
                  >
                    {singlePreviewUrl && (
                      <img
                        src={singlePreviewUrl}
                        alt="Single Passport Photo Preview"
                        className="max-h-[420px] w-auto object-contain block"
                      />
                    )}
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">
                    {preset.label} · {preset.sub} · {preset.widthPx}×{preset.heightPx} px (300 DPI)
                  </span>
                </div>
              ) : previewMode === 'sheet' ? (
                <div className="flex flex-col items-center gap-3 w-full">
                  {sheetPreviewUrl && (
                    <img
                      src={sheetPreviewUrl}
                      alt="Passport Sheet Preview"
                      className="max-w-full max-h-[460px] rounded shadow-2xl border border-slate-600 bg-white"
                    />
                  )}
                  <span className="text-[11px] font-mono text-slate-400">
                    {sheetDims.spec.label} ({sheetDims.sizeText}) · {sheetDims.orientationLabel} · {photoCount} फोटो
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center w-full">
                  <div className="sm:col-span-4 flex flex-col items-center gap-2">
                    <div
                      className="rounded-lg shadow-xl border border-slate-600 overflow-hidden"
                      style={
                        bgHex === 'transparent' && !compareOriginal
                          ? {
                              background:
                                'repeating-conic-gradient(#cbd5e1 0% 25%, #ffffff 0% 50%) 50% / 12px 12px',
                            }
                          : { backgroundColor: '#ffffff' }
                      }
                    >
                      {singlePreviewUrl && (
                        <img
                          src={singlePreviewUrl}
                          alt="Single Passport Close-up"
                          className="max-h-[260px] w-auto object-contain block"
                        />
                      )}
                    </div>
                    <span className="text-[10.5px] font-mono text-slate-400">
                      सिंगल · {preset.sub}
                    </span>
                  </div>

                  <div className="sm:col-span-8 flex flex-col items-center gap-2">
                    {sheetPreviewUrl && (
                      <img
                        src={sheetPreviewUrl}
                        alt="Passport Sheet Preview"
                        className="max-w-full max-h-[360px] rounded shadow-xl border border-slate-600 bg-white"
                      />
                    )}
                    <span className="text-[10.5px] font-mono text-slate-400">
                      प्रिंट शीट · {sheetDims.spec.shortLabel} {orientation === 'landscape' ? 'आडवा' : 'उभा'} · {photoCount} फोटो
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {aiError && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{aiError}</span>
            </div>
          )}

          {aiCheck && (
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" /> AI पासपोर्ट तपासणी अहवाल
                </span>
                <span className="text-xs font-extrabold font-mono text-indigo-800">
                  {aiCheck.score}/100
                </span>
              </div>
              <p className="text-xs text-slate-700">{aiCheck.summary}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {aiCheck.checks.map((c, idx) => (
                  <div
                    key={idx}
                    className={`p-2 rounded-lg border text-[11px] ${
                      c.ok ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'
                    }`}
                  >
                    <strong>
                      {c.ok ? '✓' : '✕'} {c.label}:
                    </strong>{' '}
                    {c.note}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Passport Photo Cropper Modal */}
      <ImageCropModal
        isOpen={cropModalSrc !== null}
        imageSrc={cropModalSrc || ''}
        mode="photo"
        title="पासपोर्ट फोटो क्रॉप करा (3.5 × 4.5 cm)"
        onConfirm={(croppedUrl) => applyNewCroppedPhoto(croppedUrl)}
        onSkip={(origUrl) => applyNewCroppedPhoto(origUrl, 'क्रॉपशिवाय मूळ फोटो वापरला आहे.')}
        onClose={() => setCropModalSrc(null)}
      />
    </div>
  );
};
