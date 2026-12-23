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
} from 'lucide-react';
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
} from '../../utils/documentScanMath';
import { prepareImageForAi, runAiOcr } from '../../utils/aiClient';

type FilterMode = 'original' | 'magic' | 'xerox' | 'color';

interface ScanQueueItem {
  id: string;
  name: string;
  dataUrl: string;
}

const DEFAULT_CORNERS: [Point2D, Point2D, Point2D, Point2D] = [
  { x: 0.06, y: 0.06 },
  { x: 0.94, y: 0.06 },
  { x: 0.94, y: 0.94 },
  { x: 0.06, y: 0.94 },
];

export const DocumentScannerTool: React.FC = () => {
  const [rawSourceSrc, setRawSourceSrc] = useState<string>('');
  const [sourceSrc, setSourceSrc] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [outputSrc, setOutputSrc] = useState<string>('');
  const [filterMode, setFilterMode] = useState<FilterMode>('magic');
  const [brightness, setBrightness] = useState<number>(102);
  const [contrast, setContrast] = useState<number>(126);
  const [shadowRemoval, setShadowRemoval] = useState<number>(82);
  const [sharpen, setSharpen] = useState<number>(35);
  const [threshold, setThreshold] = useState<number>(16); // Bradley-Roth local delta %
  const [rotateDeg, setRotateDeg] = useState<number>(0);
  const [busy, setBusy] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [infoMsg, setInfoMsg] = useState<string>('');

  // 4-Corner Perspective Crop
  const [isCropping, setIsCropping] = useState<boolean>(false);
  const [corners, setCorners] = useState<[Point2D, Point2D, Point2D, Point2D]>(DEFAULT_CORNERS);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const cropBoxRef = useRef<HTMLDivElement | null>(null);

  // Multi-Page Scan Queue
  const [scanQueue, setScanQueue] = useState<ScanQueueItem[]>([]);

  // Gemini AI OCR state
  const [isRunningOcr, setIsRunningOcr] = useState<boolean>(false);
  const [ocrText, setOcrText] = useState<string>('');
  const [ocrError, setOcrError] = useState<string>('');
  const [copiedOcr, setCopiedOcr] = useState<boolean>(false);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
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
    setIsCropping(false);
    setRotateDeg(0);
    setCorners(DEFAULT_CORNERS);
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const src = reader.result as string;
      setRawSourceSrc(src);
      setSourceSrc(src);
    };
    reader.readAsDataURL(file);
  };

  const applyPreset = (mode: FilterMode) => {
    setFilterMode(mode);
    if (mode === 'original') {
      setBrightness(100);
      setContrast(100);
      setShadowRemoval(0);
      setSharpen(0);
    } else if (mode === 'magic') {
      setBrightness(102);
      setContrast(126);
      setShadowRemoval(82);
      setSharpen(35);
    } else if (mode === 'xerox') {
      setBrightness(100);
      setContrast(130);
      setShadowRemoval(90);
      setThreshold(16);
      setSharpen(0);
    } else if (mode === 'color') {
      setBrightness(104);
      setContrast(118);
      setShadowRemoval(55);
      setSharpen(25);
    }
  };

  const processScan = useCallback(async () => {
    if (!sourceSrc) return;
    setBusy(true);
    try {
      const img = await loadImage(sourceSrc);
      const maxDim = 1500;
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
    }, 100);
    return () => window.clearTimeout(t);
  }, [sourceSrc, isCropping, processScan]);

  // Pointer handlers for 4-corner perspective dragging
  const handleCornerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingIdx === null || !cropBoxRef.current) return;
    const rect = cropBoxRef.current.getBoundingClientRect();
    const nx = Math.max(0.01, Math.min(0.99, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0.01, Math.min(0.99, (e.clientY - rect.top) / rect.height));
    setCorners((prev) => {
      const next: [Point2D, Point2D, Point2D, Point2D] = [...prev] as [Point2D, Point2D, Point2D, Point2D];
      next[draggingIdx] = { x: nx, y: ny };
      return next;
    });
  };

  const handleApplyPerspectiveCrop = async () => {
    if (!rawSourceSrc) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const img = await loadImage(rawSourceSrc);
      const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, c.width, c.height);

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

  const handleAddToQueue = () => {
    if (!outputSrc) return;
    setScanQueue((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: fileName || `Page ${prev.length + 1}`,
        dataUrl: outputSrc,
      },
    ]);
    setInfoMsg(`पान #${scanQueue.length + 1} PDF यादीत जोडले!`);
  };

  const handleDownloadPdf = async (useQueue = false) => {
    const pages = useQueue && scanQueue.length > 0 ? scanQueue.map((q) => q.dataUrl) : outputSrc ? [outputSrc] : [];
    if (!pages.length) return;
    try {
      const pdf = await PDFDocument.create();
      const pageW = 595.28;
      const pageH = 841.89;
      const margin = 16;
      const availW = pageW - margin * 2;
      const availH = pageH - margin * 2;
      for (const src of pages) {
        const jpg = await pdf.embedJpg(dataUrlToUint8Array(src));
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
      }
      const bytes = await pdf.save();
      const base = (fileName || 'scanned_doc').replace(/\.[^.]+$/, '');
      downloadBlob(
        new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }),
        pages.length > 1 ? `scanned_${pages.length}_pages_A4.pdf` : `${base}_clean_A4.pdf`
      );
    } catch {
      setErrorMsg('A4 PDF तयार करताना त्रुटी आली.');
    }
  };

  const handlePrint = () => {
    if (!outputSrc) return;
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) return;
    doc.open();
    doc.write(`<!doctype html><html><head><title>Print Document</title><style>
      @page { size: A4; margin: 8mm; }
      body { margin: 0; display: flex; justify-content: center; }
      img { max-width: 100%; max-height: 280mm; object-fit: contain; }
    </style></head><body><img src="${outputSrc}" onload="setTimeout(function(){ window.focus(); window.print(); }, 120);" /></body></html>`);
    doc.close();
    window.setTimeout(() => iframe.remove(), 60000);
  };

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

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              AI डॉक्युमेंट स्कॅनर व झेरॉक्स क्लीनर Pro
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 border border-indigo-200 inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Shadow Clean + 4-Corner + AI OCR
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            मोबाईलने काढलेले काळे/वाकडे दाखले, 7/12, मार्कशीट CamScanner सारखे स्वच्छ करा व मराठी/इंग्रजी मजकूर AI ने टाईप करून घ्या.
          </p>
        </div>

        {outputSrc && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRunAiOcr}
              disabled={isRunningOcr}
              className="px-3 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              {isRunningOcr ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              AI मजकूर वाचा (OCR)
            </button>
            <button
              type="button"
              onClick={handleAddToQueue}
              className="px-3 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              पान जोडा ({scanQueue.length})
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
              onClick={handlePrint}
              className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              प्रिंट
            </button>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="mx-5 mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {infoMsg && !errorMsg && (
        <div className="mx-5 mt-4 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{infoMsg}</span>
        </div>
      )}

      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Controls */}
        <div className="lg:col-span-4 space-y-4">
          <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-xl cursor-pointer bg-slate-50 text-center">
            <Upload className="w-5 h-5 text-indigo-600 mb-1" />
            <span className="text-xs font-bold text-slate-900 truncate max-w-full">
              {fileName || 'कागदपत्राचा फोटो निवडा'}
            </span>
            <span className="text-[11px] text-slate-500 mt-0.5">JPG, PNG, WEBP</span>
            <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          </label>

          {rawSourceSrc && (
            <div className="flex gap-2">
              {!isCropping ? (
                <button
                  type="button"
                  onClick={() => setIsCropping(true)}
                  className="flex-1 py-2 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-900 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5"
                >
                  <Crop className="w-3.5 h-3.5" />
                  ४-कोन सरळ करा (Perspective)
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleApplyPerspectiveCrop}
                    className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    सरळ करून सेव्ह करा
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCropping(false)}
                    className="px-3 py-2 bg-slate-200 text-slate-700 text-xs font-bold rounded-lg"
                  >
                    रद्द
                  </button>
                </>
              )}
            </div>
          )}

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-900">स्कॅन फिल्टर निवडा</div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'magic', label: 'मॅजिक क्लीन', sub: 'सावली काढून पांढरा कागद' },
                { id: 'xerox', label: 'झेरॉक्स B&W', sub: 'Adaptive Crisp Text' },
                { id: 'color', label: 'कलर एन्हान्स', sub: 'रंगीत दाखले व स्टॅम्प' },
                { id: 'original', label: 'मूळ फोटो', sub: 'बदल नाही' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => applyPreset(m.id as FilterMode)}
                  className={`p-2.5 rounded-lg border text-left cursor-pointer ${
                    filterMode === m.id
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-800 hover:border-slate-400'
                  }`}
                >
                  <div className="text-xs font-bold">{m.label}</div>
                  <div className={`text-[10px] ${filterMode === m.id ? 'text-slate-300' : 'text-slate-500'}`}>
                    {m.sub}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-slate-200 text-xs">
            {filterMode !== 'original' && (
              <label className="block space-y-1">
                <div className="flex justify-between font-medium text-slate-700">
                  <span>सावली काढा (Shadow Removal)</span>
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
                <span>ब्राइटनेस</span>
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
                <span>कॉन्ट्रास्ट</span>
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
                  <span>अक्षर ठळकपणा (Adaptive Threshold)</span>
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
                    <span>अक्षर स्पष्टता (Sharpen)</span>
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
                <span>कोन सरळ करा (Rotate)</span>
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
                min={-15}
                max={15}
                step={0.5}
                value={rotateDeg > 15 ? 0 : rotateDeg}
                onChange={(e) => setRotateDeg(Number(e.target.value))}
                className="w-full accent-slate-900"
              />
            </div>
          </div>

          {/* Multi-Page Scan Queue */}
          {scanQueue.length > 0 && (
            <div className="border border-amber-200 bg-amber-50/70 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-950">
                  जोडलेली पाने ({scanQueue.length})
                </span>
                <button
                  type="button"
                  onClick={() => handleDownloadPdf(true)}
                  className="px-2.5 py-1 bg-slate-900 text-white text-[11px] font-bold rounded flex items-center gap-1"
                >
                  <FileText className="w-3 h-3" />
                  एकत्र A4 PDF
                </button>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {scanQueue.map((item, idx) => (
                  <div key={item.id} className="relative shrink-0 w-14 border border-amber-300 rounded bg-white p-0.5">
                    <img src={item.dataUrl} alt={`Page ${idx + 1}`} className="w-full h-16 object-cover rounded-sm" />
                    <span className="text-[9px] font-bold text-slate-700 block text-center">P{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => setScanQueue((prev) => prev.filter((q) => q.id !== item.id))}
                      className="absolute -top-1.5 -right-1.5 bg-red-600 text-white rounded-full p-0.5"
                      title="काढा"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Canvas + OCR */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 flex items-center justify-center min-h-[460px] relative">
            {busy && (
              <div className="absolute top-3 right-3 z-20 bg-white border border-slate-200 px-2.5 py-1 rounded-md text-[11px] text-slate-700 flex items-center gap-1.5 shadow-sm">
                <RefreshCw className="w-3 h-3 animate-spin" />
                प्रोसेस होत आहे...
              </div>
            )}

            {isCropping && rawSourceSrc ? (
              <div className="space-y-2 text-center">
                <p className="text-xs font-bold text-indigo-900 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-lg inline-block">
                  कागदपत्राच्या ४ कोपऱ्यांवर निळे गोल ओढून ठेवा आणि "सरळ करून सेव्ह करा" दाबा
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
                    className="max-h-[500px] max-w-full block pointer-events-none"
                  />
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  >
                    <polygon
                      points={svgPoints}
                      fill="rgba(79,70,229,0.16)"
                      stroke="#4f46e5"
                      strokeWidth="0.6"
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
                      className="absolute w-6 h-6 -ml-3 -mt-3 rounded-full bg-indigo-600 border-2 border-white shadow-md cursor-grab active:cursor-grabbing"
                      style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%` }}
                      aria-label={`Corner ${idx + 1}`}
                    />
                  ))}
                </div>
              </div>
            ) : outputSrc ? (
              <img
                src={outputSrc}
                alt="Cleaned scanned document"
                className="max-h-[540px] object-contain bg-white shadow-md border border-slate-300"
              />
            ) : (
              <div className="text-center text-slate-500">
                <ScanLine className="w-10 h-10 mx-auto mb-2 text-slate-400" />
                <p className="text-sm font-semibold text-slate-700">कागदपत्राचा फोटो अपलोड करा</p>
                <p className="text-xs text-slate-500 mt-1">
                  अंधार/सावली आपोआप निघून जाईल, ४-कोन सरळ करता येतील व AI ने मजकूर कॉपी करता येईल.
                </p>
              </div>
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
                    className="px-2.5 py-1 bg-white border border-purple-300 rounded-lg text-xs font-bold text-purple-900 flex items-center gap-1"
                  >
                    {copiedOcr ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedOcr ? 'कॉपी झाले!' : 'कॉपी करा'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadOcrWord}
                    className="px-2.5 py-1 bg-indigo-600 text-white rounded-lg text-xs font-bold flex items-center gap-1"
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
    </div>
  );
};
