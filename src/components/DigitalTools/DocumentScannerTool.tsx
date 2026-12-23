import React, { useState, useEffect, useCallback } from 'react';
import {
  ScanLine,
  Upload,
  Download,
  Printer,
  RotateCw,
  FileText,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import {
  enhanceImageDataUrl,
  downloadDataUrl,
  downloadBlob,
  dataUrlToUint8Array
} from '../../utils/imageProcessors';

type FilterMode = 'original' | 'magic' | 'xerox' | 'color';

export const DocumentScannerTool: React.FC = () => {
  const [sourceSrc, setSourceSrc] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [outputSrc, setOutputSrc] = useState<string>('');
  const [filterMode, setFilterMode] = useState<FilterMode>('magic');
  const [brightness, setBrightness] = useState<number>(118);
  const [contrast, setContrast] = useState<number>(145);
  const [saturation, setSaturation] = useState<number>(95);
  const [threshold, setThreshold] = useState<number>(152);
  const [rotateDeg, setRotateDeg] = useState<number>(0);
  const [busy, setBusy] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('कृपया JPG, PNG किंवा WEBP फोटो निवडा.');
      return;
    }
    setErrorMsg('');
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setSourceSrc(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const applyPreset = (mode: FilterMode) => {
    setFilterMode(mode);
    if (mode === 'original') {
      setBrightness(100);
      setContrast(100);
      setSaturation(100);
    } else if (mode === 'magic') {
      setBrightness(118);
      setContrast(145);
      setSaturation(90);
    } else if (mode === 'xerox') {
      setBrightness(115);
      setContrast(155);
      setSaturation(0);
      setThreshold(152);
    } else if (mode === 'color') {
      setBrightness(112);
      setContrast(130);
      setSaturation(125);
    }
  };

  const processScan = useCallback(async () => {
    if (!sourceSrc) return;
    setBusy(true);
    try {
      const out = await enhanceImageDataUrl(
        sourceSrc,
        {
          brightness,
          contrast,
          saturation,
          rotateDeg,
          grayscale: filterMode === 'xerox',
          bwThreshold: filterMode === 'xerox' ? threshold : null
        },
        'image/jpeg',
        0.93
      );
      setOutputSrc(out);
    } catch {
      setErrorMsg('डॉक्युमेंट प्रोसेस करताना त्रुटी आली.');
    } finally {
      setBusy(false);
    }
  }, [sourceSrc, brightness, contrast, saturation, rotateDeg, filterMode, threshold]);

  useEffect(() => {
    if (!sourceSrc) return;
    const t = setTimeout(() => {
      void processScan();
    }, 120);
    return () => clearTimeout(t);
  }, [sourceSrc, processScan]);

  const handleDownloadPdf = async () => {
    if (!outputSrc) return;
    try {
      const pdf = await PDFDocument.create();
      const jpg = await pdf.embedJpg(dataUrlToUint8Array(outputSrc));
      const pageW = 595.28;
      const pageH = 841.89;
      const margin = 18;
      const availW = pageW - margin * 2;
      const availH = pageH - margin * 2;
      const ratio = Math.min(availW / jpg.width, availH / jpg.height);
      const drawW = jpg.width * ratio;
      const drawH = jpg.height * ratio;
      const page = pdf.addPage([pageW, pageH]);
      page.drawImage(jpg, {
        x: (pageW - drawW) / 2,
        y: (pageH - drawH) / 2,
        width: drawW,
        height: drawH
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
    </style></head><body><img src="${outputSrc}" /></body></html>`);
    doc.close();
    iframe.onload = () => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => document.body.removeChild(iframe), 1500);
    };
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            डॉक्युमेंट स्कॅन व झेरॉक्स क्लीनर
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            मोबाईलने काढलेले काळे/धूसर दाखले, 7/12, मार्कशीट स्वच्छ करून झेरॉक्स किंवा A4 PDF बनवा
          </p>
        </div>

        {outputSrc && (
          <div className="flex flex-wrap gap-2">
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
              onClick={handleDownloadPdf}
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

      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-5">
          <label className="flex flex-col items-center justify-center p-4 border border-dashed border-slate-300 hover:border-slate-500 rounded-xl cursor-pointer bg-slate-50 text-center">
            <Upload className="w-5 h-5 text-slate-700 mb-1" />
            <span className="text-xs font-semibold text-slate-900 truncate max-w-full">
              {fileName || 'कागदपत्राचा फोटो निवडा'}
            </span>
            <span className="text-[11px] text-slate-500 mt-0.5">JPG, PNG, WEBP</span>
            <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          </label>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-900">स्कॅन फिल्टर निवडा</div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'magic', label: 'मॅजिक क्लीन', sub: 'उत्कृष्ट स्पष्टता' },
                { id: 'xerox', label: 'झेरॉक्स B&W', sub: 'स्वच्छ काळा-पांढरा' },
                { id: 'color', label: 'कलर एन्हान्स', sub: 'रंगीत दाखले' },
                { id: 'original', label: 'मूळ फोटो', sub: 'बदल नाही' }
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
                  <div className="text-xs font-semibold">{m.label}</div>
                  <div className={`text-[10px] ${filterMode === m.id ? 'text-slate-300' : 'text-slate-500'}`}>
                    {m.sub}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-200 text-xs">
            <label className="block space-y-1">
              <div className="flex justify-between font-medium text-slate-700">
                <span>ब्राइटनेस</span>
                <span className="font-mono tabular-nums">{brightness}%</span>
              </div>
              <input
                type="range"
                min={60}
                max={190}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-full accent-slate-900"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between font-medium text-slate-700">
                <span>कॉन्ट्रास्ट</span>
                <span className="font-mono tabular-nums">{contrast}%</span>
              </div>
              <input
                type="range"
                min={70}
                max={210}
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-full accent-slate-900"
              />
            </label>

            {filterMode === 'xerox' && (
              <label className="block space-y-1">
                <div className="flex justify-between font-medium text-slate-700">
                  <span>झेरॉक्स काळेपणा (Threshold)</span>
                  <span className="font-mono tabular-nums">{threshold}</span>
                </div>
                <input
                  type="range"
                  min={80}
                  max={215}
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                  className="w-full accent-slate-900"
                />
              </label>
            )}

            <div className="space-y-1">
              <div className="flex items-center justify-between font-medium text-slate-700">
                <span>कोन सरळ करा (Rotate)</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono tabular-nums">{rotateDeg}°</span>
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
        </div>

        <div className="lg:col-span-8 bg-slate-100 border border-slate-200 rounded-xl p-5 flex items-center justify-center min-h-[460px] relative">
          {busy && (
            <div className="absolute top-3 right-3 bg-white border border-slate-200 px-2.5 py-1 rounded-md text-[11px] text-slate-700 flex items-center gap-1.5">
              <RefreshCw className="w-3 h-3 animate-spin" />
              क्लीन होत आहे...
            </div>
          )}
          {outputSrc ? (
            <img
              src={outputSrc}
              alt="Cleaned scanned document"
              className="max-h-[540px] object-contain bg-white shadow-md border border-slate-300"
            />
          ) : (
            <div className="text-center text-slate-500">
              <ScanLine className="w-10 h-10 mx-auto mb-2 text-slate-400" />
              <p className="text-sm font-semibold text-slate-700">कागदपत्राचा फोटो अपलोड करा</p>
              <p className="text-xs text-slate-500 mt-1">जास्तीचा काळा रंग निघून जाऊन झेरॉक्ससारखी स्वच्छ प्रत तयार होईल.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
