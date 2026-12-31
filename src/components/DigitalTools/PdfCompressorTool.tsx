import React, { useState, useCallback, useEffect } from 'react';
import {
  FileArchive,
  Download,
  RefreshCw,
  Check,
  AlertCircle,
  KeyRound,
  ArrowRight,
  Sparkles,
  FileText,
  Sliders
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import {
  renderAllPdfPages,
  getPdfPageCount,
  isPdfPasswordError,
  formatBytes,
  cloneBytes
} from '../../utils/pdfWorker';
import { downloadBlob } from '../../utils/imageProcessors';
import { SmartUploadZone } from './SmartUploadZone';

export interface PdfCompressorToolProps {
  initialTargetKb?: number;
  initialMode?: 'target-kb' | 'keeps-text';
}

const KB_PRESETS = [20, 25, 30, 40, 50, 100, 150, 200, 250, 300, 400, 500];
const MB_PRESETS = [1, 2, 3, 4, 5, 10];

export const PdfCompressorTool: React.FC<PdfCompressorToolProps> = ({
  initialTargetKb,
  initialMode = 'target-kb'
}) => {
  const [compressMode, setCompressMode] = useState<'target-kb' | 'keeps-text'>(initialMode);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [originalBytes, setOriginalBytes] = useState<Uint8Array | null>(null);
  const [originalSizeBytes, setOriginalSizeBytes] = useState<number>(0);
  const [pageCount, setPageCount] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Password support
  const [pdfPassword, setPdfPassword] = useState<string>('');
  const [needsPassword, setNeedsPassword] = useState<boolean>(false);
  const [passwordError, setPasswordError] = useState<string>('');

  // Target size slider (KB or MB)
  const [unit, setUnit] = useState<'KB' | 'MB'>(initialTargetKb && initialTargetKb >= 1024 ? 'MB' : 'KB');
  const [targetKb, setTargetKb] = useState<number>(initialTargetKb || 200);
  const [clarityBias, setClarityBias] = useState<number>(72);
  const [grayscale, setGrayscale] = useState<boolean>(false);
  const [contrast, setContrast] = useState<number>(112);

  // Output state
  const [compressedBytes, setCompressedBytes] = useState<Uint8Array | null>(null);
  const [compressedSizeBytes, setCompressedSizeBytes] = useState<number>(0);
  const [origPreviewUrl, setOrigPreviewUrl] = useState<string>('');
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [isCompressing, setIsCompressing] = useState<boolean>(false);
  const [progressText, setProgressText] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [statusNote, setStatusNote] = useState<string>('');

  useEffect(() => {
    if (initialTargetKb && initialTargetKb > 0) {
      setTargetKb(initialTargetKb);
      setUnit(initialTargetKb >= 1024 ? 'MB' : 'KB');
    }
  }, [initialTargetKb]);

  useEffect(() => {
    setCompressMode(initialMode);
  }, [initialMode]);

  const loadPdfMeta = useCallback(async (bytes: Uint8Array, password: string) => {
    setErrorMsg('');
    setPasswordError('');
    try {
      const count = await getPdfPageCount(bytes, password || undefined);
      setPageCount(count);
      setNeedsPassword(false);
      // Render fast page-1 original preview
      const first = await renderAllPdfPages(bytes, 0.85, 'image/jpeg', 0.72, undefined, {
        password: password || undefined,
        pageNumbers: [1]
      });
      if (first[0]?.dataUrl) setOrigPreviewUrl(first[0].dataUrl);
    } catch (err) {
      const pwErr = isPdfPasswordError(err);
      if (pwErr) {
        setNeedsPassword(true);
        setPasswordError(
          pwErr === 'incorrect'
            ? 'चुकीचा पासवर्ड! पुन्हा तपासून टाका.'
            : 'ही PDF पासवर्डने लॉक आहे. पासवर्ड टाका.'
        );
      } else {
        setErrorMsg('PDF वाचताना त्रुटी आली. कृपया वैध PDF फाईल निवडा.');
      }
    }
  }, []);

  const ingestFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setErrorMsg('कृपया फक्त .PDF फाईल निवडा.');
      return;
    }
    setSourceFile(file);
    setOriginalSizeBytes(file.size);
    setCompressedBytes(null);
    setCompressedSizeBytes(0);
    setPreviewDataUrl('');
    setOrigPreviewUrl('');
    setPdfPassword('');
    setNeedsPassword(false);
    setStatusNote('');

    if (!initialTargetKb) {
      const origKb = Math.max(20, Math.round(file.size / 1024));
      if (origKb > 2200) {
        setUnit('MB');
        setTargetKb(Math.min(10240, Math.max(512, Math.round((origKb * 0.45) / 100) * 100)));
      } else {
        setUnit('KB');
        setTargetKb(Math.min(2000, Math.max(30, Math.round((origKb * 0.45) / 10) * 10)));
      }
    }

    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      setOriginalBytes(bytes);
      await loadPdfMeta(bytes, '');
    } catch {
      setErrorMsg('फाईल वाचताना त्रुटी आली.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    await ingestFile(file);
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!originalBytes || !pdfPassword.trim()) return;
    await loadPdfMeta(originalBytes, pdfPassword.trim());
  };

  const buildPdfWithParams = async (
    bytes: Uint8Array,
    scale: number,
    quality: number
  ): Promise<{ pdfBytes: Uint8Array; firstPagePreview: string }> => {
    const pages = await renderAllPdfPages(
      bytes,
      scale,
      'image/jpeg',
      quality,
      (curr, tot) => setProgressText(`पान ${curr} / ${tot} ऑप्टिमाईझ होत आहे...`),
      {
        password: pdfPassword.trim() || undefined,
        grayscale,
        contrast
      }
    );

    const newPdf = await PDFDocument.create();
    for (const p of pages) {
      const jpgImage = await newPdf.embedJpg(p.dataUrl);
      const newPage = newPdf.addPage([p.widthPt, p.heightPt]);
      newPage.drawImage(jpgImage, {
        x: 0,
        y: 0,
        width: p.widthPt,
        height: p.heightPt
      });
    }

    const outBytes = await newPdf.save({ useObjectStreams: true });
    return {
      pdfBytes: outBytes,
      firstPagePreview: pages[0]?.dataUrl || ''
    };
  };

  const handleCompress = async () => {
    if (!originalBytes) return;
    setIsCompressing(true);
    setErrorMsg('');
    setStatusNote('');

    try {
      if (compressMode === 'keeps-text') {
        setProgressText('मजकूर सुरक्षित ठेवून (Lossless) ऑप्टिमाईझ होत आहे...');
        const srcDoc = await PDFDocument.load(cloneBytes(originalBytes), {
          ignoreEncryption: true
        });
        // Strip heavy metadata safely
        srcDoc.setTitle('');
        srcDoc.setAuthor('');
        srcDoc.setSubject('');
        srcDoc.setKeywords([]);
        srcDoc.setProducer('Mauli Digital PDF Studio');
        srcDoc.setCreator('');
        const outBytes = await srcDoc.save({
          useObjectStreams: true,
          addDefaultPage: false,
          objectsPerTick: 50
        });
        setCompressedBytes(outBytes);
        setCompressedSizeBytes(outBytes.length);
        setPreviewDataUrl(origPreviewUrl);
        setStatusNote(
          'सर्व शब्द व लिंक १००% सिलेक्ट करण्याजोगे (Selectable Text) राहिले आहेत! आणखी लहान साईज हवी असल्यास "अचूक KB/MB टार्गेट" मोड वापरा.'
        );
        return;
      }

      const targetBytes = Math.max(15, targetKb) * 1024;
      const perPageBudgetKb = Math.max(8, targetKb / Math.max(1, pageCount));

      // Ultra-precise multi-pass schedule including ultra-low 20KB-40KB presets
      const maxQ = Math.min(0.92, Math.max(0.38, clarityBias / 100));
      const candidates: Array<{ scale: number; quality: number }> = [
        { scale: perPageBudgetKb > 400 ? 2.1 : perPageBudgetKb > 180 ? 1.65 : 1.35, quality: maxQ },
        { scale: perPageBudgetKb > 220 ? 1.65 : 1.25, quality: Math.max(0.32, maxQ * 0.78) },
        { scale: 1.15, quality: 0.52 },
        { scale: 1.0, quality: 0.42 },
        { scale: 0.88, quality: 0.34 },
        { scale: 0.76, quality: 0.27 },
        { scale: 0.64, quality: 0.22 },
        { scale: 0.52, quality: 0.18 },
        { scale: 0.42, quality: 0.14 }
      ];

      let bestBytes: Uint8Array | null = null;
      let bestPreview = '';

      for (let i = 0; i < candidates.length; i++) {
        const { scale, quality } = candidates[i];
        setProgressText(
          `प्रयत्न ${i + 1}/${candidates.length} (टार्गेट: ${formatBytes(targetBytes)})...`
        );
        const result = await buildPdfWithParams(originalBytes, scale, quality);
        bestBytes = result.pdfBytes;
        bestPreview = result.firstPagePreview;

        if (result.pdfBytes.length <= targetBytes) {
          setStatusNote(`अचूक टार्गेट साईज गाठली: ${formatBytes(result.pdfBytes.length)} ≤ ${formatBytes(targetBytes)}`);
          break;
        }
        if (i >= 3 && result.pdfBytes.length <= targetBytes * 1.04) {
          break;
        }
      }

      if (bestBytes) {
        setCompressedBytes(bestBytes);
        setCompressedSizeBytes(bestBytes.length);
        setPreviewDataUrl(bestPreview);
      }
    } catch (err) {
      const pwErr = isPdfPasswordError(err);
      if (pwErr) {
        setNeedsPassword(true);
        setPasswordError('ही PDF पासवर्डने लॉक आहे. पासवर्ड टाका.');
      } else {
        setErrorMsg('कॉम्प्रेस करताना त्रुटी आली. कृपया पुन्हा प्रयत्न करा.');
      }
    } finally {
      setIsCompressing(false);
      setProgressText('');
    }
  };

  const handleDownload = () => {
    if (!compressedBytes) return;
    const sizeLabel =
      compressedSizeBytes >= 1024 * 1024
        ? `${(compressedSizeBytes / (1024 * 1024)).toFixed(2)}mb`
        : `${Math.round(compressedSizeBytes / 1024)}kb`;
    const baseName = (sourceFile?.name || 'document.pdf').replace(/\.pdf$/i, '');
    downloadBlob(
      new Blob([compressedBytes as unknown as BlobPart], { type: 'application/pdf' }),
      `${baseName}_${sizeLabel}.pdf`
    );
  };

  const sliderMin = unit === 'KB' ? 20 : 0.1;
  const sliderMax = unit === 'KB' ? 2000 : 15;
  const sliderStep = unit === 'KB' ? 5 : 0.1;
  const sliderValue =
    unit === 'KB'
      ? Math.min(2000, Math.max(20, targetKb))
      : Math.min(15, Math.max(0.1, Number((targetKb / 1024).toFixed(1))));

  const handleSliderChange = (val: number) => {
    if (unit === 'KB') {
      setTargetKb(Math.round(val));
    } else {
      setTargetKb(Math.round(val * 1024));
    }
  };

  const savedPercent =
    originalSizeBytes > 0 && compressedSizeBytes > 0
      ? Math.round(((originalSizeBytes - compressedSizeBytes) / originalSizeBytes) * 100)
      : 0;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
      {/* Pro+ Header */}
      <div className="px-5 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300 mb-0.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>PRO+ PDF COMPRESSOR · 20 KB ते 10 MB · १००% ब्राउझरमध्ये</span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
            PDF कॉम्प्रेसर — अचूक KB/MB किंवा Text सुरक्षित मोड
          </h2>
        </div>

        {compressedBytes && (
          <button
            type="button"
            onClick={handleDownload}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold rounded-xl flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            <Download className="w-4 h-4" />
            डाउनलोड ({formatBytes(compressedSizeBytes)})
          </button>
        )}
      </div>

      {/* Mode Switch Tabs */}
      <div className="px-5 pt-4 flex flex-wrap gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setCompressMode('target-kb')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
            compressMode === 'target-kb'
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          अचूक KB / MB टार्गेट (20KB – 10MB)
        </button>
        <button
          type="button"
          onClick={() => setCompressMode('keeps-text')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
            compressMode === 'keeps-text'
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          Keeps Text (शब्द सिलेक्टेबल ठेवा)
        </button>
      </div>

      {errorMsg && (
        <div className="mx-5 mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2 font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="studio-editor-grid p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Controls */}
        <div className="studio-control-panel lg:col-span-4 space-y-3">
          {/* Drag & Drop Upload */}

          {/* Inline Password Box */}
          {needsPassword && (
            <form
              onSubmit={handleUnlock}
              className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 space-y-2.5"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                <KeyRound className="w-4 h-4" />
                {passwordError}
              </div>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={pdfPassword}
                  onChange={(e) => setPdfPassword(e.target.value)}
                  placeholder="PDF पासवर्ड टाका..."
                  className="flex-1 px-3 py-1.5 text-xs bg-white border border-amber-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-amber-600 text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  अनलॉक
                </button>
              </div>
            </form>
          )}

          {compressMode === 'target-kb' ? (
            <>
              {/* Target Size Control */}
              <div className="space-y-3.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">टार्गेट फाईल साईज</span>
                  <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                    {(['KB', 'MB'] as const).map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => {
                          setUnit(u);
                          if (u === 'MB' && targetKb < 200) setTargetKb(1024);
                          if (u === 'KB' && targetKb > 2000) setTargetKb(500);
                        }}
                        className={`px-3 py-1 text-[11px] font-bold rounded-md cursor-pointer ${
                          unit === u ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950' : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3">
                  <div>
                    <div className="text-[11px] text-slate-500">हवी असलेली कमाल साईज</div>
                    <div className="text-2xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums">
                      {unit === 'KB' ? `${sliderValue} KB` : `${sliderValue.toFixed(1)} MB`}
                    </div>
                  </div>
                  <input
                    type="number"
                    min={sliderMin}
                    max={sliderMax}
                    step={sliderStep}
                    value={sliderValue}
                    onChange={(e) => handleSliderChange(Number(e.target.value) || sliderMin)}
                    className="w-24 px-2.5 py-1.5 text-sm font-mono font-bold text-right bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg tabular-nums text-slate-900 dark:text-white"
                  />
                </div>

                <input
                  type="range"
                  min={sliderMin}
                  max={sliderMax}
                  step={sliderStep}
                  value={sliderValue}
                  onChange={(e) => handleSliderChange(Number(e.target.value))}
                  className="w-full h-2 accent-emerald-600 cursor-pointer"
                />

                {/* ALL 18 Pi7 Exact KB Presets */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-500">१-क्लिक KB टार्गेट:</div>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
                    {KB_PRESETS.map((kb) => {
                      const active = unit === 'KB' && Math.abs(targetKb - kb) <= 2;
                      return (
                        <button
                          key={kb}
                          type="button"
                          onClick={() => {
                            setUnit('KB');
                            setTargetKb(kb);
                          }}
                          className={`py-1.5 text-[10px] font-bold font-mono rounded-lg border tabular-nums cursor-pointer transition-colors ${
                            active
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                          }`}
                        >
                          {kb}KB
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* ALL MB Presets */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-500">१-क्लिक MB टार्गेट:</div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {MB_PRESETS.map((mb) => {
                      const kb = mb * 1024;
                      const active = unit === 'MB' && Math.abs(targetKb - kb) <= 20;
                      return (
                        <button
                          key={mb}
                          type="button"
                          onClick={() => {
                            setUnit('MB');
                            setTargetKb(kb);
                          }}
                          className={`py-1.5 text-[10px] font-bold font-mono rounded-lg border tabular-nums cursor-pointer transition-colors ${
                            active
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
                          }`}
                        >
                          {mb}MB
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Quality & B&W */}
              <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
                <label className="space-y-1 block">
                  <div className="flex justify-between font-semibold text-slate-700 dark:text-slate-300">
                    <span>स्पष्टता / क्वालिटी प्राधान्य</span>
                    <span className="font-mono tabular-nums">{clarityBias}%</span>
                  </div>
                  <input
                    type="range"
                    min={25}
                    max={95}
                    value={clarityBias}
                    onChange={(e) => setClarityBias(Number(e.target.value))}
                    className="w-full accent-slate-900 dark:accent-emerald-500"
                  />
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-slate-800 dark:text-slate-200 font-semibold">
                  <input
                    type="checkbox"
                    checked={grayscale}
                    onChange={(e) => setGrayscale(e.target.checked)}
                    className="rounded accent-emerald-600"
                  />
                  ब्लॅक अँड व्हाइट (जास्त साईज बचत + स्पष्ट अक्षरे)
                </label>

                {grayscale && (
                  <label className="space-y-1 block">
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>मजकूर गडदपणा (Contrast)</span>
                      <span className="font-mono tabular-nums">{contrast}%</span>
                    </div>
                    <input
                      type="range"
                      min={100}
                      max={190}
                      value={contrast}
                      onChange={(e) => setContrast(Number(e.target.value))}
                      className="w-full accent-emerald-600"
                    />
                  </label>
                )}
              </div>
            </>
          ) : (
            <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 text-xs text-indigo-900 dark:text-indigo-200 space-y-1.5 leading-relaxed">
              <div className="font-extrabold">Lossless Text-Safe ऑप्टिमायझेशन</div>
              <p>
                या मोडमध्ये तुमची PDF इमेजमध्ये रूपांतरित केली जात नाही. त्यामुळे प्रत्येक शब्द, लिंक आणि फॉन्ट १००% सिलेक्ट व सर्च करण्याजोगा राहतो आणि अनावश्यक मेटाडेटा काढून फाईल स्वच्छ केली जाते.
              </p>
            </div>
          )}

          <button
            type="button"
            disabled={!originalBytes || needsPassword || isCompressing}
            onClick={handleCompress}
            className="w-full py-3 bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white text-xs font-extrabold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {isCompressing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                {progressText || 'कॉम्प्रेस होत आहे...'}
              </>
            ) : compressMode === 'keeps-text' ? (
              'Text सुरक्षित ठेवून कॉम्प्रेस करा'
            ) : (
              `PDF कॉम्प्रेस करा (${unit === 'KB' ? `${sliderValue} KB` : `${sliderValue.toFixed(1)} MB`} पर्यंत)`
            )}
          </button>
        </div>

        {/* Right: Results & Side-by-Side Comparison */}
        <div className={`studio-preview-stage lg:col-span-8 rounded-xl flex flex-col justify-center min-h-[300px] lg:min-h-[400px] relative ${sourceFile ? 'bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 p-4' : ''}`}>
          {sourceFile && (
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                {sourceFile.name} · {formatBytes(originalSizeBytes)} · {pageCount} पाने
              </span>
              <SmartUploadZone
                variant="replace"
                accent="emerald"
                title="PDF फाईल निवडा किंवा येथे टाका"
                buttonLabel="PDF बदला"
                fileSummary={`${sourceFile.name} · ${formatBytes(originalSizeBytes)} · ${pageCount} पाने`}
                accept="application/pdf"
                onFiles={(files) => {
                  if (files[0]) void ingestFile(files[0]);
                }}
                onInputChange={handleFileUpload}
              />
            </div>
          )}

          {compressedBytes ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-3">
                  <div>
                    <div className="text-[11px] text-slate-500">पूर्वीची साईज</div>
                    <div className="text-lg font-bold font-mono text-slate-500 line-through tabular-nums">
                      {formatBytes(originalSizeBytes)}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                  <div>
                    <div className="text-[11px] text-slate-500">नवीन साईज</div>
                    <div className="text-2xl font-extrabold font-mono text-emerald-600 tabular-nums">
                      {formatBytes(compressedSizeBytes)}
                    </div>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold tabular-nums">
                  <Check className="w-3.5 h-3.5" />
                  <span>{savedPercent > 0 ? `${savedPercent}% बचत!` : 'ऑप्टिमाईझ पूर्ण'}</span>
                </div>
              </div>

              {statusNote && (
                <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl px-3.5 py-2">
                  {statusNote}
                </div>
              )}

              {/* Before / After Preview */}
              {(origPreviewUrl || previewDataUrl) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {origPreviewUrl && (
                    <div className="text-center space-y-1">
                      <div className="text-[11px] font-bold text-slate-500">मूळ पान १</div>
                      <img
                        src={origPreviewUrl}
                        alt="Original page 1"
                        className="max-h-[290px] mx-auto object-contain bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  )}
                  {previewDataUrl && (
                    <div className="text-center space-y-1">
                      <div className="text-[11px] font-bold text-emerald-700">नवीन पान १ (तपासा)</div>
                      <img
                        src={previewDataUrl}
                        alt="Compressed page 1"
                        className="max-h-[290px] mx-auto object-contain bg-white border-2 border-emerald-400 rounded-lg"
                      />
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={handleDownload}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                कॉम्प्रेस PDF डाउनलोड करा ({formatBytes(compressedSizeBytes)})
              </button>
            </div>
          ) : sourceFile ? (
            <div className="text-center text-slate-500 py-14">
              <FileArchive className="w-11 h-11 mx-auto mb-3 text-slate-400" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                20KB ते 10MB मधील कोणतीही साईज निवडा आणि कॉम्प्रेस करा
              </p>
              <p className="text-xs text-slate-500 mt-1.5 max-w-md mx-auto">
                तुमची फाईल तुमच्याच ब्राउझरमध्ये कॉम्प्रेस होते — सर्व्हरवर अपलोड होत नाही त्यामुळे १००% सुरक्षित व खाजगी राहते.
              </p>
            </div>
          ) : (
            <SmartUploadZone
              variant="stage"
              accent="emerald"
              icon={<FileArchive className="w-7 h-7" />}
              title="PDF फाईल येथे अपलोड करा"
              subtitle="MahaDBT, पोलीस भरती, नोकरी व ई-मेल साठी अचूक KB मध्ये कॉम्प्रेस करा. फाईल तुमच्याच ब्राउझरमध्ये राहते — सर्व्हरवर अपलोड होत नाही."
              formats="PDF"
              buttonLabel="PDF निवडा / अपलोड करा"
              accept="application/pdf"
              onFiles={(files) => {
                if (files[0]) void ingestFile(files[0]);
              }}
              onInputChange={handleFileUpload}
            />
          )}
        </div>
      </div>
    </div>
  );
};
