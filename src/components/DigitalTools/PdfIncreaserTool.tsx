import React, { useState } from 'react';
import { ArrowUpRight, Upload, Download, CheckCircle2, FileText, ArrowRight, AlertCircle, KeyRound, Sparkles } from 'lucide-react';
import { padPdfToTargetKb, downloadBlob } from '../../utils/imageProcessors';
import { getPdfPageCount, isPdfPasswordError, formatBytes } from '../../utils/pdfWorker';

const PRESETS = [
  { label: '100 KB', kb: 100 },
  { label: '200 KB', kb: 200 },
  { label: '300 KB', kb: 300 },
  { label: '500 KB', kb: 500 },
  { label: '1 MB', kb: 1024 },
  { label: '2 MB', kb: 2048 },
  { label: '5 MB', kb: 5120 }
];

export const PdfIncreaserTool: React.FC = () => {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [originalBytes, setOriginalBytes] = useState<Uint8Array | null>(null);
  const [originalKb, setOriginalKb] = useState<number>(0);
  const [pageCount, setPageCount] = useState<number>(0);
  const [unit, setUnit] = useState<'KB' | 'MB'>('KB');
  const [targetKb, setTargetKb] = useState<number>(200);
  const [increasedBytes, setIncreasedBytes] = useState<Uint8Array | null>(null);
  const [increasedBytesLen, setIncreasedBytesLen] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [needsPassword, setNeedsPassword] = useState<boolean>(false);
  const [pdfPassword, setPdfPassword] = useState<string>('');
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const loadMeta = async (uint8: Uint8Array, pw?: string) => {
    setErrorMsg('');
    try {
      const count = await getPdfPageCount(uint8, pw || undefined);
      setPageCount(count);
      setNeedsPassword(false);
    } catch (err) {
      if (isPdfPasswordError(err)) {
        setNeedsPassword(true);
        setErrorMsg('ही PDF पासवर्डने लॉक आहे — पासवर्ड टाकून अनलॉक करा.');
      } else {
        setErrorMsg('PDF लोड करताना त्रुटी आली. कृपया वैध PDF निवडा.');
      }
    }
  };

  const ingestFile = async (file: File) => {
    setSourceFile(file);
    const kb = Math.max(1, Math.round(file.size / 1024));
    setOriginalKb(kb);
    setTargetKb(Math.max(100, kb + 100));
    setIncreasedBytes(null);
    setErrorMsg('');
    setPdfPassword('');

    try {
      const uint8 = new Uint8Array(await file.arrayBuffer());
      setOriginalBytes(uint8);
      await loadMeta(uint8);
    } catch {
      setErrorMsg('फाईल वाचताना त्रुटी आली.');
    }
  };

  const handleIncrease = () => {
    if (!originalBytes) return;
    setErrorMsg('');
    if (targetKb <= originalKb) {
      setErrorMsg(`टार्गेट साईज मूळ साईजपेक्षा (${originalKb} KB) जास्त असावी.`);
      return;
    }

    try {
      const padded = padPdfToTargetKb(originalBytes, targetKb);
      setIncreasedBytes(padded);
      setIncreasedBytesLen(padded.length);
    } catch {
      setErrorMsg('PDF साईज वाढवताना त्रुटी आली.');
    }
  };

  const handleDownload = () => {
    if (!increasedBytes) return;
    const kb = Math.round(increasedBytesLen / 1024);
    downloadBlob(
      new Blob([increasedBytes as unknown as BlobPart], { type: 'application/pdf' }),
      `increased_${kb}kb_${sourceFile?.name || 'document.pdf'}`
    );
  };

  const displayVal = unit === 'KB' ? targetKb : Number((targetKb / 1024).toFixed(2));

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="px-5 py-4 bg-gradient-to-r from-indigo-900 via-blue-900 to-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-indigo-200 mb-0.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>PRO+ · १००% सुरक्षित व क्वालिटी न बदलता साईज वाढवा</span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold flex items-center gap-2">
            <ArrowUpRight className="w-5 h-5" />
            PDF साईज इन्क्रीझर (KB → MB)
          </h2>
        </div>

        {increasedBytes && (
          <button
            type="button"
            onClick={handleDownload}
            className="px-4 py-2 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            डाउनलोड ({formatBytes(increasedBytesLen)})
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="mx-5 mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4">
          <label
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f) ingestFile(f);
            }}
            className={`flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-xl cursor-pointer text-center transition-all ${
              isDragging ? 'border-indigo-500 bg-indigo-50' : 'border-indigo-300 hover:border-indigo-500 bg-slate-50 dark:bg-slate-800/60'
            }`}
          >
            <Upload className="w-7 h-7 text-indigo-600 mb-1.5" />
            <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-full">
              {sourceFile ? sourceFile.name : 'PDF फाईल ड्रॉप करा किंवा निवडा'}
            </span>
            {originalKb > 0 && (
              <span className="text-[11px] font-mono text-indigo-700 dark:text-indigo-300 mt-1 tabular-nums">
                मूळ साईज: {formatBytes(originalKb * 1024)} · {pageCount} पाने
              </span>
            )}
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) ingestFile(f);
                e.target.value = '';
              }}
              className="hidden"
            />
          </label>

          {needsPassword && originalBytes && (
            <div className="flex gap-2 p-3 rounded-xl bg-amber-50 border border-amber-300">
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
                onClick={() => loadMeta(originalBytes, pdfPassword)}
                className="px-3 py-1.5 bg-amber-600 text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                अनलॉक
              </button>
            </div>
          )}

          <div className="space-y-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 dark:text-white">नवीन हवी असलेली साईज</span>
              <div className="inline-flex bg-slate-200 dark:bg-slate-700 p-0.5 rounded-lg">
                {(['KB', 'MB'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnit(u)}
                    className={`px-3 py-1 text-[11px] font-bold rounded-md cursor-pointer ${
                      unit === u ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="number"
              min={unit === 'KB' ? originalKb + 1 : 0.1}
              step={unit === 'KB' ? 10 : 0.1}
              value={displayVal}
              onChange={(e) => {
                const v = Number(e.target.value) || 0;
                setTargetKb(unit === 'KB' ? Math.round(v) : Math.round(v * 1024));
              }}
              className="w-full px-3 py-2 text-lg font-mono font-extrabold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
            />

            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setUnit(p.kb >= 1024 ? 'MB' : 'KB');
                    setTargetKb(p.kb);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold font-mono border cursor-pointer ${
                    targetKb === p.kb
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={!originalBytes}
            onClick={handleIncrease}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-extrabold rounded-xl cursor-pointer"
          >
            PDF साईज वाढवा ({formatBytes(targetKb * 1024)} करा)
          </button>
        </div>

        <div className="lg:col-span-7 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
          {increasedBytes ? (
            <div className="space-y-5 w-full max-w-md">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                PDF साईज यशस्वीरित्या वाढवली!
              </h3>
              <div className="flex items-center justify-center gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-4">
                <div>
                  <div className="text-[11px] text-slate-500">पूर्वीची</div>
                  <div className="text-lg font-mono font-bold text-slate-600 tabular-nums">{formatBytes(originalKb * 1024)}</div>
                </div>
                <ArrowRight className="w-5 h-5 text-indigo-500" />
                <div>
                  <div className="text-[11px] text-emerald-600 font-bold">नवीन साईज</div>
                  <div className="text-2xl font-mono font-extrabold text-emerald-600 tabular-nums">{formatBytes(increasedBytesLen)}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDownload}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                वाढवलेली PDF डाउनलोड करा
              </button>
            </div>
          ) : (
            <div className="space-y-2 text-slate-500">
              <FileText className="w-11 h-11 mx-auto text-slate-400" />
              <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                100 KB, 500 KB, 1 MB किंवा कोणतीही अचूक साईज मिळवा
              </div>
              <p className="text-xs max-w-sm mx-auto">
                शासकीय पोर्टल किंवा कॉलेज फॉर्ममध्ये किमान फाईल साईजची अट असल्यास हे सुरक्षित PDF-Comment तंत्राने मजकूर न बिघडवता साईज वाढवते.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
