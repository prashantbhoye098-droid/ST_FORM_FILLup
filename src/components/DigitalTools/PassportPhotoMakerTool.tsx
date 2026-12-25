import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Upload,
  Download,
  Printer,
  Settings2,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Move,
  ZoomIn,
  ShieldCheck,
  Crop,
  Focus,
  Eye,
  Eraser,
  RectangleVertical,
  RectangleHorizontal,
  FileText
} from 'lucide-react';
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
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pdfFileName, setPdfFileName] = useState<string>('');
  const [pdfPageCount, setPdfPageCount] = useState<number>(0);
  const [pdfPageNum, setPdfPageNum] = useState<number>(1);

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
    setPdfBytes(null);
    setPdfFileName('');
    setPdfPageCount(0);
    setPdfPageNum(1);

    const reader = new FileReader();
    reader.onload = () => {
      const src = reader.result as string;
      loadImageDataUrlIntoTool(
        src,
        'फोटो लोड झाला! आता क्रॉप, बॅकग्राउंड Remove किंवा Unblur वापरा.'
      );
    };
    reader.onerror = () => {
      setErrorMsg('फोटो वाचता आला नाही. कृपया दुसरी फाईल निवडा.');
    };
    reader.readAsDataURL(file);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    void processUploadedFile(file);
  };

  const handleDropFile = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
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

  // Live accurate sheet preview directly from the exact export canvas (WYSIWYG!)
  useEffect(() => {
    if (!activePhotoSrc) {
      setSheetPreviewUrl('');
      return;
    }
    let cancelled = false;
    const t = window.setTimeout(async () => {
      try {
        await document.fonts.ready;
        const canvas = await generatePassportSheetCanvas();
        if (!cancelled) {
          setSheetPreviewUrl(canvas.toDataURL('image/jpeg', 0.72));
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

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="p-2 bg-amber-100 text-amber-700 rounded-lg">
              <Camera className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              AI पासपोर्ट फोटो मेकर Pro (Studio 300 DPI)
            </h2>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-800 border border-purple-200 inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Auto BG + Name/Date
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            चेहरा न ताणता (Exact Ratio Cover-Fit) पासपोर्ट, PAN, US Visa व SSC/UPSC (Name+Date) फोटो तयार करा. 1-Click AI बॅकग्राउंड व शुद्ध शीट प्रिंट.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={!activePhotoSrc || isCheckingAi}
            onClick={handleGeminiCheck}
            className="px-2.5 py-2 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg flex items-center gap-1.5"
          >
            {isCheckingAi ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
            AI तपासणी
          </button>
          <button
            type="button"
            disabled={!activePhotoSrc}
            onClick={() => handleDownloadSheetFormat('jpg')}
            className="px-2.5 py-2 bg-slate-900 hover:bg-black disabled:bg-slate-300 text-white font-bold text-xs rounded-lg flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            JPG
          </button>
          <button
            type="button"
            disabled={!activePhotoSrc}
            onClick={() => handleDownloadSheetFormat('jpeg')}
            className="px-2.5 py-2 bg-slate-700 hover:bg-slate-800 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            JPEG
          </button>
          <button
            type="button"
            disabled={!activePhotoSrc}
            onClick={() => handleDownloadSheetFormat('png')}
            className="px-2.5 py-2 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            PNG
          </button>
          <button
            type="button"
            disabled={!activePhotoSrc}
            onClick={() => handleDownloadSheetFormat('pdf')}
            className="px-2.5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            PDF
          </button>
          <button
            type="button"
            disabled={!activePhotoSrc}
            onClick={handlePrintSheetOnly}
            className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            फक्त शीट प्रिंट
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {statusMsg && !errorMsg && (
        <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left Controls */}
        <div className="xl:col-span-4 space-y-4">
          {/* 1. Upload + Crop + AI Background Remove */}
          <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="font-bold text-xs text-slate-800 block">
                १. फोटो अपलोड, क्रॉप व बॅकग्राउंड काढा
              </label>
              <label className="flex items-center gap-1 text-[10px] text-slate-600 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoCropOnUpload}
                  onChange={(e) => setAutoCropOnUpload(e.target.checked)}
                  className="rounded accent-amber-600"
                />
                ऑटो क्रॉप
              </label>
            </div>
            <label
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(false);
              }}
              onDrop={handleDropFile}
              className={`flex flex-col items-center justify-center p-3.5 border-2 border-dashed rounded-lg cursor-pointer text-center transition-colors ${
                isDragging
                  ? 'border-amber-600 bg-amber-50 scale-[1.01]'
                  : 'border-amber-300 hover:border-amber-500 bg-white'
              }`}
            >
              {isLoadingFile ? (
                <RefreshCw className="w-6 h-6 text-amber-600 mb-1 animate-spin" />
              ) : (
                <Upload className="w-6 h-6 text-amber-600 mb-1" />
              )}
              <span className="text-xs font-bold text-slate-900">
                {isLoadingFile
                  ? 'फाईल लोड होत आहे...'
                  : originalSrc
                  ? 'दुसरा फोटो / PDF निवडा'
                  : 'पासपोर्टसाठी फोटो किंवा PDF निवडा'}
              </span>
              <span className="text-[10px] text-slate-600 font-semibold mt-0.5">
                JPG, JPEG, PNG, PDF सपोर्ट (ड्रॅग-अँड-ड्रॉप करा)
              </span>
              <span className="text-[9px] text-indigo-700 mt-0.5">
                PDF अपलोड केल्यास आपोआप उच्च दर्जाच्या फोटोमध्ये रूपांतरित होईल!
              </span>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>

            {pdfBytes && pdfPageCount > 0 && (
              <div className="p-2 bg-indigo-50 border border-indigo-200 rounded-lg space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-indigo-900">
                  <span className="flex items-center gap-1 truncate">
                    <FileText className="w-3.5 h-3.5 shrink-0 text-indigo-600" />
                    <span className="truncate">{pdfFileName}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[10px] bg-white px-1.5 py-0.5 rounded border border-indigo-200">
                    पृष्ठ {pdfPageNum}/{pdfPageCount}
                  </span>
                </div>
                {pdfPageCount > 1 && (
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="text-[10px] text-indigo-800 font-semibold mr-1">
                      पृष्ठ निवडा:
                    </span>
                    {Array.from({ length: Math.min(pdfPageCount, 12) }, (_, idx) => idx + 1).map(
                      (p) => (
                        <button
                          key={p}
                          type="button"
                          disabled={isLoadingFile}
                          onClick={() => void renderSelectedPdfPage(pdfBytes, p, pdfFileName)}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                            pdfPageNum === p
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-white text-indigo-800 border-indigo-200 hover:bg-indigo-100'
                          }`}
                        >
                          {p}
                        </button>
                      )
                    )}
                    {pdfPageCount > 12 && (
                      <div className="flex items-center gap-1 ml-auto">
                        <button
                          type="button"
                          disabled={isLoadingFile || pdfPageNum <= 1}
                          onClick={() =>
                            void renderSelectedPdfPage(pdfBytes, pdfPageNum - 1, pdfFileName)
                          }
                          className="px-1.5 py-0.5 bg-white border border-indigo-200 rounded text-[10px] font-bold disabled:opacity-40"
                        >
                          ◀
                        </button>
                        <button
                          type="button"
                          disabled={isLoadingFile || pdfPageNum >= pdfPageCount}
                          onClick={() =>
                            void renderSelectedPdfPage(pdfBytes, pdfPageNum + 1, pdfFileName)
                          }
                          className="px-1.5 py-0.5 bg-white border border-indigo-200 rounded text-[10px] font-bold disabled:opacity-40"
                        >
                          ▶
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {originalSrc && (
              <div className="space-y-3 pt-1">
                {/* Crop & Remove BG Action Buttons */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCropModalSrc(originalSrc)}
                    className="py-2 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-black flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <span>फोटो क्रॉप करा</span>
                  </button>
                  <button
                    type="button"
                    disabled={isRemovingBg}
                    onClick={() => handleAiBgApply(bgHex && bgHex !== 'transparent' ? bgHex : 'transparent')}
                    className="py-2 px-2.5 rounded-lg bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-[11px] font-black flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span>बॅकग्राउंड काढा</span>
                  </button>
                </div>

                {/* Background Color Swatches */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                      AI 1-Click बॅकग्राउंड रंग
                    </span>
                    <button
                      type="button"
                      onClick={handleAutoEnhance}
                      className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 hover:bg-amber-200 cursor-pointer"
                    >
                      Auto Lighting
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {BG_SWATCHES.map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        disabled={isRemovingBg}
                        onClick={() => handleAiBgApply(sw.hex)}
                        className={`p-1.5 rounded-lg border text-[10px] font-bold flex items-center gap-1.5 bg-white cursor-pointer ${
                          bgHex === sw.hex ? 'ring-2 ring-purple-500 border-purple-500' : 'border-slate-300'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-slate-400 shrink-0"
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
                      {bgProgress || 'प्रोसेस होत आहे...'}
                    </p>
                  )}
                </div>

                {/* Unblur / HD Face Clarity Enhancement */}
                <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 space-y-2">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-black text-sky-950 flex items-center gap-1">
                      <Focus className="w-3.5 h-3.5 text-sky-600" />
                      धूसर फोटो स्पष्ट करा (Unblur HD)
                    </span>
                    {(unblurAmount > 0 || denoiseAmount > 0 || clarityAmount > 0) && (
                      <button
                        type="button"
                        onClick={() => setCompareOriginal((v) => !v)}
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border inline-flex items-center gap-1 cursor-pointer ${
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
                        onClick={() => handleSelectUnblurPreset(p.id)}
                        className={`p-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                          unblurPreset === p.id
                            ? 'bg-sky-600 text-white border-sky-600 shadow-2xs'
                            : 'bg-white text-slate-800 border-sky-200 hover:border-sky-400'
                        }`}
                      >
                        <div className="text-[10.5px] font-black leading-tight">{p.label}</div>
                        <div className={`text-[9px] ${unblurPreset === p.id ? 'text-sky-100' : 'text-slate-500'}`}>
                          {p.sub}
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1 text-[10px] font-semibold text-sky-950 pt-0.5">
                    <label className="block">
                      <div className="flex justify-between">
                        <span>Unblur / धारदारपणा (Sharpen)</span>
                        <span>{unblurAmount}%</span>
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
                    <div className="grid grid-cols-2 gap-2">
                      <label>
                        <div className="flex justify-between"><span>Denoise</span><span>{denoiseAmount}%</span></div>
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
                        <div className="flex justify-between"><span>Clarity</span><span>{clarityAmount}%</span></div>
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

                  {isUnblurring && (
                    <p className="text-[10.5px] text-sky-800 font-bold flex items-center gap-1">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      फोटो HD स्पष्ट केला जात आहे...
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 2. Framing & Crop (No more squishing!) */}
          <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 space-y-2.5">
            <span className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
              <Move className="w-3.5 h-3.5 text-slate-600" />
              २. फोटो साईज व चेहरा अ‍ॅडजस्ट
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {PHOTO_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPresetId(p.id)}
                  className={`p-2 rounded-lg border text-left transition-all ${
                    presetId === p.id
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <div className="text-[11px] font-bold">{p.label}</div>
                  <div className={`text-[9px] ${presetId === p.id ? 'text-amber-100' : 'text-slate-500'}`}>
                    {p.sub}
                  </div>
                </button>
              ))}
            </div>

            <div className="space-y-1.5 text-[10px] font-semibold text-slate-700 pt-1">
              <label className="block">
                <div className="flex justify-between">
                  <span className="flex items-center gap-1"><ZoomIn className="w-3 h-3" /> Zoom</span>
                  <span>{Math.round(zoom * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={80}
                  max={240}
                  value={Math.round(zoom * 100)}
                  onChange={(e) => setZoom(Number(e.target.value) / 100)}
                  className="w-full accent-amber-600"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label>
                  <div className="flex justify-between"><span>डावी-उजवी (X)</span><span>{offsetX}</span></div>
                  <input
                    type="range"
                    min={-50}
                    max={50}
                    value={offsetX}
                    onChange={(e) => setOffsetX(Number(e.target.value))}
                    className="w-full accent-amber-600"
                  />
                </label>
                <label>
                  <div className="flex justify-between"><span>वर-खाली (Y)</span><span>{offsetY}</span></div>
                  <input
                    type="range"
                    min={-50}
                    max={50}
                    value={offsetY}
                    onChange={(e) => setOffsetY(Number(e.target.value))}
                    className="w-full accent-amber-600"
                  />
                </label>
                <label>
                  <div className="flex justify-between"><span>Brightness</span><span>{brightness}</span></div>
                  <input
                    type="range"
                    min={-30}
                    max={35}
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </label>
                <label>
                  <div className="flex justify-between"><span>Contrast</span><span>{contrast}</span></div>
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

            {/* Name & Date strip for SSC/MPSC/UPSC/NEET */}
            <div className="pt-2 border-t border-slate-200 space-y-2">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={addNameDate}
                  onChange={(e) => setAddNameDate(e.target.checked)}
                  className="rounded text-indigo-600"
                />
                नाव आणि तारीख पट्टी (SSC / UPSC / MPSC)
              </label>
              {addNameDate && (
                <div className="grid grid-cols-1 gap-1.5">
                  <input
                    type="text"
                    placeholder="उमेदवाराचे नाव (उदा. RAHUL PATIL)"
                    value={candidateName}
                    onChange={(e) => setCandidateName(e.target.value)}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                  <input
                    type="text"
                    placeholder="फोटो काढल्याची तारीख (DD-MM-YYYY)"
                    value={photoDate}
                    onChange={(e) => setPhotoDate(e.target.value)}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              )}
            </div>
          </div>

          {/* 3. Sheet Settings */}
          <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 space-y-3">
            <div className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
              <Settings2 className="w-4 h-4 text-slate-600" />
              ३. प्रिंट शीट सेटिंग्ज
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                <span>पेपर साईज</span>
                <span className="font-mono text-[10px] text-slate-500">
                  {getSheetDimensions(paperSize, orientation).sizeText}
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
                    className={`py-2 px-2 text-xs font-bold rounded-lg border transition-colors ${
                      paperSize === spec.id
                        ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-amber-50 hover:border-amber-300'
                    }`}
                  >
                    <div>{spec.label}</div>
                    <div
                      className={`text-[10px] font-normal ${
                        paperSize === spec.id ? 'text-amber-100' : 'text-slate-500'
                      }`}
                    >
                      {orientation === 'landscape' ? spec.landscapeSizeText : spec.portraitSizeText}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-bold text-slate-700">
                पेपर लेआउट (Layout)
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setOrientation('portrait')}
                  className={`py-2 px-2 text-xs font-bold rounded-lg border flex items-center justify-center gap-1.5 transition-colors ${
                    orientation === 'portrait'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-indigo-50 hover:border-indigo-300'
                  }`}
                >
                  <RectangleVertical className="w-4 h-4 shrink-0" />
                  <span>उभा (Portrait)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOrientation('landscape')}
                  className={`py-2 px-2 text-xs font-bold rounded-lg border flex items-center justify-center gap-1.5 transition-colors ${
                    orientation === 'landscape'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-indigo-50 hover:border-indigo-300'
                  }`}
                >
                  <RectangleHorizontal className="w-4 h-4 shrink-0" />
                  <span>आडवा (Landscape)</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {[6, 8, 12, 16, 24, 32].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setPhotoCount(count)}
                  className={`py-1.5 text-xs font-bold rounded border ${
                    photoCount === count ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-slate-300 text-slate-700'
                  }`}
                >
                  {count} फोटो
                </button>
              ))}
            </div>

            <label className="block text-[10px] font-semibold text-slate-700">
              <div className="flex justify-between"><span>फोटोंमधील अंतर (Gap)</span><span>{gapMm} mm</span></div>
              <input
                type="range"
                min={1}
                max={8}
                value={gapMm}
                onChange={(e) => setGapMm(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </label>

            <div className="space-y-1.5">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input type="checkbox" checked={hasBorder} onChange={(e) => setHasBorder(e.target.checked)} className="rounded" />
                काळी पातळ बॉर्डर
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input type="checkbox" checked={hasCutLines} onChange={(e) => setHasCutLines(e.target.checked)} className="rounded" />
                कापण्यासाठी कोपरा मार्क्स (Crop Marks)
              </label>
            </div>

            {activePhotoSrc && (
              <div className="pt-2 border-t border-slate-200 space-y-2">
                <div className="flex justify-between text-[11px] font-bold text-emerald-900">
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
                  className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  सिंगल फोटो ≤ {singleTargetKb} KB डाउनलोड
                </button>
                <div className="space-y-1 pt-1">
                  <div className="text-[10px] font-bold text-slate-600">
                    सिंगल फोटो HD डाउनलोड (सर्व फॉर्मॅट):
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    <button
                      type="button"
                      onClick={() => handleDownloadSingleFormat('jpg')}
                      className="py-1.5 bg-slate-900 hover:bg-black text-white text-[10px] font-bold rounded-md flex items-center justify-center gap-0.5"
                    >
                      <Download className="w-3 h-3" /> JPG
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadSingleFormat('jpeg')}
                      className="py-1.5 bg-slate-700 hover:bg-slate-800 text-white text-[10px] font-bold rounded-md flex items-center justify-center gap-0.5"
                    >
                      <Download className="w-3 h-3" /> JPEG
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadSingleFormat('png')}
                      className="py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-[10px] font-bold rounded-md flex items-center justify-center gap-0.5"
                    >
                      <Download className="w-3 h-3" /> PNG
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadSingleFormat('pdf')}
                      className="py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold rounded-md flex items-center justify-center gap-0.5"
                    >
                      <Download className="w-3 h-3" /> PDF
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Live WYSIWYG 300 DPI Sheet Preview */}
        <div className="xl:col-span-8 space-y-4">
          <div className="flex flex-col items-center justify-center p-5 bg-slate-900 rounded-xl min-h-[460px] border border-slate-800">
            {sheetPreviewUrl ? (
              <div className="space-y-2.5 text-center w-full flex flex-col items-center">
                <span className="text-[11px] font-mono text-slate-300">
                  300 DPI अचूक प्रिंट प्रीव्ह्यू — {getSheetDimensions(paperSize, orientation).spec.label} ({getSheetDimensions(paperSize, orientation).sizeText}) • {getSheetDimensions(paperSize, orientation).orientationLabel} | {photoCount} फोटो ({preset.sub})
                </span>
                <img
                  src={sheetPreviewUrl}
                  alt="Passport Sheet Preview"
                  className="max-w-full max-h-[500px] rounded shadow-2xl border border-slate-600 bg-white"
                />
              </div>
            ) : (
              <div className="text-center text-slate-400 py-14">
                <Camera className="w-12 h-12 mx-auto mb-2 text-slate-600" />
                <p className="text-sm font-bold text-slate-300">कृपया आधी पासपोर्ट फोटो अपलोड करा</p>
                <p className="text-xs text-slate-500 mt-1">
                  चेहरा न ताणता अचूक 300 DPI शीट आणि 1-Click AI बॅकग्राउंड लगेच तयार होईल.
                </p>
              </div>
            )}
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
                <span className="text-xs font-extrabold px-2.5 py-0.5 rounded bg-indigo-100 text-indigo-800">
                  {aiCheck.score}/100
                </span>
              </div>
              <p className="text-xs text-slate-700">{aiCheck.summary}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {aiCheck.checks.map((c, idx) => (
                  <div key={idx} className={`p-2 rounded border text-[11px] ${c.ok ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
                    <strong>{c.ok ? '✓' : '✕'} {c.label}:</strong> {c.note}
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
