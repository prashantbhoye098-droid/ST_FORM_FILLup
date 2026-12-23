import React, { useState } from 'react';
import {
  Layers,
  Upload,
  Download,
  Trash2,
  ArrowUp,
  ArrowDown,
  RotateCw,
  RefreshCw,
  AlertCircle,
  KeyRound,
  Scissors,
  Plus
} from 'lucide-react';
import { PDFDocument, degrees } from 'pdf-lib';
import {
  getPdfPageCount,
  renderAllPdfPages,
  isPdfPasswordError,
  formatBytes
} from '../../utils/pdfWorker';
import { downloadBlob } from '../../utils/imageProcessors';

interface MergeItem {
  id: string;
  name: string;
  bytes: Uint8Array;
  size: number;
  pageCount: number;
}

interface SplitPageItem {
  pageNumber: number;
  thumbUrl: string;
  selected: boolean;
  rotation: number;
}

function parsePageRange(input: string, maxPages: number): Set<number> {
  const result = new Set<number>();
  const parts = input.split(/[,;\s]+/).filter(Boolean);
  for (const part of parts) {
    if (part.includes('-')) {
      const [aStr, bStr] = part.split('-');
      const a = Number(aStr);
      const b = Number(bStr);
      if (Number.isFinite(a) && Number.isFinite(b) && a >= 1 && b >= a) {
        for (let i = Math.floor(a); i <= Math.min(maxPages, Math.floor(b)); i++) {
          result.add(i);
        }
      }
    } else {
      const n = Number(part);
      if (Number.isFinite(n) && n >= 1 && n <= maxPages) {
        result.add(Math.floor(n));
      }
    }
  }
  return result;
}

