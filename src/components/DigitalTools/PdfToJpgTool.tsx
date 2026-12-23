import React, { useState } from 'react';
import { FileImage, Upload, Download, RefreshCw, CheckCircle2, Image as ImageIcon } from 'lucide-react';
import { renderAllPdfPages, RenderedPdfPage } from '../../utils/pdfWorker';
import { downloadDataUrl } from '../../utils/imageProcessors';

export const PdfToJpgTool: React.FC = () => {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [renderedPages, setRenderedPages] = useState<RenderedPdfPage[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<string>('');
  const [format, setFormat] = useState<'image/jpeg' | 'image/png'>('image/jpeg');

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSourceFile(file);
    setIsProcessing(true);
    setProgress('PDF पाने लोड होत आहेत...');

    try {
      const buffer = await file.arrayBuffer();
      const pages = await renderAllPdfPages(
        buffer,
        2.0, // High-res 2x
        format,
        0.94,
        (curr, tot) => setProgress(`पान ${curr} पैकी ${tot} JPG मध्ये रूपांतरित करत आहे...`)
      );
      setRenderedPages(pages);
    } catch (e) {
      console.error(e);
      alert('PDF मधून फोटो बनवताना त्रुटी आली. कृपया पासवर्ड नसलेली वैध PDF फाईल निवडा.');
    } finally {
      setIsProcessing(false);
      setProgress('');
    }
  };

  const handleDownloadAll = () => {
    if (renderedPages.length === 0) return;
    renderedPages.forEach((page, idx) => {
      setTimeout(() => {
        downloadDataUrl(
          page.dataUrl,
          `${sourceFile?.name.replace('.pdf', '') || 'doc'}_page_${page.pageNumber}.${format === 'image/jpeg' ? 'jpg' : 'png'}`
        );
      }, idx * 300);
    });
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-orange-100 text-orange-700 rounded-lg">
              <FileImage className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              PDF to JPG कन्व्हर्टर (PDF to High-Res JPG/PNG)
            </h2>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            कोणतीही PDF फाईल निवडून तिचे प्रत्येक पान हाय-रिझोल्यूशन JPG किंवा PNG फोटोमध्ये रूपांतरित व डाऊनलोड करा.
          </p>
        </div>

        {renderedPages.length > 0 && (
          <button
            type="button"
            onClick={handleDownloadAll}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Download className="w-4 h-4" />
            सर्व {renderedPages.length} पाने डाऊनलोड करा
          </button>
        )}
      </div>

      {/* Upload Zone */}
      <div className="max-w-xl mx-auto">
        <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-orange-300 hover:border-orange-500 rounded-xl cursor-pointer bg-orange-50/50 hover:bg-orange-50 transition-all text-center">
          <Upload className="w-8 h-8 text-orange-600 mb-2" />
          <span className="text-sm font-bold text-slate-900">
            {sourceFile ? sourceFile.name : 'PDF फाईल निवडा किंवा येथे ड्रॅग करा'}
          </span>
          <span className="text-xs text-slate-500 mt-1">सर्व पाने आपोआप JPG मध्ये तयार होतील</span>
          <input type="file" accept="application/pdf" onChange={handleFileUpload} className="hidden" />
        </label>
      </div>

      {isProcessing && (
        <div className="text-center py-12 space-y-3">
          <RefreshCw className="w-8 h-8 text-orange-600 animate-spin mx-auto" />
          <p className="text-sm font-bold text-slate-800">{progress}</p>
        </div>
      )}

      {/* Grid of Rendered Pages */}
      {renderedPages.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-900">
              एकूण {renderedPages.length} पाने तयार झाली:
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {renderedPages.map((p) => (
              <div
                key={p.pageNumber}
                className="border border-slate-200 rounded-xl p-3 bg-slate-50 flex flex-col items-center gap-3 shadow-2xs hover:shadow-md transition-shadow"
              >
                <div className="w-full bg-white border border-slate-200 rounded-lg overflow-hidden flex items-center justify-center p-1 shadow-inner">
                  <img src={p.dataUrl} alt={`Page ${p.pageNumber}`} className="max-h-60 object-contain rounded" />
                </div>

                <div className="w-full flex items-center justify-between pt-1">
                  <span className="text-xs font-bold text-slate-700">पान {p.pageNumber}</span>
                  <button
                    type="button"
                    onClick={() =>
                      downloadDataUrl(
                        p.dataUrl,
                        `${sourceFile?.name.replace('.pdf', '') || 'page'}_${p.pageNumber}.${format === 'image/jpeg' ? 'jpg' : 'png'}`
                      )
                    }
                    className="px-2.5 py-1 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs rounded transition-colors flex items-center gap-1 shadow-2xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    JPG
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
