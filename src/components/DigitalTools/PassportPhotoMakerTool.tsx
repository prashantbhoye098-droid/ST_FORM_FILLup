import React, { useEffect, useState } from 'react';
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
} from 'lucide-react';
import { loadImage, downloadBlob, downloadDataUrl } from '../../utils/imageProcessors';
import {
  exportCanvasToTargetKb,
  renderCompositeCanvas,
  segmentPersonAi,
} from '../../utils/aiBackgroundRemover';
import { AiPhotoCheckResult, prepareImageForAi, runAiPhotoCheck } from '../../utils/aiClient';
import { PDFDocument } from 'pdf-lib';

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
  { id: 'orig', label: 'मूळ (Original)', hex: '' },
  { id: 'white', label: 'White', hex: '#ffffff' },
  { id: 'blue', label: 'Passport Blue', hex: '#2563eb' },
  { id: 'sky', label: 'Sky Blue', hex: '#87c3f5' },
  { id: 'grey', label: 'Grey', hex: '#e2e8f0' },
  { id: 'red', label: 'Red', hex: '#d72638' },
];

export const PassportPhotoMakerTool: React.FC = () => {
  const [originalSrc, setOriginalSrc] = useState<string>('');
  const [activePhotoSrc, setActivePhotoSrc] = useState<string>('');
  const [isRemovingBg, setIsRemovingBg] = useState<boolean>(false);
  const [bgProgress, setBgProgress] = useState<string>('');
  const [bgHex, setBgHex] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Crop / framing (fixes face squishing bug via aspect-ratio cover-fit!)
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
  const [paperSize, setPaperSize] = useState<'4x6' | 'a4'>('4x6');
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

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const src = reader.result as string;
      setOriginalSrc(src);
      setActivePhotoSrc(src);
      setBgHex('');
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
      setAiCheck(null);
      setErrorMsg('');
      setStatusMsg('फोटो लोड झाला! आता Zoom/Pan किंवा 1-Click AI बॅकग्राउंड वापरा.');
    };
    reader.readAsDataURL(file);
  };

  const handleAiBgApply = async (hex: string) => {
    if (!originalSrc) return;
    setBgHex(hex);
    setErrorMsg('');
    if (!hex) {
      setActivePhotoSrc(originalSrc);
      setStatusMsg('मूळ बॅकग्राउंड परत आणले.');
      return;
    }
    setIsRemovingBg(true);
    setBgProgress('AI व्यक्ती ओळखून बॅकग्राउंड बदलत आहे...');
    try {
      const seg = await segmentPersonAi(originalSrc, (lbl) => setBgProgress(lbl), 1100);
      const out = renderCompositeCanvas(seg, {
        bgMode: 'solid',
        bgColor: hex,
        threshold: 0.5,
        feather: 1.8,
        decontaminate: 0.72,
      });
      setActivePhotoSrc(out.toDataURL('image/jpeg', 0.95));
      setStatusMsg('AI बॅकग्राउंड यशस्वीरित्या बदलले!');
    } catch (err) {
      console.error(err);
      setErrorMsg('AI बॅकग्राउंड काढता आले नाही. कृपया इंटरनेट कनेक्शन तपासा.');
    } finally {
      setIsRemovingBg(false);
      setBgProgress('');
    }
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

    ctx.fillStyle = bgHex || '#ffffff';
    ctx.fillRect(0, 0, outW, outH);

    if (!activePhotoSrc) return canvas;
    const img = await loadImage(activePhotoSrc);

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

  /** Generates exact 300 DPI printable sheet (4x6 or A4) with crisp cut marks. */
  const generatePassportSheetCanvas = async (): Promise<HTMLCanvasElement> => {
    const single = await drawSinglePassportCanvas();
    const photoW = single.width;
    const photoH = single.height;
    const gapPx = Math.round(gapMm * 11.811); // 300 DPI

    let sheetW = 1800;
    let sheetH = 1200;
    let cols = 4;
    let rows = 2;

    if (paperSize === '4x6') {
      if (photoCount <= 6) {
        sheetW = 1800;
        sheetH = 1200;
        cols = 3;
        rows = 2;
      } else if (photoCount <= 8) {
        sheetW = 1800;
        sheetH = 1200;
        cols = 4;
        rows = 2;
      } else {
        sheetW = 1800;
        sheetH = 1200;
        cols = Math.min(6, Math.max(4, Math.floor((sheetW - 60) / (photoW + gapPx))));
        rows = Math.ceil(photoCount / cols);
      }
    } else {
      sheetW = 2480;
      sheetH = 3508;
      cols = Math.max(2, Math.min(6, Math.floor((sheetW - 140) / (photoW + gapPx))));
      rows = Math.ceil(photoCount / cols);
    }

    // Scale tile cleanly if selected preset + count exceeds sheet area
    const availW = sheetW - 90;
    const availH = sheetH - 90;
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
    photoCount,
    hasBorder,
    hasCutLines,
    gapMm,
    bgHex,
  ]);

  const handleDownloadSingleKb = async () => {
    if (!activePhotoSrc) return;
    const single = await drawSinglePassportCanvas();
    const { dataUrl, kb } = exportCanvasToTargetKb(single, singleTargetKb, bgHex || '#ffffff');
    downloadDataUrl(dataUrl, `passport_single_${kb}kb.jpg`);
    setStatusMsg(`सिंगल पासपोर्ट फोटो (${kb} KB) डाउनलोड झाला!`);
  };

  const handleDownloadJpg = async () => {
    if (!activePhotoSrc) return;
    const canvas = await generatePassportSheetCanvas();
    downloadDataUrl(canvas.toDataURL('image/jpeg', 0.96), `passport_${paperSize}_${photoCount}pcs.jpg`);
  };

  const handleDownloadPdf = async () => {
    if (!activePhotoSrc) return;
    try {
      const canvas = await generatePassportSheetCanvas();
      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pdfDoc = await PDFDocument.create();
      const pageW = paperSize === '4x6' ? 432 : 595.28;
      const pageH = paperSize === '4x6' ? 288 : 841.89;
      const page = pdfDoc.addPage([pageW, pageH]);
      const jpgImg = await pdfDoc.embedJpg(imgData);
      page.drawImage(jpgImg, { x: 0, y: 0, width: pageW, height: pageH });
      const bytes = await pdfDoc.save();
      downloadBlob(
        new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }),
        `passport_${paperSize}_${photoCount}pcs.pdf`
      );
    } catch (e) {
      console.error(e);
      setErrorMsg('PDF तयार करताना त्रुटी आली.');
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
    const sizeCss = paperSize === '4x6' ? '6in 4in' : 'A4 portrait';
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

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!activePhotoSrc || isCheckingAi}
            onClick={handleGeminiCheck}
            className="px-3 py-2 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg flex items-center gap-1.5"
          >
            {isCheckingAi ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
            AI तपासणी
          </button>
          <button
            type="button"
            disabled={!activePhotoSrc}
            onClick={handleDownloadJpg}
            className="px-3 py-2 bg-slate-900 hover:bg-black disabled:bg-slate-300 text-white font-bold text-xs rounded-lg flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            शीट JPG
          </button>
          <button
            type="button"
            disabled={!activePhotoSrc}
            onClick={handleDownloadPdf}
            className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            शीट PDF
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
          {/* 1. Upload */}
          <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 space-y-3">
            <label className="font-bold text-xs text-slate-800 block">१. फोटो अपलोड करा</label>
            <label className="flex flex-col items-center justify-center p-3.5 border-2 border-dashed border-amber-300 hover:border-amber-500 rounded-lg cursor-pointer bg-white text-center">
              <Upload className="w-6 h-6 text-amber-600 mb-1" />
              <span className="text-xs font-bold text-slate-900">
                {originalSrc ? 'दुसरा फोटो निवडा' : 'पासपोर्टसाठी फोटो निवडा'}
              </span>
              <span className="text-[10px] text-slate-500">JPG, PNG, WebP (कोणत्याही बॅकग्राउंडसह)</span>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>

            {originalSrc && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                    AI 1-Click बॅकग्राउंड बदला
                  </span>
                  <button
                    type="button"
                    onClick={handleAutoEnhance}
                    className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 hover:bg-amber-200"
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
                      className={`p-1.5 rounded-lg border text-[10px] font-bold flex items-center gap-1.5 bg-white ${
                        bgHex === sw.hex ? 'ring-2 ring-purple-500 border-purple-500' : 'border-slate-300'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-slate-400 shrink-0"
                        style={{
                          background: sw.hex || 'linear-gradient(135deg,#cbd5e1,#64748b)',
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

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setPaperSize('4x6');
                  if (photoCount > 12) setPhotoCount(8);
                }}
                className={`py-2 text-xs font-bold rounded-lg border ${
                  paperSize === '4x6' ? 'bg-amber-600 text-white border-amber-600' : 'bg-white border-slate-300 text-slate-700'
                }`}
              >
                4×6 Photo Paper
              </button>
              <button
                type="button"
                onClick={() => {
                  setPaperSize('a4');
                  if (photoCount < 12) setPhotoCount(16);
                }}
                className={`py-2 text-xs font-bold rounded-lg border ${
                  paperSize === 'a4' ? 'bg-amber-600 text-white border-amber-600' : 'bg-white border-slate-300 text-slate-700'
                }`}
              >
                A4 Sheet
              </button>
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
              <div className="pt-2 border-t border-slate-200 space-y-1.5">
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
                  300 DPI अचूक प्रिंट प्रीव्ह्यू — {paperSize === '4x6' ? '6×4 inch' : 'A4'} | {photoCount} फोटो ({preset.sub})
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
    </div>
  );
};
