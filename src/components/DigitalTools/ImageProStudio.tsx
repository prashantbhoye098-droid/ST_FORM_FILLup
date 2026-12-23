import React, { useState, useEffect, useCallback, useRef } from 'react';
import JSZip from 'jszip';
import {
  Upload,
  Download,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Archive,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  Crop,
  Circle,
  LayoutGrid,
  Repeat,
  Minimize2
} from 'lucide-react';
import {
  dataUrlToUint8Array,
  downloadBlob,
  downloadDataUrl,
  estimateDataUrlBytes,
  loadImage
} from '../../utils/imageProcessors';
import { formatBytes } from '../../utils/pdfWorker';
import { exportCanvasToTargetKb } from '../../utils/aiBackgroundRemover';

export type ImageProMode =
  | 'img-compress'
  | 'img-convert'
  | 'img-crop'
  | 'img-crop-circle'
  | 'img-rotate'
  | 'img-merge';

interface ImageProStudioProps {
  mode: ImageProMode;
}

interface BatchImageItem {
  id: string;
  name: string;
  origSize: number;
  src: string;
  outUrl?: string;
  outSize?: number;
  outExt?: string;
}

function swapExt(filename: string, ext: string): string {
  const base = filename.replace(/\.[^.]+$/, '');
  return `${base}.${ext}`;
}

