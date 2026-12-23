import React, { useState, useRef } from 'react';
import { Camera, Upload, Download, Printer, Scissors, Settings2, Image as ImageIcon } from 'lucide-react';
import { loadImage, downloadBlob, downloadDataUrl } from '../../utils/imageProcessors';
import { PDFDocument } from 'pdf-lib';

export const PassportPhotoMakerTool: React.FC = () => {
  const [photoSrc, setPhotoSrc] = useState<string>('');
  const [photoCount, setPhotoCount] = useState<number>(8); // 6, 8, 12, 16, 32
  const [paperSize, setPaperSize] = useState<'4x6' | 'a4'>('4x6');
  const [hasBorder, setHasBorder] = useState<boolean>(true);
  const [hasCutLines, setHasCutLines] = useState<boolean>(true);
  const [gapSize, setGapSize] = useState<number>(4); // mm

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setPhotoSrc(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Generate Printable Canvas
  const generatePassportSheetCanvas = async (): Promise<HTMLCanvasElement> => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');

    // 300 DPI calculations
    // 1 inch = 300 px
    // 3.5 cm = 1.378 in = 413 px
    // 4.5 cm = 1.772 in = 531 px
    const photoW = 413;
    const photoH = 531;

    let sheetW = 1200; // 4 inch = 1200 px
    let sheetH = 1800; // 6 inch = 1800 px
    let cols = 2;
    let rows = 4;

    if (paperSize === '4x6') {
      // 4x6 in portrait or landscape (1800 x 1200 px)
      sheetW = 1800;
      sheetH = 1200;
      cols = photoCount === 6 ? 3 : 4;
      rows = photoCount === 6 ? 2 : 2;
    } else {
      // A4 at 300 DPI: 2480 x 3508 px
      sheetW = 2480;
      sheetH = 3508;
      cols = 4;
      rows = Math.ceil(photoCount / 4);
    }

    canvas.width = sheetW;
    canvas.height = sheetH;

    // White paper background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sheetW, sheetH);

    if (!photoSrc) return canvas;

    const img = await loadImage(photoSrc);

    // Calculate grid margins
    const totalGridW = cols * photoW + (cols - 1) * (gapSize * 11.8);
    const totalGridH = rows * photoH + (rows - 1) * (gapSize * 11.8);
    const startX = (sheetW - totalGridW) / 2;
    const startY = (sheetH - totalGridH) / 2;

    let drawn = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (drawn >= photoCount) break;

        const x = startX + c * (photoW + gapSize * 11.8);
        const y = startY + r * (photoH + gapSize * 11.8);

        // Draw photo
        ctx.drawImage(img, 0, 0, img.width, img.height, x, y, photoW, photoH);

        // Thin cutting border
        if (hasBorder) {
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, photoW, photoH);
        }

        // Corner scissors cut marks
        if (hasCutLines) {
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1;
          ctx.setLineDash([6, 6]);
          // Horizontal guideline
          ctx.beginPath();
          ctx.moveTo(x - 10, y + photoH);
          ctx.lineTo(x + photoW + 10, y + photoH);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        drawn++;
      }
    }

    return canvas;
  };

  const handleDownloadJpg = async () => {
    if (!photoSrc) return;
    try {
      const canvas = await generatePassportSheetCanvas();
      const url = canvas.toDataURL('image/jpeg', 0.95);
      downloadDataUrl(url, `passport_photos_${paperSize}_sheet.jpg`);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDownloadPdf = async () => {
    if (!photoSrc) return;
    try {
      const canvas = await generatePassportSheetCanvas();
      const imgData = canvas.toDataURL('image/jpeg', 0.95);

      const pdfDoc = await PDFDocument.create();
      // 4x6 in = 288 x 432 pt. A4 = 595.28 x 841.89 pt
      const pageW = paperSize === '4x6' ? 432 : 595.28;
      const pageH = paperSize === '4x6' ? 288 : 841.89;

      const page = pdfDoc.addPage([pageW, pageH]);
      const jpgImg = await pdfDoc.embedJpg(imgData);

      page.drawImage(jpgImg, {
        x: 0,
        y: 0,
        width: pageW,
        height: pageH
      });

      const bytes = await pdfDoc.save();
      downloadBlob(new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }), `passport_photos_${paperSize}.pdf`);
    } catch (e) {
      console.error(e);
      alert('PDF तयार करताना त्रुटी आली.');
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-amber-100 text-amber-700 rounded-lg">
              <Camera className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              पासपोर्ट फोटो मेकर (Passport Photo Maker)
            </h2>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            एका क्लिकवर 4x6 किंवा A4 पेपरवर ८, १२, किंवा १६ पासपोर्ट फोटो तयार करा. कटिंग बॉर्डर्ससह प्रिंट व डाऊनलोड करा.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!photoSrc}
            onClick={handleDownloadJpg}
            className="px-3 py-2 bg-slate-900 hover:bg-black disabled:bg-slate-300 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            JPG डाउनलोड
          </button>
          <button
            type="button"
            disabled={!photoSrc}
            onClick={handleDownloadPdf}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            PDF डाउनलोड
          </button>
          <button
            type="button"
            disabled={!photoSrc}
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Printer className="w-3.5 h-3.5" />
            प्रिंट करा
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls Column */}
        <div className="lg:col-span-4 space-y-4">
          {/* Upload Button */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
            <label className="font-bold text-xs text-slate-800 block">
              १. पासपोर्टसाठी फोटो निवडा
            </label>
            <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-amber-300 hover:border-amber-500 rounded-lg cursor-pointer bg-white transition-all text-center">
              <Upload className="w-7 h-7 text-amber-600 mb-1" />
              <span className="text-xs font-bold text-slate-900">
                {photoSrc ? 'दुसरा फोटो निवडा' : 'पासपोर्ट फोटो निवडा'}
              </span>
              <span className="text-[10px] text-slate-500 mt-0.5">JPG किंवा PNG फॉरमॅट</span>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>

            {photoSrc && (
              <div className="flex items-center gap-3 bg-white p-2 rounded-lg border border-slate-200">
                <img src={photoSrc} alt="Thumb" className="w-12 h-14 object-cover rounded border" />
                <span className="text-xs font-semibold text-slate-700">फोटो यशस्वीरित्या लोड झाला</span>
              </div>
            )}
          </div>

          {/* Sheet Settings */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
            <div className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
              <Settings2 className="w-4 h-4 text-slate-600" />
              २. प्रिंट व शीट सेटिंग्ज
            </div>

            <div>
              <label className="font-semibold text-[11px] text-slate-700 block mb-1">
                पेपर साईज (Paper Size):
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { setPaperSize('4x6'); setPhotoCount(8); }}
                  className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                    paperSize === '4x6'
                      ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  ४ x ६ इंच (Photo Paper)
                </button>
                <button
                  type="button"
                  onClick={() => { setPaperSize('a4'); setPhotoCount(16); }}
                  className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                    paperSize === 'a4'
                      ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  A4 शीट (A4 Sheet)
                </button>
              </div>
            </div>

            <div>
              <label className="font-semibold text-[11px] text-slate-700 block mb-1">
                एकूण फोटोंची संख्या:
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {[6, 8, 12, 16].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setPhotoCount(count)}
                    className={`py-1.5 text-xs font-bold rounded border transition-all ${
                      photoCount === count
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {count} फोटो
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-200">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={hasBorder}
                  onChange={(e) => setHasBorder(e.target.checked)}
                  className="rounded text-indigo-600"
                />
                काळ्या रंगाची कटिंग बॉर्डर (Thin 1px Border)
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={hasCutLines}
                  onChange={(e) => setHasCutLines(e.target.checked)}
                  className="rounded text-indigo-600"
                />
                कात्रीने कापण्यासाठी गाईड लाईन्स (Cutting Guides)
              </label>
            </div>
          </div>
        </div>

        {/* Live Sheet Preview */}
        <div className="lg:col-span-8 flex flex-col items-center justify-center p-6 bg-slate-900 rounded-xl min-h-[460px] border border-slate-800">
          {photoSrc ? (
            <div className="space-y-2 text-center">
              <span className="text-[11px] font-mono text-slate-400">
                {paperSize === '4x6' ? '4x6 इंच फोटो पेपर (८ फोटो)' : 'A4 पेपर शीट'}
              </span>

              <div
                className={`bg-white p-4 rounded shadow-2xl overflow-hidden ${
                  paperSize === '4x6' ? 'w-[360px] sm:w-[480px]' : 'w-[320px] sm:w-[420px]'
                }`}
              >
                <div
                  className="grid gap-2 justify-center"
                  style={{
                    gridTemplateColumns: `repeat(${paperSize === '4x6' ? (photoCount === 6 ? 3 : 4) : 4}, minmax(0, 1fr))`
                  }}
                >
                  {Array.from({ length: photoCount }).map((_, idx) => (
                    <div
                      key={idx}
                      className={`relative aspect-[35/45] bg-slate-100 overflow-hidden ${
                        hasBorder ? 'border border-black' : ''
                      }`}
                    >
                      <img src={photoSrc} alt="Passport" className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center text-slate-400 py-12">
              <Camera className="w-12 h-12 mx-auto mb-2 text-slate-600" />
              <p className="text-sm font-bold text-slate-300">कृपया आधी फोटो निवडा</p>
              <p className="text-xs text-slate-500 mt-1">डाव्या बाजूच्या बॉक्समधून पासपोर्ट फोटो अपलोड करा</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
