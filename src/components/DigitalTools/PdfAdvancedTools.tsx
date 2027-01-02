import React, { useState, useRef } from 'react';
import JSZip from 'jszip';
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import {
  Upload,
  Download,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Trash2,
  ArrowUp,
  ArrowDown,
  FileText,
  Copy,
  Lock,
  Unlock,
  Crop,
  Hash,
  Stamp,
  ImageDown,
  FilePlus2,
  Archive
} from 'lucide-react';
import { cloneBytes, formatBytes, isPdfPasswordError, pdfDocumentParams, renderAllPdfPages } from '../../utils/pdfWorker';
import { dataUrlToUint8Array, downloadBlob, downloadDataUrl, loadImage } from '../../utils/imageProcessors';

export type PdfAdvancedMode =
  | 'pdf-merge-image'
  | 'pdf-crop'
  | 'pdf-page-number'
  | 'pdf-watermark'
  | 'pdf-extract-images'
  | 'pdf-unlock'
  | 'pdf-protect'
  | 'pdf-to-text'
  | 'text-to-pdf';

interface PdfAdvancedToolsProps {
  mode: PdfAdvancedMode;
}

interface MixedItem {
  id: string;
  kind: 'pdf' | 'image';
  name: string;
  size: number;
  bytes: Uint8Array;
  mimeType: string;
  previewUrl?: string;
}

