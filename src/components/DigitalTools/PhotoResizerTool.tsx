import React, { useState } from 'react';
import { Scaling, Download, RefreshCw, CheckCircle2, Lock, Unlock, FileText } from 'lucide-react';
import { SmartUploadZone } from './SmartUploadZone';
import {
  loadImage,
  resizeImageToDataUrl,
  compressImageToTargetKb,
  padJpegToTargetKb,
  downloadBlob,
  downloadDataUrl
} from '../../utils/imageProcessors';

export const PhotoResizerTool: React.FC = () => {
  const [photoSrc, setPhotoSrc] = useState<string>('');
  const [originalWidth, setOriginalWidth] = useState<number>(0);
  const [originalHeight, setOriginalHeight] = useState<number>(0);
  const [originalKb, setOriginalKb] = useState<number>(0);

  // Resize settings
  const [targetWidth, setTargetWidth] = useState<number>(200);
  const [targetHeight, setTargetHeight] = useState<number>(260);
  const [lockAspect, setLockAspect] = useState<boolean>(true);
  const [aspectRatio, setAspectRatio] = useState<number>(200 / 260);

  // KB Controller (Increase or Decrease)
  const [targetKb, setTargetKb] = useState<number>(45);
  const [mode, setMode] = useState<'dimensions' | 'kb' | 'both'>('both');

  const [processedDataUrl, setProcessedDataUrl] = useState<string>('');
  const [processedKb, setProcessedKb] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const processPhotoFile = (file: File) => {
    setOriginalKb(Math.round(file.size / 1024));
    const reader = new FileReader();
    reader.onload = async () => {
      const src = reader.result as string;
      setPhotoSrc(src);
      const img = await loadImage(src);
      setOriginalWidth(img.width);
      setOriginalHeight(img.height);
      setTargetWidth(img.width);
      setTargetHeight(img.height);
      setAspectRatio(img.width / img.height);
      setProcessedDataUrl(src);
      setProcessedKb(Math.round(file.size / 1024));
    };
    reader.readAsDataURL(file);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    processPhotoFile(file);
  };

  const handleWidthChange = (w: number) => {
    setTargetWidth(w);
    if (lockAspect && aspectRatio > 0) {
      setTargetHeight(Math.round(w / aspectRatio));
    }
  };

  const handleHeightChange = (h: number) => {
    setTargetHeight(h);
    if (lockAspect && aspectRatio > 0) {
      setTargetWidth(Math.round(h * aspectRatio));
    }
  };

  // Apply Dimension Presets
  const applyPreset = (w: number, h: number, kb: number) => {
    setTargetWidth(w);
    setTargetHeight(h);
    setTargetKb(kb);
  };

  // Execute Resize & KB Fix
  const handleProcess = async () => {
    if (!photoSrc) return;
    setIsProcessing(true);

    try {
      // Step 1: Resize dimensions
      const resized = await resizeImageToDataUrl(photoSrc, targetWidth, targetHeight, 'image/jpeg', 0.92);

      // Step 2: Handle target KB
      const resizedKb = Math.round((resized.length * 3) / 4 / 1024);

      if (targetKb < resizedKb) {
        // Compress down to target KB
        const compressed = await compressImageToTargetKb(resized, targetKb, 'image/jpeg');
        setProcessedDataUrl(compressed.dataUrl);
        setProcessedKb(compressed.sizeKb);
      } else if (targetKb > resizedKb) {
        // Increase KB safely (JPEG padding)
        const paddedBlob = padJpegToTargetKb(resized, targetKb);
        const reader = new FileReader();
        reader.onload = () => {
          setProcessedDataUrl(reader.result as string);
          setProcessedKb(targetKb);
        };
        reader.readAsDataURL(paddedBlob);
      } else {
        setProcessedDataUrl(resized);
        setProcessedKb(resizedKb);
      }
    } catch (e) {
      console.error(e);
      alert('फोटो रिझाईझ करताना त्रुटी आली.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!processedDataUrl) return;
    downloadDataUrl(processedDataUrl, `resized_photo_${targetWidth}x${targetHeight}_${processedKb}kb.jpg`);
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-3 sm:p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-100 text-blue-700 rounded-lg">
              <Scaling className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              फोटो रिझायझर व KB फिक्सर (Photo Resizer & Increaser/Reducer)
            </h2>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            फोटोची रुंदी x उंची बदला किंवा फाईलची साईज हवी तितकी (उदा. २० KB ते ५० KB किंवा १०० KB) अचूक वाढवा/कमी करा.
          </p>
        </div>

        {processedDataUrl && (
          <button
            type="button"
            onClick={handleDownload}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Download className="w-4 h-4" />
            रिझाईझ केलेला फोटो डाऊनलोड ({processedKb} KB)
          </button>
        )}
      </div>

      <div className="studio-editor-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Controls */}
        <div className="studio-control-panel lg:col-span-4 space-y-3">

          {/* Quick Presets */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-2.5">
            <span className="font-bold text-xs text-slate-800 block">
              २. सरकारी पोर्टल प्रीसेट्स (Quick Presets)
            </span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => applyPreset(200, 260, 40)}
                className="p-2 bg-white hover:bg-blue-50 border border-slate-300 rounded-lg text-left font-medium transition-colors"
              >
                <div className="font-bold text-slate-900">पासपोर्ट फोटो</div>
                <div className="text-[10px] text-slate-500">200x260 px | ~40 KB</div>
              </button>
              <button
                type="button"
                onClick={() => applyPreset(160, 200, 45)}
                className="p-2 bg-white hover:bg-blue-50 border border-slate-300 rounded-lg text-left font-medium transition-colors"
              >
                <div className="font-bold text-slate-900">महाडीबीटी / स्कॉलरशिप</div>
                <div className="text-[10px] text-slate-500">160x200 px | &lt;50 KB</div>
              </button>
              <button
                type="button"
                onClick={() => applyPreset(213, 213, 30)}
                className="p-2 bg-white hover:bg-blue-50 border border-slate-300 rounded-lg text-left font-medium transition-colors"
              >
                <div className="font-bold text-slate-900">पॅन कार्ड फोटो (PAN)</div>
                <div className="text-[10px] text-slate-500">213x213 px | &lt;30 KB</div>
              </button>
              <button
                type="button"
                onClick={() => applyPreset(140, 60, 20)}
                className="p-2 bg-white hover:bg-blue-50 border border-slate-300 rounded-lg text-left font-medium transition-colors"
              >
                <div className="font-bold text-slate-900">स्वाक्षरी (Signature)</div>
                <div className="text-[10px] text-slate-500">140x60 px | 10-20 KB</div>
              </button>
            </div>
          </div>

          {/* Custom Settings */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
            <span className="font-bold text-xs text-slate-800 block">
              ३. कस्टम डायमेन्शन व KB सेटिंग
            </span>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                  रुंदी (Width px):
                </label>
                <input
                  type="number"
                  value={targetWidth}
                  onChange={(e) => handleWidthChange(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-xs font-bold"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                  उंची (Height px):
                </label>
                <input
                  type="number"
                  value={targetHeight}
                  onChange={(e) => handleHeightChange(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-xs font-bold"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={lockAspect}
                  onChange={(e) => setLockAspect(e.target.checked)}
                  className="rounded text-blue-600"
                />
                {lockAspect ? <Lock className="w-3.5 h-3.5 text-blue-600" /> : <Unlock className="w-3.5 h-3.5 text-slate-400" />}
                गुणोत्तर लॉक (Lock Aspect Ratio)
              </label>
            </div>

            {/* Target KB Input (Increaser / Reducer) */}
            <div className="pt-2 border-t border-slate-200">
              <label className="text-[11px] font-bold text-slate-800 block mb-1">
                नेमकी फाईल साईज हवी आहे (Target KB - Increase/Decrease):
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="5"
                  max="5000"
                  value={targetKb}
                  onChange={(e) => setTargetKb(Number(e.target.value))}
                  className="flex-1 px-3 py-1.5 border border-slate-300 rounded bg-white text-xs font-bold"
                />
                <span className="text-xs font-bold text-slate-600">KB</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-1">
                💡 जर साईज वाढवायची असेल (उदा. 100 KB), तर येथे 100 टाका, आपोआप फाईल साईज वाढेल.
              </span>
            </div>

            <button
              type="button"
              disabled={!photoSrc || isProcessing}
              onClick={handleProcess}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg transition-all shadow-xs flex items-center justify-center gap-1.5"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  प्रोसेस होत आहे...
                </>
              ) : (
                'रिझाईझ व KB फिक्स लागू करा'
              )}
            </button>
          </div>
        </div>

        {/* Live Preview */}
        <div className={`studio-preview-stage lg:col-span-8 flex flex-col items-center justify-center rounded-xl min-h-[300px] lg:min-h-[400px] relative ${photoSrc ? 'p-4 bg-slate-900 border border-slate-800' : ''}`}>
          {photoSrc && (
            <div className="absolute top-3 left-3 z-20">
              <SmartUploadZone
                variant="replace"
                accent="sky"
                title="रिझाईझ करण्यासाठी फोटो निवडा"
                buttonLabel="फोटो बदला"
                fileSummary={originalWidth > 0 ? `${originalWidth} × ${originalHeight} px · ${originalKb} KB` : undefined}
                accept="image/*"
                onFiles={(files) => {
                  if (files[0]) processPhotoFile(files[0]);
                }}
                onInputChange={handleFileUpload}
              />
            </div>
          )}

          {processedDataUrl ? (
            <div className="space-y-4 text-center max-w-md w-full">
              <div className="flex items-center justify-between text-xs font-mono text-slate-300 bg-slate-800 p-2.5 rounded-lg border border-slate-700">
                <div>
                  <span className="text-slate-400">मूळ:</span> {originalWidth}x{originalHeight} px ({originalKb} KB)
                </div>
                <div>→</div>
                <div className="text-emerald-400 font-bold">
                  <span className="text-slate-400">नवीन:</span> {targetWidth}x{targetHeight} px ({processedKb} KB)
                </div>
              </div>

              <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex items-center justify-center min-h-[280px]">
                <img
                  src={processedDataUrl}
                  alt="Resized"
                  className="max-h-72 object-contain rounded shadow-lg"
                  style={{ width: `${Math.min(targetWidth, 260)}px` }}
                />
              </div>

              <button
                type="button"
                onClick={handleDownload}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                डाउनलोड करा ({processedKb} KB)
              </button>
            </div>
          ) : photoSrc ? (
            <div className="text-center text-slate-400 py-12">
              <Scaling className="w-12 h-12 mx-auto mb-2 text-slate-600" />
              <p className="text-sm font-bold text-slate-300">फोटो लोड झाला आहे</p>
              <p className="text-xs text-slate-500 mt-1">हवी ती पिक्सेल साईज व KB सेट करून प्रोसेस करा</p>
            </div>
          ) : (
            <SmartUploadZone
              variant="stage"
              accent="sky"
              icon={<Scaling className="w-7 h-7" />}
              title="रिझाईझ करण्यासाठी फोटो येथे अपलोड करा"
              subtitle="अचूक Pixels व KB मर्यादेनुसार (20–500 KB) फोटो तयार करा."
              formats="JPG · PNG · WEBP"
              buttonLabel="फोटो निवडा / अपलोड करा"
              accept="image/*"
              onFiles={(files) => {
                if (files[0]) processPhotoFile(files[0]);
              }}
              onInputChange={handleFileUpload}
            />
          )}
        </div>
      </div>
    </div>
  );
};
