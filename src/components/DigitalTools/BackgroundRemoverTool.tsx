import React, { useEffect, useRef, useState } from 'react';
import {
  Wand2,
  Upload,
  Download,
  RefreshCw,
  CheckCircle2,
  Sliders,
  Sparkles,
  Eraser,
  Paintbrush,
  RotateCcw,
  Pipette,
  AlertCircle,
  SplitSquareHorizontal,
  ShieldCheck,
  Image as ImageIcon,
} from 'lucide-react';
import { downloadDataUrl } from '../../utils/imageProcessors';
import { SmartUploadZone } from './SmartUploadZone';
import {
  AiSegmentationResult,
  BgCompositeMode,
  applyBrushToMask,
  exportCanvasToTargetKb,
  loadHtmlImage,
  renderCompositeCanvas,
  resetManualMask,
  segmentFastChroma,
  segmentPersonAi,
} from '../../utils/aiBackgroundRemover';
import { AiPhotoCheckResult, prepareImageForAi, runAiPhotoCheck } from '../../utils/aiClient';

const STUDIO_COLORS = [
  { id: 'white', label: 'शुद्ध पांढरा', hex: '#ffffff', border: 'border-slate-300' },
  { id: 'passport-blue', label: 'Passport Blue', hex: '#2563eb', border: 'border-blue-700' },
  { id: 'sky-blue', label: 'Sky Blue', hex: '#87c3f5', border: 'border-sky-400' },
  { id: 'red', label: 'Visa Red', hex: '#d72638', border: 'border-red-700' },
  { id: 'grey', label: 'Studio Grey', hex: '#e2e8f0', border: 'border-slate-400' },
  { id: 'navy', label: 'Dark Navy', hex: '#0f172a', border: 'border-slate-900' },
];

const GRADIENT_PRESETS = [
  { label: 'Corporate Blue', c1: '#1e3a8a', c2: '#38bdf8' },
  { label: 'Warm Studio', c1: '#7c2d12', c2: '#f59e0b' },
  { label: 'Soft Violet', c1: '#4c1d95', c2: '#a855f7' },
  { label: 'Mint Fresh', c1: '#065f46', c2: '#34d399' },
];

