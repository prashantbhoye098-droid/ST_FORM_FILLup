import React, { useState } from 'react';
import { ArrowUpRight, Upload, Download, CheckCircle2, FileText, ArrowRight } from 'lucide-react';
import { padPdfToTargetKb, downloadBlob } from '../../utils/imageProcessors';
import { getPdfPageCount } from '../../utils/pdfWorker';

export const PdfIncreaserTool: React.FC = () => {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [originalBytes, setOriginalBytes] = useState<Uint8Array | null>(null);
  const [originalKb, setOriginalKb] = useState<number>(0);
  const [pageCount, setPageCount] = useState<number>(0);

  const [targetKb, setTargetKb] = useState<number>(150);
  const [increasedBytes, setIncreasedBytes] = useState<Uint8Array | null>(null);
  const [increasedKb, setIncreasedKb] = useState<number>(0);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSourceFile(file);
    const kb = Math.round(file.size / 1024);
    setOriginalKb(kb);
    setTargetKb(Math.max(100, kb + 50));
    setIncreasedBytes(null);

    try {
      const buffer = await file.arrayBuffer();
      const uint8 = new Uint8Array(buffer);
      setOriginalBytes(uint8);
      const count = await getPdfPageCount(uint8);
      setPageCount(count);
    } catch (e) {
      console.error(e);
      alert('PDF लोड करताना त्रुटी आली.');
    }
  };

  const handleIncrease = () => {
    if (!originalBytes) return;
    if (targetKb <= originalKb) {
      alert(`टार्गेट साईज मूळ साईजपेक्षा (${originalKb} KB) जास्त असावी.`);
      return;
    }

    try {
      const padded = padPdfToTargetKb(originalBytes, targetKb);
      setIncreasedBytes(padded);
      setIncreasedKb(Math.round(padded.length / 1024));
    } catch (e) {
      console.error(e);
      alert('PDF साईज वाढवताना त्रुटी आली.');
    }
  };

  const handleDownload = () => {
    if (!increasedBytes) return;
    downloadBlob(
      new Blob([increasedBytes as unknown as BlobPart], { type: 'application/pdf' }),
      `increased_${increasedKb}kb_${sourceFile?.name || 'document.pdf'}`
    );
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-100 text-indigo-700 rounded-lg">
              <ArrowUpRight className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              PDF साईज इन्क्रीझर (PDF Size Increaser - Increase KB)
            </h2>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            काही सरकारी किंवा रिक्रूटमेंट पोर्टलवर किमान १०० KB किंवा २०० KB पेक्षा मोठी PDF लागते. येथे १-क्लिकमध्ये PDF ची साईज सुरक्षित वाढवा.
          </p>
        </div>

        {increasedBytes && (
          <button
            type="button"
            onClick={handleDownload}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Download className="w-4 h-4" />
            वाढवलेली PDF डाऊनलोड करा ({increasedKb} KB)
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls */}
        <div className="lg:col-span-5 space-y-4">
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
            <label className="font-bold text-xs text-slate-800 block">
              १. PDF फाईल निवडा
            </label>
            <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-indigo-300 hover:border-indigo-500 rounded-lg cursor-pointer bg-white transition-all text-center">
              <Upload className="w-7 h-7 text-indigo-600 mb-1" />
              <span className="text-xs font-bold text-slate-900">
                {sourceFile ? sourceFile.name : 'PDF फाईल अपलोड करा'}
              </span>
              {originalKb > 0 && (
                <span className="text-[10px] text-slate-500 font-mono mt-0.5">
                  मूळ फाईल साईज: {originalKb} KB (एकूण {pageCount} पाने)
                </span>
              )}
              <input type="file" accept="application/pdf" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
            <label className="font-bold text-xs text-slate-800 block">
              २. हवी असलेली नवीन फाईल साईज (Target Size in KB)
            </label>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min={originalKb + 1}
                max={15000}
                value={targetKb}
                onChange={(e) => setTargetKb(Number(e.target.value))}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm font-bold text-slate-900"
              />
              <span className="text-sm font-bold text-slate-700">KB</span>
            </div>

            {/* Quick target size buttons */}
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {[100, 150, 200, 300].map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setTargetKb(size)}
                  className={`py-1 text-xs font-bold rounded border transition-colors ${
                    targetKb === size
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {size} KB
                </button>
              ))}
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
              💡 <b>टीप:</b> या प्रक्रियेत PDF मधील अक्षरे, फोटो किंवा मजकूर अजिबात बदलत नाही किंवा खराब होत नाही. PDF वाचताना १००% स्पष्ट दिसते.
            </p>

            <button
              type="button"
              disabled={!originalBytes}
              onClick={handleIncrease}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg transition-all shadow-xs flex items-center justify-center gap-1.5"
            >
              PDF साईज वाढवा ({targetKb} KB करा)
            </button>
          </div>
        </div>

        {/* Results */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center p-6 bg-slate-900 rounded-xl min-h-[440px] border border-slate-800">
          {increasedBytes ? (
            <div className="space-y-6 text-center max-w-md w-full">
              <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto border border-emerald-500/30">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div>
                <h3 className="text-lg font-bold text-white">PDF साईज यशस्वीरित्या वाढवली!</h3>
                <p className="text-xs text-slate-400 mt-1">
                  सरकारी पोर्टलवर अपलोड करण्यासाठी आवश्यक असलेली अचूक साईज तयार झाली आहे.
                </p>
              </div>

              {/* Comparison Box */}
              <div className="flex items-center justify-center gap-4 bg-slate-800 p-4 rounded-xl border border-slate-700 text-sm">
                <div>
                  <span className="text-[11px] text-slate-400 block">पूर्वीची साईज</span>
                  <span className="font-mono font-bold text-amber-400 text-base">{originalKb} KB</span>
                </div>
                <ArrowRight className="w-5 h-5 text-slate-500" />
                <div>
                  <span className="text-[11px] text-slate-400 block">नवीन वाढवलेली साईज</span>
                  <span className="font-mono font-bold text-emerald-400 text-base">{increasedKb} KB</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDownload}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                वाढवलेली PDF डाऊनलोड करा ({increasedKb} KB)
              </button>
            </div>
          ) : (
            <div className="text-center text-slate-400 py-12">
              <FileText className="w-12 h-12 mx-auto mb-2 text-slate-600" />
              <p className="text-sm font-bold text-slate-300">कोणतीही PDF निवडलेली नाही</p>
              <p className="text-xs text-slate-500 mt-1">PDF अपलोड करून हवी तितकी साईज (KB) वाढवून घ्या</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
