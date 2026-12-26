import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Upload,
  Download,
  RotateCw,
  Trash2,
  Sliders,
  Check,
  Sparkles,
  RefreshCw,
  ShieldCheck
} from 'lucide-react';

type InkMode = 'black-ink' | 'blue-ink' | 'blue-thumb' | 'black-thumb' | 'original-clean';

interface SizePreset {
  id: string;
  label: string;
  sub: string;
  width: number;
  height: number;
  maxKb: number;
  format: 'image/jpeg' | 'image/png';
}

const SIZE_PRESETS: SizePreset[] = [
  { id: 'auto', label: 'मूळ आकार (Auto)', sub: 'स्वच्छ PNG / JPG', width: 0, height: 0, maxKb: 0, format: 'image/png' },
  { id: 'pan-nsdl', label: 'PAN Card (NSDL/UTI)', sub: '213×60 px · ≤ 30 KB', width: 213, height: 60, maxKb: 30, format: 'image/jpeg' },
  { id: 'mahadbt', label: 'MahaDBT / Aaple Sarkar', sub: '256×64 px · ≤ 20 KB', width: 256, height: 64, maxKb: 20, format: 'image/jpeg' },
  { id: 'police-ssc', label: 'पोलीस भरती / SSC / रेल्वे', sub: '140×60 px · ≤ 20 KB', width: 140, height: 60, maxKb: 20, format: 'image/jpeg' },
  { id: 'ibps-bank', label: 'IBPS / बँक (Thumb / Sig)', sub: '240×240 px · ≤ 50 KB', width: 240, height: 240, maxKb: 50, format: 'image/jpeg' },
  { id: 'hd-transparent', label: 'PDF अर्जासाठी (Transparent)', sub: 'उच्च गुणवत्ता PNG', width: 800, height: 0, maxKb: 0, format: 'image/png' }
];

const INK_MODES: Array<{ id: InkMode; label: string; desc: string; swatch: string }> = [
  { id: 'black-ink', label: 'काळी शाई (सही)', desc: 'सर्व सरकारी फॉर्मसाठी', swatch: '#0f172a' },
  { id: 'blue-ink', label: 'निळी शाई (सही)', desc: 'बँक / पॅन / अर्ज', swatch: '#1d4ed8' },
  { id: 'blue-thumb', label: 'निळा अंगठ्याचा ठसा', desc: 'स्पष्ट रेषा उजळवा', swatch: '#1e40af' },
  { id: 'black-thumb', label: 'काळा अंगठ्याचा ठसा', desc: 'बायोमेट्रिक स्पष्टता', swatch: '#18181b' },
  { id: 'original-clean', label: 'फक्त पांढरा कागद', desc: 'मूळ रंग टिकवा', swatch: '#64748b' }
];

