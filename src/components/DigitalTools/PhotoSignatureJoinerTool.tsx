import React, { useState, useEffect, useCallback } from 'react';
import { UserCheck, Upload, Download, AlertCircle } from 'lucide-react';
import {
  loadImage,
  compressImageToTargetKb,
  downloadDataUrl,
  estimateDataUrlBytes
} from '../../utils/imageProcessors';

export const PhotoSignatureJoinerTool: React.FC = () => {
  const [mode, setMode] = useState<'name-date' | 'photo-sig'>('name-date');
  const [photoSrc, setPhotoSrc] = useState<string>('');
  const [sigSrc, setSigSrc] = useState<string>('');
  const [candidateName, setCandidateName] = useState<string>('');
  const [photoDate, setPhotoDate] = useState<string>(() => {
    const d = new Date();
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}/${d.getFullYear()}`;
  });
  const [datePrefix, setDatePrefix] = useState<string>('DOP: ');
  const [outWidth, setOutWidth] = useState<number>(350);
  const [outHeight, setOutHeight] = useState<number>(450);
  const [targetKb, setTargetKb] = useState<number>(45);
  const [addBorder, setAddBorder] = useState<boolean>(true);
  const [resultUrl, setResultUrl] = useState<string>('');
  const [resultKb, setResultKb] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const readFile = (file: File, setter: (val: string) => void) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('कृपया JPG किंवा PNG इमेज निवडा.');
      return;
    }
    setErrorMsg('');
    const reader = new FileReader();
    reader.onload = () => setter(reader.result as string);
    reader.readAsDataURL(file);
  };

  const renderOutput = useCallback(async () => {
    if (!photoSrc) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = outWidth;
      canvas.height = outHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, outWidth, outHeight);

      const photoImg = await loadImage(photoSrc);

      const hasStamp = Boolean(candidateName.trim() || photoDate.trim());
      const stampH = hasStamp ? Math.round(outHeight * (mode === 'name-date' ? 0.19 : 0.12)) : 0;
      const sigH = mode === 'photo-sig' ? Math.round(outHeight * 0.24) : 0;
      const photoBoxH = outHeight - stampH - sigH;

      // Cover-fit photo inside top frame without stretching
      const scale = Math.max(outWidth / photoImg.width, photoBoxH / photoImg.height);
      const sw = photoImg.width * scale;
      const sh = photoImg.height * scale;
      const dx = (outWidth - sw) / 2;
      const dy = (photoBoxH - sh) / 2;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, outWidth, photoBoxH);
      ctx.clip();
      ctx.drawImage(photoImg, dx, dy, sw, sh);
      ctx.restore();

      let curY = photoBoxH;

      if (hasStamp) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, curY, outWidth, stampH);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, curY);
        ctx.lineTo(outWidth, curY);
        ctx.stroke();

        ctx.fillStyle = '#000000';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const nameLine = candidateName.trim().toUpperCase();
        const dateLine = photoDate.trim() ? `${datePrefix}${photoDate.trim()}` : '';

        if (nameLine && dateLine) {
          const nameSize = Math.max(11, Math.round(outWidth * 0.068));
          const dateSize = Math.max(10, Math.round(outWidth * 0.056));
          ctx.font = `700 ${nameSize}px sans-serif`;
          ctx.fillText(nameLine, outWidth / 2, curY + stampH * 0.34, outWidth - 14);
          ctx.font = `600 ${dateSize}px sans-serif`;
          ctx.fillText(dateLine, outWidth / 2, curY + stampH * 0.72, outWidth - 14);
        } else {
          const text = nameLine || dateLine;
          const size = Math.max(12, Math.round(outWidth * 0.068));
          ctx.font = `700 ${size}px sans-serif`;
          ctx.fillText(text, outWidth / 2, curY + stampH / 2, outWidth - 14);
        }
        curY += stampH;
      }

      if (mode === 'photo-sig') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, curY, outWidth, sigH);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, curY);
        ctx.lineTo(outWidth, curY);
        ctx.stroke();

        if (sigSrc) {
          const sigImg = await loadImage(sigSrc);
          const pad = 8;
          const availW = outWidth - pad * 2;
          const availH = sigH - pad * 2;
          const sScale = Math.min(availW / sigImg.width, availH / sigImg.height);
          const drawW = sigImg.width * sScale;
          const drawH = sigImg.height * sScale;
          ctx.drawImage(
            sigImg,
            (outWidth - drawW) / 2,
            curY + (sigH - drawH) / 2,
            drawW,
            drawH
          );
        } else {
          ctx.fillStyle = '#94a3b8';
          ctx.font = `600 ${Math.round(outWidth * 0.05)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('स्वाक्षरी येथे जोडली जाईल', outWidth / 2, curY + sigH / 2);
        }
      }

      if (addBorder) {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, outWidth - 2, outHeight - 2);
      }

      const rawUrl = canvas.toDataURL('image/jpeg', 0.94);
      const rawKb = Math.round(estimateDataUrlBytes(rawUrl) / 1024);
      if (rawKb > targetKb) {
        const compressed = await compressImageToTargetKb(rawUrl, targetKb, 'image/jpeg');
        setResultUrl(compressed.dataUrl);
        setResultKb(compressed.sizeKb);
      } else {
        setResultUrl(rawUrl);
        setResultKb(Math.max(1, rawKb));
      }
    } catch {
      setErrorMsg('फोटो तयार करताना त्रुटी आली.');
    }
  }, [photoSrc, sigSrc, candidateName, photoDate, datePrefix, mode, outWidth, outHeight, targetKb, addBorder]);

  useEffect(() => {
    if (!photoSrc) return;
    const t = setTimeout(() => {
      void renderOutput();
    }, 100);
    return () => clearTimeout(t);
  }, [photoSrc, renderOutput]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            फोटोवर नाव-तारीख व फोटो + स्वाक्षरी जोडणी
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            SSC, पोलीस भरती, MPSC व रेल्वे परीक्षेसाठी नाव व तारीख पट्टी आणि फोटो+सही एकत्र करा
          </p>
        </div>

        <div className="inline-flex p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              setMode('name-date');
              setOutWidth(350);
              setOutHeight(450);
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
              mode === 'name-date' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            नाव + तारीख स्टॅम्प
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('photo-sig');
              setOutWidth(300);
              setOutHeight(440);
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
              mode === 'photo-sig' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            फोटो + स्वाक्षरी जोडा
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mx-5 mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4 text-xs">
          <div className={`grid ${mode === 'photo-sig' ? 'grid-cols-2' : 'grid-cols-1'} gap-3`}>
            <label className="flex flex-col items-center justify-center p-4 border border-dashed border-slate-300 hover:border-slate-500 rounded-xl cursor-pointer bg-slate-50 text-center">
              <Upload className="w-5 h-5 text-slate-700 mb-1" />
              <span className="font-semibold text-slate-900">
                {photoSrc ? 'फोटो बदला' : 'पासपोर्ट फोटो निवडा'}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0], setPhotoSrc)}
                className="hidden"
              />
            </label>

            {mode === 'photo-sig' && (
              <label className="flex flex-col items-center justify-center p-4 border border-dashed border-slate-300 hover:border-slate-500 rounded-xl cursor-pointer bg-slate-50 text-center">
                <Upload className="w-5 h-5 text-slate-700 mb-1" />
                <span className="font-semibold text-slate-900">
                  {sigSrc ? 'स्वाक्षरी बदला' : 'स्वाक्षरी निवडा'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0], setSigSrc)}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <div className="space-y-2.5">
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">उमेदवाराचे नाव (ऐच्छिक)</span>
              <input
                type="text"
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                placeholder="उदा. RAHUL S. PATIL"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-xs"
              />
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">प्रीफिक्स</span>
                <select
                  value={datePrefix}
                  onChange={(e) => setDatePrefix(e.target.value)}
                  className="w-full px-2 py-2 border border-slate-300 rounded-lg bg-white text-xs"
                >
                  <option value="DOP: ">DOP:</option>
                  <option value="Date: ">Date:</option>
                  <option value="दिनांक: ">दिनांक:</option>
                  <option value="">काही नाही</option>
                </select>
              </label>
              <label className="col-span-2 block space-y-1">
                <span className="font-semibold text-slate-700">फोटोची तारीख</span>
                <input
                  type="text"
                  value={photoDate}
                  onChange={(e) => setPhotoDate(e.target.value)}
                  placeholder="DD/MM/YYYY"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-xs font-mono"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">रुंदी (px)</span>
              <input
                type="number"
                value={outWidth}
                onChange={(e) => setOutWidth(Math.max(100, Number(e.target.value) || 200))}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-mono"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">उंची (px)</span>
              <input
                type="number"
                value={outHeight}
                onChange={(e) => setOutHeight(Math.max(100, Number(e.target.value) || 260))}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-mono"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between font-semibold text-slate-700">
              <span>कमाल साईज मर्यादा (KB स्लाईडर)</span>
              <span className="font-mono tabular-nums">{targetKb} KB</span>
            </div>
            <input
              type="range"
              min={15}
              max={250}
              step={5}
              value={targetKb}
              onChange={(e) => setTargetKb(Number(e.target.value))}
              className="w-full accent-slate-900"
            />
          </label>

          <label className="flex items-center gap-2 cursor-pointer text-slate-800 font-medium">
            <input
              type="checkbox"
              checked={addBorder}
              onChange={(e) => setAddBorder(e.target.checked)}
              className="rounded accent-slate-900"
            />
            बारीक काळी बॉर्डर लावा
          </label>

          {resultUrl && (
            <button
              type="button"
              onClick={() =>
                downloadDataUrl(
                  resultUrl,
                  `${mode}_${outWidth}x${outHeight}_${resultKb}kb.jpg`
                )
              }
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              डाउनलोड करा ({resultKb} KB · {outWidth}×{outHeight})
            </button>
          )}
        </div>

        <div className="lg:col-span-7 bg-slate-100 border border-slate-200 rounded-xl p-6 flex flex-col items-center justify-center min-h-[420px]">
          {resultUrl ? (
            <div className="space-y-3 text-center">
              <img
                src={resultUrl}
                alt="Stamped exam photo"
                className="max-h-[420px] object-contain shadow-md bg-white"
              />
              <div className="text-xs font-mono text-slate-600 tabular-nums">
                {outWidth} × {outHeight} px · {resultKb} KB · JPEG
              </div>
            </div>
          ) : (
            <div className="text-center text-slate-500">
              <UserCheck className="w-10 h-10 mx-auto mb-2 text-slate-400" />
              <p className="text-sm font-semibold text-slate-700">पासपोर्ट फोटो अपलोड करा</p>
              <p className="text-xs text-slate-500 mt-1">नाव, तारीख आणि स्वाक्षरी एकत्रित करून लगेच डाउनलोड करा.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
