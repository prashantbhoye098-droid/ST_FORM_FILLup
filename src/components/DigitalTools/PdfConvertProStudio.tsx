import React, { useState } from 'react';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';
import { createWorker } from 'tesseract.js';
import {
  Upload,
  Download,
  RefreshCw,
  AlertCircle,
  Copy,
  Check,
  Printer,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  FileSpreadsheet,
  BookOpen,
  ScanText,
  Presentation,
  FileText
} from 'lucide-react';
import { cloneBytes, renderAllPdfPages } from '../../utils/pdfWorker';
import { downloadBlob } from '../../utils/imageProcessors';

export type PdfConvertProMode =
  | 'word-to-pdf'
  | 'excel-to-pdf'
  | 'pdf-to-excel'
  | 'pdf-ocr'
  | 'ppt-to-pdf'
  | 'ppt-viewer'
  | 'epub-to-pdf'
  | 'pdf-to-epub';

const INFO: Record<PdfConvertProMode, { title: string; sub: string; accept: string }> = {
  'word-to-pdf': { title: 'Word (.docx) to PDF', sub: 'Word फाईल १००% तुमच्या ब्राउझरमध्ये स्वच्छ PDF मध्ये बदला (मराठी सपोर्टसह)', accept: '.docx,.txt,.html' },
  'excel-to-pdf': { title: 'Excel (.xlsx / .csv) to PDF', sub: 'सर्व कॉलम एका पानावर नीट बसवून स्वच्छ PDF प्रिंट घ्या', accept: '.xlsx,.xls,.csv' },
  'pdf-to-excel': { title: 'PDF to Excel (.xlsx / .csv)', sub: 'PDF मधील तक्ते (Tables) ओळखून Excel फाईल तयार करा', accept: 'application/pdf,.pdf' },
  'pdf-ocr': { title: 'OCR PDF (मराठी / हिंदी / इंग्रजी)', sub: 'स्कॅन केलेल्या PDF किंवा फोटोतील अक्षरे वाचा, कॉपी करा व PDF/TXT डाउनलोड करा', accept: 'application/pdf,image/*' },
  'ppt-to-pdf': { title: 'PowerPoint (.pptx) to PDF', sub: 'PPT स्लाईड्स १००% तुमच्याच डिव्हाइसवर वाचा व PDF प्रिंट घ्या', accept: '.pptx' },
  'ppt-viewer': { title: 'PPT Viewer (स्लाईड शो पहा)', sub: 'PowerPoint सॉफ्टवेअरशिवाय थेट ब्राउझरमध्ये .pptx स्लाईड्स सादर करा', accept: '.pptx' },
  'epub-to-pdf': { title: 'EPUB to PDF Converter', sub: 'ई-बुक (.epub) ला प्रिंटयोग्य स्वच्छ PDF मध्ये रूपांतरित करा', accept: '.epub' },
  'pdf-to-epub': { title: 'PDF to EPUB Ebook Converter', sub: 'PDF मधील मजकुरापासून ई-रीडरसाठी वैध .epub ई-बुक बनवा', accept: 'application/pdf,.pdf' }
};

