import React, { useState } from 'react';
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import {
  Upload,
  Download,
  RefreshCw,
  AlertCircle,
  RotateCw,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Copy,
  Check,
  Sparkles,
  Grid,
  Maximize2,
  Hash,
  Sun,
  FileText,
  Scissors
} from 'lucide-react';
import { renderAllPdfPages, cloneBytes, pdfDocumentParams, formatBytes, isPdfPasswordError } from '../../utils/pdfWorker';
import { downloadBlob, downloadDataUrl } from '../../utils/imageProcessors';
import { SmartUploadZone } from './SmartUploadZone';

export type PdfOrganizeProMode =
  | 'pdf-rearrange'
  | 'pdf-delete-pages'
  | 'pdf-rotate-pages'
  | 'pdf-page-size'
  | 'pdf-n-up'
  | 'pdf-bates'
  | 'pdf-contrast'
  | 'pdf-bw'
  | 'pdf-word-count'
  | 'pdf-crop-image';

interface PageThumb {
  pageNumber: number;
  thumbUrl: string;
  rotation: number;
  deleted: boolean;
}

const PAGE_SIZES: Record<string, [number, number]> = {
  A4: [595.28, 841.89],
  Letter: [612, 792],
  Legal: [612, 1008],
  A3: [841.89, 1190.55],
  A5: [419.53, 595.28]
};

const MODE_INFO: Record<PdfOrganizeProMode, { title: string; sub: string }> = {
  'pdf-rearrange': { title: 'Rearrange PDF Pages', sub: 'पानांचा क्रम बदला, फिरवा किंवा नको असलेली पाने काढून सेव्ह करा' },
  'pdf-delete-pages': { title: 'Delete PDF Pages', sub: 'कोणतेही पान एका क्लिकने काढून टाका आणि स्वच्छ PDF डाउनलोड करा' },
  'pdf-rotate-pages': { title: 'Rotate PDF Pages', sub: 'एकच पान किंवा सर्व पाने 90° / 180° सरळ फिरवा' },
  'pdf-page-size': { title: 'Change PDF Page Size', sub: 'सर्व पाने एकाच आकारात आणा: A4, Letter, Legal, A3 किंवा A5' },
  'pdf-n-up': { title: 'Multiple Pages Per Sheet (2/4/6/9-up)', sub: 'एकाच A4 पानावर २, ४, ६ किंवा ९ पाने प्रिंट करण्यासाठी सेट करा' },
  'pdf-bates': { title: 'Add Bates Numbering to PDF', sub: 'कायदेशीर व कोर्ट कागदपत्रांवर प्रिफिक्ससह अचूक Bates क्रमांक टाका' },
  'pdf-contrast': { title: 'PDF Contrast & Brighten Editor', sub: 'फिकट स्कॅन उजळवा, गडद करा आणि स्वच्छ वाचनयोग्य PDF बनवा' },
  'pdf-bw': { title: 'PDF to Black & White', sub: 'रंगीत PDF ला ग्रेस्केल किंवा शुद्ध B&W झेरॉक्समध्ये बदला' },
  'pdf-word-count': { title: 'Count Words & Characters in PDF', sub: 'सर्व पानांमधील शब्द, अक्षरे व वाचन वेळ त्वरित मोजा' },
  'pdf-crop-image': { title: 'Crop Image from PDF', sub: 'PDF पानावरील फोटो, नकाशा किंवा सही कट करून HD PNG सेव्ह करा' }
};