export const PdfMergeSplitTool: React.FC = () => {
  const [mode, setMode] = useState<'merge' | 'split'>('merge');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);

  // Merge state
  const [mergeItems, setMergeItems] = useState<MergeItem[]>([]);

  // Split state
  const [splitFileName, setSplitFileName] = useState<string>('');
  const [splitBytes, setSplitBytes] = useState<Uint8Array | null>(null);
  const [splitPages, setSplitPages] = useState<SplitPageItem[]>([]);
  const [rangeText, setRangeText] = useState<string>('');
  const [needsPassword, setNeedsPassword] = useState<boolean>(false);
  const [pdfPassword, setPdfPassword] = useState<string>('');
  const [passwordError, setPasswordError] = useState<string>('');

  // ---- MERGE HANDLERS ----
  const handleAddMergeFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setErrorMsg('');
    setBusy(true);
    const added: MergeItem[] = [];
    try {
      for (const file of files) {
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        try {
          const count = await getPdfPageCount(bytes);
          added.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            bytes,
            size: file.size,
            pageCount: count
          });
        } catch (err) {
          if (isPdfPasswordError(err)) {
            setErrorMsg(`"${file.name}" पासवर्डने लॉक आहे. आधी लॉक काढा किंवा दुसरी PDF निवडा.`);
          } else {
            setErrorMsg(`"${file.name}" वैध PDF नाही.`);
          }
        }
      }
      if (added.length > 0) {
        setMergeItems((prev) => [...prev, ...added]);
      }
    } finally {
      setBusy(false);
    }
  };

  const moveMergeItem = (index: number, dir: -1 | 1) => {
    const nextIdx = index + dir;
    if (nextIdx < 0 || nextIdx >= mergeItems.length) return;
    setMergeItems((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[nextIdx];
      copy[nextIdx] = temp;
      return copy;
    });
  };

  const handleMergeDownload = async () => {
    if (mergeItems.length < 2) {
      setErrorMsg('मर्ज करण्यासाठी किमान 2 PDF फाईल्स निवडा.');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      const merged = await PDFDocument.create();
      for (const item of mergeItems) {
        const src = await PDFDocument.load(item.bytes);
        const copied = await merged.copyPages(src, src.getPageIndices());
        copied.forEach((p) => merged.addPage(p));
      }
      const outBytes = await merged.save();
      downloadBlob(
        new Blob([outBytes as unknown as BlobPart], { type: 'application/pdf' }),
        `merged_${mergeItems.length}_files.pdf`
      );
    } catch {
      setErrorMsg('PDF मर्ज करताना त्रुटी आली. कृपया फाईल्स पासवर्ड नसलेल्या असल्याची खात्री करा.');
    } finally {
      setBusy(false);
    }
  };

  // ---- SPLIT HANDLERS ----
  const loadSplitPdf = async (bytes: Uint8Array, password: string) => {
    setBusy(true);
    setErrorMsg('');
    setPasswordError('');
    try {
      const pages = await renderAllPdfPages(bytes, 0.55, 'image/jpeg', 0.72, undefined, {
        password: password || undefined
      });
      setNeedsPassword(false);
      setSplitPages(
        pages.map((p) => ({
          pageNumber: p.pageNumber,
          thumbUrl: p.dataUrl,
          selected: true,
          rotation: 0
        }))
      );
      setRangeText(`1-${pages.length}`);
    } catch (err) {
      const pwErr = isPdfPasswordError(err);
      if (pwErr) {
        setNeedsPassword(true);
        setPasswordError(
          pwErr === 'incorrect' ? 'चुकीचा पासवर्ड!' : 'ही PDF पासवर्डने लॉक आहे.'
        );
      } else {
        setErrorMsg('PDF पाने वाचताना त्रुटी आली.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUploadSplitFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSplitFileName(file.name);
    setPdfPassword('');
    setNeedsPassword(false);
    setSplitPages([]);
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    setSplitBytes(bytes);
    await loadSplitPdf(bytes, '');
  };

  const handleApplyRange = () => {
    const set = parsePageRange(rangeText, splitPages.length);
    setSplitPages((prev) =>
      prev.map((p) => ({ ...p, selected: set.has(p.pageNumber) }))
    );
  };

  const toggleSplitPage = (num: number) => {
    setSplitPages((prev) =>
      prev.map((p) => (p.pageNumber === num ? { ...p, selected: !p.selected } : p))
    );
  };

  const rotateSplitPage = (num: number) => {
    setSplitPages((prev) =>
      prev.map((p) =>
        p.pageNumber === num ? { ...p, rotation: (p.rotation + 90) % 360 } : p
      )
    );
  };

  const handleExtractSelected = async () => {
    if (!splitBytes) return;
    const chosen = splitPages.filter((p) => p.selected);
    if (chosen.length === 0) {
      setErrorMsg('किमान एक पान निवडा.');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      const src = await PDFDocument.load(splitBytes, { ignoreEncryption: true });
      const out = await PDFDocument.create();
      const copied = await out.copyPages(
        src,
        chosen.map((c) => c.pageNumber - 1)
      );
      copied.forEach((page, i) => {
        if (chosen[i].rotation !== 0) {
          const cur = page.getRotation().angle;
          page.setRotation(degrees((cur + chosen[i].rotation) % 360));
        }
        out.addPage(page);
      });
      const bytes = await out.save();
      const base = splitFileName.replace(/\.pdf$/i, '') || 'document';
      downloadBlob(
        new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }),
        `${base}_selected_${chosen.length}pages.pdf`
      );
    } catch {
      setErrorMsg('पाने वेगळी करताना त्रुटी आली.');
    } finally {
      setBusy(false);
    }
  };

  const totalMergePages = mergeItems.reduce((sum, i) => sum + i.pageCount, 0);
  const totalMergeBytes = mergeItems.reduce((sum, i) => sum + i.size, 0);
  const selectedSplitCount = splitPages.filter((p) => p.selected).length;

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            PDF मर्ज व स्प्लिट (एकत्र करा / पाने वेगळी करा)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            अनेक दाखले एकच PDF करा किंवा मोठ्या PDF मधील हवी ती पाने फिरवून वेगळी करा
          </p>
        </div>

        <div className="inline-flex p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => { setMode('merge'); setErrorMsg(''); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              mode === 'merge' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            PDF मर्ज (एकत्र)
          </button>
          <button
            type="button"
            onClick={() => { setMode('split'); setErrorMsg(''); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              mode === 'split' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            PDF स्प्लिट / रोटेट
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mx-5 mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {mode === 'merge' ? (
        <div className="p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-dashed border-slate-400 hover:border-slate-700 rounded-lg bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer">
              <Plus className="w-4 h-4" />
              PDF फाईल्स जोडा (अनेक निवडा)
              <input
                type="file"
                multiple
                accept="application/pdf"
                onChange={handleAddMergeFiles}
                className="hidden"
              />
            </label>

            {mergeItems.length > 0 && (
              <div className="flex items-center gap-3 text-xs text-slate-600 tabular-nums">
                <span>
                  {mergeItems.length} फाईल्स · {totalMergePages} पाने · {formatBytes(totalMergeBytes)}
                </span>
                <button
                  type="button"
                  disabled={busy || mergeItems.length < 2}
                  onClick={handleMergeDownload}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {busy ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  मर्ज PDF डाउनलोड
                </button>
              </div>
            )}
          </div>

          {mergeItems.length === 0 ? (
            <div className="border border-dashed border-slate-200 rounded-xl p-12 text-center bg-slate-50 text-slate-500">
              <Layers className="w-10 h-10 mx-auto mb-2 text-slate-400" />
              <p className="text-sm font-semibold text-slate-700">अद्याप कोणतीही PDF जोडलेली नाही</p>
              <p className="text-xs mt-1">
                उदा. आधार, जातीचा दाखला, उत्पन्नाचा दाखला आणि मार्कशीट एकत्र करून एकच PDF बनवा.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
              {mergeItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 bg-white hover:bg-slate-50"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded bg-slate-100 text-slate-700 text-xs font-mono font-bold flex items-center justify-center shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">{item.name}</div>
                      <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {item.pageCount} पाने · {formatBytes(item.size)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveMergeItem(idx, -1)}
                      className="p-1.5 rounded hover:bg-slate-200 disabled:opacity-30 text-slate-700 cursor-pointer"
                      title="वर घ्या"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === mergeItems.length - 1}
                      onClick={() => moveMergeItem(idx, 1)}
                      className="p-1.5 rounded hover:bg-slate-200 disabled:opacity-30 text-slate-700 cursor-pointer"
                      title="खाली घ्या"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setMergeItems((prev) => prev.filter((x) => x.id !== item.id))}
                      className="p-1.5 rounded hover:bg-red-50 text-red-600 cursor-pointer"
                      title="काढा"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="p-5 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 px-4 py-2.5 border border-dashed border-slate-400 hover:border-slate-700 rounded-lg bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer self-start">
              <Upload className="w-4 h-4" />
              {splitFileName || 'PDF फाईल निवडा'}
              <input
                type="file"
                accept="application/pdf"
                onChange={handleUploadSplitFile}
                className="hidden"
              />
            </label>

            {splitPages.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <input
                  type="text"
                  value={rangeText}
                  onChange={(e) => setRangeText(e.target.value)}
                  placeholder="उदा. 1, 3-5"
                  className="w-32 px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
                />
                <button
                  type="button"
                  onClick={handleApplyRange}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-semibold rounded-md cursor-pointer"
                >
                  रेंज निवडा
                </button>
                <button
                  type="button"
                  disabled={busy || selectedSplitCount === 0}
                  onClick={handleExtractSelected}
                  className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-semibold rounded-md flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  निवडलेली {selectedSplitCount} पाने डाउनलोड
                </button>
              </div>
            )}
          </div>

          {needsPassword && splitBytes && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadSplitPdf(splitBytes, pdfPassword.trim());
              }}
              className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex flex-wrap items-center gap-2 text-xs"
            >
              <KeyRound className="w-4 h-4 text-amber-700" />
              <span className="font-semibold text-amber-900">{passwordError}</span>
              <input
                type="password"
                value={pdfPassword}
                onChange={(e) => setPdfPassword(e.target.value)}
                placeholder="पासवर्ड..."
                className="px-2.5 py-1.5 bg-white border border-amber-300 rounded-md"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-amber-600 text-white font-semibold rounded-md cursor-pointer"
              >
                अनलॉक
              </button>
            </form>
          )}

          {busy && splitPages.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" />
              पाने तयार होत आहेत...
            </div>
          ) : splitPages.length === 0 ? (
            <div className="border border-dashed border-slate-200 rounded-xl p-12 text-center bg-slate-50 text-slate-500">
              <Scissors className="w-10 h-10 mx-auto mb-2 text-slate-400" />
              <p className="text-sm font-semibold text-slate-700">पाने वेगळी करण्यासाठी PDF निवडा</p>
              <p className="text-xs mt-1">नको असलेली पाने काढून टाका किंवा चुकीचे पान 90° फिरवून सेव्ह करा.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {splitPages.map((p) => (
                <div
                  key={p.pageNumber}
                  onClick={() => toggleSplitPage(p.pageNumber)}
                  className={`border rounded-lg p-2 cursor-pointer transition-colors ${
                    p.selected
                      ? 'border-slate-900 bg-slate-50'
                      : 'border-slate-200 bg-white opacity-55 hover:opacity-85'
                  }`}
                >
                  <div className="aspect-[210/297] bg-white border border-slate-200 rounded overflow-hidden flex items-center justify-center mb-2">
                    <img
                      src={p.thumbUrl}
                      alt={`Page ${p.pageNumber}`}
                      style={{ transform: `rotate(${p.rotation}deg)` }}
                      className="max-w-full max-h-full object-contain transition-transform"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">
                      पान {p.pageNumber}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        rotateSplitPage(p.pageNumber);
                      }}
                      className="p-1 rounded hover:bg-slate-200 text-slate-700 cursor-pointer"
                      title="90° फिरवा"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