export const PdfConvertProStudio: React.FC<{ mode: PdfConvertProMode }> = ({ mode }) => {
  const info = INFO[mode];
  const [fileName, setFileName] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);
  const [progressText, setProgressText] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  // HTML preview (Word / Excel / EPUB)
  const [htmlContent, setHtmlContent] = useState<string>('');
  const [textResult, setTextResult] = useState<string>('');

  // Excel sheets
  const [excelRows, setExcelRows] = useState<string[][]>([]);

  // OCR settings
  const [ocrLang, setOcrLang] = useState<string>('eng+mar+hin');

  // PPT Slides
  const [pptSlides, setPptSlides] = useState<Array<{ num: number; title: string; bullets: string[] }>>([]);
  const [activeSlideIdx, setActiveSlideIdx] = useState<number>(0);

  // Epub font size
  const [fontSizePx, setFontSizePx] = useState<number>(15);

  const handleFile = async (file: File) => {
    setErrorMsg('');
    setStatusMsg('');
    setHtmlContent('');
    setTextResult('');
    setExcelRows([]);
    setPptSlides([]);
    setFileName(file.name);
    setBusy(true);

    try {
      const buf = await file.arrayBuffer();

      if (mode === 'word-to-pdf') {
        if (file.name.toLowerCase().endsWith('.docx')) {
          setProgressText('Word डॉक्युमेंट वाचली जात आहे...');
          const res = await mammoth.convertToHtml({ arrayBuffer: buf });
          setHtmlContent(res.value);
          setStatusMsg('Word फाईल तयार! खाली प्रिव्ह्यू पाहून "PDF प्रिंट / सेव्ह" दाबा.');
        } else {
          const txt = new TextDecoder('utf-8').decode(buf);
          setHtmlContent(`<pre style="white-space:pre-wrap;font-family:inherit;">${txt.replace(/</g, '&lt;')}</pre>`);
        }
      } else if (mode === 'excel-to-pdf') {
        setProgressText('Excel शीट्स वाचल्या जात आहेत...');
        const wb = XLSX.read(buf, { type: 'array' });
        let combined = '';
        wb.SheetNames.forEach((name) => {
          const ws = wb.Sheets[name];
          const rows = XLSX.utils.sheet_to_json<string[]>(ws, { header: 1 });
          combined += `<h3 style="margin:14px 0 6px;font-weight:800;font-size:14px;">शीट: ${name}</h3>`;
          combined += `<table style="width:100%;border-collapse:collapse;font-size:11px;">`;
          rows.forEach((r, rIdx) => {
            combined += `<tr style="background:${rIdx === 0 ? '#f1f5f9' : '#fff'};">`;
            (r || []).forEach((cell) => {
              combined += `<td style="border:1px solid #cbd5e1;padding:4px 6px;">${String(cell ?? '').replace(/</g, '&lt;')}</td>`;
            });
            combined += `</tr>`;
          });
          combined += `</table>`;
        });
        setHtmlContent(combined);
        setStatusMsg(`${wb.SheetNames.length} शीट्स लोड झाल्या! PDF सेव्ह करण्यासाठी प्रिंट दाबा.`);
      } else if (mode === 'pdf-to-excel') {
        setProgressText('PDF मधील तक्ता ओळखत आहे...');
        const task = pdfjsLib.getDocument({ data: cloneBytes(buf) });
        const pdf = await task.promise;
        const allRows: string[][] = [];
        for (let i = 1; i <= pdf.numPages; i++) {
          const pg = await pdf.getPage(i);
          const content = await pg.getTextContent();
          const linesMap = new Map<number, Array<{ x: number; str: string }>>();
          content.items.forEach((it) => {
            if (!('str' in it) || !it.str.trim()) return;
            const yKey = Math.round(it.transform[5] / 5) * 5;
            const x = it.transform[4];
            const arr = linesMap.get(yKey) || [];
            arr.push({ x, str: it.str.trim() });
            linesMap.set(yKey, arr);
          });
          const sortedKeys = Array.from(linesMap.keys()).sort((a, b) => b - a);
          sortedKeys.forEach((k) => {
            const cells = (linesMap.get(k) || []).sort((a, b) => a.x - b.x).map((c) => c.str);
            if (cells.length) allRows.push(cells);
          });
        }
        await pdf.destroy();
        setExcelRows(allRows);
        setStatusMsg(`${allRows.length} ओळी सापडल्या! खालील बटणाने .XLSX डाउनलोड करा.`);
      } else if (mode === 'pdf-ocr') {
        setProgressText('OCR इंजिन सुरू होत आहे (पहिल्या वेळी काही सेकंद लागतात)...');
        const worker = await createWorker(ocrLang);
        let collected = '';
        if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
          const pages = await renderAllPdfPages(buf, 1.8, 'image/png', 1.0);
          for (let i = 0; i < pages.length; i++) {
            setProgressText(`OCR वाचत आहे: पान ${i + 1} / ${pages.length}...`);
            const { data } = await worker.recognize(pages[i].dataUrl);
            collected += `\n--- पान ${i + 1} ---\n${data.text}\n`;
          }
        } else {
          const url = URL.createObjectURL(file);
          const { data } = await worker.recognize(url);
          URL.revokeObjectURL(url);
          collected = data.text;
        }
        await worker.terminate();
        setTextResult(collected.trim());
        setStatusMsg('OCR यशस्वीरित्या पूर्ण झाले!');
      } else if (mode === 'ppt-to-pdf' || mode === 'ppt-viewer') {
        setProgressText('PowerPoint स्लाईड्स वाचल्या जात आहेत...');
        const zip = await JSZip.loadAsync(buf);
        const slideFiles = Object.keys(zip.files)
          .filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k))
          .sort((a, b) => Number(a.match(/\d+/)?.[0] || 0) - Number(b.match(/\d+/)?.[0] || 0));
        const parsed: Array<{ num: number; title: string; bullets: string[] }> = [];
        for (let i = 0; i < slideFiles.length; i++) {
          const xml = await zip.files[slideFiles[i]].async('string');
          const matches = Array.from(xml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g)).map((m) =>
            m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim()
          ).filter(Boolean);
          parsed.push({
            num: i + 1,
            title: matches[0] || `स्लाईड ${i + 1}`,
            bullets: matches.slice(1)
          });
        }
        setPptSlides(parsed);
        setActiveSlideIdx(0);
        setStatusMsg(`${parsed.length} स्लाईड्स लोड झाल्या!`);
      } else if (mode === 'epub-to-pdf') {
        setProgressText('EPUB प्रकरणे वाचली जात आहेत...');
        const zip = await JSZip.loadAsync(buf);
        const htmlKeys = Object.keys(zip.files).filter((k) => /\.(xhtml|html|htm)$/i.test(k)).sort();
        let combined = '';
        for (const k of htmlKeys) {
          const raw = await zip.files[k].async('string');
          const bodyMatch = raw.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
          combined += `<div style="margin-bottom:24px;page-break-after:auto;">${bodyMatch ? bodyMatch[1] : raw}</div>`;
        }
        setHtmlContent(combined || '<p>EPUB मध्ये मजकूर आढळला नाही.</p>');
        setStatusMsg(`${htmlKeys.length} प्रकरणे लोड झाली! PDF सेव्ह करण्यासाठी प्रिंट दाबा.`);
      } else if (mode === 'pdf-to-epub') {
        setProgressText('PDF मजकुरातून EPUB ई-बुक बनत आहे...');
        const task = pdfjsLib.getDocument({ data: cloneBytes(buf) });
        const pdf = await task.promise;
        const zip = new JSZip();
        const title = file.name.replace(/\.pdf$/i, '');
        zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
        zip.folder('META-INF')?.file(
          'container.xml',
          `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`
        );
        const oebps = zip.folder('OEBPS');
        let allText = '';
        const manifestItems: string[] = [];
        const spineItems: string[] = [];
        for (let i = 1; i <= pdf.numPages; i++) {
          const pg = await pdf.getPage(i);
          const content = await pg.getTextContent();
          const txt = content.items.map((it) => ('str' in it ? it.str : '')).join(' ').replace(/\s+/g, ' ').trim();
          allText += `\n\n--- पान ${i} ---\n${txt}`;
          const esc = txt.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
          oebps?.file(
            `page_${i}.xhtml`,
            `<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>Page ${i}</title></head><body><h2>पान ${i}</h2><p>${esc}</p></body></html>`
          );
          manifestItems.push(`<item id="p${i}" href="page_${i}.xhtml" media-type="application/xhtml+xml"/>`);
          spineItems.push(`<itemref idref="p${i}"/>`);
        }
        await pdf.destroy();
        oebps?.file(
          'content.opf',
          `<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="2.0" unique-identifier="uid"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${title}</dc:title><dc:language>mr</dc:language></metadata><manifest>${manifestItems.join('')}</manifest><spine>${spineItems.join('')}</spine></package>`
        );
        const epubBlob = await zip.generateAsync({ type: 'blob', mimeType: 'application/epub+zip' });
        downloadBlob(epubBlob, `${title}.epub`);
        setTextResult(allText.trim());
        setStatusMsg(`.EPUB ई-बुक यशस्वीरित्या डाउनलोड झाली!`);
      }
    } catch {
      setErrorMsg('फाईल रूपांतरित करताना त्रुटी आली. कृपया वैध व पासवर्ड नसलेली फाईल निवडा.');
    } finally {
      setBusy(false);
      setProgressText('');
    }
  };

  const handleDownloadXlsx = () => {
    if (!excelRows.length) return;
    const ws = XLSX.utils.aoa_to_sheet(excelRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    downloadBlob(
      new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `${fileName.replace(/\.pdf$/i, '') || 'table'}.xlsx`
    );
  };

  const handleDownloadCsv = () => {
    if (!excelRows.length) return;
    const csv = '\uFEFF' + excelRows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${fileName.replace(/\.pdf$/i, '') || 'table'}.csv`);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
      <div className="no-print px-5 py-4 bg-gradient-to-r from-violet-950 via-indigo-900 to-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300 mb-0.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>PRO+ CONVERTER · १००% ब्राउझरमध्ये · फाईल कुठेही अपलोड होत नाही</span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold">{info.title}</h2>
          <p className="text-xs text-indigo-100/90 mt-0.5">{info.sub}</p>
        </div>

        {(htmlContent || pptSlides.length > 0) && (
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold rounded-xl flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Printer className="w-4 h-4" />
            PDF प्रिंट / सेव्ह करा
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="no-print mx-5 mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" /><span>{errorMsg}</span>
        </div>
      )}
      {statusMsg && !errorMsg && (
        <div className="no-print mx-5 mt-4 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          {statusMsg}
        </div>
      )}

      <div className="p-5 space-y-5">
        <div className="no-print flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 px-5 py-3 border-2 border-dashed border-violet-400 hover:border-violet-600 rounded-xl bg-violet-50/60 dark:bg-violet-950/20 text-xs font-extrabold text-violet-900 dark:text-violet-200 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{fileName || `फाईल निवडा (${info.accept})`}</span>
            <input
              type="file"
              accept={info.accept}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
                e.target.value = '';
              }}
              className="hidden"
            />
          </label>

          {mode === 'pdf-ocr' && (
            <select value={ocrLang} onChange={(e) => setOcrLang(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold">
              <option value="eng+mar+hin">इंग्रजी + मराठी + हिंदी</option>
              <option value="mar">फक्त मराठी</option>
              <option value="hin">फक्त हिंदी</option>
              <option value="eng">फक्त इंग्रजी</option>
            </select>
          )}

          {(mode === 'epub-to-pdf' || mode === 'word-to-pdf') && htmlContent && (
            <label className="inline-flex items-center gap-2 text-xs font-bold">
              अक्षर आकार: {fontSizePx}px
              <input type="range" min={11} max={24} value={fontSizePx} onChange={(e) => setFontSizePx(Number(e.target.value))} className="w-24 accent-violet-600" />
            </label>
          )}

          {mode === 'pdf-to-excel' && excelRows.length > 0 && (
            <div className="flex gap-2">
              <button type="button" onClick={handleDownloadXlsx} className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer">
                <FileSpreadsheet className="w-4 h-4" /> Excel (.XLSX) डाउनलोड
              </button>
              <button type="button" onClick={handleDownloadCsv} className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                <Download className="w-4 h-4" /> CSV
              </button>
            </div>
          )}
        </div>

        {busy && (
          <div className="py-10 text-center text-xs font-bold text-violet-700 flex items-center justify-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin" />
            <span>{progressText || 'प्रक्रिया सुरू आहे...'}</span>
          </div>
        )}

        {/* HTML Preview (Word / Excel / EPUB) */}
        {htmlContent && (
          <div
            className="bg-white text-slate-900 border border-slate-300 shadow-lg print:shadow-none print:border-0 rounded-xl p-6 overflow-x-auto"
            style={{ fontSize: `${fontSizePx}px`, lineHeight: 1.65, fontFamily: `'Noto Sans Devanagari', sans-serif` }}
            dangerouslySetInnerHTML={{ __html: htmlContent }}
          />
        )}

        {/* Excel Table Preview */}
        {mode === 'pdf-to-excel' && excelRows.length > 0 && (
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl max-h-[420px]">
            <table className="w-full text-xs text-left">
              <tbody>
                {excelRows.slice(0, 60).map((row, ri) => (
                  <tr key={ri} className={ri === 0 ? 'bg-emerald-50 font-bold' : 'border-t border-slate-100 dark:border-slate-800'}>
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-3 py-1.5 border-r border-slate-100 dark:border-slate-800 whitespace-nowrap">{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* OCR / PDF-to-EPUB text result */}
        {textResult && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">बाहेर काढलेला मजकूर:</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => { navigator.clipboard?.writeText(textResult).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 2000); }} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer">
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />} {copied ? 'कॉपी!' : 'कॉपी करा'}
                </button>
                <button type="button" onClick={() => downloadBlob(new Blob([textResult], { type: 'text/plain;charset=utf-8' }), `${fileName || 'ocr'}.txt`)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">
                  <Download className="w-3.5 h-3.5" /> .TXT डाउनलोड
                </button>
              </div>
            </div>
            <textarea rows={12} value={textResult} onChange={(e) => setTextResult(e.target.value)} className="w-full p-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs leading-relaxed" />
          </div>
        )}

        {/* PPT Viewer / Printable Slides */}
        {pptSlides.length > 0 && (
          <div className="space-y-4">
            <div className="no-print bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-2xl p-8 min-h-[300px] flex flex-col justify-center shadow-xl">
              <div className="text-xs font-bold text-amber-300 mb-2">स्लाईड {pptSlides[activeSlideIdx].num} / {pptSlides.length}</div>
              <h3 className="text-2xl font-extrabold mb-4">{pptSlides[activeSlideIdx].title}</h3>
              <ul className="space-y-2 text-sm text-indigo-100 list-disc pl-5">
                {pptSlides[activeSlideIdx].bullets.map((b, i) => <li key={i}>{b}</li>)}
              </ul>
            </div>
            <div className="no-print flex items-center justify-center gap-3">
              <button type="button" disabled={activeSlideIdx === 0} onClick={() => setActiveSlideIdx((i) => i - 1)} className="px-3.5 py-2 rounded-xl border text-xs font-bold disabled:opacity-40 cursor-pointer flex items-center gap-1">
                <ChevronLeft className="w-4 h-4" /> मागील स्लाईड
              </button>
              <span className="text-xs font-bold">{activeSlideIdx + 1} / {pptSlides.length}</span>
              <button type="button" disabled={activeSlideIdx >= pptSlides.length - 1} onClick={() => setActiveSlideIdx((i) => i + 1)} className="px-3.5 py-2 rounded-xl border text-xs font-bold disabled:opacity-40 cursor-pointer flex items-center gap-1">
                पुढील स्लाईड <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            {/* Print-only all slides */}
            <div className="hidden print:block space-y-6">
              {pptSlides.map((s) => (
                <div key={s.num} className="border-2 border-slate-800 p-8 rounded-xl page-break-after-always">
                  <div className="text-xs text-slate-500 mb-2">Slide {s.num}</div>
                  <h2 className="text-xl font-extrabold mb-3">{s.title}</h2>
                  <ul className="list-disc pl-5 space-y-1 text-sm">{s.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {!busy && !htmlContent && !textResult && !excelRows.length && !pptSlides.length && (
          <div className="text-center py-12 text-slate-500 space-y-2">
            {mode === 'excel-to-pdf' || mode === 'pdf-to-excel' ? <FileSpreadsheet className="w-10 h-10 mx-auto text-slate-400" /> :
             mode === 'pdf-ocr' ? <ScanText className="w-10 h-10 mx-auto text-slate-400" /> :
             mode === 'ppt-to-pdf' || mode === 'ppt-viewer' ? <Presentation className="w-10 h-10 mx-auto text-slate-400" /> :
             mode === 'epub-to-pdf' || mode === 'pdf-to-epub' ? <BookOpen className="w-10 h-10 mx-auto text-slate-400" /> :
             <FileText className="w-10 h-10 mx-auto text-slate-400" />}
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">सुरू करण्यासाठी वरून फाईल निवडा</p>
          </div>
        )}
      </div>
    </div>
  );
};
