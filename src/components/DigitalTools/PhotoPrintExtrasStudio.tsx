import React, { useState, useEffect, useCallback } from 'react';
import QRCode from 'qrcode';
import { PDFDocument } from 'pdf-lib';
import {
  Upload,
  Download,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Printer
} from 'lucide-react';
import {
  compressImageToTargetKb,
  dataUrlToUint8Array,
  downloadBlob,
  downloadDataUrl,
  loadImage
} from '../../utils/imageProcessors';
import { ToolLogoIcon } from './ToolLogoIcons';

export type PhotoPrintExtraMode =
  | 'photo-print-sheet'
  | 'notary-photo'
  | 'joint-photo'
  | 'payment-qr-maker'
  | 'document-album';

interface PhotoPrintExtrasStudioProps {
  mode: PhotoPrintExtraMode;
}

export const PhotoPrintExtrasStudio: React.FC<PhotoPrintExtrasStudioProps> = ({ mode }) => {
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // 1. Photo Print Sheet (4x6 / A4 / 4x6 on A4)
  const [sheetPhotos, setSheetPhotos] = useState<string[]>([]);
  const [sheetPreset, setSheetPreset] = useState<'4x6-1' | '4x6-2' | 'a4-1' | 'a4-2x4x6' | 'a4-4x4x6' | 'a4-6'>('a4-4x4x6');
  const [showCutLines, setShowCutLines] = useState(true);
  const [sheetPreview, setSheetPreview] = useState('');

  // 2. Notary Photo Maker
  const [notaryPhotoSrc, setNotaryPhotoSrc] = useState('');
  const [notaryTopText, setNotaryTopText] = useState('NOTARY · ATTESTED');
  const [notaryCenterText, setNotaryCenterText] = useState('MAULI SEVA');
  const [notaryDate, setNotaryDate] = useState(() => new Date().toLocaleDateString('en-IN'));
  const [notaryColor, setNotaryColor] = useState('#b91c1c');
  const [notaryStampPos, setNotaryStampPos] = useState<'bottom-right' | 'bottom-left' | 'top-right' | 'center'>('bottom-right');
  const [notaryPreview, setNotaryPreview] = useState('');

  // 3. Joint Photo Maker (Couple / Family)
  const [jointA, setJointA] = useState('');
  const [jointB, setJointB] = useState('');
  const [jointLabelA, setJointLabelA] = useState('');
  const [jointLabelB, setJointLabelB] = useState('');
  const [jointBg, setJointBg] = useState('#ffffff');
  const [jointDivider, setJointDivider] = useState(true);
  const [jointTargetKb, setJointTargetKb] = useState(80);
  const [jointPreview, setJointPreview] = useState('');
  const [jointKb, setJointKb] = useState(0);

  // 4. Payment Lock QR Maker
  const [qrUpiId, setQrUpiId] = useState('mauliseva@upi');
  const [qrPayeeName, setQrPayeeName] = useState('माऊली डिजिटल सेवा केंद्र');
  const [qrAmount, setQrAmount] = useState('');
  const [qrNote, setQrNote] = useState('ऑनलाईन सेवा शुल्क');
  const [qrTheme, setQrTheme] = useState('#4f46e5');
  const [qrPosterUrl, setQrPosterUrl] = useState('');

  // 5. Document Album Maker
  const [albumTitle, setAlbumTitle] = useState('कागदपत्र अल्बम (Document Album)');
  const [albumPerPage, setAlbumPerPage] = useState<1 | 2 | 4>(2);
  const [albumDocs, setAlbumDocs] = useState<Array<{ id: string; title: string; src: string }>>([]);

  const clearStatus = () => {
    setErrorMsg('');
    setSuccessMsg('');
  };

  const readDataUrl = (file: File): Promise<string> =>
    new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as string);
      r.readAsDataURL(file);
    });

  // Render Photo Print Sheet live preview
  const renderSheet = useCallback(async () => {
    if (!sheetPhotos.length) return;
    try {
      const isA4 = sheetPreset.startsWith('a4');
      const W = isA4 ? 1240 : 1200; // ~150-200 DPI preview; exported cleanly as high-res
      const H = isA4 ? 1754 : 1800;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);

      let cols = 1;
      let rows = 1;
      if (sheetPreset === '4x6-2') { cols = 1; rows = 2; }
      if (sheetPreset === 'a4-2x4x6') { cols = 1; rows = 2; }
      if (sheetPreset === 'a4-4x4x6') { cols = 2; rows = 2; }
      if (sheetPreset === 'a4-6') { cols = 2; rows = 3; }

      const pad = 42;
      const gap = 28;
      const cellW = (W - pad * 2 - gap * (cols - 1)) / cols;
      const cellH = (H - pad * 2 - gap * (rows - 1)) / rows;
      const totalCells = cols * rows;

      const imgs = await Promise.all(sheetPhotos.map((s) => loadImage(s)));
      for (let i = 0; i < totalCells; i++) {
        const img = imgs[i % imgs.length];
        const r = Math.floor(i / cols);
        const c = i % cols;
        const x = pad + c * (cellW + gap);
        const y = pad + r * (cellH + gap);

        // Fit inside cell preserving aspect ratio
        const ratio = Math.min(cellW / img.width, cellH / img.height);
        const dw = img.width * ratio;
        const dh = img.height * ratio;
        ctx.drawImage(img, x + (cellW - dw) / 2, y + (cellH - dh) / 2, dw, dh);

        if (showCutLines) {
          ctx.save();
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2;
          ctx.setLineDash([10, 8]);
          ctx.strokeRect(x, y, cellW, cellH);
          ctx.restore();
        }
      }
      setSheetPreview(canvas.toDataURL('image/jpeg', 0.92));
    } catch {
      // ignore transient
    }
  }, [sheetPhotos, sheetPreset, showCutLines]);

  useEffect(() => {
    if (mode === 'photo-print-sheet') void renderSheet();
  }, [mode, renderSheet]);

  // Render Notary Photo live preview
  const renderNotary = useCallback(async () => {
    if (!notaryPhotoSrc) return;
    try {
      const img = await loadImage(notaryPhotoSrc);
      const canvas = document.createElement('canvas');
      canvas.width = 600;
      canvas.height = 760;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Cover-fit photo
      const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);

      // Subtle official border
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);

      // Circular stamp overlay
      let cx = 445;
      let cy = 605;
      if (notaryStampPos === 'bottom-left') { cx = 155; cy = 605; }
      if (notaryStampPos === 'top-right') { cx = 445; cy = 155; }
      if (notaryStampPos === 'center') { cx = 300; cy = 420; }

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.18);
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = notaryColor;
      ctx.fillStyle = notaryColor;

      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 108, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 96, 0, Math.PI * 2);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 18px Arial, sans-serif';
      ctx.fillText(notaryTopText.slice(0, 22), 0, -42);

      ctx.beginPath();
      ctx.moveTo(-82, -18);
      ctx.lineTo(82, -18);
      ctx.moveTo(-82, 18);
      ctx.lineTo(82, 18);
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = 'bold 21px Arial, sans-serif';
      ctx.fillText(notaryCenterText.slice(0, 16), 0, 0);

      ctx.font = 'bold 16px Arial, sans-serif';
      ctx.fillText(notaryDate, 0, 42);
      ctx.restore();

      setNotaryPreview(canvas.toDataURL('image/png'));
    } catch {
      // ignore
    }
  }, [notaryPhotoSrc, notaryTopText, notaryCenterText, notaryDate, notaryColor, notaryStampPos]);

  useEffect(() => {
    if (mode === 'notary-photo') void renderNotary();
  }, [mode, renderNotary]);

  // Render Joint Photo live preview
  const renderJoint = useCallback(async () => {
    if (!jointA || !jointB) return;
    try {
      const [imgA, imgB] = await Promise.all([loadImage(jointA), loadImage(jointB)]);
      const hasLabels = Boolean(jointLabelA.trim() || jointLabelB.trim());
      const labelH = hasLabels ? 64 : 0;
      const W = 720;
      const H = 480 + labelH;
      const halfW = W / 2;
      const photoH = 480;

      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = jointBg;
      ctx.fillRect(0, 0, W, H);

      const drawCover = (img: HTMLImageElement, x: number, w: number) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, 0, w, photoH);
        ctx.clip();
        const sc = Math.max(w / img.width, photoH / img.height);
        const dw = img.width * sc;
        const dh = img.height * sc;
        ctx.drawImage(img, x + (w - dw) / 2, (photoH - dh) / 2, dw, dh);
        ctx.restore();
      };

      drawCover(imgA, 0, halfW);
      drawCover(imgB, halfW, halfW);

      if (jointDivider) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(halfW, 0);
        ctx.lineTo(halfW, photoH);
        ctx.stroke();
      }

      if (hasLabels) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, photoH, W, labelH);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 24px "Noto Sans Devanagari", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(jointLabelA.trim(), halfW / 2, photoH + labelH / 2);
        ctx.fillText(jointLabelB.trim(), halfW + halfW / 2, photoH + labelH / 2);
      }

      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, W - 6, H - 6);

      const compressed = await compressImageToTargetKb(canvas.toDataURL('image/jpeg', 0.95), jointTargetKb, 'image/jpeg');
      setJointPreview(compressed.dataUrl);
      setJointKb(Math.round(compressed.sizeKb));
    } catch {
      // ignore
    }
  }, [jointA, jointB, jointLabelA, jointLabelB, jointBg, jointDivider, jointTargetKb]);

  useEffect(() => {
    if (mode === 'joint-photo') void renderJoint();
  }, [mode, renderJoint]);

  // Render UPI Payment Lock QR Poster
  const renderQrPoster = useCallback(async () => {
    if (!qrUpiId.trim()) return;
    try {
      const amountNum = parseFloat(qrAmount);
      const upiUrl =
        `upi://pay?pa=${encodeURIComponent(qrUpiId.trim())}` +
        `&pn=${encodeURIComponent(qrPayeeName.trim() || 'Merchant')}` +
        (Number.isFinite(amountNum) && amountNum > 0 ? `&am=${amountNum.toFixed(2)}` : '') +
        (qrNote.trim() ? `&tn=${encodeURIComponent(qrNote.trim())}` : '') +
        `&cu=INR`;

      const qrDataUrl = await QRCode.toDataURL(upiUrl, {
        width: 520,
        margin: 2,
        color: { dark: '#0f172a', light: '#ffffff' }
      });
      const qrImg = await loadImage(qrDataUrl);

      const canvas = document.createElement('canvas');
      canvas.width = 760;
      canvas.height = 1040;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 760, 1040);

      // Header band
      ctx.fillStyle = qrTheme;
      ctx.fillRect(0, 0, 760, 180);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = 'bold 42px "Noto Sans Devanagari", Arial, sans-serif';
      ctx.fillText(qrPayeeName.trim() || 'डिजिटल सेवा केंद्र', 380, 92);
      ctx.font = 'bold 22px Arial, sans-serif';
      ctx.fillText('SCAN & PAY WITH ANY UPI APP', 380, 140);

      // QR frame
      ctx.strokeStyle = qrTheme;
      ctx.lineWidth = 6;
      ctx.strokeRect(112, 232, 536, 536);
      ctx.drawImage(qrImg, 120, 240, 520, 520);

      // Fixed Amount badge
      if (Number.isFinite(amountNum) && amountNum > 0) {
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(210, 800, 340, 72);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 3;
        ctx.strokeRect(210, 800, 340, 72);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 38px Arial, sans-serif';
        ctx.fillText(`₹ ${amountNum.toFixed(2)}`, 380, 848);
      }

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 26px Arial, sans-serif';
      ctx.fillText(`UPI ID: ${qrUpiId.trim()}`, 380, 926);

      ctx.fillStyle = '#64748b';
      ctx.font = '22px "Noto Sans Devanagari", Arial, sans-serif';
      ctx.fillText('GPay  ·  PhonePe  ·  Paytm  ·  BHIM', 380, 976);

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 756, 1036);

      setQrPosterUrl(canvas.toDataURL('image/png'));
    } catch {
      // ignore
    }
  }, [qrUpiId, qrPayeeName, qrAmount, qrNote, qrTheme]);

  useEffect(() => {
    if (mode === 'payment-qr-maker') void renderQrPoster();
  }, [mode, renderQrPoster]);

  const downloadImageAsPdf = async (dataUrl: string, filename: string, isA4: boolean = true) => {
    const doc = await PDFDocument.create();
    const isPng = dataUrl.startsWith('data:image/png');
    const embedded = isPng
      ? await doc.embedPng(dataUrlToUint8Array(dataUrl))
      : await doc.embedJpg(dataUrlToUint8Array(dataUrl));
    const ptW = isA4 ? 595.28 : 288; // A4 or 4×6 inch
    const ptH = isA4 ? 841.89 : 432;
    const page = doc.addPage([ptW, ptH]);
    const ratio = Math.min(ptW / embedded.width, ptH / embedded.height);
    const dw = embedded.width * ratio;
    const dh = embedded.height * ratio;
    page.drawImage(embedded, { x: (ptW - dw) / 2, y: (ptH - dh) / 2, width: dw, height: dh });
    downloadBlob(new Blob([await doc.save() as BlobPart], { type: 'application/pdf' }), filename);
  };

  const handleGenerateAlbumPdf = async () => {
    if (!albumDocs.length) {
      setErrorMsg('कृपया अल्बमसाठी किमान एक डॉक्युमेंट इमेज जोडा.');
      return;
    }
    setBusy(true);
    clearStatus();
    try {
      const outDoc = await PDFDocument.create();
      const pageW = 1240;
      const pageH = 1754;
      const ptW = 595.28;
      const ptH = 841.89;

      for (let start = 0; start < albumDocs.length; start += albumPerPage) {
        const chunk = albumDocs.slice(start, start + albumPerPage);
        const canvas = document.createElement('canvas');
        canvas.width = pageW;
        canvas.height = pageH;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, pageW, pageH);

        // Page header
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 34px "Noto Sans Devanagari", Arial, sans-serif';
        ctx.fillText(albumTitle.trim() || 'Document Album', 64, 78);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(64, 98);
        ctx.lineTo(pageW - 64, 98);
        ctx.stroke();

        const cols = albumPerPage === 4 ? 2 : 1;
        const rows = albumPerPage === 1 ? 1 : 2;
        const topY = 130;
        const availW = pageW - 128;
        const availH = pageH - topY - 90;
        const gap = 36;
        const cellW = (availW - gap * (cols - 1)) / cols;
        const cellH = (availH - gap * (rows - 1)) / rows;

        for (let i = 0; i < chunk.length; i++) {
          const item = chunk[i];
          const img = await loadImage(item.src);
          const r = Math.floor(i / cols);
          const c = i % cols;
          const x = 64 + c * (cellW + gap);
          const y = topY + r * (cellH + gap);

          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, cellW, cellH);

          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(x + 1, y + 1, cellW - 2, 52);
          ctx.fillStyle = '#1e293b';
          ctx.font = 'bold 24px "Noto Sans Devanagari", Arial, sans-serif';
          ctx.fillText(item.title || `डॉक्युमेंट ${start + i + 1}`, x + 16, y + 35);

          const pad = 16;
          const innerH = cellH - 52 - pad * 2;
          const innerW = cellW - pad * 2;
          const ratio = Math.min(innerW / img.width, innerH / img.height);
          const dw = img.width * ratio;
          const dh = img.height * ratio;
          ctx.drawImage(img, x + pad + (innerW - dw) / 2, y + 52 + pad + (innerH - dh) / 2, dw, dh);
        }

        const pageNo = Math.floor(start / albumPerPage) + 1;
        ctx.fillStyle = '#64748b';
        ctx.font = '20px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`पान ${pageNo}`, pageW / 2, pageH - 36);
        ctx.textAlign = 'left';

        const embedded = await outDoc.embedJpg(dataUrlToUint8Array(canvas.toDataURL('image/jpeg', 0.9)));
        const page = outDoc.addPage([ptW, ptH]);
        page.drawImage(embedded, { x: 0, y: 0, width: ptW, height: ptH });
      }

      downloadBlob(
        new Blob([await outDoc.save() as BlobPart], { type: 'application/pdf' }),
        'document-album.pdf'
      );
      setSuccessMsg(`${albumDocs.length} डॉक्युमेंट्सचा अल्बम PDF तयार झाला!`);
    } catch {
      setErrorMsg('अल्बम PDF बनवताना त्रुटी आली.');
    } finally {
      setBusy(false);
    }
  };

  const titleMeta: Record<PhotoPrintExtraMode, { title: string; sub: string }> = {
    'photo-print-sheet': {
      title: '4×6 व A4 फोटो प्रिंट शीट (4×6 on A4)',
      sub: '4×6 सिंगल, A4 फुल आणि A4 वर 2/4/6 फोटो कट-लाईन्ससह तयार करून प्रिंट करा.'
    },
    'notary-photo': {
      title: 'Notary Photo Maker (स्टॅम्प फोटो)',
      sub: 'पासपोर्ट फोटोवर अधिकृत गोल नोटरी / अटेस्टेड स्टॅम्प व तारीख लावा.'
    },
    'joint-photo': {
      title: 'Joint Photo Maker (पती-पत्नी / कुटुंब फोटो)',
      sub: 'रेशनकार्ड, PF, बँक KYC साठी २ फोटो एकत्र जोडून अचूक KB मध्ये डाउनलोड करा.'
    },
    'payment-qr-maker': {
      title: 'Payment Lock QR Maker (UPI स्टँडी)',
      sub: 'दुकानासाठी फिक्स रक्कमेचा किंवा ओपन UPI स्कॅन व पे QR पोस्टर बनवा.'
    },
    'document-album': {
      title: 'Document Album Maker (कागदपत्र अल्बम)',
      sub: 'आधार, पॅन, गुणपत्रिका एकत्र करून एकाच सुबक A4 PDF अल्बममध्ये प्रिंट करा.'
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-5">
      <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
        <ToolLogoIcon toolId={mode} className="w-12 h-12 shrink-0" />
        <div>
          <h2 className="text-lg font-bold text-slate-900">{titleMeta[mode].title}</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{titleMeta[mode].sub}</p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-medium text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* 1. Photo Print Sheet */}
      {mode === 'photo-print-sheet' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-xl p-6 bg-slate-50 cursor-pointer text-center">
              <Upload className="w-6 h-6 text-indigo-600 mb-1.5" />
              <span className="text-sm font-semibold text-slate-800">फोटो निवडा (१ किंवा अनेक)</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={async (e) => {
                  const files = Array.from(e.target.files || []);
                  e.target.value = '';
                  const urls = await Promise.all(files.map(readDataUrl));
                  setSheetPhotos((prev) => [...prev, ...urls]);
                }}
                className="hidden"
              />
            </label>

            <label className="block text-xs font-medium text-slate-700 space-y-1">
              <span>शीट लेआउट निवडा</span>
              <select
                value={sheetPreset}
                onChange={(e) => setSheetPreset(e.target.value as typeof sheetPreset)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm"
              >
                <option value="a4-4x4x6">A4 वर 4 फोटो (4×6 Photos On A4)</option>
                <option value="a4-2x4x6">A4 वर 2 मोठे फोटो</option>
                <option value="a4-6">A4 वर 6 फोटो ग्रिड</option>
                <option value="a4-1">A4 फुल पेज सिंगल फोटो</option>
                <option value="4x6-1">4×6 सिंगल फोटो</option>
                <option value="4x6-2">4×6 वर 2 फोटो</option>
              </select>
            </label>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={showCutLines}
                onChange={(e) => setShowCutLines(e.target.checked)}
                className="w-4 h-4 accent-indigo-600"
              />
              <span>कापण्यासाठी तुटक रेषा (Cut Lines) दाखवा</span>
            </label>

            {sheetPhotos.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {sheetPhotos.map((src, i) => (
                  <div key={i} className="relative">
                    <img src={src} alt={`फोटो ${i + 1}`} className="w-14 h-14 object-cover rounded-lg border border-slate-200" />
                    <button
                      type="button"
                      onClick={() => setSheetPhotos((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute -top-1.5 -right-1.5 p-1 bg-rose-600 text-white rounded-full cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {sheetPreview && (
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => downloadDataUrl(sheetPreview, `photo-sheet-${sheetPreset}.jpg`)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>JPG डाउनलोड</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadImageAsPdf(sheetPreview, `photo-sheet-${sheetPreset}.pdf`, sheetPreset.startsWith('a4'))
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>प्रिंट PDF डाउनलोड</span>
                </button>
              </div>
            )}
          </div>

          <div className="bg-slate-100 rounded-xl p-4 flex items-center justify-center min-h-[300px]">
            {sheetPreview ? (
              <img src={sheetPreview} alt="Sheet preview" className="max-h-[420px] shadow-md rounded border border-slate-300 bg-white" />
            ) : (
              <span className="text-xs text-slate-500">फोटो अपलोड करताच शीट प्रिव्ह्यू दिसेल</span>
            )}
          </div>
        </div>
      )}

      {/* 2. Notary Photo Maker */}
      {mode === 'notary-photo' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-xl p-6 bg-slate-50 cursor-pointer text-center">
              <Upload className="w-6 h-6 text-indigo-600 mb-1.5" />
              <span className="text-sm font-semibold text-slate-800">पासपोर्ट फोटो निवडा</span>
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) setNotaryPhotoSrc(await readDataUrl(f));
                }}
                className="hidden"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-medium text-slate-700 space-y-1">
                <span>वरील मजकूर</span>
                <input type="text" value={notaryTopText} onChange={(e) => setNotaryTopText(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              </label>
              <label className="text-xs font-medium text-slate-700 space-y-1">
                <span>मध्य मजकूर</span>
                <input type="text" value={notaryCenterText} onChange={(e) => setNotaryCenterText(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              </label>
              <label className="text-xs font-medium text-slate-700 space-y-1">
                <span>तारीख</span>
                <input type="text" value={notaryDate} onChange={(e) => setNotaryDate(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              </label>
              <label className="text-xs font-medium text-slate-700 space-y-1">
                <span>स्टॅम्प ठिकाण</span>
                <select value={notaryStampPos} onChange={(e) => setNotaryStampPos(e.target.value as typeof notaryStampPos)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm">
                  <option value="bottom-right">खाली उजवीकडे</option>
                  <option value="bottom-left">खाली डावीकडे</option>
                  <option value="top-right">वर उजवीकडे</option>
                  <option value="center">मध्यभागी</option>
                </select>
              </label>
            </div>
            <div className="flex items-center gap-3 text-xs font-medium text-slate-700">
              <span>स्टॅम्प रंग:</span>
              {['#b91c1c', '#1d4ed8', '#0f172a'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNotaryColor(c)}
                  className={`w-7 h-7 rounded-full border-2 cursor-pointer ${notaryColor === c ? 'border-slate-900 scale-110' : 'border-white shadow'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            {notaryPreview && (
              <button
                type="button"
                onClick={() => downloadDataUrl(notaryPreview, 'notary-photo.png')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Notary फोटो डाउनलोड PNG</span>
              </button>
            )}
          </div>
          <div className="bg-slate-100 rounded-xl p-4 flex items-center justify-center min-h-[300px]">
            {notaryPreview ? (
              <img src={notaryPreview} alt="Notary preview" className="max-h-[380px] shadow-md rounded border border-slate-300 bg-white" />
            ) : (
              <span className="text-xs text-slate-500">फोटो निवडल्यावर स्टॅम्पसह प्रिव्ह्यू दिसेल</span>
            )}
          </div>
        </div>
      )}

      {/* 3. Joint Photo Maker */}
      {mode === 'joint-photo' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-xl p-5 bg-slate-50 cursor-pointer text-center">
              {jointA ? <img src={jointA} alt="Photo 1" className="h-24 w-20 object-cover rounded mb-1" /> : <Upload className="w-6 h-6 text-indigo-600 mb-1" />}
              <span className="text-xs font-semibold text-slate-800">{jointA ? 'फोटो १ बदला' : 'पहिला फोटो निवडा'}</span>
              <input type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setJointA(await readDataUrl(f)); }} className="hidden" />
            </label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-xl p-5 bg-slate-50 cursor-pointer text-center">
              {jointB ? <img src={jointB} alt="Photo 2" className="h-24 w-20 object-cover rounded mb-1" /> : <Upload className="w-6 h-6 text-indigo-600 mb-1" />}
              <span className="text-xs font-semibold text-slate-800">{jointB ? 'फोटो २ बदला' : 'दुसरा फोटो निवडा'}</span>
              <input type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setJointB(await readDataUrl(f)); }} className="hidden" />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <input type="text" placeholder="नाव १ (ऐच्छिक)" value={jointLabelA} onChange={(e) => setJointLabelA(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            <input type="text" placeholder="नाव २ (ऐच्छिक)" value={jointLabelB} onChange={(e) => setJointLabelB(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            <label className="text-xs font-medium text-slate-700 space-y-1">
              <span>टार्गेट साईज: {jointTargetKb} KB</span>
              <input type="range" min={20} max={250} step={5} value={jointTargetKb} onChange={(e) => setJointTargetKb(Number(e.target.value))} className="w-full accent-indigo-600" />
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 pb-2 cursor-pointer">
              <input type="checkbox" checked={jointDivider} onChange={(e) => setJointDivider(e.target.checked)} className="w-4 h-4 accent-indigo-600" />
              <span>मधली पांढरी रेषा</span>
            </label>
          </div>
          {jointPreview && (
            <div className="space-y-3 text-center bg-slate-100 rounded-xl p-5">
              <img src={jointPreview} alt="Joint photo preview" className="mx-auto max-h-72 rounded border border-slate-300 shadow" />
              <div className="text-xs font-semibold text-slate-600 tabular-nums">अंतिम साईज: {jointKb} KB</div>
              <button type="button" onClick={() => downloadDataUrl(jointPreview, 'joint-photo.jpg')} className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer">
                <Download className="w-4 h-4" />
                <span>Joint फोटो डाउनलोड JPG</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* 4. Payment Lock QR Maker */}
      {mode === 'payment-qr-maker' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <label className="block text-xs font-medium text-slate-700 space-y-1">
              <span>दुकानाचे / स्वीकारणाऱ्याचे नाव</span>
              <input type="text" value={qrPayeeName} onChange={(e) => setQrPayeeName(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </label>
            <label className="block text-xs font-medium text-slate-700 space-y-1">
              <span>UPI ID (PhonePe / GPay / Paytm)</span>
              <input type="text" value={qrUpiId} onChange={(e) => setQrUpiId(e.target.value)} placeholder="example@ybl" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-medium text-slate-700 space-y-1">
                <span>फिक्स रक्कम ₹ (रिकामे = ओपन)</span>
                <input type="number" min="0" value={qrAmount} onChange={(e) => setQrAmount(e.target.value)} placeholder="उदा. 50" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums" />
              </label>
              <label className="text-xs font-medium text-slate-700 space-y-1">
                <span>रंग थीम</span>
                <input type="color" value={qrTheme} onChange={(e) => setQrTheme(e.target.value)} className="w-full h-9 rounded-lg border border-slate-300 cursor-pointer" />
              </label>
            </div>
            <label className="block text-xs font-medium text-slate-700 space-y-1">
              <span>पेमेंट टीप (ऐच्छिक)</span>
              <input type="text" value={qrNote} onChange={(e) => setQrNote(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </label>
            {qrPosterUrl && (
              <div className="flex flex-wrap gap-3 pt-2">
                <button type="button" onClick={() => downloadDataUrl(qrPosterUrl, 'upi-payment-qr.png')} className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer">
                  <Download className="w-4 h-4" />
                  <span>QR पोस्टर PNG</span>
                </button>
                <button type="button" onClick={() => downloadImageAsPdf(qrPosterUrl, 'upi-payment-qr.pdf', true)} className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl cursor-pointer">
                  <Printer className="w-4 h-4" />
                  <span>A4 प्रिंट PDF</span>
                </button>
              </div>
            )}
          </div>
          <div className="bg-slate-100 rounded-xl p-4 flex items-center justify-center min-h-[340px]">
            {qrPosterUrl && <img src={qrPosterUrl} alt="UPI QR Poster" className="max-h-[420px] rounded-lg shadow border border-slate-300" />}
          </div>
        </div>
      )}

      {/* 5. Document Album Maker */}
      {mode === 'document-album' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <label className="sm:col-span-2 text-xs font-medium text-slate-700 space-y-1">
              <span>अल्बम शीर्षक</span>
              <input type="text" value={albumTitle} onChange={(e) => setAlbumTitle(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </label>
            <label className="text-xs font-medium text-slate-700 space-y-1">
              <span>प्रति पान डॉक्युमेंट्स</span>
              <select value={albumPerPage} onChange={(e) => setAlbumPerPage(Number(e.target.value) as 1 | 2 | 4)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm">
                <option value={1}>1 डॉक्युमेंट / पान</option>
                <option value={2}>2 डॉक्युमेंट्स / पान</option>
                <option value={4}>4 डॉक्युमेंट्स / पान</option>
              </select>
            </label>
          </div>
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-xl p-6 bg-slate-50 cursor-pointer text-center">
            <Upload className="w-6 h-6 text-indigo-600 mb-1.5" />
            <span className="text-sm font-semibold text-slate-800">डॉक्युमेंट फोटो निवडा (आधार, पॅन, गुणपत्रिका इ.)</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={async (e) => {
                const files = Array.from(e.target.files || []);
                e.target.value = '';
                const added = await Promise.all(
                  files.map(async (f) => ({
                    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                    title: f.name.replace(/\.[^.]+$/, ''),
                    src: await readDataUrl(f)
                  }))
                );
                setAlbumDocs((prev) => [...prev, ...added]);
              }}
              className="hidden"
            />
          </label>
          {albumDocs.length > 0 && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {albumDocs.map((doc) => (
                  <div key={doc.id} className="flex items-center gap-3 p-2.5 border border-slate-200 rounded-xl">
                    <img src={doc.src} alt={doc.title} className="w-12 h-14 object-cover rounded border border-slate-200 shrink-0" />
                    <input
                      type="text"
                      value={doc.title}
                      onChange={(e) =>
                        setAlbumDocs((prev) => prev.map((d) => (d.id === doc.id ? { ...d, title: e.target.value } : d)))
                      }
                      className="flex-1 min-w-0 px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setAlbumDocs((prev) => prev.filter((d) => d.id !== doc.id))}
                      className="p-1.5 text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleGenerateAlbumPdf}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer disabled:opacity-60"
              >
                {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                <span>अल्बम PDF तयार व डाउनलोड करा ({albumDocs.length})</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