export const SignatureCleanerTool: React.FC = () => {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [sourceFileName, setSourceFileName] = useState<string>('signature');
  const [inkMode, setInkMode] = useState<InkMode>('black-ink');
  const [threshold, setThreshold] = useState<number>(175);
  const [darkness, setDarkness] = useState<number>(125);
  const [smoothEdge, setSmoothEdge] = useState<number>(18);
  const [rotation, setRotation] = useState<number>(0);
  const [autoTrim, setAutoTrim] = useState<boolean>(true);
  const [paddingPx, setPaddingPx] = useState<number>(18);
  const [transparentBg, setTransparentBg] = useState<boolean>(true);
  const [selectedPreset, setSelectedPreset] = useState<string>('auto');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [resultInfo, setResultInfo] = useState<{ w: number; h: number; kb: number } | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [copiedMsg, setCopiedMsg] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);
  const cleanedCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const loadFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    setSourceFileName(file.name.replace(/\.[^.]+$/, '') || 'signature');
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        loadedImgRef.current = img;
        setSourceUrl(dataUrl);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const processSignature = useCallback(() => {
    const img = loadedImgRef.current;
    if (!img) return;

    // Limit working canvas size for crisp & fast processing
    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const rw = Math.max(1, Math.round(img.width * scale));
    const rh = Math.max(1, Math.round(img.height * scale));

    const rad = (rotation * Math.PI) / 180;
    const isQuarter = Math.abs(rotation) % 180 === 90;
    const workW = isQuarter ? rh : rw;
    const workH = isQuarter ? rw : rh;

    const workCanvas = document.createElement('canvas');
    workCanvas.width = workW;
    workCanvas.height = workH;
    const ctx = workCanvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, workW, workH);
    ctx.save();
    ctx.translate(workW / 2, workH / 2);
    ctx.rotate(rad);
    ctx.drawImage(img, -rw / 2, -rh / 2, rw, rh);
    ctx.restore();

    const imageData = ctx.getImageData(0, 0, workW, workH);
    const data = imageData.data;

    // Determine target ink RGB
    const inkColor: [number, number, number] =
      inkMode === 'blue-ink'
        ? [20, 62, 168]
        : inkMode === 'blue-thumb'
        ? [26, 70, 178]
        : inkMode === 'black-thumb'
        ? [18, 22, 30]
        : [15, 23, 42];

    const isThumb = inkMode === 'blue-thumb' || inkMode === 'black-thumb';
    const boost = darkness / 100;
    const soft = Math.max(2, smoothEdge);

    let minX = workW;
    let minY = workH;
    let maxX = 0;
    let maxY = 0;
    let foundInk = false;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      // Perceptual luminance
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      // For blue thumbprints / signatures, emphasize blue ink difference from yellow/gray paper
      const blueAffinity = Math.max(0, b - Math.min(r, g)) * (isThumb ? 0.55 : 0.25);
      const effectiveLum = lum - blueAffinity;

      let alphaFactor = 0;
      if (effectiveLum < threshold - soft) {
        alphaFactor = 1;
      } else if (effectiveLum < threshold + soft) {
        alphaFactor = 1 - (effectiveLum - (threshold - soft)) / (soft * 2);
      } else {
        alphaFactor = 0;
      }

      if (alphaFactor > 0.04) {
        const idx = i / 4;
        const x = idx % workW;
        const y = Math.floor(idx / workW);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        foundInk = true;
      }

      // Apply boosted ink strength
      const finalStrength = Math.min(1, Math.pow(alphaFactor, 0.85) * boost);

      if (transparentBg) {
        if (inkMode === 'original-clean') {
          data[i] = r;
          data[i + 1] = g;
          data[i + 2] = b;
        } else {
          data[i] = inkColor[0];
          data[i + 1] = inkColor[1];
          data[i + 2] = inkColor[2];
        }
        data[i + 3] = Math.round(finalStrength * 255);
      } else {
        if (inkMode === 'original-clean') {
          data[i] = Math.round(255 - (255 - r) * finalStrength);
          data[i + 1] = Math.round(255 - (255 - g) * finalStrength);
          data[i + 2] = Math.round(255 - (255 - b) * finalStrength);
        } else {
          data[i] = Math.round(255 - (255 - inkColor[0]) * finalStrength);
          data[i + 1] = Math.round(255 - (255 - inkColor[1]) * finalStrength);
          data[i + 2] = Math.round(255 - (255 - inkColor[2]) * finalStrength);
        }
        data[i + 3] = 255;
      }
    }

    ctx.putImageData(imageData, 0, 0);

    // Trim extra white/transparent margins if enabled
    let outCanvas = workCanvas;
    if (autoTrim && foundInk && maxX > minX && maxY > minY) {
      const sx = Math.max(0, minX - paddingPx);
      const sy = Math.max(0, minY - paddingPx);
      const sw = Math.min(workW - sx, maxX - minX + 1 + paddingPx * 2);
      const sh = Math.min(workH - sy, maxY - minY + 1 + paddingPx * 2);

      const trimmed = document.createElement('canvas');
      trimmed.width = Math.max(10, sw);
      trimmed.height = Math.max(10, sh);
      const tCtx = trimmed.getContext('2d');
      if (tCtx) {
        if (!transparentBg) {
          tCtx.fillStyle = '#ffffff';
          tCtx.fillRect(0, 0, trimmed.width, trimmed.height);
        }
        tCtx.drawImage(workCanvas, sx, sy, sw, sh, 0, 0, trimmed.width, trimmed.height);
        outCanvas = trimmed;
      }
    }

    cleanedCanvasRef.current = outCanvas;
    const url = outCanvas.toDataURL('image/png');
    setPreviewUrl(url);

    // Estimate KB size
    const estBytes = Math.round((url.length - 'data:image/png;base64,'.length) * 0.75);
    setResultInfo({
      w: outCanvas.width,
      h: outCanvas.height,
      kb: Math.max(1, Math.round((estBytes / 1024) * 10) / 10)
    });
  }, [inkMode, threshold, darkness, smoothEdge, rotation, autoTrim, paddingPx, transparentBg]);

  useEffect(() => {
    if (sourceUrl && loadedImgRef.current) {
      processSignature();
    }
  }, [sourceUrl, processSignature]);

  const buildExportBlob = async (preset: SizePreset): Promise<{ blob: Blob; w: number; h: number; ext: string } | null> => {
    const src = cleanedCanvasRef.current;
    if (!src) return null;

    const wantJpeg = preset.format === 'image/jpeg' || (!transparentBg && preset.id === 'auto');
    const mime = wantJpeg ? 'image/jpeg' : 'image/png';
    const ext = wantJpeg ? 'jpg' : 'png';

    let targetW = preset.width > 0 ? preset.width : src.width;
    let targetH = preset.height > 0 ? preset.height : Math.round((src.height / src.width) * targetW);
    if (preset.width === 0 && preset.height === 0) {
      targetW = src.width;
      targetH = src.height;
    }

    const out = document.createElement('canvas');
    out.width = targetW;
    out.height = targetH;
    const ctx = out.getContext('2d');
    if (!ctx) return null;

    if (wantJpeg) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);
    }

    // Fit cleanly inside target box keeping aspect ratio
    const pad = preset.width > 0 && preset.height > 0 ? Math.max(2, Math.round(Math.min(targetW, targetH) * 0.06)) : 0;
    const availW = targetW - pad * 2;
    const availH = targetH - pad * 2;
    const ratio = Math.min(availW / src.width, availH / src.height);
    const dw = src.width * ratio;
    const dh = src.height * ratio;
    const dx = (targetW - dw) / 2;
    const dy = (targetH - dh) / 2;
    ctx.drawImage(src, dx, dy, dw, dh);

    const toBlob = (quality: number) =>
      new Promise<Blob | null>((resolve) => out.toBlob(resolve, mime, quality));

    let blob = await toBlob(wantJpeg ? 0.92 : 1);
    if (blob && wantJpeg && preset.maxKb > 0) {
      let q = 0.88;
      while (blob.size > preset.maxKb * 1024 && q >= 0.25) {
        const next = await toBlob(q);
        if (next) blob = next;
        q -= 0.08;
      }
    }

    if (!blob) return null;
    return { blob, w: targetW, h: targetH, ext };
  };

  const handleDownload = async (presetOverride?: SizePreset) => {
    const preset = presetOverride || SIZE_PRESETS.find((p) => p.id === selectedPreset) || SIZE_PRESETS[0];
    const res = await buildExportBlob(preset);
    if (!res) return;

    const url = URL.createObjectURL(res.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sourceFileName}_${preset.id}_${res.w}x${res.h}.${res.ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setCopiedMsg(`डाउनलोड झाले: ${res.w}×${res.h}px · ${(res.blob.size / 1024).toFixed(1)} KB`);
    setTimeout(() => setCopiedMsg(''), 3500);
  };

  const handleReset = () => {
    setSourceUrl(null);
    setPreviewUrl(null);
    setResultInfo(null);
    loadedImgRef.current = null;
    cleanedCanvasRef.current = null;
    setRotation(0);
    setThreshold(175);
    setDarkness(125);
    setSmoothEdge(18);
  };

  const applyThumbPreset = (mode: InkMode) => {
    setInkMode(mode);
    if (mode === 'blue-thumb' || mode === 'black-thumb') {
      setThreshold(190);
      setDarkness(140);
      setSmoothEdge(12);
    } else if (mode === 'blue-ink') {
      setThreshold(180);
      setDarkness(130);
      setSmoothEdge(18);
    } else {
      setThreshold(175);
      setDarkness(125);
      setSmoothEdge(18);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-blue-900 to-slate-900 text-white rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-xs font-semibold text-blue-100">
            <Sparkles className="w-3.5 h-3.5" />
            <span>१००% ब्राउझरमध्ये · गोपनीय व झटपट प्रक्रिया</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            स्वाक्षरी व अंगठ्याचा ठसा क्लीनर (HD)
          </h2>
          <p className="text-xs sm:text-sm text-blue-100/90 max-w-2xl">
            मोबाईलने काढलेल्या पिवळट किंवा सावली असलेल्या सहीचे फोटो एका सेकंदात स्वच्छ, गडद काळ्या/निळ्या शाईत किंवा Transparent PNG मध्ये बदला — PAN, MahaDBT, पोलीस भरती व बँक फॉर्मसाठी अचूक आकारात!
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-emerald-200 bg-emerald-500/15 border border-emerald-400/30 rounded-xl px-3.5 py-2 shrink-0">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>फोटो सर्व्हरवर पाठवला जात नाही</span>
        </div>
      </div>

      {/* Upload Dropzone (when no image loaded) */}
      {!sourceUrl && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) loadFile(f);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-10 sm:p-14 text-center cursor-pointer transition-all ${
            isDragging
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30 scale-[1.01]'
              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400 hover:bg-blue-50/40 dark:hover:bg-slate-800/70'
          }`}
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-300 flex items-center justify-center">
            <Upload className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            स्वाक्षरी किंवा अंगठ्याच्या ठशाचा फोटो येथे टाका
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
            किंवा येथे क्लिक करून JPG / PNG / WEBP फोटो निवडा
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800">✔ सावली व पिवळसरपणा गायब</span>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800">✔ Transparent PNG</span>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800">✔ PAN / SSC / MahaDBT अचूक KB</span>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) loadFile(f);
              e.target.value = '';
            }}
          />
        </div>
      )}

      {/* Workspace (when image loaded) */}
      {sourceUrl && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Controls Column */}
          <div className="lg:col-span-5 space-y-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-sm">
                <Sliders className="w-4 h-4 text-blue-600" />
                <span>क्लीनिंग व शाई सेटिंग्ज</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  नवीन फोटो
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                  title="पुन्हा सुरू करा"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) loadFile(f);
                  e.target.value = '';
                }}
              />
            </div>

            {/* Ink Mode Picker */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                १. शाई व प्रकार निवडा
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {INK_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => applyThumbPreset(m.id)}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      inkMode === m.id
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 ring-2 ring-blue-500/20'
                        : 'border-slate-200 dark:border-slate-700 hover:border-blue-300'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full shrink-0 border border-white shadow-xs"
                      style={{ backgroundColor: m.swatch }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{m.label}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{m.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Sliders */}
            <div className="space-y-4 pt-1">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">बॅकग्राउंड स्वच्छता (Threshold)</span>
                  <span className="font-bold text-blue-600 tabular-nums">{threshold}</span>
                </div>
                <input
                  type="range"
                  min={80}
                  max={240}
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>कमी (फक्त गडद सही)</span>
                  <span>जास्त (फिकी सहीही पकडा)</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">शाईचा गडदपणा (Stroke Darkness)</span>
                  <span className="font-bold text-blue-600 tabular-nums">{darkness}%</span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={200}
                  value={darkness}
                  onChange={(e) => setDarkness(Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">कडांची कोमलता (Smoothness)</span>
                  <span className="font-bold text-blue-600 tabular-nums">{smoothEdge}</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={45}
                  value={smoothEdge}
                  onChange={(e) => setSmoothEdge(Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>
            </div>

            {/* Toggles & Rotate */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setTransparentBg((v) => !v)}
                className={`px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  transparentBg
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-800 dark:text-emerald-200'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {transparentBg ? '✔ Transparent PNG' : 'पांढरा बॅकग्राउंड (JPG)'}
              </button>
              <button
                type="button"
                onClick={() => setAutoTrim((v) => !v)}
                className={`px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  autoTrim
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-400 text-blue-800 dark:text-blue-200'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {autoTrim ? '✔ ऑटो क्रॉप सुरू' : 'पूर्ण फोटो ठेवा'}
              </button>
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>९०° फिरवा ({rotation}°)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setThreshold(175);
                  setDarkness(125);
                  setSmoothEdge(18);
                  setRotation(0);
                  setPaddingPx(18);
                }}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>डिफॉल्ट सेटिंग</span>
              </button>
            </div>

            {autoTrim && (
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">कडेभोवती पांढरी जागा (Padding)</span>
                  <span className="font-bold text-blue-600 tabular-nums">{paddingPx} px</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={60}
                  value={paddingPx}
                  onChange={(e) => setPaddingPx(Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* Preview & Export Column */}
          <div className="lg:col-span-7 space-y-5">
            {/* Before / After Comparison */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">मूळ फोटो (Before)</div>
                  <div className="h-44 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden p-2">
                    <img src={sourceUrl} alt="मूळ स्वाक्षरी" className="max-h-full max-w-full object-contain" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">स्वच्छ केलेली सही (After)</span>
                    {resultInfo && (
                      <span className="font-semibold text-slate-500 tabular-nums">
                        {resultInfo.w}×{resultInfo.h} px
                      </span>
                    )}
                  </div>
                  <div
                    className="h-44 rounded-xl border-2 border-emerald-400/70 flex items-center justify-center overflow-hidden p-3"
                    style={
                      transparentBg
                        ? {
                            backgroundImage:
                              'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
                            backgroundSize: '18px 18px',
                            backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0',
                            backgroundColor: '#f8fafc'
                          }
                        : { backgroundColor: '#ffffff' }
                    }
                  >
                    {previewUrl && (
                      <img src={previewUrl} alt="स्वच्छ स्वाक्षरी" className="max-h-full max-w-full object-contain" />
                    )}
                  </div>
                </div>
              </div>

              {copiedMsg && (
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{copiedMsg}</span>
                </div>
              )}

              {/* Ready Exam / Portal Presets */}
              <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  २. फॉर्मसाठी तयार आकार निवडा व एका क्लिकने डाउनलोड करा
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {SIZE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setSelectedPreset(preset.id);
                        handleDownload(preset);
                      }}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer group ${
                        selectedPreset === preset.id
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40'
                          : 'border-slate-200 dark:border-slate-700 hover:border-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800/80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-snug">
                          {preset.label}
                        </div>
                        <Download className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5 group-hover:translate-y-0.5 transition-transform" />
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{preset.sub}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