export const BackgroundRemoverTool: React.FC = () => {
  const [originalSrc, setOriginalSrc] = useState<string>('');
  const [segResult, setSegResult] = useState<AiSegmentationResult | null>(null);
  const [outputCanvas, setOutputCanvas] = useState<HTMLCanvasElement | null>(null);
  const [processedSrc, setProcessedSrc] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Engine state
  const [engineMode, setEngineMode] = useState<'ai' | 'chroma'>('ai');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [progressPct, setProgressPct] = useState<number>(0);

  // Chroma eyedropper state
  const [tolerance, setTolerance] = useState<number>(36);
  const [eyedropperActive, setEyedropperActive] = useState<boolean>(false);
  const [pickedRgb, setPickedRgb] = useState<[number, number, number] | null>(null);

  // Background options
  const [bgMode, setBgMode] = useState<BgCompositeMode>('solid');
  const [bgColor, setBgColor] = useState<string>('#ffffff');
  const [bgColor2, setBgColor2] = useState<string>('#38bdf8');
  const [blurRadius, setBlurRadius] = useState<number>(16);
  const [customBgImg, setCustomBgImg] = useState<HTMLImageElement | null>(null);
  const [customBgPreview, setCustomBgPreview] = useState<string>('');

  // Edge refinement
  const [threshold, setThreshold] = useState<number>(0.5);
  const [feather, setFeather] = useState<number>(1.8);
  const [edgeOffset, setEdgeOffset] = useState<number>(0);
  const [decontaminate, setDecontaminate] = useState<number>(0.7);

  // Studio enhance
  const [brightness, setBrightness] = useState<number>(0);
  const [contrast, setContrast] = useState<number>(0);
  const [saturation, setSaturation] = useState<number>(0);
  const [sharpen, setSharpen] = useState<number>(0);

  // Preview / Interaction modes
  const [viewMode, setViewMode] = useState<'compare' | 'brush' | 'result'>('compare');
  const [comparePos, setComparePos] = useState<number>(50);
  const [brushMode, setBrushMode] = useState<'erase' | 'restore'>('erase');
  const [brushSize, setBrushSize] = useState<number>(28);
  const [brushVersion, setBrushVersion] = useState<number>(0);
  const isDrawingRef = useRef<boolean>(false);
  const brushCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewContainerRef = useRef<HTMLDivElement | null>(null);

  // Target KB export
  const [targetKb, setTargetKb] = useState<number>(45);
  const [lastExportInfo, setLastExportInfo] = useState<string>('');

  // Gemini AI photo quality check
  const [isCheckingAi, setIsCheckingAi] = useState<boolean>(false);
  const [photoCheckResult, setPhotoCheckResult] = useState<AiPhotoCheckResult | null>(null);
  const [aiCheckError, setAiCheckError] = useState<string>('');

  const runSegmentation = async (
    src: string,
    mode: 'ai' | 'chroma',
    tol: number,
    seed?: [number, number, number] | null
  ) => {
    if (!src) return;
    setErrorMsg('');
    setPhotoCheckResult(null);
    setAiCheckError('');
    setLastExportInfo('');
    setIsProcessing(true);
    setProgressPct(5);
    setProgressLabel(mode === 'ai' ? 'AI मॉडेल सुरू होत आहे...' : 'बॅकग्राउंड विश्लेषण होत आहे...');
    try {
      const seg =
        mode === 'ai'
          ? await segmentPersonAi(src, (label, pct) => {
              setProgressLabel(label);
              setProgressPct(pct);
            })
          : await segmentFastChroma(src, tol, seed || undefined);
      setSegResult(seg);
      setBrushVersion((v) => v + 1);
    } catch (err) {
      console.error('BG segmentation error:', err);
      setErrorMsg(
        mode === 'ai'
          ? 'AI मॉडेल लोड होऊ शकले नाही (इंटरनेट तपासा) किंवा फोटो अवैध आहे. तुम्ही "Studio Chroma" मोड वापरून पाहू शकता.'
          : 'बॅकग्राउंड काढताना त्रुटी आली.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  // Re-composite instantaneously whenever controls or brush strokes change
  useEffect(() => {
    if (!segResult) return;
    const timer = window.setTimeout(() => {
      try {
        const canvas = renderCompositeCanvas(segResult, {
          bgMode,
          bgColor,
          bgColor2,
          blurRadius,
          customBgImage: customBgImg,
          threshold,
          feather,
          edgeOffset,
          decontaminate,
          brightness,
          contrast,
          saturation,
          sharpen,
        });
        setOutputCanvas(canvas);
        const url =
          bgMode === 'transparent'
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', 0.94);
        setProcessedSrc(url);
      } catch (e) {
        console.error(e);
      }
    }, 24);
    return () => window.clearTimeout(timer);
  }, [
    segResult,
    bgMode,
    bgColor,
    bgColor2,
    blurRadius,
    customBgImg,
    threshold,
    feather,
    edgeOffset,
    decontaminate,
    brightness,
    contrast,
    saturation,
    sharpen,
    brushVersion,
  ]);

  // Draw live canvas into brush canvas when in brush mode
  useEffect(() => {
    if (viewMode !== 'brush' || !outputCanvas || !brushCanvasRef.current) return;
    const target = brushCanvasRef.current;
    target.width = outputCanvas.width;
    target.height = outputCanvas.height;
    const ctx = target.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, target.width, target.height);
      ctx.drawImage(outputCanvas, 0, 0);
    }
  }, [viewMode, outputCanvas]);

  const processPhotoFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const src = reader.result as string;
      setOriginalSrc(src);
      setPickedRgb(null);
      await runSegmentation(src, engineMode, tolerance, null);
    };
    reader.readAsDataURL(file);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    processPhotoFile(file);
  };

  const handleCustomBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const src = reader.result as string;
      try {
        const img = await loadHtmlImage(src);
        setCustomBgImg(img);
        setCustomBgPreview(src);
        setBgMode('image');
      } catch {
        setErrorMsg('कस्टम बॅकग्राउंड फोटो लोड करता आला नाही.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleEngineSwitch = async (next: 'ai' | 'chroma') => {
    setEngineMode(next);
    setEyedropperActive(false);
    if (originalSrc) {
      await runSegmentation(originalSrc, next, tolerance, next === 'chroma' ? pickedRgb : null);
    }
  };

  const handleAutoStudioEnhance = () => {
    setBrightness(8);
    setContrast(12);
    setSaturation(6);
    setSharpen(25);
  };

  const handleResetAdjust = () => {
    setThreshold(0.5);
    setFeather(1.8);
    setEdgeOffset(0);
    setDecontaminate(0.7);
    setBrightness(0);
    setContrast(0);
    setSaturation(0);
    setSharpen(0);
  };

  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = brushCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleBrushPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!segResult) return;
    const pt = getCanvasCoords(e);
    if (!pt) return;

    if (eyedropperActive && engineMode === 'chroma') {
      const ctx = segResult.originalCanvas.getContext('2d');
      if (ctx) {
        const px = ctx.getImageData(
          Math.max(0, Math.min(segResult.width - 1, Math.round(pt.x))),
          Math.max(0, Math.min(segResult.height - 1, Math.round(pt.y))),
          1,
          1
        ).data;
        const rgb: [number, number, number] = [px[0], px[1], px[2]];
        setPickedRgb(rgb);
        setEyedropperActive(false);
        runSegmentation(originalSrc, 'chroma', tolerance, rgb);
      }
      return;
    }

    isDrawingRef.current = true;
    (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
    const scaledRadius = (brushSize / 2) * (segResult.width / 420);
    applyBrushToMask(segResult, pt.x, pt.y, scaledRadius, brushMode);
    setBrushVersion((v) => v + 1);
  };

  const handleBrushPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !segResult) return;
    const pt = getCanvasCoords(e);
    if (!pt) return;
    const scaledRadius = (brushSize / 2) * (segResult.width / 420);
    applyBrushToMask(segResult, pt.x, pt.y, scaledRadius, brushMode);
    setBrushVersion((v) => v + 1);
  };

  const handleBrushPointerUp = () => {
    isDrawingRef.current = false;
  };

  const handleResetBrush = () => {
    if (!segResult) return;
    resetManualMask(segResult);
    setBrushVersion((v) => v + 1);
  };

  const handleDownloadPng = () => {
    if (!outputCanvas) return;
    const pngUrl = outputCanvas.toDataURL('image/png');
    downloadDataUrl(pngUrl, 'ai_bg_removed_hd.png');
    setLastExportInfo('HD Transparent / PNG डाउनलोड झाले.');
  };

  const handleDownloadJpg = () => {
    if (!outputCanvas) return;
    const flat = document.createElement('canvas');
    flat.width = outputCanvas.width;
    flat.height = outputCanvas.height;
    const ctx = flat.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = bgMode === 'solid' ? bgColor : '#ffffff';
    ctx.fillRect(0, 0, flat.width, flat.height);
    ctx.drawImage(outputCanvas, 0, 0);
    const url = flat.toDataURL('image/jpeg', 0.96);
    downloadDataUrl(url, 'ai_studio_photo.jpg');
    const kb = Math.round(((url.length - url.indexOf(',') - 1) * 0.75) / 1024);
    setLastExportInfo(`HD JPG डाउनलोड झाले (${kb} KB).`);
  };

  const handleDownloadTargetKb = () => {
    if (!outputCanvas) return;
    const { dataUrl, kb } = exportCanvasToTargetKb(
      outputCanvas,
      targetKb,
      bgMode === 'solid' ? bgColor : '#ffffff'
    );
    downloadDataUrl(dataUrl, `photo_${kb}kb.jpg`);
    setLastExportInfo(`लक्ष्य ${targetKb} KB → ${kb} KB JPG डाउनलोड झाले!`);
  };

  const handleGeminiQualityCheck = async () => {
    if (!processedSrc) return;
    setIsCheckingAi(true);
    setAiCheckError('');
    setPhotoCheckResult(null);
    try {
      const prepared = await prepareImageForAi(processedSrc, 1024, 0.85);
      const res = await runAiPhotoCheck(prepared.dataUrl, prepared.mimeType, 'passport');
      setPhotoCheckResult(res);
    } catch (err) {
      setAiCheckError(err instanceof Error ? err.message : 'AI तपासणी अयशस्वी.');
    } finally {
      setIsCheckingAi(false);
    }
  };

  const checkerStyle = {
    backgroundImage:
      'linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)',
    backgroundSize: '18px 18px',
    backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0px',
    backgroundColor: '#f8fafc',
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="p-2 bg-purple-100 text-purple-700 rounded-lg">
              <Wand2 className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              AI बॅकग्राउंड रिमूव्हर Pro (Real Portrait ML)
            </h2>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Real AI
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            घरातील, बाहेरील किंवा सेल्फी फोटोचे बॅकग्राउंड अचूक AI ने काढा — कडा स्मूथ करा, DSLR Blur द्या, ब्रशने दुरुस्त करा व Target-KB मध्ये डाउनलोड करा.
          </p>
        </div>

        {outputCanvas && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleGeminiQualityCheck}
              disabled={isCheckingAi}
              className="px-3 py-2 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
            >
              {isCheckingAi ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5" />
              )}
              AI फोटो तपासणी
            </button>
            <button
              type="button"
              onClick={handleDownloadJpg}
              className="px-3 py-2 bg-slate-900 hover:bg-black text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              HD JPG
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              {bgMode === 'transparent' ? 'Transparent PNG' : 'HD PNG'}
            </button>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {lastExportInfo && (
        <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{lastExportInfo}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left Controls */}
        <div className="xl:col-span-4 space-y-4">
          {/* 1. Upload + Engine */}
          <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 space-y-3">
            <label className="font-bold text-xs text-slate-800 block">
              १. फोटो निवडा व AI इंजिन
            </label>
            <SmartUploadZone
              variant={originalSrc ? 'compact' : 'hero'}
              accent="indigo"
              icon={<Wand2 className="w-5 h-5" />}
              title="कोणताही फोटो निवडा"
              subtitle="Mobile किंवा DSLR फोटोचे बॅकग्राउंड एका क्लिकमध्ये काढा."
              formats="JPG · PNG · WEBP"
              buttonLabel={originalSrc ? 'फोटो बदला' : 'फोटो निवडा'}
              fileSummary={originalSrc ? 'फोटो लोड झाला आहे' : undefined}
              accept="image/*"
              onFiles={(files) => {
                if (files[0]) processPhotoFile(files[0]);
              }}
              onInputChange={handleFileUpload}
            />

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleEngineSwitch('ai')}
                className={`py-2 px-2 rounded-lg text-[11px] font-bold border transition-all flex items-center justify-center gap-1 ${
                  engineMode === 'ai'
                    ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                AI Portrait Cutout
              </button>
              <button
                type="button"
                onClick={() => handleEngineSwitch('chroma')}
                className={`py-2 px-2 rounded-lg text-[11px] font-bold border transition-all flex items-center justify-center gap-1 ${
                  engineMode === 'chroma'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                <Pipette className="w-3.5 h-3.5" />
                Studio Chroma
              </button>
            </div>

            {engineMode === 'chroma' && (
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700">
                  <span>रंग अचूकता (Tolerance):</span>
                  <span className="font-mono">{tolerance}</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={80}
                  value={tolerance}
                  onChange={(e) => setTolerance(Number(e.target.value))}
                  onMouseUp={() => originalSrc && runSegmentation(originalSrc, 'chroma', tolerance, pickedRgb)}
                  onTouchEnd={() => originalSrc && runSegmentation(originalSrc, 'chroma', tolerance, pickedRgb)}
                  className="w-full accent-indigo-600"
                />
                <button
                  type="button"
                  disabled={!originalSrc}
                  onClick={() => {
                    setViewMode('brush');
                    setEyedropperActive((v) => !v);
                  }}
                  className={`w-full py-1.5 rounded-lg text-[11px] font-bold border flex items-center justify-center gap-1.5 ${
                    eyedropperActive
                      ? 'bg-amber-100 border-amber-500 text-amber-900'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Pipette className="w-3.5 h-3.5" />
                  {eyedropperActive ? 'फोटोवरील बॅकग्राउंड रंगावर क्लिक करा' : 'फोटोतून रंग निवडा (Eyedropper)'}
                </button>
              </div>
            )}
          </div>

          {/* 2. Background Studio */}
          <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 space-y-3">
            <label className="font-bold text-xs text-slate-800 block">
              २. बॅकग्राउंड प्रकार निवडा
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'transparent', label: 'PNG पारदर्शक' },
                  { id: 'solid', label: 'रंग (Solid)' },
                  { id: 'gradient', label: 'Gradient' },
                  { id: 'blur', label: 'DSLR Blur' },
                  { id: 'image', label: 'कस्टम फोटो' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setBgMode(m.id)}
                  className={`py-1.5 px-1 rounded-lg text-[11px] font-bold border transition-all ${
                    bgMode === m.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {bgMode === 'solid' && (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-1.5">
                  {STUDIO_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setBgColor(c.hex)}
                      className={`flex items-center gap-1.5 p-1.5 rounded-lg border text-[10px] font-bold bg-white ${
                        bgColor.toLowerCase() === c.hex.toLowerCase()
                          ? 'ring-2 ring-purple-500 border-purple-500'
                          : 'border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full shrink-0 border ${c.border}`}
                        style={{ backgroundColor: c.hex }}
                      />
                      <span className="truncate">{c.label}</span>
                    </button>
                  ))}
                </div>
                <label className="flex items-center justify-between text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                  <span>इतर कोणताही रंग (Custom):</span>
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="w-7 h-5 rounded cursor-pointer border-0"
                  />
                </label>
              </div>
            )}

            {bgMode === 'gradient' && (
              <div className="grid grid-cols-2 gap-1.5">
                {GRADIENT_PRESETS.map((g) => (
                  <button
                    key={g.label}
                    type="button"
                    onClick={() => {
                      setBgColor(g.c1);
                      setBgColor2(g.c2);
                    }}
                    className="flex items-center gap-2 p-2 rounded-lg border border-slate-300 bg-white hover:border-purple-500 text-[10px] font-bold"
                  >
                    <span
                      className="w-5 h-5 rounded shrink-0"
                      style={{ background: `linear-gradient(135deg, ${g.c1}, ${g.c2})` }}
                    />
                    <span className="truncate">{g.label}</span>
                  </button>
                ))}
              </div>
            )}

            {bgMode === 'blur' && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-semibold text-slate-700">
                  <span>DSLR Bokeh Blur:</span>
                  <span className="font-mono">{blurRadius}px</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={32}
                  value={blurRadius}
                  onChange={(e) => setBlurRadius(Number(e.target.value))}
                  className="w-full accent-purple-600"
                />
              </div>
            )}

            {bgMode === 'image' && (
              <label className="flex items-center justify-center gap-2 p-2.5 border-2 border-dashed border-slate-300 hover:border-purple-500 rounded-lg cursor-pointer bg-white text-xs font-bold text-slate-700">
                <ImageIcon className="w-4 h-4 text-purple-600" />
                {customBgPreview ? 'दुसरे बॅकग्राउंड निवडा' : 'बॅकग्राउंड फोटो अपलोड करा'}
                <input type="file" accept="image/*" onChange={handleCustomBgUpload} className="hidden" />
              </label>
            )}
          </div>

          {/* 3. Edge Refinement & Studio Lighting */}
          <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-purple-600" />
                ३. कडा व स्टुडिओ लाईटिंग
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleAutoStudioEnhance}
                  className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-800 hover:bg-purple-200"
                >
                  Auto Enhance
                </button>
                <button
                  type="button"
                  onClick={handleResetAdjust}
                  className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-700 hover:bg-slate-300"
                >
                  Reset
                </button>
              </div>
            </div>

            {engineMode === 'ai' && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-semibold text-slate-700">
                  <span>AI Sensitivity (Threshold):</span>
                  <span className="font-mono">{Math.round(threshold * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={80}
                  value={Math.round(threshold * 100)}
                  onChange={(e) => setThreshold(Number(e.target.value) / 100)}
                  className="w-full accent-purple-600"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 text-[10px] font-semibold text-slate-700">
              <label>
                <div className="flex justify-between">
                  <span>Feather (मऊ कडा)</span>
                  <span>{feather.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={50}
                  value={Math.round(feather * 10)}
                  onChange={(e) => setFeather(Number(e.target.value) / 10)}
                  className="w-full accent-purple-600"
                />
              </label>
              <label>
                <div className="flex justify-between">
                  <span>Edge Shift (±px)</span>
                  <span>{edgeOffset}</span>
                </div>
                <input
                  type="range"
                  min={-3}
                  max={3}
                  step={1}
                  value={edgeOffset}
                  onChange={(e) => setEdgeOffset(Number(e.target.value))}
                  className="w-full accent-purple-600"
                />
              </label>
              <label>
                <div className="flex justify-between">
                  <span>Halo Clean</span>
                  <span>{Math.round(decontaminate * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(decontaminate * 100)}
                  onChange={(e) => setDecontaminate(Number(e.target.value) / 100)}
                  className="w-full accent-purple-600"
                />
              </label>
              <label>
                <div className="flex justify-between">
                  <span>Sharpness</span>
                  <span>{sharpen}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={80}
                  value={sharpen}
                  onChange={(e) => setSharpen(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </label>
              <label>
                <div className="flex justify-between">
                  <span>Brightness</span>
                  <span>{brightness}</span>
                </div>
                <input
                  type="range"
                  min={-35}
                  max={35}
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
              </label>
              <label>
                <div className="flex justify-between">
                  <span>Contrast</span>
                  <span>{contrast}</span>
                </div>
                <input
                  type="range"
                  min={-35}
                  max={35}
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
              </label>
            </div>
          </div>

          {/* 4. Target KB Download */}
          {outputCanvas && (
            <div className="border border-emerald-200 rounded-xl p-3.5 bg-emerald-50/70 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-950">
                <span>४. ऑनलाइन फॉर्मसाठी Target KB</span>
                <span className="font-mono">{targetKb} KB</span>
              </div>
              <input
                type="range"
                min={15}
                max={200}
                step={5}
                value={targetKb}
                onChange={(e) => setTargetKb(Number(e.target.value))}
                className="w-full accent-emerald-600"
              />
              <div className="flex gap-1.5">
                {[20, 35, 50, 100].map((kb) => (
                  <button
                    key={kb}
                    type="button"
                    onClick={() => setTargetKb(kb)}
                    className={`flex-1 py-1 rounded text-[10px] font-bold border ${
                      targetKb === kb
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-emerald-800 border-emerald-300'
                    }`}
                  >
                    {kb}KB
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleDownloadTargetKb}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                ≤ {targetKb} KB JPG डाउनलोड
              </button>
            </div>
          )}
        </div>

        {/* Right Live Workspace */}
        <div className="xl:col-span-8 space-y-4">
          {/* Toolbar */}
          {processedSrc && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-100 border border-slate-200 rounded-xl p-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('compare');
                    setEyedropperActive(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                    viewMode === 'compare' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 border border-slate-300'
                  }`}
                >
                  <SplitSquareHorizontal className="w-3.5 h-3.5" />
                  आधी / नंतर
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('brush')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                    viewMode === 'brush' ? 'bg-purple-600 text-white' : 'bg-white text-slate-700 border border-slate-300'
                  }`}
                >
                  <Paintbrush className="w-3.5 h-3.5" />
                  मॅन्युअल ब्रश (Touch-Up)
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('result')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    viewMode === 'result' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 border border-slate-300'
                  }`}
                >
                  फक्त Result
                </button>
              </div>

              {viewMode === 'brush' && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBrushMode('erase')}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold flex items-center gap-1 ${
                      brushMode === 'erase' ? 'bg-red-600 text-white' : 'bg-white border border-slate-300 text-slate-700'
                    }`}
                  >
                    <Eraser className="w-3 h-3" /> काढा
                  </button>
                  <button
                    type="button"
                    onClick={() => setBrushMode('restore')}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold flex items-center gap-1 ${
                      brushMode === 'restore' ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300 text-slate-700'
                    }`}
                  >
                    <Paintbrush className="w-3 h-3" /> परत आणा
                  </button>
                  <input
                    type="range"
                    min={8}
                    max={80}
                    value={brushSize}
                    onChange={(e) => setBrushSize(Number(e.target.value))}
                    className="w-20 accent-purple-600"
                    title="Brush Size"
                  />
                  <button
                    type="button"
                    onClick={handleResetBrush}
                    className="px-2 py-1 rounded text-[11px] font-bold bg-white border border-slate-300 text-slate-700 hover:bg-slate-200 flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Canvas Preview Area */}
          <div className="flex flex-col items-center justify-center p-4 sm:p-6 bg-slate-900 rounded-xl min-h-[460px] border border-slate-800 relative overflow-hidden">
            {isProcessing ? (
              <div className="text-center text-white py-12 w-full max-w-xs space-y-3">
                <RefreshCw className="w-9 h-9 animate-spin mx-auto text-purple-400" />
                <p className="text-sm font-bold">{progressLabel || 'प्रोसेस होत आहे...'}</p>
                <div className="w-full bg-slate-700 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-purple-500 to-emerald-400 h-full transition-all duration-300"
                    style={{ width: `${Math.max(8, progressPct)}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400">
                  पहिल्या वेळी AI मॉडेल लोड व्हायला काही सेकंद लागतात, नंतर त्वरित काम करते.
                </p>
              </div>
            ) : processedSrc ? (
              <div className="w-full flex flex-col items-center gap-3">
                {viewMode === 'compare' && (
                  <div className="w-full max-w-lg space-y-2">
                    <div
                      ref={previewContainerRef}
                      className="relative rounded-lg overflow-hidden border border-slate-600 select-none shadow-2xl mx-auto"
                      style={bgMode === 'transparent' ? checkerStyle : undefined}
                    >
                      <img
                        src={processedSrc}
                        alt="After AI"
                        className="w-full max-h-[460px] object-contain block pointer-events-none"
                      />
                      <div
                        className="absolute inset-0 overflow-hidden pointer-events-none"
                        style={{ clipPath: `inset(0 ${100 - comparePos}% 0 0)` }}
                      >
                        <img
                          src={originalSrc}
                          alt="Before"
                          className="w-full h-full object-contain block bg-slate-900"
                        />
                      </div>
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.8)] pointer-events-none"
                        style={{ left: `${comparePos}%` }}
                      />
                      <span className="absolute top-2 left-2 bg-black/70 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                        मूळ फोटो
                      </span>
                      <span className="absolute top-2 right-2 bg-emerald-600/90 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                        AI Result
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={comparePos}
                      onChange={(e) => setComparePos(Number(e.target.value))}
                      className="w-full accent-purple-400 cursor-ew-resize"
                    />
                  </div>
                )}

                {viewMode === 'brush' && (
                  <div className="space-y-2 text-center w-full max-w-lg">
                    <p className="text-[11px] text-amber-300 font-semibold">
                      {eyedropperActive
                        ? 'फोटोवरील ज्या रंगाचे बॅकग्राउंड काढायचे आहे त्यावर क्लिक करा.'
                        : brushMode === 'erase'
                          ? 'बोटाचा/माऊसचा वापर करून नको असलेला भाग काढा (Erase).'
                          : 'बोटाचा/माऊसचा वापर करून काढलेला भाग परत आणा (Restore).'}
                    </p>
                    <div
                      className="inline-block rounded-lg overflow-hidden border border-purple-400 shadow-2xl"
                      style={bgMode === 'transparent' ? checkerStyle : undefined}
                    >
                      <canvas
                        ref={brushCanvasRef}
                        onPointerDown={handleBrushPointerDown}
                        onPointerMove={handleBrushPointerMove}
                        onPointerUp={handleBrushPointerUp}
                        onPointerLeave={handleBrushPointerUp}
                        className={`max-w-full max-h-[460px] touch-none block ${
                          eyedropperActive ? 'cursor-copy' : 'cursor-crosshair'
                        }`}
                      />
                    </div>
                  </div>
                )}

                {viewMode === 'result' && (
                  <div
                    className="rounded-lg overflow-hidden border border-slate-600 shadow-2xl"
                    style={bgMode === 'transparent' ? checkerStyle : undefined}
                  >
                    <img
                      src={processedSrc}
                      alt="Final Result"
                      className="max-w-full max-h-[460px] object-contain block"
                    />
                  </div>
                )}

                <span className="text-[10px] text-slate-400 font-mono">
                  {segResult?.engine === 'mediapipe-ai'
                    ? 'Engine: MediaPipe SelfieSegmenter ML (Real Portrait Cutout)'
                    : 'Engine: Studio Chroma + Eyedropper'}{' '}
                  | {segResult?.width}×{segResult?.height}px
                </span>
              </div>
            ) : (
              <div className="text-center text-slate-400 py-14 space-y-2">
                <Sparkles className="w-12 h-12 mx-auto text-purple-500/80" />
                <p className="text-sm font-bold text-slate-200">फोटो अपलोड करा — Real AI त्वरित बॅकग्राउंड काढेल</p>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  घरातील भिंत, झाडे, रस्ता, ऑफिस किंवा कोणतेही अवघड बॅकग्राउंड असो — AI व्यक्तीला अचूक ओळखून स्टुडिओसारखे कटआऊट बनवते.
                </p>
              </div>
            )}
          </div>

          {/* Gemini AI Photo Quality Check Result */}
          {aiCheckError && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>{aiCheckError}</span>
            </div>
          )}

          {photoCheckResult && (
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-600" />
                  <h3 className="text-sm font-bold text-slate-900">AI पासपोर्ट फोटो गुणवत्ता अहवाल</h3>
                </div>
                <span
                  className={`text-xs font-extrabold px-2.5 py-1 rounded ${
                    photoCheckResult.status === 'pass'
                      ? 'bg-emerald-100 text-emerald-800'
                      : photoCheckResult.status === 'warning'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-red-100 text-red-800'
                  }`}
                >
                  Score: {photoCheckResult.score}/100
                </span>
              </div>
              <p className="text-xs text-slate-700 font-medium">{photoCheckResult.summary}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {photoCheckResult.checks.map((chk, idx) => (
                  <div
                    key={idx}
                    className={`p-2 rounded-lg border text-[11px] flex items-start gap-2 ${
                      chk.ok ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'
                    }`}
                  >
                    <span className="font-bold">{chk.ok ? '✓' : '✕'}</span>
                    <div>
                      <div className="font-bold text-slate-900">{chk.label}</div>
                      <div className="text-slate-600">{chk.note}</div>
                    </div>
                  </div>
                ))}
              </div>
              {photoCheckResult.tips.length > 0 && (
                <ul className="list-disc pl-5 text-[11px] text-slate-700 space-y-0.5">
                  {photoCheckResult.tips.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
