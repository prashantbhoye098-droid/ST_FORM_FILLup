import React, { useState } from 'react';
import { FileUp, Upload, Download, Trash2, ArrowUp, ArrowDown, FileText, Settings2, RefreshCw } from 'lucide-react';
import { loadImage, downloadBlob } from '../../utils/imageProcessors';
import { PDFDocument } from 'pdf-lib';

interface ImageItem {
  id: string;
  dataUrl: string;
  name: string;
}

export const JpgToPdfTool: React.FC = () => {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [pageSize, setPageSize] = useState<'a4' | 'fit'>('a4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [margin, setMargin] = useState<number>(10); // pt
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        setImages((prev) => [
          ...prev,
          {
            id: Math.random().toString(36).substring(7),
            dataUrl: reader.result as string,
            name: file.name
          }
        ]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleRemove = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === images.length - 1)
    ) {
      return;
    }
    const newImages = [...images];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    const temp = newImages[index];
    newImages[index] = newImages[targetIdx];
    newImages[targetIdx] = temp;
    setImages(newImages);
  };

  const handleGeneratePdf = async () => {
    if (images.length === 0) return;
    setIsGenerating(true);

    try {
      const pdfDoc = await PDFDocument.create();

      for (const item of images) {
        const isPng = item.dataUrl.startsWith('data:image/png');
        const embeddedImg = isPng
          ? await pdfDoc.embedPng(item.dataUrl)
          : await pdfDoc.embedJpg(item.dataUrl);

        let pageW = 595.28;
        let pageH = 841.89;

        if (pageSize === 'fit') {
          pageW = embeddedImg.width;
          pageH = embeddedImg.height;
        } else if (orientation === 'landscape') {
          pageW = 841.89;
          pageH = 595.28;
        }

        const page = pdfDoc.addPage([pageW, pageH]);

        if (pageSize === 'fit') {
          page.drawImage(embeddedImg, { x: 0, y: 0, width: pageW, height: pageH });
        } else {
          // Fit image within A4 dimensions with margin
          const availW = pageW - margin * 2;
          const availH = pageH - margin * 2;
          const imgRatio = embeddedImg.width / embeddedImg.height;
          const availRatio = availW / availH;

          let drawW = availW;
          let drawH = availH;

          if (imgRatio > availRatio) {
            drawH = availW / imgRatio;
          } else {
            drawW = availH * imgRatio;
          }

          const drawX = margin + (availW - drawW) / 2;
          const drawY = margin + (availH - drawH) / 2;

          page.drawImage(embeddedImg, {
            x: drawX,
            y: drawY,
            width: drawW,
            height: drawH
          });
        }
      }

      const pdfBytes = await pdfDoc.save();
      downloadBlob(new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' }), 'converted_images.pdf');
    } catch (e) {
      console.error(e);
      alert('PDF तयार करताना त्रुटी आली.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-rose-100 text-rose-700 rounded-lg">
              <FileUp className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              JPG to PDF कन्व्हर्टर (JPG/PNG Images to PDF)
            </h2>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            एक किंवा अनेक फोटो निवडून त्यांची १-क्लिकमध्ये A4 साईज किंवा फिट साईज PDF फाईल तयार करा.
          </p>
        </div>

        {images.length > 0 && (
          <button
            type="button"
            disabled={isGenerating}
            onClick={handleGeneratePdf}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
          >
            {isGenerating ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                PDF बनत आहे...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                PDF तयार करून डाऊनलोड करा ({images.length} फोटो)
              </>
            )}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Upload & Page Settings */}
        <div className="lg:col-span-4 space-y-4">
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
            <label className="font-bold text-xs text-slate-800 block">
              १. फोटो निवडा (एका वेळी अनेक निवडू शकता)
            </label>
            <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-rose-300 hover:border-rose-500 rounded-lg cursor-pointer bg-white transition-all text-center">
              <Upload className="w-7 h-7 text-rose-600 mb-1" />
              <span className="text-xs font-bold text-slate-900">फोटो निवडा (JPG / PNG)</span>
              <span className="text-[10px] text-slate-500 mt-0.5">Ctrl दाबून एकाधिक फोटो निवडा</span>
              <input type="file" multiple accept="image/*" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
            <div className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
              <Settings2 className="w-4 h-4 text-slate-600" />
              २. PDF सेटिंग्ज
            </div>

            <div>
              <label className="font-semibold text-[11px] text-slate-700 block mb-1">
                पेज साईज (Page Size):
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPageSize('a4')}
                  className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                    pageSize === 'a4'
                      ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  A4 शीट
                </button>
                <button
                  type="button"
                  onClick={() => setPageSize('fit')}
                  className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                    pageSize === 'fit'
                      ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  फोटोच्या साईजप्रमाणे
                </button>
              </div>
            </div>

            {pageSize === 'a4' && (
              <div>
                <label className="font-semibold text-[11px] text-slate-700 block mb-1">
                  दिशानिर्देश (Orientation):
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOrientation('portrait')}
                    className={`py-1.5 text-xs font-bold rounded-lg border transition-all ${
                      orientation === 'portrait'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    उभी (Portrait)
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrientation('landscape')}
                    className={`py-1.5 text-xs font-bold rounded-lg border transition-all ${
                      orientation === 'landscape'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    आडवी (Landscape)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Images List & Reorder */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              निवडलेले फोटो ({images.length})
            </span>
            {images.length > 0 && (
              <button
                type="button"
                onClick={() => setImages([])}
                className="text-xs text-red-600 hover:underline font-semibold"
              >
                सर्व काढा
              </button>
            )}
          </div>

          {images.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {images.map((item, index) => (
                <div
                  key={item.id}
                  className="border border-slate-200 rounded-xl p-2.5 bg-slate-50 flex flex-col gap-2 relative group shadow-2xs"
                >
                  <div className="h-40 bg-white rounded-lg overflow-hidden border border-slate-200 flex items-center justify-center p-1">
                    <img src={item.dataUrl} alt={item.name} className="max-h-full object-contain rounded" />
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="font-bold text-slate-800 truncate max-w-[120px]">
                      {index + 1}. {item.name}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMove(index, 'up')}
                        className="p-1 hover:bg-slate-200 disabled:opacity-30 rounded text-slate-600"
                        title="पुढे घ्या"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={index === images.length - 1}
                        onClick={() => handleMove(index, 'down')}
                        className="p-1 hover:bg-slate-200 disabled:opacity-30 rounded text-slate-600"
                        title="मागे घ्या"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemove(item.id)}
                        className="p-1 hover:bg-red-100 rounded text-red-600 ml-1"
                        title="काढा"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="border border-slate-200 rounded-xl p-12 bg-slate-50 text-center text-slate-400">
              <FileUp className="w-12 h-12 mx-auto mb-2 text-slate-400" />
              <p className="text-sm font-bold text-slate-600">अद्याप कोणताही फोटो निवडलेला नाही</p>
              <p className="text-xs text-slate-500 mt-1">डाव्या बाजूने फोटो निवडा आणि त्यांची एकत्र PDF बनवा</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
