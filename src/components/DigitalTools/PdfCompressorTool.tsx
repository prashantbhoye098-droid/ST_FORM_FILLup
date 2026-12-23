import React, { useState } from 'react';
import { FileArchive, Upload, Download, RefreshCw, CheckCircle2, Sliders, ArrowRight } from 'lucide-react';
import { renderAllPdfPages, getPdfPageCount } from '../../utils/pdfWorker';
import { downloadBlob } from '../../utils/imageProcessors';
import { PDFDocument } from 'pdf-lib';

export const PdfCompressorTool: React.FC = () => {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [originalBytes, setOriginalBytes] = useState<Uint8Array | null>(null);
  const [originalKb, setOriginalKb] = useState<number>(0);
  const [pageCount, setPageCount] = useState<number>(0);

  // Compression settings
  const [compressionLevel, setCompressionLevel] = useState<'high' | 'medium' | 'low'>('medium');
  const [targetKb, setTargetKb] = useState<number>(200);

  // Result state
  const [compressedBytes, setCompressedBytes] = useState<Uint8Array | null>(null);
  const [compressedKb, setCompressedKb] = useState<number>(0);
  const [isCompressing, setIsCompressing] = useState<boolean>(false);
  const [progressText, setProgressText] = useState<string>('');

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSourceFile(file);
    const kb = Math.round(file.size / 1024);
    setOriginalKb(kb);
    setCompressedBytes(null);
    setCompressedKb(0);

    try {
      const buffer = await file.arrayBuffer();
      const uint8 = new Uint8Array(buffer);
      setOriginalBytes(uint8);
      const count = await getPdfPageCount(uint8);
      setPageCount(count);
    } catch (e) {
      console.error(e);
      alert('PDF लोड करताना त्रुटी आली. कृपया वैध फाईल निवडा.');
    }
  };

  const handleCompress = async () => {
    if (!originalBytes) return;

    setIsCompressing(true);
    setProgressText('पाने वाचत आहे...');

    try {
      // Determine render scale & quality based on desired level
      let scale = 1.3;
      let quality = 0.55;

      if (compressionLevel === 'high') {
        scale = 1.0;
        quality = 0.38;
      } else if (compressionLevel === 'low') {
        scale = 1.6;
        quality = 0.75;
      }

      const pages = await renderAllPdfPages(
        originalBytes,
        scale,
        'image/jpeg',
        quality,
        (curr, tot) => setProgressText(`पान ${curr} पैकी ${tot} कॉम्प्रेस करत आहे...`)
      );

      setProgressText('नवीन हलकी PDF फाईल तयार करत आहे...');

      const newPdf = await PDFDocument.create();

      for (const page of pages) {
        const jpgImage = await newPdf.embedJpg(page.dataUrl);
        // A4: 595.28 x 841.89 pt
        const newPage = newPdf.addPage([595.28, 841.89]);
        newPage.drawImage(jpgImage, {
          x: 0,
          y: 0,
          width: 595.28,
          height: 841.89
        });
      }

      const outBytes = await newPdf.save();
      setCompressedBytes(outBytes);
      setCompressedKb(Math.round(outBytes.length / 1024));
    } catch (e) {
      console.error(e);
      alert('कॉम्प्रेस करताना त्रुटी आली.');
    } finally {
      setIsCompressing(false);
      setProgressText('');
    }
  };

  const handleDownload = () => {
    if (!compressedBytes) return;
    downloadBlob(
      new Blob([compressedBytes as unknown as BlobPart], { type: 'application/pdf' }),
      `compressed_${compressedKb}kb_${sourceFile?.name || 'document.pdf'}`
    );
  };

  const percentReduction =
    originalKb > 0 && compressedKb > 0
      ? Math.round(((originalKb - compressedKb) / originalKb) * 100)
      : 0;

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-100 text-emerald-700 rounded-lg">
              <FileArchive className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              PDF कॉम्प्रेसर (PDF Compressor - Reduce KB)
            </h2>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            मोठ्या PDF फाईलची साईज महाडीबीटी व सरकारी पोर्टलसाठी (उदा. १०० KB किंवा २५० KB च्या आत) कमी करा.
          </p>
        </div>

        {compressedBytes && (
          <button
            type="button"
            onClick={handleDownload}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Download className="w-4 h-4" />
            कॉम्प्रेस झालेली PDF डाउनलोड ({compressedKb} KB)
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls */}
        <div className="lg:col-span-5 space-y-4">
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
            <label className="font-bold text-xs text-slate-800 block">
              १. कॉम्प्रेस करण्यासाठी PDF निवडा
            </label>
            <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-emerald-300 hover:border-emerald-500 rounded-lg cursor-pointer bg-white transition-all text-center">
              <Upload className="w-7 h-7 text-emerald-600 mb-1" />
              <span className="text-xs font-bold text-slate-900">
                {sourceFile ? sourceFile.name : 'PDF फाईल निवडा'}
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
              २. कॉम्प्रेशन लेव्हल निवडा
            </label>
            <div className="space-y-2">
              <label
                onClick={() => setCompressionLevel('high')}
                className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all ${
                  compressionLevel === 'high'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-400'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div>
                  <div className="text-xs font-bold">अति-कॉम्प्रेस (High Compression)</div>
                  <div className="text-[10px] text-slate-500">लहान साईज हवी असल्यास (&lt; 100-150 KB)</div>
                </div>
                <span className="text-xs font-bold text-emerald-700">~80% बचत</span>
              </label>

              <label
                onClick={() => setCompressionLevel('medium')}
                className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all ${
                  compressionLevel === 'medium'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-400'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div>
                  <div className="text-xs font-bold">महाडीबीटी पोर्टल मानक (Medium - Recommended)</div>
                  <div className="text-[10px] text-slate-500">उत्कृष्ट स्पष्टता + सरकारी पोर्टल साईज (&lt; 250 KB)</div>
                </div>
                <span className="text-xs font-bold text-emerald-700">~60% बचत</span>
              </label>

              <label
                onClick={() => setCompressionLevel('low')}
                className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all ${
                  compressionLevel === 'low'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-400'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div>
                  <div className="text-xs font-bold">किमान कॉम्प्रेस (Low Compression - Crisp)</div>
                  <div className="text-[10px] text-slate-500">हाय-क्वालिटी डॉक्युमेंट्स व दाखले प्रिंटसाठी</div>
                </div>
                <span className="text-xs font-bold text-emerald-700">~35% बचत</span>
              </label>
            </div>

            <button
              type="button"
              disabled={!originalBytes || isCompressing}
              onClick={handleCompress}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg transition-all shadow-xs flex items-center justify-center gap-1.5"
            >
              {isCompressing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  {progressText || 'कॉम्प्रेस होत आहे...'}
                </>
              ) : (
                'PDF कॉम्प्रेस करा'
              )}
            </button>
          </div>
        </div>

        {/* Results Preview */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center p-6 bg-slate-900 rounded-xl min-h-[440px] border border-slate-800">
          {compressedBytes ? (
            <div className="space-y-6 text-center max-w-md w-full">
              <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto border border-emerald-500/30">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div>
                <h3 className="text-lg font-bold text-white">PDF यशस्वीरित्या कॉम्प्रेस झाली!</h3>
                <p className="text-xs text-slate-400 mt-1">
                  तुमच्या PDF ची साईज <b className="text-emerald-400">{percentReduction}% कमी</b> करण्यात आली आहे.
                </p>
              </div>

              {/* Comparison Box */}
              <div className="flex items-center justify-center gap-4 bg-slate-800 p-4 rounded-xl border border-slate-700 text-sm">
                <div>
                  <span className="text-[11px] text-slate-400 block">पूर्वीची साईज</span>
                  <span className="font-mono font-bold text-red-400 text-base">{originalKb} KB</span>
                </div>
                <ArrowRight className="w-5 h-5 text-slate-500" />
                <div>
                  <span className="text-[11px] text-slate-400 block">नवीन कॉम्प्रेस साईज</span>
                  <span className="font-mono font-bold text-emerald-400 text-base">{compressedKb} KB</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDownload}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                कॉम्प्रेस PDF डाउनलोड करा ({compressedKb} KB)
              </button>
            </div>
          ) : (
            <div className="text-center text-slate-400 py-12">
              <FileArchive className="w-12 h-12 mx-auto mb-2 text-slate-600" />
              <p className="text-sm font-bold text-slate-300">कोणतीही PDF निवडलेली नाही</p>
              <p className="text-xs text-slate-500 mt-1">डाव्या बाजूने PDF अपलोड करा आणि 1-क्लिकमध्ये साईज कमी करा</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
