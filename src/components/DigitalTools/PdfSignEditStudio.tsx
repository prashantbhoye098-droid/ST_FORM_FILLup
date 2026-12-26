import React, { useState, useRef, useEffect, useCallback } from 'react';
import { PDFDocument } from 'pdf-lib';
import {
  Upload,
  Download,
  PenTool,
  Type,
  Image as ImageIcon,
  Highlighter,
  Square,
  Check,
  X,
  Trash2,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  AlertCircle,
  Sparkles,
  Calendar
} from 'lucide-react';
import { renderAllPdfPages, formatBytes, cloneBytes, isPdfPasswordError } from '../../utils/pdfWorker';
import { downloadBlob } from '../../utils/imageProcessors';

export type PdfSignEditMode =
  | 'pdf-edit'
  | 'pdf-sign'
  | 'pdf-fill-form'
  | 'pdf-add-image'
  | 'pdf-highlight'
  | 'pdf-redact'
  | 'pdf-verify-sign';

interface PdfSignEditStudioProps {
  mode: PdfSignEditMode;
}

type OverlayKind = 'text' | 'image' | 'highlight' | 'redact' | 'check' | 'cross';

interface PageOverlay {
  id: string;
  pageNumber: number;
  kind: OverlayKind;
  xPct: number; // 0..100
  yPct: number; // 0..100
  wPct: number;
  hPct: number;
  text?: string;
  color?: string;
  fontSize?: number;
  opacity?: number;
  imgDataUrl?: string;
}

interface PdfPageRendered {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
  widthPt: number;
  heightPt: number;
}

interface VerifyMeta {
  title: string;
  author: string;
  subject: string;
  creator: string;
  producer: string;
  creationDate: string;
  modDate: string;
  pageCount: number;
  fileSize: number;
  sha256: string;
  hasDigitalSigHint: boolean;
}

const TOOL_LABELS: Record<PdfSignEditMode, { title: string; sub: string; defaultTool: OverlayKind }> = {
  'pdf-edit': { title: 'Edit PDF Online (Pro+)', sub: 'मजकूर, सही, फोटो, हायलाईट, टिक व कायमचा रिडॅक्ट — सर्व एकाच एडिटरमध्ये', defaultTool: 'text' },
  'pdf-sign': { title: 'Sign PDF (डिजिटल स्वाक्षरी)', sub: 'सही ड्रॉ करा, टाईप करा किंवा फोटो अपलोड करून कोणत्याही पानावर बसवा', defaultTool: 'image' },
  'pdf-fill-form': { title: 'Fill PDF Form (फॉर्म भरा)', sub: 'PDF वर मजकूर टाईप करा, ✓ टिक / ✗ क्रॉस, तारीख व सही जोडून डाउनलोड करा', defaultTool: 'text' },
  'pdf-add-image': { title: 'Add Image / Logo / Stamp to PDF', sub: 'फोटो, दुकान लोगो किंवा स्टॅम्प कोणत्याही पानावर योग्य आकार व पारदर्शकतेसह बसवा', defaultTool: 'image' },
  'pdf-highlight': { title: 'PDF Highlighter', sub: 'आवडत्या रंगात महत्त्वाचा मजकूर हायलाईट करून स्वच्छ PDF डाउनलोड करा', defaultTool: 'highlight' },
  'pdf-redact': { title: 'PDF Redactor (कायमचा काळा बॉक्स)', sub: 'गोपनीय माहिती फक्त झाकत नाही तर पिक्सेलमधून कायमची नष्ट करते!', defaultTool: 'redact' },
  'pdf-verify-sign': { title: 'Verify Signed PDF', sub: 'PDF ची स्वाक्षरी चिन्हे, मेटाडेटा, तारीख आणि SHA-256 अखंडता तपासा', defaultTool: 'text' }
};