export const PdfOrganizeProStudio: React.FC<{ mode: PdfOrganizeProMode }> = ({ mode }) => {
  const info = MODE_INFO[mode];
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [rawBytes, setRawBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState<PageThumb[]>([]);
  const [busy, setBusy] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState<string>('');

  // Page size settings
  const [targetSize, setTargetSize] = useState<string>('A4');
  const [orient, setOrient] = useState<'portrait' | 'landscape'>('portrait');
  const [fitMargin, setFitMargin] = useState<number>(12);

  // N-up settings
  const [nUpCount, setNUpCount] = useState<2 | 4 | 6 | 9>(2);
  const [nUpGap, setNUpGap] = useState<number>(10);
  const [nUpBorder, setNUpBorder] = useState<boolean>(true);

  // Bates settings
  const [batesPrefix, setBatesPrefix] = useState<string>('DOC-');
  const [batesStart, setBatesStart] = useState<number>(1);
  const [batesDigits, setBatesDigits] = useState<number>(6);
  const [batesSuffix, setBatesSuffix] = useState<string>('');
  const [batesPos, setBatesPos] = useState<'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'bottom-center'>('bottom-right');
  const [batesFontSize, setBatesFontSize] = useState<number>(11);

  // Contrast / B&W settings
  const [brightness, setBrightness] = useState<number>(108);
  const [contrastVal, setContrastVal] = useState<number>(mode === 'pdf-bw' ? 145 : 130);
  const [bwMode, setBwMode] = useState<'grayscale' | 'pure-bw'>('grayscale');
  const [bwThreshold, setBwThreshold] = useState<number>(165);
  const [previewUrl, setPreviewUrl] = useState<string>('');

  // Word count state
  const [wordStats, setWordStats] = useState<{ totalWords: number; totalChars: number; perPage: Array<{ page: number; words: number; chars: number }>; fullText: string } | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  // Crop image state
  const [cropPageNum, setCropPageNum] = useState<number>(1);
  const [cropX, setCropX] = useState<number>(10);
  const [cropY, setCropY] = useState<number>(15);
  const [cropW, setCropW] = useState<number>(50);
  const [cropH, setCropH] = useState<number>(35);
  const [cropPreview, setCropPreview] = useState<string>('');

  const loadFile = async (file: File) => {
    setErrorMsg('');
    setStatusMsg('');
    setBusy(true);
    setSourceFile(file);
    setWordStats(null);
    setPreviewUrl('');

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      setRawBytes(bytes);

      if (mode === 'pdf-word-count') {
        const task = pdfjsLib.getDocument(pdfDocumentParams(bytes));
        const pdf = await task.promise;
        const perPage: Array<{ page: number; words: number; chars: number }> = [];
        let fullText = '';
        let totalWords = 0;
        let totalChars = 0;
        for (let i = 1; i <= pdf.numPages; i++) {
          const pg = await pdf.getPage(i);
          const content = await pg.getTextContent();
          const txt = content.items.map((it) => ('str' in it ? it.str : '')).join(' ').replace(/\s+/g, ' ').trim();
          const words = txt ? txt.split(/\s+/).length : 0;
          const chars = txt.length;
          totalWords += words;
          totalChars += chars;
          perPage.push({ page: i, words, chars });
          fullText += `\n--- पान ${i} ---\n${txt}\n`;
        }
        await pdf.destroy();
        setWordStats({ totalWords, totalChars, perPage, fullText: fullText.trim() });
      }

      const rendered = await renderAllPdfPages(bytes, mode === 'pdf-crop-image' ? 1.8 : 0.65, 'image/jpeg', 0.78);
      setPages(rendered.map((p) => ({ pageNumber: p.pageNumber, thumbUrl: p.dataUrl, rotation: 0, deleted: false })));
      if (rendered[0]?.dataUrl) {
        setPreviewUrl(rendered[0].dataUrl);
        setCropPreview(rendered[0].dataUrl);
        setCropPageNum(1);
      }
    } catch (err) {
      setErrorMsg(isPdfPasswordError(err) ? 'ही PDF पासवर्डने लॉक आहे — आधी अनलॉक करा.' : 'वैध PDF फाईल निवडा.');
    } finally {
      setBusy(false);
    }
  };

  const movePage = (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    if (next < 0 || next >= pages.length) return;
    setPages((prev) => {
      const copy = [...prev];
      const tmp = copy[idx];
      copy[idx] = copy[next];
      copy[next] = tmp;
      return copy;
    });
  };

  const handleSaveOrganized = async () => {
    if (!rawBytes) return;
    const active = pages.filter((p) => !p.deleted);
    if (!active.length) {
      setErrorMsg('किमान एक पान शिल्लक ठेवा.');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      const src = await PDFDocument.load(cloneBytes(rawBytes), { ignoreEncryption: true });
      const out = await PDFDocument.create();
      const copied = await out.copyPages(src, active.map((p) => p.pageNumber - 1));
      copied.forEach((pg, i) => {
        if (active[i].rotation !== 0) {
          pg.setRotation(degrees((pg.getRotation().angle + active[i].rotation) % 360));
        }
        out.addPage(pg);
      });
      const bytes = await out.save({ useObjectStreams: true });
      downloadBlob(new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }), `organized_${sourceFile?.name || 'doc.pdf'}`);
      setStatusMsg(`सेव्ह पूर्ण (${active.length} पाने · ${formatBytes(bytes.length)})!`);
    } catch {
      setErrorMsg('PDF सेव्ह करताना त्रुटी आली.');
    } finally {
      setBusy(false);
    }
  };

  const handleApplyPageSize = async () => {
    if (!rawBytes) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const src = await PDFDocument.load(cloneBytes(rawBytes), { ignoreEncryption: true });
      const out = await PDFDocument.create();
      const base = PAGE_SIZES[targetSize] || PAGE_SIZES.A4;
      const [tw, th] = orient === 'landscape' ? [base[1], base[0]] : [base[0], base[1]];
      const embeddedPages = await out.embedPages(src.getPages());
      embeddedPages.forEach((ep) => {
        const np = out.addPage([tw, th]);
        const availW = Math.max(10, tw - fitMargin * 2);
        const availH = Math.max(10, th - fitMargin * 2);
        const ratio = Math.min(availW / ep.width, availH / ep.height);
        const dw = ep.width * ratio;
        const dh = ep.height * ratio;
        np.drawPage(ep, { x: (tw - dw) / 2, y: (th - dh) / 2, width: dw, height: dh });
      });
      const bytes = await out.save({ useObjectStreams: true });
      downloadBlob(new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }), `${targetSize}_${sourceFile?.name || 'doc.pdf'}`);
      setStatusMsg(`${targetSize} (${orient}) मध्ये रूपांतरण पूर्ण!`);
    } catch {
      setErrorMsg('आकार बदलताना त्रुटी आली.');
    } finally {
      setBusy(false);
    }
  };

  const handleApplyNUp = async () => {
    if (!rawBytes) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const src = await PDFDocument.load(cloneBytes(rawBytes), { ignoreEncryption: true });
      const out = await PDFDocument.create();
      const isLand = nUpCount === 2 || nUpCount === 6;
      const sheetW = isLand ? 841.89 : 595.28;
      const sheetH = isLand ? 595.28 : 841.89;
      const cols = nUpCount === 2 ? 2 : nUpCount === 4 ? 2 : nUpCount === 6 ? 3 : 3;
      const rows = Math.ceil(nUpCount / cols);
      const cellW = (sheetW - nUpGap * (cols + 1)) / cols;
      const cellH = (sheetH - nUpGap * (rows + 1)) / rows;

      const embedded = await out.embedPages(src.getPages());
      for (let i = 0; i < embedded.length; i += nUpCount) {
        const sheet = out.addPage([sheetW, sheetH]);
        for (let j = 0; j < nUpCount && i + j < embedded.length; j++) {
          const ep = embedded[i + j];
          const col = j % cols;
          const row = Math.floor(j / cols);
          const bx = nUpGap + col * (cellW + nUpGap);
          const by = sheetH - nUpGap - (row + 1) * cellH - row * nUpGap;
          const ratio = Math.min(cellW / ep.width, cellH / ep.height);
          const dw = ep.width * ratio;
          const dh = ep.height * ratio;
          sheet.drawPage(ep, { x: bx + (cellW - dw) / 2, y: by + (cellH - dh) / 2, width: dw, height: dh });
          if (nUpBorder) {
            sheet.drawRectangle({ x: bx, y: by, width: cellW, height: cellH, borderWidth: 0.7, borderColor: rgb(0.65, 0.65, 0.65) });
          }
        }
      }
      const bytes = await out.save({ useObjectStreams: true });
      downloadBlob(new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }), `${nUpCount}_per_sheet_${sourceFile?.name || 'doc.pdf'}`);
      setStatusMsg(`एका पानावर ${nUpCount} पाने तयार!`);
    } catch {
      setErrorMsg('N-up PDF तयार करताना त्रुटी आली.');
    } finally {
      setBusy(false);
    }
  };

  const handleApplyBates = async () => {
    if (!rawBytes) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const doc = await PDFDocument.load(cloneBytes(rawBytes), { ignoreEncryption: true });
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const pdfPages = doc.getPages();
      pdfPages.forEach((pg, idx) => {
        const numStr = String(batesStart + idx).padStart(Math.max(1, batesDigits), '0');
        const label = `${batesPrefix}${numStr}${batesSuffix}`;
        const { width, height } = pg.getSize();
        const tw = font.widthOfTextAtSize(label, batesFontSize);
        let x = width - tw - 24;
        let y = 18;
        if (batesPos === 'bottom-left') { x = 24; y = 18; }
        else if (batesPos === 'bottom-center') { x = (width - tw) / 2; y = 18; }
        else if (batesPos === 'top-right') { x = width - tw - 24; y = height - batesFontSize - 18; }
        else if (batesPos === 'top-left') { x = 24; y = height - batesFontSize - 18; }

        pg.drawText(label, { x, y, size: batesFontSize, font, color: rgb(0.1, 0.1, 0.15) });
      });
      const bytes = await doc.save({ useObjectStreams: true });
      downloadBlob(new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }), `bates_${sourceFile?.name || 'doc.pdf'}`);
      setStatusMsg(`सर्व ${pdfPages.length} पानांवर Bates क्रमांक जोडले!`);
    } catch {
      setErrorMsg('Bates क्रमांक जोडताना त्रुटी आली.');
    } finally {
      setBusy(false);
    }
  };

  const applyFilterToCanvas = (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const id = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = id.data;
    const bFactor = brightness / 100;
    const cFactor = contrastVal / 100;
    for (let i = 0; i < d.length; i += 4) {
      let r = Math.min(255, Math.max(0, (d[i] * bFactor - 128) * cFactor + 128));
      let g = Math.min(255, Math.max(0, (d[i + 1] * bFactor - 128) * cFactor + 128));
      let b = Math.min(255, Math.max(0, (d[i + 2] * bFactor - 128) * cFactor + 128));
      if (mode === 'pdf-bw') {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const val = bwMode === 'pure-bw' ? (lum > bwThreshold ? 255 : 0) : lum;
        r = g = b = val;
      }
      d[i] = r; d[i + 1] = g; d[i + 2] = b;
    }
    ctx.putImageData(id, 0, 0);
  };

  const handleApplyContrastOrBw = async () => {
    if (!rawBytes) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const rendered = await renderAllPdfPages(rawBytes, 1.8, 'image/png', 1.0);
      const out = await PDFDocument.create();
      for (const p of rendered) {
        const img = await new Promise<HTMLImageElement>((res, rej) => {
          const i = new Image();
          i.onload = () => res(i);
          i.onerror = rej;
          i.src = p.dataUrl;
        });
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext('2d');
        if (!ctx) continue;
        ctx.drawImage(img, 0, 0);
        applyFilterToCanvas(c);
        const jpg = await out.embedJpg(c.toDataURL('image/jpeg', 0.88));
        const np = out.addPage([p.widthPt, p.heightPt]);
        np.drawImage(jpg, { x: 0, y: 0, width: p.widthPt, height: p.heightPt });
      }
      const bytes = await out.save({ useObjectStreams: true });
      downloadBlob(
        new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }),
        `${mode === 'pdf-bw' ? 'bw' : 'bright'}_${sourceFile?.name || 'doc.pdf'}`
      );
      setStatusMsg('प्रक्रिया पूर्ण व PDF डाउनलोड झाली!');
    } catch {
      setErrorMsg('PDF प्रक्रिया करताना त्रुटी आली.');
    } finally {
      setBusy(false);
    }
  };

  const handleCropImageDownload = async () => {
    const pg = pages.find((p) => p.pageNumber === cropPageNum);
    if (!pg) return;
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = pg.thumbUrl;
    });
    const sx = Math.round((cropX / 100) * img.width);
    const sy = Math.round((cropY / 100) * img.height);
    const sw = Math.max(20, Math.round((cropW / 100) * img.width));
    const sh = Math.max(20, Math.round((cropH / 100) * img.height));
    const c = document.createElement('canvas');
    c.width = sw;
    c.height = sh;
    c.getContext('2d')?.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    downloadDataUrl(c.toDataURL('image/png'), `cropped_page_${cropPageNum}.png`);
    setStatusMsg('कट केलेला फोटो PNG मध्ये डाउनलोड झाला!');
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
      <div className="px-5 py-4 bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-teal-300 mb-0.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>PRO+ PDF ORGANIZER · १००% ऑफलाईन व सुरक्षित</span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold">{info.title}</h2>
          <p className="text-xs text-teal-100/85 mt-0.5">{info.sub}</p>
        </div>
        {pages.length > 0 && (
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/15 hover:bg-white/25 rounded-xl text-xs font-bold cursor-pointer shrink-0">
            <Upload className="w-3.5 h-3.5" /> नवीन PDF
            <input type="file" accept="application/pdf" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); e.target.value = ''; }} className="hidden" />
          </label>
        )}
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

      {!pages.length ? (
        <div className="p-5 sm:p-6">
          <SmartUploadZone
            variant="hero"
            accent="emerald"
            icon={<Grid className="w-5 h-5" />}
            title="PDF फाईल निवडा"
            subtitle="पानांचा क्रम बदला, नको असलेली पाने काढा, रोटेट करा किंवा कॉन्ट्रास्ट सुधारा — १००% ऑफलाईन."
            formats="PDF · ड्रॅग-अँड-ड्रॉप सपोर्ट"
            buttonLabel="PDF निवडा"
            loading={busy}
            loadingText="PDF वाचली जात आहे..."
            accept="application/pdf"
            onFiles={(files) => {
              if (files[0]) void loadFile(files[0]);
            }}
          />
        </div>
      ) : mode === 'pdf-word-count' && wordStats ? (
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 text-center">
              <div className="text-[11px] font-bold text-teal-700">एकूण शब्द</div>
              <div className="text-2xl font-extrabold text-teal-950 tabular-nums">{wordStats.totalWords.toLocaleString()}</div>
            </div>
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-center">
              <div className="text-[11px] font-bold text-blue-700">एकूण अक्षरे (Chars)</div>
              <div className="text-2xl font-extrabold text-blue-950 tabular-nums">{wordStats.totalChars.toLocaleString()}</div>
            </div>
            <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 text-center">
              <div className="text-[11px] font-bold text-indigo-700">एकूण पाने</div>
              <div className="text-2xl font-extrabold text-indigo-950 tabular-nums">{wordStats.perPage.length}</div>
            </div>
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-center">
              <div className="text-[11px] font-bold text-amber-700">वाचन वेळ (अंदाजे)</div>
              <div className="text-2xl font-extrabold text-amber-950 tabular-nums">{Math.max(1, Math.ceil(wordStats.totalWords / 200))} मि.</div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">पानानुसार तपशील व मजकूर:</span>
            <button type="button" onClick={() => { navigator.clipboard?.writeText(wordStats.fullText).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 2000); }} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer">
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />} {copied ? 'कॉपी झाले!' : 'सर्व मजकूर कॉपी'}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {wordStats.perPage.map((pp) => (
              <span key={pp.page} className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-bold tabular-nums">
                पान {pp.page}: {pp.words} शब्द
              </span>
            ))}
          </div>
          <textarea readOnly rows={9} value={wordStats.fullText} className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
        </div>
      ) : mode === 'pdf-rearrange' || mode === 'pdf-delete-pages' || mode === 'pdf-rotate-pages' ? (
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
              शिल्लक पाने: {pages.filter((p) => !p.deleted).length} / {pages.length}
            </span>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setPages((prev) => prev.map((p) => ({ ...p, rotation: (p.rotation + 90) % 360 })))} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer">
                <RotateCw className="w-3.5 h-3.5" /> सर्व 90° फिरवा
              </button>
              <button type="button" disabled={busy} onClick={handleSaveOrganized} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer">
                {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} PDF सेव्ह करा
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {pages.map((p, idx) => (
              <div key={`${p.pageNumber}-${idx}`} className={`border rounded-xl p-2 space-y-2 transition-all ${p.deleted ? 'opacity-40 bg-rose-50 border-rose-300' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>
                <div className="aspect-[210/297] bg-white rounded-lg border overflow-hidden flex items-center justify-center">
                  <img src={p.thumbUrl} alt={`Page ${p.pageNumber}`} style={{ transform: `rotate(${p.rotation}deg)` }} className="max-w-full max-h-full object-contain transition-transform" />
                </div>
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span>पान {p.pageNumber}</span>
                  <div className="flex items-center gap-0.5">
                    <button type="button" onClick={() => movePage(idx, -1)} disabled={idx === 0} className="p-1 rounded hover:bg-slate-200 disabled:opacity-30 cursor-pointer"><ArrowLeft className="w-3 h-3" /></button>
                    <button type="button" onClick={() => movePage(idx, 1)} disabled={idx === pages.length - 1} className="p-1 rounded hover:bg-slate-200 disabled:opacity-30 cursor-pointer"><ArrowRight className="w-3 h-3" /></button>
                    <button type="button" onClick={() => setPages((prev) => prev.map((x, i) => (i === idx ? { ...x, rotation: (x.rotation + 90) % 360 } : x)))} className="p-1 rounded hover:bg-slate-200 cursor-pointer"><RotateCw className="w-3 h-3" /></button>
                    <button type="button" onClick={() => setPages((prev) => prev.map((x, i) => (i === idx ? { ...x, deleted: !x.deleted } : x)))} className={`p-1 rounded cursor-pointer ${p.deleted ? 'text-emerald-700 bg-emerald-100' : 'text-rose-600 hover:bg-rose-100'}`}><Trash2 className="w-3 h-3" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : mode === 'pdf-page-size' ? (
        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {Object.keys(PAGE_SIZES).map((sz) => (
                <button key={sz} type="button" onClick={() => setTargetSize(sz)} className={`py-2.5 rounded-xl border text-xs font-extrabold cursor-pointer ${targetSize === sz ? 'bg-teal-600 text-white border-teal-600' : 'border-slate-200 dark:border-slate-700'}`}>{sz}</button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setOrient('portrait')} className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${orient === 'portrait' ? 'bg-slate-900 text-white' : ''}`}>उभे (Portrait)</button>
              <button type="button" onClick={() => setOrient('landscape')} className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${orient === 'landscape' ? 'bg-slate-900 text-white' : ''}`}>आडवे (Landscape)</button>
            </div>
            <label className="block text-xs font-bold">मार्जिन अंतर ({fitMargin} pt)
              <input type="range" min={0} max={50} value={fitMargin} onChange={(e) => setFitMargin(Number(e.target.value))} className="w-full accent-teal-600 mt-1" />
            </label>
            <button type="button" disabled={busy} onClick={handleApplyPageSize} className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer">
              <Maximize2 className="w-4 h-4" /> सर्व पाने {targetSize} मध्ये डाउनलोड करा
            </button>
          </div>
          <div className="lg:col-span-7 bg-slate-100 dark:bg-slate-800 rounded-xl p-6 flex justify-center">
            {previewUrl && <img src={previewUrl} alt="preview" className="max-h-96 bg-white border shadow" />}
          </div>
        </div>
      ) : mode === 'pdf-n-up' ? (
        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {([2, 4, 6, 9] as const).map((n) => (
                <button key={n} type="button" onClick={() => setNUpCount(n)} className={`py-3 rounded-xl border text-xs font-extrabold cursor-pointer ${nUpCount === n ? 'bg-teal-600 text-white border-teal-600' : 'border-slate-200 dark:border-slate-700'}`}>एका पानावर {n} पाने</button>
              ))}
            </div>
            <label className="block text-xs font-bold">पानांमधील अंतर ({nUpGap} pt)
              <input type="range" min={2} max={30} value={nUpGap} onChange={(e) => setNUpGap(Number(e.target.value))} className="w-full accent-teal-600 mt-1" />
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input type="checkbox" checked={nUpBorder} onChange={(e) => setNUpBorder(e.target.checked)} className="accent-teal-600" />
              प्रत्येक पानाभोवती पातळ बॉर्डर दाखवा
            </label>
            <button type="button" disabled={busy} onClick={handleApplyNUp} className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer">
              <Grid className="w-4 h-4" /> {nUpCount}-Pages-Per-Sheet PDF डाउनलोड
            </button>
          </div>
          <div className="lg:col-span-7 bg-slate-100 dark:bg-slate-800 rounded-xl p-6">
            <div className={`bg-white border border-slate-300 shadow p-3 grid gap-2 ${nUpCount === 2 ? 'grid-cols-2' : nUpCount === 4 ? 'grid-cols-2' : 'grid-cols-3'}`}>
              {pages.slice(0, nUpCount).map((p) => (
                <div key={p.pageNumber} className={`aspect-[210/297] flex items-center justify-center overflow-hidden ${nUpBorder ? 'border border-slate-300' : ''}`}>
                  <img src={p.thumbUrl} alt="" className="max-w-full max-h-full object-contain" />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : mode === 'pdf-bates' ? (
        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-bold">प्रिफिक्स (Prefix)<input type="text" value={batesPrefix} onChange={(e) => setBatesPrefix(e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-xl bg-white dark:bg-slate-800" /></label>
              <label className="text-xs font-bold">सफिक्स (Suffix)<input type="text" value={batesSuffix} onChange={(e) => setBatesSuffix(e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-xl bg-white dark:bg-slate-800" /></label>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label className="text-xs font-bold">सुरुवात<input type="number" min={1} value={batesStart} onChange={(e) => setBatesStart(Number(e.target.value) || 1)} className="w-full mt-1 px-2 py-2 border rounded-xl bg-white dark:bg-slate-800" /></label>
              <label className="text-xs font-bold">अंक (Digits)<input type="number" min={1} max={10} value={batesDigits} onChange={(e) => setBatesDigits(Number(e.target.value) || 6)} className="w-full mt-1 px-2 py-2 border rounded-xl bg-white dark:bg-slate-800" /></label>
              <label className="text-xs font-bold">फॉन्ट साईझ<input type="number" min={8} max={24} value={batesFontSize} onChange={(e) => setBatesFontSize(Number(e.target.value) || 11)} className="w-full mt-1 px-2 py-2 border rounded-xl bg-white dark:bg-slate-800" /></label>
            </div>
            <select value={batesPos} onChange={(e) => setBatesPos(e.target.value as typeof batesPos)} className="w-full px-3 py-2 border rounded-xl text-xs font-bold bg-white dark:bg-slate-800">
              <option value="bottom-right">खाली उजवीकडे</option>
              <option value="bottom-center">खाली मध्यभागी</option>
              <option value="bottom-left">खाली डावीकडे</option>
              <option value="top-right">वर उजवीकडे</option>
              <option value="top-left">वर डावीकडे</option>
            </select>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-mono font-bold text-amber-900">
              नमुना: {batesPrefix}{String(batesStart).padStart(batesDigits, '0')}{batesSuffix}
            </div>
            <button type="button" disabled={busy} onClick={handleApplyBates} className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer">
              <Hash className="w-4 h-4" /> सर्व पानांवर Bates नंबर जोडून डाउनलोड करा
            </button>
          </div>
          <div className="lg:col-span-7 bg-slate-100 dark:bg-slate-800 rounded-xl p-6 flex justify-center relative">
            {previewUrl && (
              <div className="relative bg-white shadow border">
                <img src={previewUrl} alt="preview" className="max-h-[420px]" />
                <div className={`absolute text-xs font-mono font-extrabold text-slate-900 bg-white/80 px-1.5 py-0.5 ${
                  batesPos === 'top-left' ? 'top-2 left-2' : batesPos === 'top-right' ? 'top-2 right-2' : batesPos === 'bottom-left' ? 'bottom-2 left-2' : batesPos === 'bottom-center' ? 'bottom-2 left-1/2 -translate-x-1/2' : 'bottom-2 right-2'
                }`}>
                  {batesPrefix}{String(batesStart).padStart(batesDigits, '0')}{batesSuffix}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : mode === 'pdf-crop-image' ? (
        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-3 text-xs">
            <label className="block font-bold">पान निवडा:
              <select value={cropPageNum} onChange={(e) => { const n = Number(e.target.value); setCropPageNum(n); setCropPreview(pages.find((p) => p.pageNumber === n)?.thumbUrl || ''); }} className="w-full mt-1 px-3 py-2 border rounded-xl bg-white dark:bg-slate-800">
                {pages.map((p) => <option key={p.pageNumber} value={p.pageNumber}>पान {p.pageNumber}</option>)}
              </select>
            </label>
            <label className="block font-bold">डावी बाजू (X: {cropX}%)<input type="range" min={0} max={85} value={cropX} onChange={(e) => setCropX(Number(e.target.value))} className="w-full accent-teal-600" /></label>
            <label className="block font-bold">वरची बाजू (Y: {cropY}%)<input type="range" min={0} max={85} value={cropY} onChange={(e) => setCropY(Number(e.target.value))} className="w-full accent-teal-600" /></label>
            <label className="block font-bold">रुंदी (W: {cropW}%)<input type="range" min={5} max={100} value={cropW} onChange={(e) => setCropW(Number(e.target.value))} className="w-full accent-teal-600" /></label>
            <label className="block font-bold">उंची (H: {cropH}%)<input type="range" min={5} max={100} value={cropH} onChange={(e) => setCropH(Number(e.target.value))} className="w-full accent-teal-600" /></label>
            <button type="button" onClick={handleCropImageDownload} className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer">
              <Scissors className="w-4 h-4" /> कट केलेला फोटो PNG डाउनलोड
            </button>
          </div>
          <div className="lg:col-span-7 bg-slate-100 dark:bg-slate-800 rounded-xl p-6 flex justify-center">
            {cropPreview && (
              <div className="relative inline-block border bg-white shadow">
                <img src={cropPreview} alt="crop target" className="max-h-[440px] block" />
                <div className="absolute border-2 border-rose-600 bg-rose-500/15 pointer-events-none" style={{ left: `${cropX}%`, top: `${cropY}%`, width: `${Math.min(100 - cropX, cropW)}%`, height: `${Math.min(100 - cropY, cropH)}%` }} />
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Contrast & B&W Editor */
        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4 text-xs">
            {mode === 'pdf-bw' && (
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setBwMode('grayscale')} className={`py-2.5 rounded-xl border font-bold cursor-pointer ${bwMode === 'grayscale' ? 'bg-slate-900 text-white' : ''}`}>ग्रेस्केल (मऊ)</button>
                <button type="button" onClick={() => setBwMode('pure-bw')} className={`py-2.5 rounded-xl border font-bold cursor-pointer ${bwMode === 'pure-bw' ? 'bg-slate-900 text-white' : ''}`}>शुद्ध B&W झेरॉक्स</button>
              </div>
            )}
            <label className="block font-bold">उजेड / Brightness ({brightness}%)
              <input type="range" min={60} max={180} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full accent-teal-600 mt-1" />
            </label>
            <label className="block font-bold">स्पष्टता / Contrast ({contrastVal}%)
              <input type="range" min={60} max={240} value={contrastVal} onChange={(e) => setContrastVal(Number(e.target.value))} className="w-full accent-teal-600 mt-1" />
            </label>
            {mode === 'pdf-bw' && bwMode === 'pure-bw' && (
              <label className="block font-bold">B&W थ्रेशोल्ड ({bwThreshold})
                <input type="range" min={90} max={230} value={bwThreshold} onChange={(e) => setBwThreshold(Number(e.target.value))} className="w-full accent-teal-600 mt-1" />
              </label>
            )}
            <button type="button" disabled={busy} onClick={handleApplyContrastOrBw} className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer">
              {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : mode === 'pdf-bw' ? <FileText className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              स्वच्छ PDF तयार करून डाउनलोड करा
            </button>
          </div>
          <div className="lg:col-span-7 bg-slate-100 dark:bg-slate-800 rounded-xl p-6 flex justify-center">
            {previewUrl && (
              <img
                src={previewUrl}
                alt="filter preview"
                className="max-h-[420px] bg-white border shadow"
                style={{
                  filter: `brightness(${brightness}%) contrast(${contrastVal}%) ${mode === 'pdf-bw' ? 'grayscale(100%)' : ''}`
                }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
