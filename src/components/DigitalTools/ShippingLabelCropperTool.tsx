import React, { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { Download, RefreshCw, AlertCircle, Package, Sparkles } from 'lucide-react';
import { renderAllPdfPages, formatBytes } from '../../utils/pdfWorker';
import { downloadBlob } from '../../utils/imageProcessors';
import { SmartUploadZone } from './SmartUploadZone';

export type ShippingPlatform = 'meesho' | 'flipkart' | 'amazon';

interface CropPreset {
  name: string;
  sub: string;
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  skipEvenPages: boolean;
  accent: string;
}

const PRESETS: Record<ShippingPlatform, CropPreset> = {
  meesho: {
    name: 'Meesho Shipping Label Cropper',
    sub: 'थर्मल 4×6 किंवा A4 वर ४ लेबल्स — अनावश्यक इनव्हॉईस आपोआप वगळा',
    xPct: 2,
    yPct: 1,
    wPct: 96,
    hPct: 44,
    skipEvenPages: false,
    accent: 'from-pink-900 via-fuchsia-900 to-slate-900'
  },
  flipkart: {
    name: 'Flipkart Shipping Label Cropper',
    sub: 'फाईल साईज लिमिट नाही — Flipkart लेबल्स थेट 4×6 थर्मल किंवा A4 शीटमध्ये',
    xPct: 26,
    yPct: 2,
    wPct: 48,
    hPct: 46,
    skipEvenPages: false,
    accent: 'from-blue-900 via-indigo-900 to-slate-900'
  },
  amazon: {
    name: 'Amazon Easy / Self Ship Label Cropper',
    sub: 'Amazon लेबल 4×6 मध्ये क्रॉप करा आणि इनव्हॉईस पाने आपोआप वगळा',
    xPct: 2,
    yPct: 2,
    wPct: 96,
    hPct: 48,
    skipEvenPages: true,
    accent: 'from-amber-900 via-orange-900 to-slate-900'
  }
};

export const ShippingLabelCropperTool: React.FC<{ platform: ShippingPlatform }> = ({ platform }) => {
  const preset = PRESETS[platform];
  const [files, setFiles] = useState<File[]>([]);
  const [layout, setLayout] = useState<'thermal-4x6' | 'a4-4up'>('thermal-4x6');
  const [skipEven, setSkipEven] = useState<boolean>(preset.skipEvenPages);
  const [xPct, setXPct] = useState<number>(preset.xPct);
  const [yPct, setYPct] = useState<number>(preset.yPct);
  const [wPct, setWPct] = useState<number>(preset.wPct);
  const [hPct, setHPct] = useState<number>(preset.hPct);
  const [previewPageUrl, setPreviewPageUrl] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);
  const [progress, setProgress] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState<string>('');

  const processLabelFiles = async (selected: File[]) => {
    if (!selected.length) return;
    setFiles(selected);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const buf = await selected[0].arrayBuffer();
      const first = await renderAllPdfPages(buf, 1.0, 'image/jpeg', 0.78, undefined, { pageNumbers: [1] });
      if (first[0]?.dataUrl) setPreviewPageUrl(first[0].dataUrl);
    } catch {
      setErrorMsg('PDF वाचताना त्रुटी आली.');
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = '';
    await processLabelFiles(selected);
  };

  const handleCropAndDownload = async () => {
    if (!files.length) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const croppedImages: string[] = [];

      for (let fIdx = 0; fIdx < files.length; fIdx++) {
        const f = files[fIdx];
        setProgress(`फाईल ${fIdx + 1}/${files.length}: ${f.name}...`);
        const buf = await f.arrayBuffer();
        const pages = await renderAllPdfPages(buf, 2.2, 'image/png', 1.0);

        for (let i = 0; i < pages.length; i++) {
          if (skipEven && (i + 1) % 2 === 0) continue; // skip invoice pages
          const p = pages[i];
          const img = await new Promise<HTMLImageElement>((res, rej) => {
            const im = new Image();
            im.onload = () => res(im);
            im.onerror = rej;
            im.src = p.dataUrl;
          });
          const sx = Math.round((xPct / 100) * img.width);
          const sy = Math.round((yPct / 100) * img.height);
          const sw = Math.max(20, Math.round((wPct / 100) * img.width));
          const sh = Math.max(20, Math.round((hPct / 100) * img.height));
          const c = document.createElement('canvas');
          c.width = sw;
          c.height = sh;
          c.getContext('2d')?.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
          croppedImages.push(c.toDataURL('image/png'));
        }
      }

      const outPdf = await PDFDocument.create();
      if (layout === 'thermal-4x6') {
        const wPt = 288; // 4 in
        const hPt = 432; // 6 in
        for (const dataUrl of croppedImages) {
          const emb = await outPdf.embedPng(dataUrl);
          const pg = outPdf.addPage([wPt, hPt]);
          const ratio = Math.min((wPt - 8) / emb.width, (hPt - 8) / emb.height);
          const dw = emb.width * ratio;
          const dh = emb.height * ratio;
          pg.drawImage(emb, { x: (wPt - dw) / 2, y: (hPt - dh) / 2, width: dw, height: dh });
        }
      } else {
        const a4W = 595.28;
        const a4H = 841.89;
        const gap = 14;
        const cellW = (a4W - gap * 3) / 2;
        const cellH = (a4H - gap * 3) / 2;
        for (let i = 0; i < croppedImages.length; i += 4) {
          const pg = outPdf.addPage([a4W, a4H]);
          for (let j = 0; j < 4 && i + j < croppedImages.length; j++) {
            const emb = await outPdf.embedPng(croppedImages[i + j]);
            const col = j % 2;
            const row = Math.floor(j / 2);
            const bx = gap + col * (cellW + gap);
            const by = a4H - gap - (row + 1) * cellH - row * gap;
            const ratio = Math.min(cellW / emb.width, cellH / emb.height);
            const dw = emb.width * ratio;
            const dh = emb.height * ratio;
            pg.drawImage(emb, { x: bx + (cellW - dw) / 2, y: by + (cellH - dh) / 2, width: dw, height: dh });
          }
        }
      }

      const outBytes = await outPdf.save({ useObjectStreams: true });
      downloadBlob(
        new Blob([outBytes as unknown as BlobPart], { type: 'application/pdf' }),
        `${platform}_labels_${layout}_${croppedImages.length}.pdf`
      );
      setStatusMsg(`एकूण ${croppedImages.length} लेबल्स तयार (${formatBytes(outBytes.length)})!`);
    } catch {
      setErrorMsg('लेबल क्रॉप करताना त्रुटी आली.');
    } finally {
      setBusy(false);
      setProgress('');
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
      <div className={`px-5 py-4 bg-gradient-to-r ${preset.accent} text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300 mb-0.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>PRO+ E-COMMERCE LABEL CROPPER · बॅच सपोर्ट</span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold flex items-center gap-2">
            <Package className="w-5 h-5" />
            {preset.name}
          </h2>
          <p className="text-xs text-white/85 mt-0.5">{preset.sub}</p>
        </div>
      </div>

      {errorMsg && (
        <div className="mx-5 mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" /><span>{errorMsg}</span>
        </div>
      )}
      {statusMsg && !errorMsg && (
        <div className="mx-5 mt-4 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          {statusMsg}
        </div>
      )}

      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-4 text-xs">
          <SmartUploadZone
            variant={files.length > 0 ? 'compact' : 'hero'}
            accent="sky"
            icon={<Package className="w-5 h-5" />}
            title={`${platform.toUpperCase()} लेबल PDF निवडा`}
            subtitle="अनेक PDF फाईल्स एकत्र अपलोड करून 4×6 किंवा A4 वर ४ लेबल्स तयार करा."
            formats="PDF · अनेक फाईल्स · ड्रॅग-अँड-ड्रॉप"
            buttonLabel={files.length > 0 ? 'बदला' : 'PDF निवडा'}
            fileSummary={files.length > 0 ? `${files.length} लेबल PDF निवडल्या आहेत` : undefined}
            multiple
            accept="application/pdf"
            onFiles={(selected) => void processLabelFiles(selected)}
            onInputChange={handleUpload}
          />

          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setLayout('thermal-4x6')} className={`py-2.5 rounded-xl border font-extrabold cursor-pointer ${layout === 'thermal-4x6' ? 'bg-slate-900 text-white' : ''}`}>थर्मल 4×6 प्रिंटर</button>
            <button type="button" onClick={() => setLayout('a4-4up')} className={`py-2.5 rounded-xl border font-extrabold cursor-pointer ${layout === 'a4-4up' ? 'bg-slate-900 text-white' : ''}`}>A4 वर ४ लेबल्स</button>
          </div>

          <label className="flex items-center gap-2 font-bold cursor-pointer">
            <input type="checkbox" checked={skipEven} onChange={(e) => setSkipEven(e.target.checked)} className="accent-blue-600" />
            इनव्हॉईस पाने (प्रत्येक २ रे पान) वगळा
          </label>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2.5">
            <div className="font-bold">क्रॉप क्षेत्र समायोजित करा (%):</div>
            <label className="block">डावी बाजू X ({xPct}%)<input type="range" min={0} max={70} value={xPct} onChange={(e) => setXPct(Number(e.target.value))} className="w-full accent-blue-600" /></label>
            <label className="block">वरची बाजू Y ({yPct}%)<input type="range" min={0} max={70} value={yPct} onChange={(e) => setYPct(Number(e.target.value))} className="w-full accent-blue-600" /></label>
            <label className="block">रुंदी W ({wPct}%)<input type="range" min={15} max={100} value={wPct} onChange={(e) => setWPct(Number(e.target.value))} className="w-full accent-blue-600" /></label>
            <label className="block">उंची H ({hPct}%)<input type="range" min={15} max={100} value={hPct} onChange={(e) => setHPct(Number(e.target.value))} className="w-full accent-blue-600" /></label>
          </div>

          <button
            type="button"
            disabled={!files.length || busy}
            onClick={handleCropAndDownload}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
          >
            {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>{busy ? progress || 'क्रॉप होत आहे...' : 'क्रॉप केलेली लेबल्स PDF डाउनलोड'}</span>
          </button>
        </div>

        <div className="lg:col-span-7 bg-slate-100 dark:bg-slate-800 rounded-xl p-6 flex items-center justify-center min-h-[380px]">
          {previewPageUrl ? (
            <div className="relative inline-block border bg-white shadow">
              <img src={previewPageUrl} alt="label preview" className="max-h-[440px] block" />
              <div
                className="absolute border-2 border-emerald-500 bg-emerald-500/15 pointer-events-none"
                style={{
                  left: `${xPct}%`,
                  top: `${yPct}%`,
                  width: `${Math.min(100 - xPct, wPct)}%`,
                  height: `${Math.min(100 - yPct, hPct)}%`
                }}
              />
            </div>
          ) : (
            <div className="text-center text-slate-500 text-xs space-y-2">
              <Package className="w-10 h-10 mx-auto text-slate-400" />
              <p className="font-bold">PDF निवडताच लाल/हिरव्या चौकटीत क्रॉप प्रिव्ह्यू दिसेल</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