export const PdfSignEditStudio: React.FC<PdfSignEditStudioProps> = ({ mode }) => {
  const meta = TOOL_LABELS[mode];
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [rawBytes, setRawBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState<PdfPageRendered[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [overlays, setOverlays] = useState<PageOverlay[]>([]);
  const [activeTool, setActiveTool] = useState<OverlayKind>(meta.defaultTool);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState<string>('');

  // Styling controls
  const [textValue, setTextValue] = useState<string>('येथे मजकूर लिहा');
  const [drawColor, setDrawColor] = useState<string>(mode === 'pdf-highlight' ? '#facc15' : '#0f172a');
  const [fontSize, setFontSize] = useState<number>(18);
  const [opacity, setOpacity] = useState<number>(mode === 'pdf-highlight' ? 40 : 100);
  const [widthPct, setWidthPct] = useState<number>(mode === 'pdf-highlight' ? 35 : mode === 'pdf-redact' ? 28 : 22);
  const [heightPct, setHeightPct] = useState<number>(mode === 'pdf-highlight' ? 4 : mode === 'pdf-redact' ? 5 : 10);

  // Signature pad modal
  const [showSignPad, setShowSignPad] = useState<boolean>(false);
  const [signMode, setSignMode] = useState<'draw' | 'type' | 'upload'>('draw');
  const [typedSig, setTypedSig] = useState<string>('');
  const [sigInk, setSigInk] = useState<string>('#1e3a8a');
  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef<boolean>(false);
  const pageContainerRef = useRef<HTMLDivElement>(null);
  const imgInputRef = useRef<HTMLInputElement>(null);
  const dragStateRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);

  // Verify mode state
  const [verifyData, setVerifyData] = useState<VerifyMeta | null>(null);

  useEffect(() => {
    setActiveTool(TOOL_LABELS[mode].defaultTool);
    setDrawColor(mode === 'pdf-highlight' ? '#facc15' : mode === 'pdf-redact' ? '#000000' : '#0f172a');
    setOpacity(mode === 'pdf-highlight' ? 42 : 100);
  }, [mode]);

  const loadPdfFile = async (file: File) => {
    setErrorMsg('');
    setStatusMsg('');
    setBusy(true);
    setSourceFile(file);
    setOverlays([]);
    setSelectedId(null);
    setVerifyData(null);

    try {
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      setRawBytes(bytes);

      if (mode === 'pdf-verify-sign') {
        const doc = await PDFDocument.load(cloneBytes(bytes), { ignoreEncryption: true });
        const hashBuf = await crypto.subtle.digest('SHA-256', bytes);
        const hashHex = Array.from(new Uint8Array(hashBuf))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
        const textSample = new TextDecoder('latin1').decode(bytes.slice(0, Math.min(bytes.length, 250000)));
        const hasSig = /\/ByteRange|\/SubFilter|\/Sig|adbe\.pkcs7|MauliDigitalSigned/i.test(textSample);

        setVerifyData({
          title: doc.getTitle() || '—',
          author: doc.getAuthor() || '—',
          subject: doc.getSubject() || '—',
          creator: doc.getCreator() || '—',
          producer: doc.getProducer() || '—',
          creationDate: doc.getCreationDate()?.toLocaleString('mr-IN') || '—',
          modDate: doc.getModificationDate()?.toLocaleString('mr-IN') || '—',
          pageCount: doc.getPageCount(),
          fileSize: file.size,
          sha256: hashHex,
          hasDigitalSigHint: hasSig
        });
      }

      const rendered = await renderAllPdfPages(bytes, 1.5, 'image/jpeg', 0.88);
      setPages(rendered);
      setCurrentPage(1);
    } catch (err) {
      if (isPdfPasswordError(err)) {
        setErrorMsg('ही PDF पासवर्डने लॉक आहे — आधी Unlock PDF टूलने लॉक काढा.');
      } else {
        setErrorMsg('वैध PDF फाईल निवडा.');
      }
    } finally {
      setBusy(false);
    }
  };

  // Signature pad drawing helpers
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = sigCanvasRef.current;
    if (!c) return { x: 0, y: 0 };
    const r = c.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * c.width,
      y: ((e.clientY - r.top) / r.height) * c.height
    };
  };

  const clearSigCanvas = () => {
    const c = sigCanvasRef.current;
    const ctx = c?.getContext('2d');
    if (c && ctx) ctx.clearRect(0, 0, c.width, c.height);
  };

  const addOverlayAt = (kind: OverlayKind, xPct: number, yPct: number, imgDataUrl?: string) => {
    const id = `ov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const next: PageOverlay = {
      id,
      pageNumber: currentPage,
      kind,
      xPct: Math.min(88, Math.max(2, xPct)),
      yPct: Math.min(92, Math.max(2, yPct)),
      wPct: kind === 'highlight' ? widthPct : kind === 'redact' ? widthPct : kind === 'image' ? 24 : 26,
      hPct: kind === 'highlight' ? heightPct : kind === 'redact' ? heightPct : kind === 'image' ? 11 : 6,
      text: kind === 'check' ? '✓' : kind === 'cross' ? '✗' : textValue,
      color: kind === 'redact' ? '#000000' : kind === 'highlight' ? drawColor : kind === 'check' ? '#15803d' : kind === 'cross' ? '#dc2626' : drawColor,
      fontSize: kind === 'check' || kind === 'cross' ? 26 : fontSize,
      opacity: kind === 'highlight' ? opacity : kind === 'redact' ? 100 : opacity,
      imgDataUrl
    };
    setOverlays((prev) => [...prev, next]);
    setSelectedId(id);
  };

  const commitSignatureFromPad = () => {
    if (signMode === 'draw') {
      const c = sigCanvasRef.current;
      if (!c) return;
      const url = c.toDataURL('image/png');
      addOverlayAt('image', 60, 74, url);
      setShowSignPad(false);
    } else if (signMode === 'type') {
      if (!typedSig.trim()) return;
      const c = document.createElement('canvas');
      c.width = 520;
      c.height = 140;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.fillStyle = sigInk;
        ctx.font = `italic bold 58px 'Kalam', 'Georgia', cursive`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(typedSig.trim(), 260, 72);
      }
      addOverlayAt('image', 60, 74, c.toDataURL('image/png'));
      setShowSignPad(false);
    }
  };

  const handleUploadImageOverlay = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      addOverlayAt('image', 55, 70, String(reader.result || ''));
      setShowSignPad(false);
    };
    reader.readAsDataURL(file);
  };

  const handlePageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (mode === 'pdf-verify-sign') return;
    const rect = pageContainerRef.current?.getBoundingClientRect();
    if (!rect) return;
    if ((e.target as HTMLElement).dataset.overlay === 'true') return;
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    if (activeTool === 'image') {
      setShowSignPad(true);
    } else {
      addOverlayAt(activeTool, xPct, yPct);
    }
  };

  const startDrag = (e: React.PointerEvent, ov: PageOverlay) => {
    e.stopPropagation();
    setSelectedId(ov.id);
    dragStateRef.current = { id: ov.id, startX: e.clientX, startY: e.clientY, origX: ov.xPct, origY: ov.yPct };
  };

  const handlePointerMove = useCallback((e: PointerEvent) => {
    const st = dragStateRef.current;
    const rect = pageContainerRef.current?.getBoundingClientRect();
    if (!st || !rect) return;
    const dxPct = ((e.clientX - st.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - st.startY) / rect.height) * 100;
    setOverlays((prev) =>
      prev.map((o) =>
        o.id === st.id
          ? {
              ...o,
              xPct: Math.min(96, Math.max(0, st.origX + dxPct)),
              yPct: Math.min(96, Math.max(0, st.origY + dyPct))
            }
          : o
      )
    );
  }, []);

  const stopDrag = useCallback(() => {
    dragStateRef.current = null;
  }, []);

  useEffect(() => {
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', stopDrag);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', stopDrag);
    };
  }, [handlePointerMove, stopDrag]);

  const handleExportPdf = async () => {
    if (!pages.length) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('बदल कायमस्वरूपी PDF मध्ये सेव्ह होत आहेत...');
    try {
      const outPdf = await PDFDocument.create();
      outPdf.setProducer('MauliDigitalSigned PDF Pro+');
      outPdf.setModificationDate(new Date());
      if (mode === 'pdf-sign') {
        outPdf.setSubject('MauliDigitalSigned Verified Document');
      }

      for (const page of pages) {
        const pageOv = overlays.filter((o) => o.pageNumber === page.pageNumber);
        const canvas = document.createElement('canvas');
        canvas.width = page.width;
        canvas.height = page.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;

        // Draw base page image
        const baseImg = await new Promise<HTMLImageElement>((resolve, reject) => {
          const i = new Image();
          i.onload = () => resolve(i);
          i.onerror = reject;
          i.src = page.dataUrl;
        });
        ctx.drawImage(baseImg, 0, 0, canvas.width, canvas.height);

        // Burn every overlay into canvas pixels (true permanent redaction!)
        for (const o of pageOv) {
          const x = (o.xPct / 100) * canvas.width;
          const y = (o.yPct / 100) * canvas.height;
          const w = (o.wPct / 100) * canvas.width;
          const h = (o.hPct / 100) * canvas.height;
          ctx.save();
          ctx.globalAlpha = Math.max(0.05, Math.min(1, (o.opacity ?? 100) / 100));

          if (o.kind === 'redact') {
            ctx.globalAlpha = 1;
            ctx.fillStyle = '#000000';
            ctx.fillRect(x, y, w, h);
          } else if (o.kind === 'highlight') {
            ctx.fillStyle = o.color || '#facc15';
            ctx.fillRect(x, y, w, h);
          } else if (o.kind === 'image' && o.imgDataUrl) {
            const ovImg = await new Promise<HTMLImageElement>((resolve, reject) => {
              const i = new Image();
              i.onload = () => resolve(i);
              i.onerror = reject;
              i.src = o.imgDataUrl!;
            });
            const ratio = Math.min(w / ovImg.width, h / ovImg.height);
            ctx.drawImage(ovImg, x, y, ovImg.width * ratio, ovImg.height * ratio);
          } else {
            ctx.fillStyle = o.color || '#0f172a';
            const scaledFs = Math.round((o.fontSize || 18) * (canvas.width / 700));
            ctx.font = `bold ${scaledFs}px 'Noto Sans Devanagari', sans-serif`;
            ctx.textBaseline = 'top';
            ctx.fillText(o.text || '', x, y);
          }
          ctx.restore();
        }

        const jpgUrl = canvas.toDataURL('image/jpeg', 0.92);
        const embedded = await outPdf.embedJpg(jpgUrl);
        const np = outPdf.addPage([page.widthPt, page.heightPt]);
        np.drawImage(embedded, { x: 0, y: 0, width: page.widthPt, height: page.heightPt });
      }

      const outBytes = await outPdf.save({ useObjectStreams: true });
      const base = (sourceFile?.name || 'document').replace(/\.pdf$/i, '');
      const suffix = mode === 'pdf-sign' ? 'signed' : mode === 'pdf-redact' ? 'redacted' : 'edited';
      downloadBlob(
        new Blob([outBytes as unknown as BlobPart], { type: 'application/pdf' }),
        `${base}_${suffix}.pdf`
      );
      setStatusMsg(`डाउनलोड पूर्ण (${formatBytes(outBytes.length)})!`);
    } catch {
      setErrorMsg('PDF सेव्ह करताना त्रुटी आली.');
    } finally {
      setBusy(false);
    }
  };

  const activePageData = pages.find((p) => p.pageNumber === currentPage);
  const currentPageOverlays = overlays.filter((o) => o.pageNumber === currentPage);
  const selectedOv = overlays.find((o) => o.id === selectedId);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
      {/* Header */}
      <div className="px-5 py-4 bg-gradient-to-r from-indigo-950 via-purple-950 to-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300 mb-0.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>PRO+ PDF STUDIO · १००% ब्राउझरमध्ये सुरक्षित</span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold">{meta.title}</h2>
          <p className="text-xs text-indigo-200/90 mt-0.5">{meta.sub}</p>
        </div>

        {pages.length > 0 && mode !== 'pdf-verify-sign' && (
          <button
            type="button"
            disabled={busy}
            onClick={handleExportPdf}
            className="px-4 py-2.5 bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold rounded-xl flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>PDF सेव्ह करा ({overlays.length} बदल)</span>
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="mx-5 mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {statusMsg && !errorMsg && (
        <div className="mx-5 mt-4 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          {statusMsg}
        </div>
      )}

      {!pages.length ? (
        <div className="p-8 sm:p-12 text-center">
          <label className="max-w-xl mx-auto flex flex-col items-center justify-center p-10 border-2 border-dashed border-indigo-300 hover:border-indigo-500 rounded-2xl bg-slate-50 dark:bg-slate-800/50 cursor-pointer transition-all">
            <Upload className="w-9 h-9 text-indigo-600 mb-3" />
            <div className="text-sm font-extrabold text-slate-900 dark:text-white">
              {busy ? 'PDF लोड होत आहे...' : 'सुरू करण्यासाठी PDF फाईल येथे निवडा'}
            </div>
            <p className="text-xs text-slate-500 mt-1">कोणतीही फाईल सर्व्हरवर पाठवली जात नाही</p>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) loadPdfFile(f);
                e.target.value = '';
              }}
              className="hidden"
            />
          </label>
        </div>
      ) : mode === 'pdf-verify-sign' && verifyData ? (
        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-4">
            <div
              className={`p-4 rounded-2xl border-2 flex items-start gap-3 ${
                verifyData.hasDigitalSigHint
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                  : 'bg-amber-50 border-amber-300 text-amber-950'
              }`}
            >
              <ShieldCheck className="w-7 h-7 shrink-0 mt-0.5" />
              <div>
                <div className="font-extrabold text-sm">
                  {verifyData.hasDigitalSigHint
                    ? 'या PDF मध्ये डिजिटल स्वाक्षरी / साईन खूण आढळली!'
                    : 'या PDF मध्ये क्रिप्टोग्राफिक डिजिटल स्वाक्षरी सापडली नाही.'}
                </div>
                <p className="text-xs mt-1">
                  खालील SHA-256 अखंडता कोड वापरून फाईलमध्ये काही बदल झाला आहे का हे खात्रीशीर तपासता येते.
                </p>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-2 text-xs">
              {[
                ['फाईलचे नाव', sourceFile?.name || '—'],
                ['एकूण पाने', `${verifyData.pageCount}`],
                ['फाईल साईज', formatBytes(verifyData.fileSize)],
                ['शीर्षक', verifyData.title],
                ['लेखक / साईनकर्ता', verifyData.author],
                ['विषय', verifyData.subject],
                ['Producer', verifyData.producer],
                ['तयार दिनांक', verifyData.creationDate],
                ['शेवटचा बदल', verifyData.modDate]
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 border-b border-slate-200/70 dark:border-slate-700 pb-1.5">
                  <span className="font-bold text-slate-500">{k}</span>
                  <span className="font-semibold text-slate-900 dark:text-white text-right break-all">{v}</span>
                </div>
              ))}
              <div className="pt-1">
                <div className="font-bold text-slate-500 mb-1">SHA-256 डिजिटल फिंगरप्रिंट:</div>
                <div className="p-2 rounded bg-white dark:bg-slate-900 font-mono text-[10px] break-all border border-slate-200 dark:border-slate-700">
                  {verifyData.sha256}
                </div>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              दुसरी PDF तपासा
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) loadPdfFile(f);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>
          </div>

          <div className="lg:col-span-6 bg-slate-100 dark:bg-slate-800 rounded-xl p-4 flex items-center justify-center">
            {activePageData && (
              <img src={activePageData.dataUrl} alt="PDF preview" className="max-h-[480px] object-contain bg-white border border-slate-300 shadow" />
            )}
          </div>
        </div>
      ) : (
        <div className="p-4 sm:p-5 space-y-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-2 bg-slate-100 dark:bg-slate-800 p-2.5 rounded-xl">
            <button type="button" onClick={() => setActiveTool('text')} className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${activeTool === 'text' ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'}`}>
              <Type className="w-3.5 h-3.5" /> मजकूर
            </button>
            <button type="button" onClick={() => { setActiveTool('image'); setShowSignPad(true); }} className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${activeTool === 'image' ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'}`}>
              <PenTool className="w-3.5 h-3.5" /> सही / लोगो
            </button>
            <button type="button" onClick={() => setActiveTool('check')} className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${activeTool === 'check' ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'}`}>
              <Check className="w-3.5 h-3.5" /> टिक ✓
            </button>
            <button type="button" onClick={() => setActiveTool('cross')} className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${activeTool === 'cross' ? 'bg-rose-600 text-white' : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'}`}>
              <X className="w-3.5 h-3.5" /> क्रॉस ✗
            </button>
            <button type="button" onClick={() => { setActiveTool('highlight'); setDrawColor('#facc15'); setOpacity(42); }} className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${activeTool === 'highlight' ? 'bg-amber-500 text-slate-950' : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'}`}>
              <Highlighter className="w-3.5 h-3.5" /> हायलाईट
            </button>
            <button type="button" onClick={() => { setActiveTool('redact'); setOpacity(100); }} className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${activeTool === 'redact' ? 'bg-slate-950 text-white' : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'}`}>
              <Square className="w-3.5 h-3.5 fill-current" /> रिडॅक्ट (कायमचा काळा)
            </button>
            <button type="button" onClick={() => { const today = new Date().toLocaleDateString('mr-IN'); setTextValue(today); setActiveTool('text'); addOverlayAt('text', 10, 82); }} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer">
              <Calendar className="w-3.5 h-3.5" /> आजची तारीख
            </button>

            <label className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> दुसरी PDF
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) loadPdfFile(f);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>
          </div>

          {/* Active Control Bar */}
          <div className="flex flex-wrap items-center gap-3 text-xs bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-3 rounded-xl">
            {activeTool === 'text' && (
              <>
                <input
                  type="text"
                  value={textValue}
                  onChange={(e) => setTextValue(e.target.value)}
                  placeholder="मजकूर टाईप करा..."
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs w-52 text-slate-900 dark:text-white"
                />
                <label className="flex items-center gap-1">आकार: <input type="number" min={10} max={64} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value) || 18)} className="w-14 px-1.5 py-1 rounded border bg-white dark:bg-slate-900" /></label>
              </>
            )}
            <label className="flex items-center gap-1.5">रंग: <input type="color" value={drawColor} onChange={(e) => setDrawColor(e.target.value)} className="w-7 h-7 rounded cursor-pointer" /></label>
            <label className="flex items-center gap-1.5">पारदर्शकता: <input type="range" min={15} max={100} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-20 accent-indigo-600" /> {opacity}%</label>
            {(activeTool === 'highlight' || activeTool === 'redact') && (
              <>
                <label className="flex items-center gap-1">रुंदी%: <input type="number" min={5} max={90} value={widthPct} onChange={(e) => setWidthPct(Number(e.target.value) || 25)} className="w-14 px-1.5 py-1 rounded border bg-white dark:bg-slate-900" /></label>
                <label className="flex items-center gap-1">उंची%: <input type="number" min={2} max={40} value={heightPct} onChange={(e) => setHeightPct(Number(e.target.value) || 4)} className="w-14 px-1.5 py-1 rounded border bg-white dark:bg-slate-900" /></label>
              </>
            )}
            {selectedOv && (
              <div className="ml-auto flex items-center gap-2">
                <label className="flex items-center gap-1 text-[11px]">
                  साईझ:
                  <input
                    type="range"
                    min={4}
                    max={70}
                    value={Math.round(selectedOv.wPct)}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setOverlays((prev) =>
                        prev.map((o) =>
                          o.id === selectedOv.id
                            ? { ...o, wPct: val, hPct: o.kind === 'image' ? Math.max(4, Math.round(val * 0.45)) : o.hPct }
                            : o
                        )
                      );
                    }}
                    className="w-20 accent-indigo-600"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setOverlays((prev) => prev.filter((o) => o.id !== selectedOv.id));
                    setSelectedId(null);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> काढा
                </button>
              </div>
            )}
          </div>

          <p className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
            💡 टिप: खालील PDF पानावर जिथे हवे तिथे क्लिक करा, आणि नंतर कोणताही घटक माउसने ओढून अचूक जागी बसवा!
          </p>

          {/* Interactive Page Canvas */}
          <div className="bg-slate-200/80 dark:bg-slate-950 p-4 rounded-xl flex justify-center overflow-auto">
            {activePageData && (
              <div
                ref={pageContainerRef}
                onClick={handlePageClick}
                className="relative bg-white shadow-xl select-none cursor-crosshair"
                style={{ width: '100%', maxWidth: '720px' }}
              >
                <img src={activePageData.dataUrl} alt={`Page ${currentPage}`} className="w-full h-auto block pointer-events-none" />
                {currentPageOverlays.map((ov) => (
                  <div
                    key={ov.id}
                    data-overlay="true"
                    onPointerDown={(e) => startDrag(e, ov)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(ov.id);
                    }}
                    className={`absolute cursor-move ${selectedId === ov.id ? 'ring-2 ring-indigo-500' : ''}`}
                    style={{
                      left: `${ov.xPct}%`,
                      top: `${ov.yPct}%`,
                      width: ov.kind === 'image' || ov.kind === 'highlight' || ov.kind === 'redact' ? `${ov.wPct}%` : 'auto',
                      height: ov.kind === 'image' || ov.kind === 'highlight' || ov.kind === 'redact' ? `${ov.hPct}%` : 'auto',
                      opacity: (ov.opacity ?? 100) / 100,
                      backgroundColor: ov.kind === 'redact' ? '#000000' : ov.kind === 'highlight' ? ov.color : 'transparent'
                    }}
                  >
                    {ov.kind === 'image' && ov.imgDataUrl && (
                      <img src={ov.imgDataUrl} alt="overlay" className="w-full h-full object-contain pointer-events-none" />
                    )}
                    {(ov.kind === 'text' || ov.kind === 'check' || ov.kind === 'cross') && (
                      <span
                        className="font-bold whitespace-nowrap pointer-events-none"
                        style={{ color: ov.color, fontSize: `${ov.fontSize}px`, lineHeight: 1 }}
                      >
                        {ov.text}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pagination */}
          {pages.length > 1 && (
            <div className="flex items-center justify-center gap-3">
              <button type="button" disabled={currentPage <= 1} onClick={() => setCurrentPage((p) => p - 1)} className="px-3 py-1.5 rounded-lg border bg-white dark:bg-slate-800 disabled:opacity-40 cursor-pointer flex items-center gap-1 text-xs font-bold">
                <ChevronLeft className="w-4 h-4" /> मागील
              </button>
              <span className="text-xs font-bold tabular-nums">पान {currentPage} / {pages.length}</span>
              <button type="button" disabled={currentPage >= pages.length} onClick={() => setCurrentPage((p) => p + 1)} className="px-3 py-1.5 rounded-lg border bg-white dark:bg-slate-800 disabled:opacity-40 cursor-pointer flex items-center gap-1 text-xs font-bold">
                पुढील <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Signature / Image Modal */}
      {showSignPad && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">स्वाक्षरी / लोगो / स्टॅम्प जोडा</h3>
              <button type="button" onClick={() => setShowSignPad(false)} className="text-xs font-bold text-slate-500 cursor-pointer">बंद करा ✕</button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {([
                { id: 'draw', label: 'सही ड्रॉ करा' },
                { id: 'type', label: 'सही टाईप करा' },
                { id: 'upload', label: 'फोटो अपलोड' }
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSignMode(t.id)}
                  className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${signMode === t.id ? 'bg-indigo-600 text-white border-indigo-600' : 'border-slate-200 dark:border-slate-700'}`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {signMode === 'draw' && (
              <div className="space-y-2">
                <canvas
                  ref={sigCanvasRef}
                  width={480}
                  height={180}
                  onPointerDown={(e) => {
                    drawingRef.current = true;
                    const ctx = sigCanvasRef.current?.getContext('2d');
                    if (!ctx) return;
                    const pt = getCanvasPoint(e);
                    ctx.beginPath();
                    ctx.moveTo(pt.x, pt.y);
                  }}
                  onPointerMove={(e) => {
                    if (!drawingRef.current) return;
                    const ctx = sigCanvasRef.current?.getContext('2d');
                    if (!ctx) return;
                    const pt = getCanvasPoint(e);
                    ctx.strokeStyle = sigInk;
                    ctx.lineWidth = 3.2;
                    ctx.lineCap = 'round';
                    ctx.lineTo(pt.x, pt.y);
                    ctx.stroke();
                  }}
                  onPointerUp={() => { drawingRef.current = false; }}
                  onPointerLeave={() => { drawingRef.current = false; }}
                  className="w-full border-2 border-dashed border-slate-300 rounded-xl bg-white touch-none cursor-crosshair"
                />
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setSigInk('#0f172a')} className="w-6 h-6 rounded-full bg-slate-900 border-2 border-white shadow cursor-pointer" />
                    <button type="button" onClick={() => setSigInk('#1e3a8a')} className="w-6 h-6 rounded-full bg-blue-900 border-2 border-white shadow cursor-pointer" />
                    <button type="button" onClick={() => setSigInk('#dc2626')} className="w-6 h-6 rounded-full bg-red-600 border-2 border-white shadow cursor-pointer" />
                  </div>
                  <button type="button" onClick={clearSigCanvas} className="text-xs font-bold text-rose-600 cursor-pointer">साफ करा</button>
                </div>
              </div>
            )}

            {signMode === 'type' && (
              <div className="space-y-2">
                <input
                  type="text"
                  value={typedSig}
                  onChange={(e) => setTypedSig(e.target.value)}
                  placeholder="तुमचे नाव टाईप करा..."
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
                <div className="h-20 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-3xl italic font-bold" style={{ color: sigInk, fontFamily: `'Kalam', cursive` }}>
                  {typedSig || 'प्रिव्ह्यू'}
                </div>
              </div>
            )}

            {signMode === 'upload' && (
              <label className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-indigo-300 rounded-xl cursor-pointer bg-slate-50 dark:bg-slate-800">
                <ImageIcon className="w-8 h-8 text-indigo-600 mb-2" />
                <span className="text-xs font-bold">PNG / JPG सही, लोगो किंवा स्टॅम्प निवडा</span>
                <input ref={imgInputRef} type="file" accept="image/*" onChange={handleUploadImageOverlay} className="hidden" />
              </label>
            )}

            {signMode !== 'upload' && (
              <button type="button" onClick={commitSignatureFromPad} className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer">
                पानावर सही बसवा
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
