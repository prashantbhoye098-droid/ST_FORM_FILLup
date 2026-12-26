import React, { useState } from 'react';
import JSZip from 'jszip';
import {
  FileImage,
  Upload,
  Download,
  RefreshCw,
  Image as ImageIcon,
  Archive,
  AlertCircle,
  KeyRound,
  Sparkles
} from 'lucide-react';
import { renderAllPdfPages, RenderedPdfPage, isPdfPasswordError, getPdfPageCount } from '../../utils/pdfWorker';
import { downloadDataUrl, downloadBlob, dataUrlToUint8Array } from '../../utils/imageProcessors';

function parseRange(text: string, max: number): number[] {
  if (!text.trim()) return [];
  const set = new Set<number>();
  text.split(/[,;\s]+/).filter(Boolean).forEach((part) => {
    if (part.includes('-')) {
      const [a, b] = part.split('-').map(Number);
      if (Number.isFinite(a) && Number.isFinite(b) && a >= 1) {
        for (let i = Math.floor(a); i <= Math.min(max, Math.floor(b)); i++) set.add(i);
      }
    } else {
      const n = Number(part);
      if (Number.isFinite(n) && n >= 1 && n <= max) set.add(Math.floor(n));
    }
  });
  return Array.from(set).sort((a, b) => a - b);
}

