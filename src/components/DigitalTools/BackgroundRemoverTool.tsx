import React, { useState } from 'react';
import { Wand2, Upload, Download, RefreshCw, CheckCircle2, Sliders } from 'lucide-react';
import { removeOrReplaceBackground, downloadDataUrl } from '../../utils/imageProcessors';

export const BackgroundRemoverTool: React.FC = () => {
  const [originalSrc, setOriginalSrc] = useState<string>('');
  const [processedSrc, setProcessedSrc] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [bgColor, setBgColor] = useState<'white' | 'blue' | 'grey' | 'transparent'>('white');
  const [tolerance, setTolerance] = useState<number>(34);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const src = reader.result as string;
      setOriginalSrc(src);
      await processImage(src, bgColor, tolerance);
    };
    reader.readAsDataURL(file);
  };

  const processImage = async (
    src: string,
    color: 'white' | 'blue' | 'grey' | 'transparent',
    tol: number
  ) => {
    if (!src) return;
    try {
      setIsProcessing(true);
      const result = await removeOrReplaceBackground(src, {
        bgColor: color,
        tolerance: tol
      });
      setProcessedSrc(result);
    } catch (e) {
      console.error(e);
      alert('बॅकग्राउंड काढताना त्रुटी आली.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleColorChange = async (color: 'white' | 'blue' | 'grey' | 'transparent') => {
    setBgColor(color);
    if (originalSrc) {
      await processImage(originalSrc, color, tolerance);
    }
  };

  const handleToleranceChange = async (tol: number) => {
    setTolerance(tol);
    if (originalSrc) {
      await processImage(originalSrc, bgColor, tol);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-purple-100 text-purple-700 rounded-lg">
              <Wand2 className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              फोटो बॅकग्राउंड रिमूव्हर (Photo Background Removal)
            </h2>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            एका क्लिकवर ग्राहकाच्या पासपोर्ट फोटोचा बॅकग्राउंड काढा किंवा पांढरा (White) व निळा (Studio Blue) बॅकग्राउंड द्या.
          </p>
        </div>

        {processedSrc && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => downloadDataUrl(processedSrc, `bg_removed_${bgColor}.jpg`)}
              className="px-3.5 py-2 bg-slate-900 hover:bg-black text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              JPG डाउनलोड
            </button>
            <button
              type="button"
              onClick={() => downloadDataUrl(processedSrc, `bg_removed_${bgColor}.png`)}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              PNG डाउनलोड
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls */}
        <div className="lg:col-span-4 space-y-4">
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
            <label className="font-bold text-xs text-slate-800 block">
              १. फोटो निवडा
            </label>
            <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-purple-300 hover:border-purple-500 rounded-lg cursor-pointer bg-white transition-all text-center">
              <Upload className="w-7 h-7 text-purple-600 mb-1" />
              <span className="text-xs font-bold text-slate-900">
                {originalSrc ? 'दुसरा फोटो निवडा' : 'पासपोर्ट फोटो निवडा'}
              </span>
              <span className="text-[10px] text-slate-500 mt-0.5">JPG किंवा PNG फॉरमॅट</span>
              <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
            <label className="font-bold text-xs text-slate-800 block">
              २. नवीन बॅकग्राउंड रंग निवडा
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleColorChange('white')}
                className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs font-bold transition-all ${
                  bgColor === 'white'
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-400'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="w-4 h-4 rounded-full border border-slate-400 bg-white" />
                <span>शुद्ध पांढरा (White)</span>
              </button>

              <button
                type="button"
                onClick={() => handleColorChange('blue')}
                className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs font-bold transition-all ${
                  bgColor === 'blue'
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-400'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="w-4 h-4 rounded-full bg-blue-400 border border-blue-500" />
                <span>निळा (Passport Blue)</span>
              </button>

              <button
                type="button"
                onClick={() => handleColorChange('grey')}
                className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs font-bold transition-all ${
                  bgColor === 'grey'
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-400'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="w-4 h-4 rounded-full bg-slate-300 border border-slate-400" />
                <span>राखाडी (Grey)</span>
              </button>

              <button
                type="button"
                onClick={() => handleColorChange('transparent')}
                className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs font-bold transition-all ${
                  bgColor === 'transparent'
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-400'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="w-4 h-4 rounded-full border border-slate-400 bg-transparent bg-radial-[at_50%_50%] from-slate-200 to-white" />
                <span>पारदर्शक (PNG)</span>
              </button>
            </div>

            {/* Tolerance Slider */}
            <div className="pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
                <span>रंग अचूकता (Tolerance):</span>
                <span className="font-mono">{tolerance}</span>
              </div>
              <input
                type="range"
                min="10"
                max="60"
                value={tolerance}
                onChange={(e) => handleToleranceChange(Number(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer"
              />
              <span className="text-[10px] text-slate-500 block mt-0.5">
                बॅकग्राउंड पूर्णपणे निघत नसल्यास व्हॅल्यू वाढवा
              </span>
            </div>
          </div>
        </div>

        {/* Live Preview Column */}
        <div className="lg:col-span-8 flex flex-col items-center justify-center p-6 bg-slate-900 rounded-xl min-h-[440px] border border-slate-800">
          {isProcessing ? (
            <div className="text-center text-white py-12">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-purple-400" />
              <p className="text-xs font-medium">बॅकग्राउंड प्रोसेस होत आहे...</p>
            </div>
          ) : processedSrc ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-2xl">
              <div className="space-y-1.5 text-center">
                <span className="text-xs font-bold text-slate-400">मूळ फोटो (Original)</span>
                <div className="bg-slate-800 p-2 rounded-lg border border-slate-700 flex items-center justify-center min-h-[260px]">
                  <img src={originalSrc} alt="Original" className="max-h-64 object-contain rounded" />
                </div>
              </div>

              <div className="space-y-1.5 text-center">
                <span className="text-xs font-bold text-emerald-400 flex items-center justify-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  नवीन बॅकग्राउंड (Result)
                </span>
                <div className="bg-slate-800 p-2 rounded-lg border border-slate-700 flex items-center justify-center min-h-[260px]">
                  <img src={processedSrc} alt="Result" className="max-h-64 object-contain rounded" />
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center text-slate-400 py-12">
              <Wand2 className="w-12 h-12 mx-auto mb-2 text-slate-600" />
              <p className="text-sm font-bold text-slate-300">कोणताही फोटो निवडलेला नाही</p>
              <p className="text-xs text-slate-500 mt-1">डाव्या बाजूने फोटो निवडा आणि १-क्लिकमध्ये बॅकग्राउंड बदला</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