export const ImageProStudio: React.FC<ImageProStudioProps> = ({ mode }) => {
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Batch Compress / Convert / Merge
  const [batchItems, setBatchItems] = useState<BatchImageItem[]>([]);
  const [targetFormat, setTargetFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp' | 'image/bmp'>('image/jpeg');
  const [quality, setQuality] = useState(75);
  const [useTargetKb, setUseTargetKb] = useState(false);
  const [batchTargetKb, setBatchTargetKb] = useState(100);
  const [bgColor, setBgColor] = useState('#ffffff');

  // Single image Crop / Circle / Rotate
  const [singleSrc, setSingleSrc] = useState('');
  const [singleName, setSingleName] = useState('image.png');
  const [singlePreview, setSinglePreview] = useState('');
  const [natSize, setNatSize] = useState({ w: 0, h: 0 });
  const [enhBrightness, setEnhBrightness] = useState(100);
  const [enhContrast, setEnhContrast] = useState(100);

  // Crop sliders (%) + visual drag box
  const [cropX, setCropX] = useState(10);
  const [cropY, setCropY] = useState(10);
  const [cropW, setCropW] = useState(80);
  const [cropH, setCropH] = useState(80);
  const cropStageRef = useRef<HTMLDivElement | null>(null);
  const cropDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  // Circle Crop
  const [circleSize, setCircleSize] = useState(512);
  const [circleBorder, setCircleBorder] = useState(0);
  const [circleBorderColor, setCircleBorderColor] = useState('#4f46e5');

  // Rotate / Flip
  const [rotateDeg, setRotateDeg] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);

  // Merge layout
  const [mergeLayout, setMergeLayout] = useState<'horizontal' | 'vertical' | 'grid'>('horizontal');
  const [mergeGap, setMergeGap] = useState(16);
  const [mergeBg, setMergeBg] = useState('#ffffff');

  const clearStatus = () => {
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleBatchUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    clearStatus();

    const added: BatchImageItem[] = [];
    for (const file of files) {
      if (!file.type.startsWith('image/') && !/\.(heic|heif|bmp|webp|jpg|jpeg|png)$/i.test(file.name)) {
        continue;
      }
      const dataUrl = await new Promise<string>((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result as string);
        r.readAsDataURL(file);
      });
      added.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: file.name,
        origSize: file.size,
        src: dataUrl
      });
    }
    if (!added.length) {
      setErrorMsg('कृपया JPG, PNG, JPEG, WEBP किंवा BMP इमेज निवडा.');
      return;
    }
    setBatchItems((prev) => [...prev, ...added]);
  };

  const handleSingleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    clearStatus();
    if (!file.type.startsWith('image/')) {
      setErrorMsg('कृपया वैध इमेज फाईल निवडा.');
      return;
    }
    setSingleName(file.name);
    const reader = new FileReader();
    reader.onload = async () => {
      const url = reader.result as string;
      try {
        const img = await loadImage(url);
        setNatSize({ w: img.width, h: img.height });
        setSingleSrc(url);
        setRotateDeg(0);
        setFlipH(false);
        setFlipV(false);
        setCropX(10);
        setCropY(10);
        setCropW(80);
        setCropH(80);
      } catch {
        setErrorMsg('हा फॉरमॅट या ब्राउझरमध्ये उघडला जाऊ शकला नाही.');
      }
    };
    reader.readAsDataURL(file);
  };

  const processBatch = async () => {
    if (!batchItems.length) return;
    setBusy(true);
    clearStatus();
    try {
      const outMime = mode === 'img-convert' ? targetFormat : targetFormat;
      const ext =
        outMime === 'image/png'
          ? 'png'
          : outMime === 'image/webp'
            ? 'webp'
            : outMime === 'image/bmp'
              ? 'bmp'
              : 'jpg';
      const updated: BatchImageItem[] = [];
      for (const item of batchItems) {
        const img = await loadImage(item.src);
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        if (outMime === 'image/jpeg' || outMime === 'image/bmp') {
          ctx.fillStyle = bgColor;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0);
        let outUrl: string;
        if (mode === 'img-compress' && useTargetKb) {
          outUrl = exportCanvasToTargetKb(canvas, batchTargetKb, bgColor).dataUrl;
        } else {
          outUrl =
            outMime === 'image/bmp'
              ? canvas.toDataURL('image/png')
              : canvas.toDataURL(outMime, outMime === 'image/png' ? undefined : quality / 100);
        }
        const outSize = estimateDataUrlBytes(outUrl);
        updated.push({
          ...item,
          outUrl,
          outSize,
          outExt: mode === 'img-compress' && useTargetKb ? 'jpg' : outMime === 'image/bmp' ? 'png' : ext
        });
      }
      setBatchItems(updated);
      setSuccessMsg(`${updated.length} इमेजेस यशस्वीरित्या प्रोसेस झाल्या!`);
    } catch {
      setErrorMsg('इमेज प्रोसेस करताना त्रुटी आली.');
    } finally {
      setBusy(false);
    }
  };

  const downloadBatchZip = async () => {
    const ready = batchItems.filter((i) => i.outUrl);
    if (!ready.length) return;
    const zip = new JSZip();
    ready.forEach((item) => {
      zip.file(swapExt(item.name, item.outExt || 'jpg'), dataUrlToUint8Array(item.outUrl!));
    });
    const blob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(blob, `mauli-images-${mode}.zip`);
  };

  // Live render for Single Crop / Circle / Rotate
  const renderSingle = useCallback(async () => {
    if (!singleSrc) return;
    try {
      const img = await loadImage(singleSrc);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (mode === 'img-crop') {
        const sx = Math.round((cropX / 100) * img.width);
        const sy = Math.round((cropY / 100) * img.height);
        const sw = Math.max(10, Math.round((cropW / 100) * img.width));
        const sh = Math.max(10, Math.round((cropH / 100) * img.height));
        const safeW = Math.min(sw, img.width - sx);
        const safeH = Math.min(sh, img.height - sy);
        canvas.width = safeW;
        canvas.height = safeH;
        ctx.filter = `brightness(${enhBrightness}%) contrast(${enhContrast}%)`;
        ctx.drawImage(img, sx, sy, safeW, safeH, 0, 0, safeW, safeH);
        setSinglePreview(canvas.toDataURL('image/png'));
      } else if (mode === 'img-crop-circle') {
        canvas.width = circleSize;
        canvas.height = circleSize;
        const r = circleSize / 2;
        ctx.clearRect(0, 0, circleSize, circleSize);
        ctx.save();
        ctx.beginPath();
        ctx.arc(r, r, Math.max(10, r - circleBorder), 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, circleSize, circleSize);
        ctx.restore();
        if (circleBorder > 0) {
          ctx.beginPath();
          ctx.arc(r, r, r - circleBorder / 2, 0, Math.PI * 2);
          ctx.strokeStyle = circleBorderColor;
          ctx.lineWidth = circleBorder;
          ctx.stroke();
        }
        setSinglePreview(canvas.toDataURL('image/png'));
      } else if (mode === 'img-rotate') {
        const rad = (rotateDeg * Math.PI) / 180;
        const sin = Math.abs(Math.sin(rad));
        const cos = Math.abs(Math.cos(rad));
        canvas.width = Math.max(1, Math.round(img.width * cos + img.height * sin));
        canvas.height = Math.max(1, Math.round(img.width * sin + img.height * cos));
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(rad);
        ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
        ctx.drawImage(img, -img.width / 2, -img.height / 2);
        setSinglePreview(canvas.toDataURL('image/png'));
      }
    } catch {
      // ignore transient decode error
    }
  }, [singleSrc, mode, cropX, cropY, cropW, cropH, enhBrightness, enhContrast, circleSize, circleBorder, circleBorderColor, rotateDeg, flipH, flipV]);

  useEffect(() => {
    if (mode === 'img-crop' || mode === 'img-crop-circle' || mode === 'img-rotate') {
      void renderSingle();
    }
  }, [mode, renderSingle]);

  const handleMergeImages = async () => {
    if (batchItems.length < 2) {
      setErrorMsg('मर्ज करण्यासाठी किमान २ इमेजेस निवडा.');
      return;
    }
    setBusy(true);
    clearStatus();
    try {
      const imgs = await Promise.all(batchItems.map((b) => loadImage(b.src)));
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (mergeLayout === 'horizontal') {
        const maxH = Math.min(1200, Math.max(...imgs.map((i) => i.height)));
        const scaled = imgs.map((i) => ({ img: i, w: Math.round((i.width / i.height) * maxH), h: maxH }));
        canvas.width = scaled.reduce((s, x) => s + x.w, 0) + mergeGap * (scaled.length + 1);
        canvas.height = maxH + mergeGap * 2;
        ctx.fillStyle = mergeBg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        let x = mergeGap;
        for (const s of scaled) {
          ctx.drawImage(s.img, x, mergeGap, s.w, s.h);
          x += s.w + mergeGap;
        }
      } else if (mergeLayout === 'vertical') {
        const maxW = Math.min(1400, Math.max(...imgs.map((i) => i.width)));
        const scaled = imgs.map((i) => ({ img: i, w: maxW, h: Math.round((i.height / i.width) * maxW) }));
        canvas.width = maxW + mergeGap * 2;
        canvas.height = scaled.reduce((s, x) => s + x.h, 0) + mergeGap * (scaled.length + 1);
        ctx.fillStyle = mergeBg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        let y = mergeGap;
        for (const s of scaled) {
          ctx.drawImage(s.img, mergeGap, y, s.w, s.h);
          y += s.h + mergeGap;
        }
      } else {
        const cols = 2;
        const rows = Math.ceil(imgs.length / cols);
        const cellW = 700;
        const cellH = 700;
        canvas.width = cols * cellW + (cols + 1) * mergeGap;
        canvas.height = rows * cellH + (rows + 1) * mergeGap;
        ctx.fillStyle = mergeBg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        imgs.forEach((im, idx) => {
          const r = Math.floor(idx / cols);
          const c = idx % cols;
          const x = mergeGap + c * (cellW + mergeGap);
          const y = mergeGap + r * (cellH + mergeGap);
          const ratio = Math.min(cellW / im.width, cellH / im.height);
          const dw = im.width * ratio;
          const dh = im.height * ratio;
          ctx.drawImage(im, x + (cellW - dw) / 2, y + (cellH - dh) / 2, dw, dh);
        });
      }
      const outUrl = canvas.toDataURL('image/jpeg', 0.92);
      downloadDataUrl(outUrl, 'merged-images.jpg');
      setSuccessMsg(`${imgs.length} इमेजेस एकत्र करून डाउनलोड झाल्या!`);
    } catch {
      setErrorMsg('इमेजेस मर्ज करताना त्रुटी आली.');
    } finally {
      setBusy(false);
    }
  };

  const titles: Record<ImageProMode, { title: string; sub: string; icon: React.ComponentType<{ className?: string }> }> = {
    'img-compress': {
      title: 'Batch Image Compressor (JPG / PNG / JPEG / WEBP)',
      sub: 'एकाच वेळी अनेक इमेजेसची साईज कमी करा आणि सर्व ZIP मध्ये डाउनलोड करा.',
      icon: Minimize2
    },
    'img-convert': {
      title: 'Image Format Converter (JPG / PNG / WEBP)',
      sub: 'कोणतीही इमेज JPG, PNG, JPEG किंवा WEBP मध्ये बॅच कन्व्हर्ट करा.',
      icon: Repeat
    },
    'img-crop': {
      title: 'Image Crop Tool (इमेज क्रॉप)',
      sub: 'फोटोतील हवा तेवढा भाग अचूक क्रॉप करून PNG मध्ये डाउनलोड करा.',
      icon: Crop
    },
    'img-crop-circle': {
      title: 'Image Crop Circle (गोल प्रोफाईल / लोगो)',
      sub: 'पारदर्शक बॅकग्राउंडसह गोल आकारात फोटो व रंगीत बॉर्डर बनवा.',
      icon: Circle
    },
    'img-rotate': {
      title: 'Image Rotate & Flip (फिरवा / उलटा)',
      sub: 'फोटो 90°, 180°, 270° किंवा हव्या त्या कोनात फिरवा आणि फ्लिप करा.',
      icon: RotateCw
    },
    'img-merge': {
      title: 'Image Merge / Collage (फोटो एकत्र जोडा)',
      sub: 'आधार फ्रंट-बॅक किंवा २–१० फोटो आडवे, उभे किंवा ग्रिडमध्ये जोडून डाउनलोड करा.',
      icon: LayoutGrid
    }
  };

  const meta = titles[mode];
  const HeaderIcon = meta.icon;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-5">
      <div className="flex items-start gap-3 pb-4 border-b border-slate-200">
        <div className="p-2.5 rounded-xl bg-slate-100 text-indigo-700 shrink-0">
          <HeaderIcon className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">{meta.title}</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{meta.sub}</p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-medium text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* BATCH MODES: Compress / Convert / Merge */}
      {(mode === 'img-compress' || mode === 'img-convert' || mode === 'img-merge') && (
        <div className="space-y-4">
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-xl p-8 bg-slate-50 cursor-pointer transition-colors text-center">
            <Upload className="w-7 h-7 text-indigo-600 mb-2" />
            <span className="text-sm font-semibold text-slate-800">
              एक किंवा अनेक इमेजेस निवडा (JPG, PNG, WEBP, BMP)
            </span>
            <input type="file" accept="image/*" multiple onChange={handleBatchUpload} className="hidden" />
          </label>

          {mode !== 'img-merge' && (
            <div className="space-y-3">
              {mode === 'img-compress' && (
                <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-indigo-50 border border-indigo-200">
                  <label className="flex items-center gap-2 text-xs font-bold text-indigo-950 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useTargetKb}
                      onChange={(e) => setUseTargetKb(e.target.checked)}
                      className="rounded text-indigo-600"
                    />
                    Exact Target KB मोड (सर्व फोटो ≤ लक्ष्य KB मध्ये)
                  </label>
                  {useTargetKb && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="number"
                        min={15}
                        max={2000}
                        value={batchTargetKb}
                        onChange={(e) => setBatchTargetKb(Math.max(15, Number(e.target.value) || 50))}
                        className="w-24 px-2 py-1 text-xs font-mono border border-indigo-300 rounded bg-white"
                      />
                      <span className="text-xs font-bold text-indigo-800">KB</span>
                      {[30, 50, 100, 200].map((kb) => (
                        <button
                          key={kb}
                          type="button"
                          onClick={() => setBatchTargetKb(kb)}
                          className="px-2 py-1 rounded text-[11px] font-bold bg-white border border-indigo-300 text-indigo-800 hover:bg-indigo-100 cursor-pointer"
                        >
                          {kb}KB
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <label className="text-xs font-medium text-slate-700 space-y-1">
                  <span>आउटपुट फॉरमॅट</span>
                  <select
                    value={targetFormat}
                    disabled={mode === 'img-compress' && useTargetKb}
                    onChange={(e) => setTargetFormat(e.target.value as typeof targetFormat)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm disabled:opacity-60"
                  >
                    <option value="image/jpeg">JPG / JPEG</option>
                    <option value="image/webp">WEBP (सर्वात लहान साईज)</option>
                    <option value="image/png">PNG (पारदर्शक)</option>
                  </select>
                </label>
                <label className="text-xs font-medium text-slate-700 space-y-1">
                  <span>क्वालिटी: {quality}%</span>
                  <input
                    type="range"
                    min={15}
                    max={98}
                    disabled={mode === 'img-compress' && useTargetKb}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full accent-indigo-600 disabled:opacity-50"
                  />
                </label>
                <label className="text-xs font-medium text-slate-700 space-y-1">
                  <span>बॅकग्राउंड रंग (PNG → JPG साठी)</span>
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-300 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          )}

          {mode === 'img-merge' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <label className="text-xs font-medium text-slate-700 space-y-1">
                <span>लेआउट</span>
                <select
                  value={mergeLayout}
                  onChange={(e) => setMergeLayout(e.target.value as typeof mergeLayout)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm"
                >
                  <option value="horizontal">आडवे (शेजारी शेजारी)</option>
                  <option value="vertical">उभे (एकाखाली एक)</option>
                  <option value="grid">२×२ ग्रिड (कोलाज)</option>
                </select>
              </label>
              <label className="text-xs font-medium text-slate-700 space-y-1">
                <span>अंतर (Gap): {mergeGap}px</span>
                <input
                  type="range"
                  min={0}
                  max={60}
                  value={mergeGap}
                  onChange={(e) => setMergeGap(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </label>
              <label className="text-xs font-medium text-slate-700 space-y-1">
                <span>बॅकग्राउंड रंग</span>
                <input
                  type="color"
                  value={mergeBg}
                  onChange={(e) => setMergeBg(e.target.value)}
                  className="w-full h-9 rounded-lg border border-slate-300 cursor-pointer"
                />
              </label>
            </div>
          )}

          {batchItems.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                {mode === 'img-merge' ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleMergeImages}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer disabled:opacity-60"
                  >
                    {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                    <span>एकत्र इमेज डाउनलोड ({batchItems.length})</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={processBatch}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer disabled:opacity-60"
                    >
                      {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                      <span>{mode === 'img-compress' ? 'सर्व कॉम्प्रेस करा' : 'सर्व कन्व्हर्ट करा'}</span>
                    </button>
                    {batchItems.some((i) => i.outUrl) && (
                      <button
                        type="button"
                        onClick={downloadBatchZip}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl cursor-pointer"
                      >
                        <Archive className="w-4 h-4" />
                        <span>सर्व ZIP डाउनलोड</span>
                      </button>
                    )}
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setBatchItems([])}
                  className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  सर्व काढा
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {batchItems.map((item) => {
                  const savedPct =
                    item.outSize && item.origSize > 0
                      ? Math.round(((item.origSize - item.outSize) / item.origSize) * 100)
                      : null;
                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl border border-slate-200 flex items-center gap-3 bg-white"
                    >
                      <img
                        src={item.outUrl || item.src}
                        alt={item.name}
                        className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-slate-900 truncate">{item.name}</div>
                        <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                          {formatBytes(item.origSize)}
                          {item.outSize !== undefined && (
                            <>
                              {' → '}
                              <span className="font-semibold text-slate-900">{formatBytes(item.outSize)}</span>
                              {savedPct !== null && savedPct > 0 && ` (-${savedPct}%)`}
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {item.outUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              downloadDataUrl(item.outUrl!, swapExt(item.name, item.outExt || 'jpg'))
                            }
                            className="p-1.5 rounded-lg hover:bg-indigo-50 text-indigo-700 cursor-pointer"
                            aria-label="डाउनलोड"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setBatchItems((prev) => prev.filter((x) => x.id !== item.id))}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer"
                          aria-label="काढा"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SINGLE IMAGE MODES: Crop / Circle Crop / Rotate */}
      {(mode === 'img-crop' || mode === 'img-crop-circle' || mode === 'img-rotate') && (
        <div className="space-y-5">
          {!singleSrc ? (
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-xl p-10 bg-slate-50 cursor-pointer transition-colors text-center">
              <Upload className="w-7 h-7 text-indigo-600 mb-2" />
              <span className="text-sm font-semibold text-slate-800">इमेज निवडा</span>
              <input type="file" accept="image/*" onChange={handleSingleUpload} className="hidden" />
            </label>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                {mode === 'img-crop' && (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: 'Free', ratio: 0 },
                        { label: '1:1', ratio: 1 },
                        { label: '4:3', ratio: 4 / 3 },
                        { label: '16:9', ratio: 16 / 9 },
                        { label: '3.5:4.5', ratio: 3.5 / 4.5 },
                        { label: 'A4', ratio: 210 / 297 },
                      ].map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => {
                            if (!p.ratio || !natSize.w || !natSize.h) {
                              setCropX(10);
                              setCropY(10);
                              setCropW(80);
                              setCropH(80);
                              return;
                            }
                            const imgR = natSize.w / natSize.h;
                            let wPct = 80;
                            let hPct = 80;
                            if (imgR > p.ratio) {
                              hPct = 84;
                              wPct = Math.min(100, Math.round((hPct * p.ratio) / imgR));
                            } else {
                              wPct = 84;
                              hPct = Math.min(100, Math.round((wPct * imgR) / p.ratio));
                            }
                            setCropW(Math.max(10, wPct));
                            setCropH(Math.max(10, hPct));
                            setCropX(Math.round((100 - wPct) / 2));
                            setCropY(Math.round((100 - hPct) / 2));
                          }}
                          className="px-2.5 py-1.5 text-xs font-bold bg-slate-100 hover:bg-indigo-100 hover:text-indigo-900 rounded-lg cursor-pointer border border-slate-200"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                    {(
                      [
                        { label: 'डावीकडून सुरुवात (X)', val: cropX, set: setCropX, max: 90 },
                        { label: 'वरून सुरुवात (Y)', val: cropY, set: setCropY, max: 90 },
                        { label: 'रुंदी (Width)', val: cropW, set: setCropW, max: 100 },
                        { label: 'उंची (Height)', val: cropH, set: setCropH, max: 100 }
                      ] as const
                    ).map((s) => (
                      <div key={s.label} className="space-y-1">
                        <div className="flex justify-between text-xs font-medium text-slate-700">
                          <span>{s.label}</span>
                          <span className="tabular-nums font-mono">{s.val}%</span>
                        </div>
                        <input
                          type="range"
                          min={s.label.includes('रुंदी') || s.label.includes('उंची') ? 10 : 0}
                          max={s.max}
                          value={s.val}
                          onChange={(e) => s.set(Number(e.target.value))}
                          className="w-full accent-indigo-600"
                        />
                      </div>
                    ))}
                    <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                      <label className="text-[11px] font-medium text-slate-700">
                        <div className="flex justify-between"><span>Brightness</span><span>{enhBrightness}%</span></div>
                        <input type="range" min={60} max={150} value={enhBrightness} onChange={(e) => setEnhBrightness(Number(e.target.value))} className="w-full accent-amber-500" />
                      </label>
                      <label className="text-[11px] font-medium text-slate-700">
                        <div className="flex justify-between"><span>Contrast</span><span>{enhContrast}%</span></div>
                        <input type="range" min={60} max={160} value={enhContrast} onChange={(e) => setEnhContrast(Number(e.target.value))} className="w-full accent-amber-500" />
                      </label>
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      मूळ साईज: {natSize.w} × {natSize.h} px
                    </div>
                  </>
                )}

                {mode === 'img-crop-circle' && (
                  <>
                    <label className="block text-xs font-medium text-slate-700 space-y-1">
                      <span>गोल आकार (Diameter): {circleSize}px</span>
                      <input
                        type="range"
                        min={128}
                        max={1024}
                        step={32}
                        value={circleSize}
                        onChange={(e) => setCircleSize(Number(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </label>
                    <label className="block text-xs font-medium text-slate-700 space-y-1">
                      <span>बॉर्डर जाडी: {circleBorder}px</span>
                      <input
                        type="range"
                        min={0}
                        max={30}
                        value={circleBorder}
                        onChange={(e) => setCircleBorder(Number(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </label>
                    {circleBorder > 0 && (
                      <label className="block text-xs font-medium text-slate-700 space-y-1">
                        <span>बॉर्डर रंग</span>
                        <input
                          type="color"
                          value={circleBorderColor}
                          onChange={(e) => setCircleBorderColor(e.target.value)}
                          className="w-full h-9 rounded-lg border border-slate-300 cursor-pointer"
                        />
                      </label>
                    )}
                  </>
                )}

                {mode === 'img-rotate' && (
                  <>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setRotateDeg((d) => (d + 90) % 360)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-semibold cursor-pointer"
                      >
                        <RotateCw className="w-4 h-4" />
                        <span>+90° फिरवा</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFlipH((v) => !v)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                          flipH ? 'bg-indigo-600 text-white' : 'bg-slate-100 hover:bg-slate-200'
                        }`}
                      >
                        <FlipHorizontal className="w-4 h-4" />
                        <span>आडवा फ्लिप</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFlipV((v) => !v)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                          flipV ? 'bg-indigo-600 text-white' : 'bg-slate-100 hover:bg-slate-200'
                        }`}
                      >
                        <FlipVertical className="w-4 h-4" />
                        <span>उभा फ्लिप</span>
                      </button>
                    </div>
                    <label className="block text-xs font-medium text-slate-700 space-y-1">
                      <span>अचूक कोन: {rotateDeg}°</span>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        value={rotateDeg}
                        onChange={(e) => setRotateDeg(Number(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </label>
                  </>
                )}

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    disabled={!singlePreview}
                    onClick={() =>
                      singlePreview && downloadDataUrl(singlePreview, swapExt(`${mode}-${singleName}`, 'png'))
                    }
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-4 h-4" />
                    <span>डाउनलोड PNG</span>
                  </button>
                  <label className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-medium rounded-xl cursor-pointer">
                    दुसरी इमेज निवडा
                    <input type="file" accept="image/*" onChange={handleSingleUpload} className="hidden" />
                  </label>
                </div>
              </div>

              <div className="bg-slate-100 rounded-xl p-4 flex flex-col items-center justify-center min-h-[300px] gap-3">
                {mode === 'img-crop' && singleSrc ? (
                  <>
                    <span className="text-[11px] font-semibold text-indigo-800">
                      निळा क्रॉप बॉक्स बोटा/माऊसने ड्रॅग करून हव्या त्या भागावर ठेवा
                    </span>
                    <div
                      ref={cropStageRef}
                      onPointerMove={(e) => {
                        if (!cropDragRef.current || !cropStageRef.current) return;
                        const rect = cropStageRef.current.getBoundingClientRect();
                        const dxPct = ((e.clientX - cropDragRef.current.startX) / rect.width) * 100;
                        const dyPct = ((e.clientY - cropDragRef.current.startY) / rect.height) * 100;
                        setCropX(Math.max(0, Math.min(100 - cropW, Math.round(cropDragRef.current.origX + dxPct))));
                        setCropY(Math.max(0, Math.min(100 - cropH, Math.round(cropDragRef.current.origY + dyPct))));
                      }}
                      onPointerUp={() => { cropDragRef.current = null; }}
                      onPointerLeave={() => { cropDragRef.current = null; }}
                      className="relative inline-block overflow-hidden rounded-lg shadow-sm border border-slate-300 select-none touch-none"
                    >
                      <img
                        src={singleSrc}
                        alt="Crop source"
                        className="max-h-[340px] max-w-full block pointer-events-none"
                      />
                      <div
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          (e.target as HTMLElement).setPointerCapture(e.pointerId);
                          cropDragRef.current = { startX: e.clientX, startY: e.clientY, origX: cropX, origY: cropY };
                        }}
                        className="absolute border-2 border-indigo-500 bg-indigo-500/15 shadow-[0_0_0_9999px_rgba(15,23,42,0.45)] cursor-move"
                        style={{
                          left: `${cropX}%`,
                          top: `${cropY}%`,
                          width: `${cropW}%`,
                          height: `${cropH}%`,
                        }}
                      />
                    </div>
                  </>
                ) : (
                  singlePreview && (
                    <img
                      src={singlePreview}
                      alt="Processed preview"
                      className="max-h-[340px] max-w-full object-contain rounded-lg shadow-sm"
                    />
                  )
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