export const PdfToJpgTool: React.FC = () => {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [rawBytes, setRawBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [renderedPages, setRenderedPages] = useState<RenderedPdfPage[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<string>('');
  const [format, setFormat] = useState<'image/jpeg' | 'image/png'>('image/jpeg');
  const [scale, setScale] = useState<number>(2.0);
  const [quality, setQuality] = useState<number>(92);
  const [rangeText, setRangeText] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [needsPassword, setNeedsPassword] = useState<boolean>(false);
  const [pdfPassword, setPdfPassword] = useState<string>('');
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const loadFile = async (file: File) => {
    setSourceFile(file);
    setRenderedPages([]);
    setErrorMsg('');
    setPdfPassword('');
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      setRawBytes(bytes);
      const count = await getPdfPageCount(bytes);
      setPageCount(count);
      setNeedsPassword(false);
    } catch (err) {
      if (isPdfPasswordError(err)) {
        setNeedsPassword(true);
        setErrorMsg('ही PDF पासवर्डने लॉक आहे — पासवर्ड टाकून अनलॉक करा.');
      } else {
        setErrorMsg('वैध PDF फाईल निवडा.');
      }
    }
  };

  const handleConvert = async () => {
    if (!rawBytes) return;
    setIsProcessing(true);
    setErrorMsg('');
    setProgress('PDF पाने लोड होत आहेत...');
    try {
      const selected = parseRange(rangeText, pageCount);
      const pages = await renderAllPdfPages(
        rawBytes,
        scale,
        format,
        quality / 100,
        (curr, tot) => setProgress(`पान ${curr} / ${tot} रूपांतरित होत आहे...`),
        {
          password: pdfPassword || undefined,
          pageNumbers: selected.length > 0 ? selected : undefined
        }
      );
      setRenderedPages(pages);
    } catch (err) {
      if (isPdfPasswordError(err)) {
        setNeedsPassword(true);
        setErrorMsg('चुकीचा पासवर्ड! पुन्हा तपासून टाका.');
      } else {
        setErrorMsg('PDF मधून फोटो बनवताना त्रुटी आली.');
      }
    } finally {
      setIsProcessing(false);
      setProgress('');
    }
  };

  const handleDownloadZip = async () => {
    if (!renderedPages.length) return;
    const zip = new JSZip();
    const ext = format === 'image/jpeg' ? 'jpg' : 'png';
    const base = (sourceFile?.name || 'document').replace(/\.pdf$/i, '');
    renderedPages.forEach((p) => {
      zip.file(`${base}_page_${p.pageNumber}.${ext}`, dataUrlToUint8Array(p.dataUrl));
    });
    const blob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(blob, `${base}_images.zip`);
  };

  const ext = format === 'image/jpeg' ? 'jpg' : 'png';

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="px-5 py-4 bg-gradient-to-r from-orange-900 via-amber-800 to-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-200 mb-0.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>PRO+ · HD DPI · पेज रेंज · ZIP डाउनलोड · पासवर्ड अनलॉक</span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold flex items-center gap-2">
            <FileImage className="w-5 h-5" />
            PDF to JPG / PNG कन्व्हर्टर
          </h2>
        </div>

        {renderedPages.length > 0 && (
          <button
            type="button"
            onClick={handleDownloadZip}
            className="px-4 py-2 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            <Archive className="w-4 h-4" />
            सर्व {renderedPages.length} पाने ZIP डाउनलोड
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="mx-5 mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="p-5 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <label
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f) loadFile(f);
            }}
            className={`lg:col-span-4 flex flex-col items-center justify-center p-4 border-2 border-dashed rounded-xl cursor-pointer text-center ${
              isDragging ? 'border-orange-500 bg-orange-50' : 'border-orange-300 bg-slate-50 dark:bg-slate-800/60 hover:border-orange-500'
            }`}
          >
            <Upload className="w-6 h-6 text-orange-600 mb-1" />
            <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-full">
              {sourceFile ? `${sourceFile.name} (${pageCount} पाने)` : 'PDF फाईल ड्रॉप करा किंवा निवडा'}
            </span>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) loadFile(f);
                e.target.value = '';
              }}
              className="hidden"
            />
          </label>

          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold text-slate-500 mb-1">फॉरमॅट</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as 'image/jpeg' | 'image/png')}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
            >
              <option value="image/jpeg">JPG (लहान साईज)</option>
              <option value="image/png">PNG (उच्च स्पष्टता)</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold text-slate-500 mb-1">क्वालिटी / DPI</label>
            <select
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
            >
              <option value={1.2}>वेगवान (72-100 DPI)</option>
              <option value={2.0}>HD (150-200 DPI)</option>
              <option value={3.0}>प्रिंट अल्ट्रा HD (300 DPI)</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold text-slate-500 mb-1">पाने निवडा (उदा. 1-3, 5)</label>
            <input
              type="text"
              value={rangeText}
              onChange={(e) => setRangeText(e.target.value)}
              placeholder="सर्व पाने"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div className="lg:col-span-2">
            <button
              type="button"
              disabled={!rawBytes || isProcessing}
              onClick={handleConvert}
              className="w-full py-2.5 bg-orange-600 hover:bg-orange-700 disabled:bg-slate-300 text-white text-xs font-extrabold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {isProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
              <span>{isProcessing ? 'होत आहे...' : 'कन्व्हर्ट करा'}</span>
            </button>
          </div>
        </div>

        {needsPassword && rawBytes && (
          <div className="flex gap-2 max-w-md p-3 rounded-xl bg-amber-50 border border-amber-300">
            <KeyRound className="w-4 h-4 text-amber-700 mt-1.5 shrink-0" />
            <input
              type="password"
              value={pdfPassword}
              onChange={(e) => setPdfPassword(e.target.value)}
              placeholder="PDF पासवर्ड"
              className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-amber-300 rounded-lg"
            />
            <button
              type="button"
              onClick={async () => {
                try {
                  const cnt = await getPdfPageCount(rawBytes, pdfPassword);
                  setPageCount(cnt);
                  setNeedsPassword(false);
                  setErrorMsg('');
                } catch {
                  setErrorMsg('चुकीचा पासवर्ड!');
                }
              }}
              className="px-3 py-1.5 bg-amber-600 text-white text-xs font-bold rounded-lg cursor-pointer"
            >
              अनलॉक
            </button>
          </div>
        )}

        {format === 'image/jpeg' && (
          <div className="max-w-xs flex items-center gap-3 text-xs">
            <span className="font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">JPG क्वालिटी: {quality}%</span>
            <input
              type="range"
              min={40}
              max={100}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full accent-orange-600"
            />
          </div>
        )}

        {isProcessing && (
          <div className="text-center py-6 text-xs font-bold text-orange-700 flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>{progress}</span>
          </div>
        )}

        {renderedPages.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {renderedPages.map((p) => (
              <div key={p.pageNumber} className="border border-slate-200 dark:border-slate-700 rounded-xl p-2 bg-slate-50 dark:bg-slate-800 space-y-2">
                <img src={p.dataUrl} alt={`Page ${p.pageNumber}`} className="w-full h-44 object-contain bg-white rounded-lg border border-slate-200" />
                <div className="flex items-center justify-between text-[11px] px-1">
                  <span className="font-bold text-slate-700 dark:text-slate-200">पान {p.pageNumber}</span>
                  <button
                    type="button"
                    onClick={() => downloadDataUrl(p.dataUrl, `${sourceFile?.name.replace(/\.pdf$/i, '') || 'doc'}_page_${p.pageNumber}.${ext}`)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-600 text-white font-bold cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    .{ext.toUpperCase()}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