function hexToRgbTuple(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  return {
    r: ((n >> 16) & 255) / 255,
    g: ((n >> 8) & 255) / 255,
    b: (n & 255) / 255
  };
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const lines: string[] = [];
  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

async function renderWatermarkPreviewCanvas(
  pdfBytes: Uint8Array,
  text: string,
  color: string,
  opacity: number,
  fontSize: number,
  angleDeg: number
): Promise<string> {
  const rendered = await renderAllPdfPages(pdfBytes, 1.0, 'image/png', 0.9, undefined, {
    pageNumbers: [1]
  });
  if (!rendered.length) return '';
  const img = await loadImage(rendered[0].dataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(img, 0, 0);
  if (text.trim()) {
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((angleDeg * Math.PI) / 180);
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    ctx.font = `bold ${Math.round(fontSize * 1.4)}px "Noto Sans Devanagari", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }
  return canvas.toDataURL('image/png');
}

export const PdfAdvancedTools: React.FC<PdfAdvancedToolsProps> = ({ mode }) => {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Shared single PDF state
  const [pdfFile, setPdfFile] = useState<{ name: string; bytes: Uint8Array; size: number } | null>(null);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState('');
  const [pdfPassword, setPdfPassword] = useState('');

  // Merge PDF & Image
  const [mixedItems, setMixedItems] = useState<MixedItem[]>([]);

  // Crop PDF
  const [cropTop, setCropTop] = useState(5);
  const [cropBottom, setCropBottom] = useState(5);
  const [cropLeft, setCropLeft] = useState(5);
  const [cropRight, setCropRight] = useState(5);

  // Page Numbers
  const [numPosition, setNumPosition] = useState<'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right'>('bottom-center');
  const [numFormat, setNumFormat] = useState<'simple' | 'slash' | 'page-of'>('page-of');
  const [numSize, setNumSize] = useState(11);
  const [numStart, setNumStart] = useState(1);

  // Watermark & Protect
  const [wmText, setWmText] = useState('CONFIDENTIAL · प्रमाणित प्रत');
  const [wmColor, setWmColor] = useState('#b91c1c');
  const [wmOpacity, setWmOpacity] = useState(0.28);
  const [wmSize, setWmSize] = useState(32);
  const [wmAngle, setWmAngle] = useState(-35);
  const [flattenProtect, setFlattenProtect] = useState(true);

  // Extract Images
  const [extractedPages, setExtractedPages] = useState<Array<{ pageNumber: number; dataUrl: string }>>([]);
  const [extractScale, setExtractScale] = useState(2.0);
  const [extractFormat, setExtractFormat] = useState<'image/png' | 'image/jpeg'>('image/png');

  // PDF to Text / Word
  const [extractedText, setExtractedText] = useState('');

  // Text / CSV / Doc to PDF
  const [textTitle, setTextTitle] = useState('');
  const [textContent, setTextContent] = useState('');
  const [textFontSize, setTextFontSize] = useState(14);
  const [textPageSize, setTextPageSize] = useState<'A4' | 'Letter'>('A4');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const resetMessages = () => {
    setErrorMsg('');
    setSuccessMsg('');
    setProgress('');
  };

  const handleSinglePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    resetMessages();
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setErrorMsg('कृपया वैध PDF फाईल निवडा.');
      return;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    setPdfFile({ name: file.name, bytes, size: file.size });
    setExtractedPages([]);
    setExtractedText('');

    // Render first page thumbnail quietly (skip error if password-locked)
    try {
      const rendered = await renderAllPdfPages(bytes, 0.9, 'image/png', 0.9, undefined, {
        pageNumbers: [1]
      });
      setPdfPreviewUrl(rendered[0]?.dataUrl || '');
    } catch (err) {
      setPdfPreviewUrl('');
      if (mode !== 'pdf-unlock' && isPdfPasswordError(err)) {
        setErrorMsg('ही PDF पासवर्डने लॉक आहे. प्रथम "Unlock PDF" टूल वापरून अनलॉक करा.');
      }
    }
  };

  const handleMixedUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    resetMessages();

    const added: MixedItem[] = [];
    for (const file of files) {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const isImg = file.type.startsWith('image/');
      if (!isPdf && !isImg) continue;
      const bytes = new Uint8Array(await file.arrayBuffer());
      let previewUrl: string | undefined;
      if (isImg) {
        previewUrl = URL.createObjectURL(file);
      }
      added.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        kind: isPdf ? 'pdf' : 'image',
        name: file.name,
        size: file.size,
        bytes,
        mimeType: file.type || (isPdf ? 'application/pdf' : 'image/jpeg'),
        previewUrl
      });
    }
    setMixedItems((prev) => [...prev, ...added]);
  };

  const moveMixedItem = (idx: number, dir: -1 | 1) => {
    setMixedItems((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleMergePdfAndImages = async () => {
    if (mixedItems.length === 0) return;
    setBusy(true);
    resetMessages();
    try {
      const outDoc = await PDFDocument.create();
      for (let i = 0; i < mixedItems.length; i++) {
        const item = mixedItems[i];
        setProgress(`जोडत आहे (${i + 1}/${mixedItems.length}): ${item.name}`);
        if (item.kind === 'pdf') {
          const src = await PDFDocument.load(cloneBytes(item.bytes), { ignoreEncryption: false });
          const copied = await outDoc.copyPages(src, src.getPageIndices());
          copied.forEach((p) => outDoc.addPage(p));
        } else {
          // Convert image through canvas so PNG/JPG/WEBP/BMP all embed cleanly
          const url = item.previewUrl || URL.createObjectURL(new Blob([item.bytes as BlobPart], { type: item.mimeType }));
          const img = await loadImage(url);
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);
          const jpgUrl = canvas.toDataURL('image/jpeg', 0.92);
          const embedded = await outDoc.embedJpg(dataUrlToUint8Array(jpgUrl));

          // Fit onto A4 page (595 x 842 pt)
          const pageW = img.width > img.height ? 842 : 595;
          const pageH = img.width > img.height ? 595 : 842;
          const margin = 20;
          const ratio = Math.min((pageW - margin * 2) / img.width, (pageH - margin * 2) / img.height);
          const drawW = img.width * ratio;
          const drawH = img.height * ratio;
          const page = outDoc.addPage([pageW, pageH]);
          page.drawImage(embedded, {
            x: (pageW - drawW) / 2,
            y: (pageH - drawH) / 2,
            width: drawW,
            height: drawH
          });
        }
      }
      const saved = await outDoc.save();
      downloadBlob(new Blob([saved as BlobPart], { type: 'application/pdf' }), 'merged-pdf-and-images.pdf');
      setSuccessMsg(`एकूण ${outDoc.getPageCount()} पानांची PDF तयार करून डाउनलोड झाली.`);
    } catch (err) {
      setErrorMsg(
        isPdfPasswordError(err)
          ? 'एखादी PDF पासवर्डने लॉक आहे. प्रथम ती अनलॉक करा.'
          : 'PDF आणि इमेजेस जोडताना त्रुटी आली.'
      );
    } finally {
      setBusy(false);
      setProgress('');
    }
  };

  const handleCropPdf = async () => {
    if (!pdfFile) return;
    setBusy(true);
    resetMessages();
    try {
      const doc = await PDFDocument.load(cloneBytes(pdfFile.bytes));
      const pages = doc.getPages();
      for (const page of pages) {
        const { width, height } = page.getSize();
        const leftPt = (cropLeft / 100) * width;
        const rightPt = (cropRight / 100) * width;
        const topPt = (cropTop / 100) * height;
        const bottomPt = (cropBottom / 100) * height;
        const newW = Math.max(40, width - leftPt - rightPt);
        const newH = Math.max(40, height - topPt - bottomPt);
        page.setCropBox(leftPt, bottomPt, newW, newH);
        page.setMediaBox(leftPt, bottomPt, newW, newH);
      }
      const saved = await doc.save();
      downloadBlob(
        new Blob([saved as BlobPart], { type: 'application/pdf' }),
        `cropped-${pdfFile.name}`
      );
      setSuccessMsg(`सर्व ${pages.length} पाने क्रॉप करून डाउनलोड केली आहेत.`);
    } catch {
      setErrorMsg('PDF क्रॉप करताना त्रुटी आली. कृपया वैध अनलॉक्ड PDF निवडा.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddPageNumbers = async () => {
    if (!pdfFile) return;
    setBusy(true);
    resetMessages();
    try {
      const doc = await PDFDocument.load(cloneBytes(pdfFile.bytes));
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const pages = doc.getPages();
      const total = pages.length;

      pages.forEach((page, i) => {
        const { width, height } = page.getSize();
        const num = i + numStart;
        const label =
          numFormat === 'simple'
            ? `${num}`
            : numFormat === 'slash'
              ? `${num} / ${total + numStart - 1}`
              : `Page ${num} of ${total + numStart - 1}`;
        const textWidth = font.widthOfTextAtSize(label, numSize);
        const pad = 24;
        let x = (width - textWidth) / 2;
        let y = pad;
        if (numPosition.startsWith('top')) y = height - pad - numSize;
        if (numPosition.endsWith('right')) x = width - textWidth - pad;
        if (numPosition.endsWith('left')) x = pad;

        page.drawText(label, {
          x,
          y,
          size: numSize,
          font,
          color: rgb(0.15, 0.2, 0.3)
        });
      });

      const saved = await doc.save();
      downloadBlob(
        new Blob([saved as BlobPart], { type: 'application/pdf' }),
        `numbered-${pdfFile.name}`
      );
      setSuccessMsg(`सर्व ${total} पानांवर पान क्रमांक जोडले गेले.`);
    } catch {
      setErrorMsg('पान क्रमांक जोडताना त्रुटी आली.');
    } finally {
      setBusy(false);
    }
  };

  const handleWatermarkOrProtect = async () => {
    if (!pdfFile) return;
    setBusy(true);
    resetMessages();
    try {
      const wantsUnicodeCanvas =
        /[^\x00-\x7F]/.test(wmText) || (mode === 'pdf-protect' && flattenProtect);

      if (wantsUnicodeCanvas) {
        // Render every page via Canvas so Marathi Devanagari watermark & read-only flattening work perfectly!
        const rendered = await renderAllPdfPages(
          pdfFile.bytes,
          1.8,
          'image/jpeg',
          0.88,
          (c, t) => setProgress(`प्रोसेस होत आहे: पान ${c}/${t}`)
        );
        const outDoc = await PDFDocument.create();
        for (const pageData of rendered) {
          const img = await loadImage(pageData.dataUrl);
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          ctx.drawImage(img, 0, 0);
          if (wmText.trim()) {
            ctx.save();
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.rotate((wmAngle * Math.PI) / 180);
            ctx.globalAlpha = wmOpacity;
            ctx.fillStyle = wmColor;
            ctx.font = `bold ${Math.round(wmSize * 1.9)}px "Noto Sans Devanagari", Arial, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(wmText, 0, 0);
            ctx.restore();
          }
          const embedded = await outDoc.embedJpg(dataUrlToUint8Array(canvas.toDataURL('image/jpeg', 0.88)));
          const page = outDoc.addPage([pageData.widthPt, pageData.heightPt]);
          page.drawImage(embedded, { x: 0, y: 0, width: pageData.widthPt, height: pageData.heightPt });
        }
        const saved = await outDoc.save();
        downloadBlob(
          new Blob([saved as BlobPart], { type: 'application/pdf' }),
          `${mode === 'pdf-protect' ? 'protected' : 'watermarked'}-${pdfFile.name}`
        );
        setSuccessMsg(
          mode === 'pdf-protect'
            ? 'PDF आता रीड-ओन्ली सुरक्षित (कॉपी-प्रूफ व वॉटरमार्कसह) तयार झाली!'
            : 'वॉटरमार्क जोडलेली PDF डाउनलोड झाली!'
        );
      } else {
        const doc = await PDFDocument.load(cloneBytes(pdfFile.bytes));
        const font = await doc.embedFont(StandardFonts.HelveticaBold);
        const colorRgb = hexToRgbTuple(wmColor);
        const pages = doc.getPages();
        for (const page of pages) {
          const { width, height } = page.getSize();
          const tw = font.widthOfTextAtSize(wmText, wmSize);
          page.drawText(wmText, {
            x: width / 2 - (tw / 2) * Math.cos((wmAngle * Math.PI) / 180),
            y: height / 2 - (tw / 2) * Math.sin((wmAngle * Math.PI) / 180),
            size: wmSize,
            font,
            color: rgb(colorRgb.r, colorRgb.g, colorRgb.b),
            opacity: wmOpacity,
            rotate: degrees(wmAngle)
          });
        }
        const saved = await doc.save();
        downloadBlob(
          new Blob([saved as BlobPart], { type: 'application/pdf' }),
          `watermarked-${pdfFile.name}`
        );
        setSuccessMsg(`सर्व ${pages.length} पानांवर वॉटरमार्क जोडला गेला.`);
      }
    } catch {
      setErrorMsg('PDF वर प्रक्रिया करताना त्रुटी आली.');
    } finally {
      setBusy(false);
      setProgress('');
    }
  };

  const handleExtractImages = async () => {
    if (!pdfFile) return;
    setBusy(true);
    resetMessages();
    try {
      const pages = await renderAllPdfPages(
        pdfFile.bytes,
        extractScale,
        extractFormat,
        0.93,
        (c, t) => setProgress(`इमेज तयार होत आहे: पान ${c}/${t}`)
      );
      setExtractedPages(pages.map((p) => ({ pageNumber: p.pageNumber, dataUrl: p.dataUrl })));
      setSuccessMsg(`${pages.length} हाय-क्वालिटी इमेजेस तयार झाल्या!`);
    } catch {
      setErrorMsg('PDF मधून इमेजेस काढताना त्रुटी आली.');
    } finally {
      setBusy(false);
      setProgress('');
    }
  };

  const handleDownloadExtractedZip = async () => {
    if (!extractedPages.length) return;
    const zip = new JSZip();
    const ext = extractFormat === 'image/png' ? 'png' : 'jpg';
    extractedPages.forEach((p) => {
      zip.file(`page-${p.pageNumber}.${ext}`, dataUrlToUint8Array(p.dataUrl));
    });
    const blob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(blob, `${(pdfFile?.name || 'pdf').replace(/\.pdf$/i, '')}-images.zip`);
  };

  const handleUnlockPdf = async () => {
    if (!pdfFile) return;
    if (!pdfPassword.trim()) {
      setErrorMsg('कृपया PDF चा मूळ पासवर्ड टाका.');
      return;
    }
    setBusy(true);
    resetMessages();
    try {
      const rendered = await renderAllPdfPages(
        pdfFile.bytes,
        2.0,
        'image/jpeg',
        0.92,
        (c, t) => setProgress(`अनलॉक होत आहे: पान ${c}/${t}`),
        { password: pdfPassword }
      );
      const outDoc = await PDFDocument.create();
      for (const p of rendered) {
        const embedded = await outDoc.embedJpg(dataUrlToUint8Array(p.dataUrl));
        const page = outDoc.addPage([p.widthPt, p.heightPt]);
        page.drawImage(embedded, { x: 0, y: 0, width: p.widthPt, height: p.heightPt });
      }
      const saved = await outDoc.save();
      downloadBlob(
        new Blob([saved as BlobPart], { type: 'application/pdf' }),
        `unlocked-${pdfFile.name}`
      );
      setSuccessMsg(`PDF यशस्वीरित्या अनलॉक होऊन डाउनलोड झाली (${rendered.length} पाने)!`);
    } catch (err) {
      const pwState = isPdfPasswordError(err);
      setErrorMsg(
        pwState === 'incorrect'
          ? 'दिलेला पासवर्ड चुकीचा आहे. कृपया पुन्हा तपासा.'
          : 'PDF अनलॉक करताना त्रुटी आली.'
      );
    } finally {
      setBusy(false);
      setProgress('');
    }
  };

  const handleExtractText = async () => {
    if (!pdfFile) return;
    setBusy(true);
    resetMessages();
    try {
      const loadingTask = pdfjsLib.getDocument(pdfDocumentParams(pdfFile.bytes));
      const pdf = await loadingTask.promise;
      const chunks: string[] = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        setProgress(`मजकूर वाचत आहे: पान ${i}/${pdf.numPages}`);
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const pageText = content.items
          .map((it) => ('str' in it ? it.str : ''))
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        chunks.push(`--- पान ${i} ---\n${pageText}`);
      }
      await pdf.destroy();
      const full = chunks.join('\n\n');
      setExtractedText(full);
      setSuccessMsg(
        full.replace(/--- पान \d+ ---/g, '').trim()
          ? 'PDF मधील मजकूर यशस्वीरित्या काढला गेला!'
          : 'ही PDF स्कॅन केलेली इमेज आहे (निवडण्यायोग्य मजकूर नाही).'
      );
    } catch {
      setErrorMsg('PDF मधील मजकूर वाचताना त्रुटी आली.');
    } finally {
      setBusy(false);
      setProgress('');
    }
  };

  const handleDownloadWordDoc = () => {
    if (!extractedText.trim()) return;
    const escaped = extractedText
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br/>');
    const html = `<html><head><meta charset="utf-8"></head><body style="font-family:Arial,'Noto Sans Devanagari',sans-serif;line-height:1.6;">${escaped}</body></html>`;
    downloadBlob(
      new Blob([html], { type: 'application/msword;charset=utf-8' }),
      `${(pdfFile?.name || 'document').replace(/\.pdf$/i, '')}.doc`
    );
  };

  const handleImportTextFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const txt = await file.text();
    if (!textTitle) setTextTitle(file.name.replace(/\.[^.]+$/, ''));
    setTextContent(txt);
  };

  const handleTextToPdf = async () => {
    if (!textContent.trim() && !textTitle.trim()) {
      setErrorMsg('कृपया PDF बनवण्यासाठी मजकूर लिहा किंवा .txt/.csv/.md फाईल निवडा.');
      return;
    }
    setBusy(true);
    resetMessages();
    try {
      // Render via high-res Canvas so Marathi Devanagari & Unicode fonts render cleanly
      const pageW = textPageSize === 'A4' ? 1240 : 1275;
      const pageH = textPageSize === 'A4' ? 1754 : 1650;
      const ptW = textPageSize === 'A4' ? 595.28 : 612;
      const ptH = textPageSize === 'A4' ? 841.89 : 792;
      const margin = 90;
      const contentW = pageW - margin * 2;
      const scaledFont = Math.round(textFontSize * 2.05);
      const lineHeight = Math.round(scaledFont * 1.5);

      const measureCanvas = document.createElement('canvas');
      const mCtx = measureCanvas.getContext('2d');
      if (!mCtx) return;
      mCtx.font = `${scaledFont}px "Noto Sans Devanagari", Arial, sans-serif`;

      const lines = wrapCanvasText(mCtx, textContent, contentW);
      const outDoc = await PDFDocument.create();

      let currentLineIdx = 0;
      let pageNum = 0;
      while (currentLineIdx < lines.length || pageNum === 0) {
        pageNum++;
        const canvas = document.createElement('canvas');
        canvas.width = pageW;
        canvas.height = pageH;
        const ctx = canvas.getContext('2d');
        if (!ctx) break;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, pageW, pageH);

        let y = margin;
        if (pageNum === 1 && textTitle.trim()) {
          ctx.fillStyle = '#0f172a';
          ctx.font = `bold ${Math.round(scaledFont * 1.45)}px "Noto Sans Devanagari", Arial, sans-serif`;
          ctx.fillText(textTitle.trim(), margin, y + scaledFont);
          y += Math.round(scaledFont * 2.2);
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(margin, y - 16);
          ctx.lineTo(pageW - margin, y - 16);
          ctx.stroke();
        }

        ctx.fillStyle = '#1e293b';
        ctx.font = `${scaledFont}px "Noto Sans Devanagari", Arial, sans-serif`;

        while (currentLineIdx < lines.length && y + lineHeight <= pageH - margin) {
          ctx.fillText(lines[currentLineIdx], margin, y + scaledFont);
          y += lineHeight;
          currentLineIdx++;
        }

        // Subtle footer page number
        ctx.fillStyle = '#64748b';
        ctx.font = '20px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${pageNum}`, pageW / 2, pageH - 36);
        ctx.textAlign = 'left';

        const embedded = await outDoc.embedJpg(dataUrlToUint8Array(canvas.toDataURL('image/jpeg', 0.92)));
        const page = outDoc.addPage([ptW, ptH]);
        page.drawImage(embedded, { x: 0, y: 0, width: ptW, height: ptH });
      }

      const saved = await outDoc.save();
      const safeName = (textTitle.trim() || 'text-document').replace(/[^a-zA-Z0-9\u0900-\u097F_-]+/g, '-');
      downloadBlob(new Blob([saved as BlobPart], { type: 'application/pdf' }), `${safeName}.pdf`);
      setSuccessMsg(`${pageNum} पानांची युनिकोड PDF यशस्वीरित्या डाउनलोड झाली!`);
    } catch {
      setErrorMsg('मजकूरापासून PDF बनवताना त्रुटी आली.');
    } finally {
      setBusy(false);
    }
  };

  const titleMap: Record<PdfAdvancedMode, { title: string; sub: string; icon: React.ComponentType<{ className?: string }> }> = {
    'pdf-merge-image': {
      title: 'Merge PDF आणि Image एकत्र जोडा',
      sub: 'एकाहून अधिक PDF फाईल्स व JPG/PNG फोटो क्रमाने एकत्र जोडून एकच PDF बनवा.',
      icon: FilePlus2
    },
    'pdf-crop': {
      title: 'Crop PDF Page (मार्जिन क्रॉप)',
      sub: 'PDF मधील सर्व पानांचे अनावश्यक बाहेरील मार्जिन कट करा.',
      icon: Crop
    },
    'pdf-page-number': {
      title: 'Add Page Number (पान क्रमांक जोडा)',
      sub: 'PDF पानांवर वर किंवा खाली सुबक पान क्रमांक छापा.',
      icon: Hash
    },
    'pdf-watermark': {
      title: 'Add Watermark (PDF वॉटरमार्क)',
      sub: 'मराठी किंवा इंग्रजी पारदर्शक वॉटरमार्क सर्व पानांवर जोडा.',
      icon: Stamp
    },
    'pdf-extract-images': {
      title: 'Extract PDF Images (ZIP सह)',
      sub: 'PDF मधील प्रत्येक पान हाय-क्वालिटी PNG/JPG करून ZIP मध्ये डाउनलोड करा.',
      icon: ImageDown
    },
    'pdf-unlock': {
      title: 'Unlock PDF (पासवर्ड काढा)',
      sub: 'माहीत असलेल्या पासवर्डने आधार/बँक PDF अनलॉक करून सुरक्षित स्वच्छ PDF बनवा.',
      icon: Unlock
    },
    'pdf-protect': {
      title: 'Protect PDF (रीड-ओन्ली सुरक्षा)',
      sub: 'मजकूर कॉपी/एडिट न होण्यासाठी PDF फ्लॅटन करून वॉटरमार्कसह सुरक्षित करा.',
      icon: Lock
    },
    'pdf-to-text': {
      title: 'PDF to Text / Word (.doc)',
      sub: 'PDF मधील मजकूर काढून कॉपी करा किंवा .TXT / Word (.doc) फाईल डाउनलोड करा.',
      icon: FileText
    },
    'text-to-pdf': {
      title: 'Text / CSV / MD to PDF',
      sub: 'मराठी किंवा इंग्रजी मजकूर व फाईलमधून सुबक बहु-पानी A4 PDF तयार करा.',
      icon: FileText
    }
  };

  const meta = titleMap[mode];
  const HeaderIcon = meta.icon;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-slate-100 text-indigo-700 shrink-0">
            <HeaderIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{meta.title}</h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{meta.sub}</p>
          </div>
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

      {/* 1. Merge PDF & Image */}
      {mode === 'pdf-merge-image' && (
        <div className="space-y-4">
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-xl p-8 bg-slate-50 cursor-pointer transition-colors text-center">
            <Upload className="w-7 h-7 text-indigo-600 mb-2" />
            <span className="text-sm font-semibold text-slate-800">
              PDF, JPG, PNG किंवा WEBP फाईल्स निवडा
            </span>
            <span className="text-xs text-slate-500 mt-1">
              एकाच वेळी अनेक फाईल्स जोडू शकता
            </span>
            <input
              type="file"
              accept=".pdf,image/*"
              multiple
              onChange={handleMixedUpload}
              className="hidden"
            />
          </label>

          {mixedItems.length > 0 && (
            <div className="space-y-2">
              {mixedItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-white"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.previewUrl ? (
                      <img
                        src={item.previewUrl}
                        alt={item.name}
                        className="w-10 h-10 object-cover rounded-lg border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center text-[10px] font-bold shrink-0">
                        PDF
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">{item.name}</div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        {item.kind === 'pdf' ? 'PDF दस्तऐवज' : 'इमेज'} · {formatBytes(item.size)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveMixedItem(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                      aria-label="वर न्या"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveMixedItem(idx, 1)}
                      disabled={idx === mixedItems.length - 1}
                      className="p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                      aria-label="खाली न्या"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setMixedItems((prev) => prev.filter((x) => x.id !== item.id))}
                      className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer"
                      aria-label="काढा"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleMergePdfAndImages}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  <span>{busy ? progress || 'जोडत आहे...' : 'एकत्र PDF डाउनलोड करा'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMixedItems([])}
                  className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  सर्व काढा
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. Text / CSV / Markdown to PDF */}
      {mode === 'text-to-pdf' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={textTitle}
              onChange={(e) => setTextTitle(e.target.value)}
              placeholder="PDF शीर्षक (ऐच्छिक)"
              className="sm:col-span-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <select
              value={textPageSize}
              onChange={(e) => setTextPageSize(e.target.value as 'A4' | 'Letter')}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="A4">A4 पेज साईज</option>
              <option value="Letter">Letter पेज साईज</option>
            </select>
            <div className="flex items-center gap-2 text-xs text-slate-700">
              <span className="whitespace-nowrap">फॉन्ट: {textFontSize}px</span>
              <input
                type="range"
                min={10}
                max={24}
                value={textFontSize}
                onChange={(e) => setTextFontSize(Number(e.target.value))}
                className="flex-1 accent-indigo-600"
              />
            </div>
          </div>

          <textarea
            rows={10}
            value={textContent}
            onChange={(e) => setTextContent(e.target.value)}
            placeholder="इथे मराठी किंवा इंग्रजी मजकूर पेस्ट करा..."
            className="w-full p-3.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed"
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={handleTextToPdf}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer disabled:opacity-60"
            >
              {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>{busy ? 'PDF तयार होत आहे...' : 'PDF तयार व डाउनलोड करा'}</span>
            </button>
            <label className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-medium rounded-xl cursor-pointer">
              .TXT / .CSV / .MD फाईल उघडा
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.csv,.md,.json,.html,text/*"
                onChange={handleImportTextFile}
                className="hidden"
              />
            </label>
          </div>
        </div>
      )}

      {/* Single-PDF Upload Modes */}
      {mode !== 'pdf-merge-image' && mode !== 'text-to-pdf' && (
        <div className="space-y-5">
          {!pdfFile ? (
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-xl p-10 bg-slate-50 cursor-pointer transition-colors text-center">
              <Upload className="w-7 h-7 text-indigo-600 mb-2" />
              <span className="text-sm font-semibold text-slate-800">PDF फाईल निवडा</span>
              <span className="text-xs text-slate-500 mt-1">
                सर्व प्रक्रिया १००% तुमच्या ब्राउझरमध्ये सुरक्षितपणे होते
              </span>
              <input type="file" accept=".pdf,application/pdf" onChange={handleSinglePdfUpload} className="hidden" />
            </label>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">{pdfFile.name}</div>
                  <div className="text-xs text-slate-500 tabular-nums">{formatBytes(pdfFile.size)}</div>
                </div>
                <label className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg text-xs font-medium text-slate-700 cursor-pointer">
                  दुसरी PDF निवडा
                  <input type="file" accept=".pdf,application/pdf" onChange={handleSinglePdfUpload} className="hidden" />
                </label>
              </div>

              {/* Crop PDF */}
              {mode === 'pdf-crop' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    {(
                      [
                        { label: 'वरील मार्जिन (Top)', val: cropTop, set: setCropTop },
                        { label: 'खालील मार्जिन (Bottom)', val: cropBottom, set: setCropBottom },
                        { label: 'डावे मार्जिन (Left)', val: cropLeft, set: setCropLeft },
                        { label: 'उजवे मार्जिन (Right)', val: cropRight, set: setCropRight }
                      ] as const
                    ).map((s) => (
                      <div key={s.label} className="space-y-1">
                        <div className="flex justify-between text-xs font-medium text-slate-700">
                          <span>{s.label}</span>
                          <span className="tabular-nums font-mono">{s.val}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={40}
                          value={s.val}
                          onChange={(e) => s.set(Number(e.target.value))}
                          className="w-full accent-indigo-600"
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleCropPdf}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer disabled:opacity-60"
                    >
                      {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Crop className="w-4 h-4" />}
                      <span>क्रॉप केलेली PDF डाउनलोड करा</span>
                    </button>
                  </div>
                  <div className="bg-slate-100 rounded-xl p-4 flex items-center justify-center min-h-[280px]">
                    {pdfPreviewUrl ? (
                      <div className="relative inline-block overflow-hidden shadow-sm border border-slate-300 bg-white">
                        <img src={pdfPreviewUrl} alt="PDF preview" className="max-h-[340px] w-auto block" />
                        <div
                          className="absolute border-2 border-indigo-600 bg-indigo-600/10 pointer-events-none"
                          style={{
                            top: `${cropTop}%`,
                            bottom: `${cropBottom}%`,
                            left: `${cropLeft}%`,
                            right: `${cropRight}%`
                          }}
                        />
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500">प्रिव्ह्यू उपलब्ध नाही</span>
                    )}
                  </div>
                </div>
              )}

              {/* Page Numbers */}
              {mode === 'pdf-page-number' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                  <label className="text-xs font-medium text-slate-700 space-y-1">
                    <span>ठिकाण (Position)</span>
                    <select
                      value={numPosition}
                      onChange={(e) => setNumPosition(e.target.value as typeof numPosition)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm"
                    >
                      <option value="bottom-center">खाली मध्यभागी</option>
                      <option value="bottom-right">खाली उजवीकडे</option>
                      <option value="bottom-left">खाली डावीकडे</option>
                      <option value="top-center">वर मध्यभागी</option>
                      <option value="top-right">वर उजवीकडे</option>
                    </select>
                  </label>
                  <label className="text-xs font-medium text-slate-700 space-y-1">
                    <span>फॉरमॅट</span>
                    <select
                      value={numFormat}
                      onChange={(e) => setNumFormat(e.target.value as typeof numFormat)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm"
                    >
                      <option value="page-of">Page 1 of N</option>
                      <option value="slash">1 / N</option>
                      <option value="simple">फक्त 1, 2, 3...</option>
                    </select>
                  </label>
                  <label className="text-xs font-medium text-slate-700 space-y-1">
                    <span>सुरुवात क्रमांक</span>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={numStart}
                      onChange={(e) => setNumStart(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                    />
                  </label>
                  <label className="text-xs font-medium text-slate-700 space-y-1">
                    <span>फॉन्ट साईज ({numSize}pt)</span>
                    <input
                      type="range"
                      min={8}
                      max={24}
                      value={numSize}
                      onChange={(e) => setNumSize(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </label>
                  <div className="sm:col-span-2 lg:col-span-4">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleAddPageNumbers}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer disabled:opacity-60"
                    >
                      {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                      <span>पान क्रमांक जोडून डाउनलोड करा</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Watermark & Protect */}
              {(mode === 'pdf-watermark' || mode === 'pdf-protect') && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <label className="block text-xs font-medium text-slate-700 space-y-1">
                      <span>वॉटरमार्क मजकूर (मराठी किंवा इंग्रजी)</span>
                      <input
                        type="text"
                        value={wmText}
                        onChange={(e) => setWmText(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block text-xs font-medium text-slate-700 space-y-1">
                        <span>रंग</span>
                        <input
                          type="color"
                          value={wmColor}
                          onChange={(e) => setWmColor(e.target.value)}
                          className="w-full h-9 rounded-lg border border-slate-300 cursor-pointer"
                        />
                      </label>
                      <label className="block text-xs font-medium text-slate-700 space-y-1">
                        <span>पारदर्शकता ({Math.round(wmOpacity * 100)}%)</span>
                        <input
                          type="range"
                          min={0.08}
                          max={0.8}
                          step={0.02}
                          value={wmOpacity}
                          onChange={(e) => setWmOpacity(Number(e.target.value))}
                          className="w-full accent-indigo-600"
                        />
                      </label>
                      <label className="block text-xs font-medium text-slate-700 space-y-1">
                        <span>आकार ({wmSize}pt)</span>
                        <input
                          type="range"
                          min={16}
                          max={72}
                          value={wmSize}
                          onChange={(e) => setWmSize(Number(e.target.value))}
                          className="w-full accent-indigo-600"
                        />
                      </label>
                      <label className="block text-xs font-medium text-slate-700 space-y-1">
                        <span>कोन ({wmAngle}°)</span>
                        <input
                          type="range"
                          min={-90}
                          max={90}
                          value={wmAngle}
                          onChange={(e) => setWmAngle(Number(e.target.value))}
                          className="w-full accent-indigo-600"
                        />
                      </label>
                    </div>
                    {mode === 'pdf-protect' && (
                      <label className="flex items-center gap-2 text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={flattenProtect}
                          onChange={(e) => setFlattenProtect(e.target.checked)}
                          className="w-4 h-4 accent-indigo-600"
                        />
                        <span>सर्व पाने रीड-ओन्ली इमेजमध्ये फ्लॅटन करा (मजकूर कॉपी किंवा एडिट होणार नाही)</span>
                      </label>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleWatermarkOrProtect}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer disabled:opacity-60"
                    >
                      {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                      <span>
                        {busy
                          ? progress || 'प्रोसेस होत आहे...'
                          : mode === 'pdf-protect'
                            ? 'सुरक्षित PDF डाउनलोड करा'
                            : 'वॉटरमार्क PDF डाउनलोड करा'}
                      </span>
                    </button>
                  </div>

                  <div className="bg-slate-100 rounded-xl p-4 flex items-center justify-center min-h-[260px]">
                    {pdfPreviewUrl ? (
                      <button
                        type="button"
                        onClick={async () => {
                          const url = await renderWatermarkPreviewCanvas(
                            pdfFile.bytes,
                            wmText,
                            wmColor,
                            wmOpacity,
                            wmSize,
                            wmAngle
                          );
                          if (url) setPdfPreviewUrl(url);
                        }}
                        className="relative inline-block overflow-hidden shadow-sm border border-slate-300 bg-white cursor-pointer"
                        title="ताजे प्रिव्ह्यू पाहण्यासाठी क्लिक करा"
                      >
                        <img src={pdfPreviewUrl} alt="Watermark preview" className="max-h-[320px] w-auto block" />
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
                          <span
                            className="font-bold whitespace-nowrap"
                            style={{
                              color: wmColor,
                              opacity: wmOpacity,
                              fontSize: `${Math.max(12, Math.round(wmSize * 0.7))}px`,
                              transform: `rotate(${wmAngle}deg)`
                            }}
                          >
                            {wmText}
                          </span>
                        </div>
                      </button>
                    ) : (
                      <span className="text-xs text-slate-500">प्रिव्ह्यू उपलब्ध नाही</span>
                    )}
                  </div>
                </div>
              )}

              {/* Extract Images */}
              {mode === 'pdf-extract-images' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      value={extractFormat}
                      onChange={(e) => setExtractFormat(e.target.value as 'image/png' | 'image/jpeg')}
                      className="px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm"
                    >
                      <option value="image/png">PNG (सर्वोत्तम गुणवत्ता)</option>
                      <option value="image/jpeg">JPG (लहान साईज)</option>
                    </select>
                    <select
                      value={extractScale}
                      onChange={(e) => setExtractScale(Number(e.target.value))}
                      className="px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm"
                    >
                      <option value={1.5}>मध्यम (150 DPI)</option>
                      <option value={2.0}>उच्च (200 DPI)</option>
                      <option value={2.8}>अतिउच्च (300 DPI)</option>
                    </select>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleExtractImages}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer disabled:opacity-60"
                    >
                      {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ImageDown className="w-4 h-4" />}
                      <span>{busy ? progress || 'काढत आहे...' : 'इमेजेस काढा'}</span>
                    </button>
                    {extractedPages.length > 0 && (
                      <button
                        type="button"
                        onClick={handleDownloadExtractedZip}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl cursor-pointer"
                      >
                        <Archive className="w-4 h-4" />
                        <span>सर्व ZIP डाउनलोड ({extractedPages.length})</span>
                      </button>
                    )}
                  </div>
                  {extractedPages.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {extractedPages.map((p) => (
                        <div key={p.pageNumber} className="border border-slate-200 rounded-xl p-2 bg-slate-50 space-y-2">
                          <img src={p.dataUrl} alt={`पान ${p.pageNumber}`} className="w-full h-36 object-contain bg-white rounded-lg" />
                          <button
                            type="button"
                            onClick={() =>
                              downloadDataUrl(
                                p.dataUrl,
                                `page-${p.pageNumber}.${extractFormat === 'image/png' ? 'png' : 'jpg'}`
                              )
                            }
                            className="w-full py-1.5 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg text-xs font-medium cursor-pointer"
                          >
                            पान {p.pageNumber} डाउनलोड
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Unlock PDF */}
              {mode === 'pdf-unlock' && (
                <div className="max-w-md space-y-3">
                  <label className="block text-xs font-medium text-slate-700 space-y-1">
                    <span>PDF चा सध्याचा पासवर्ड टाका</span>
                    <input
                      type="password"
                      value={pdfPassword}
                      onChange={(e) => setPdfPassword(e.target.value)}
                      placeholder="उदा. आधार/बँक PDF पासवर्ड"
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleUnlockPdf}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer disabled:opacity-60"
                  >
                    {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Unlock className="w-4 h-4" />}
                    <span>{busy ? progress || 'अनलॉक होत आहे...' : 'अनलॉक्ड PDF डाउनलोड करा'}</span>
                  </button>
                </div>
              )}

              {/* PDF to Text / Word */}
              {mode === 'pdf-to-text' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleExtractText}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer disabled:opacity-60"
                    >
                      {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                      <span>{busy ? progress || 'वाचत आहे...' : 'मजकूर काढा'}</span>
                    </button>
                    {extractedText && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(extractedText);
                            setSuccessMsg('मजकूर क्लिपबोर्डवर कॉपी झाला!');
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-medium rounded-xl cursor-pointer"
                        >
                          <Copy className="w-4 h-4" />
                          <span>कॉपी करा</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadBlob(
                              new Blob([extractedText], { type: 'text/plain;charset=utf-8' }),
                              `${pdfFile.name.replace(/\.pdf$/i, '')}.txt`
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-xl cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                          <span>.TXT डाउनलोड</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadWordDoc}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                          <span>Word (.doc) डाउनलोड</span>
                        </button>
                      </>
                    )}
                  </div>
                  {extractedText && (
                    <textarea
                      readOnly
                      rows={12}
                      value={extractedText}
                      className="w-full p-3.5 text-sm border border-slate-300 rounded-xl bg-slate-50 leading-relaxed"
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
