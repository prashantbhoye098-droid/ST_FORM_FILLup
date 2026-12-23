import React, { useState, useCallback } from 'react';
import {
  FileArchive,
  Upload,
  Download,
  RefreshCw,
  Check,
  AlertCircle,
  KeyRound,
  ArrowRight
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import {
  renderAllPdfPages,
  getPdfPageCount,
  isPdfPasswordError,
  formatBytes
} from '../../utils/pdfWorker';
import { downloadBlob } from '../../utils/imageProcessors';

export const PdfCompressorTool: React.FC = () => {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [originalBytes, setOriginalBytes] = useState<Uint8Array | null>(null);
  const [originalSizeBytes, setOriginalSizeBytes] = useState<number>(0);
  const [pageCount, setPageCount] = useState<number>(0);

  // Password support
  const [pdfPassword, setPdfPassword] = useState<string>('');
  const [needsPassword, setNeedsPassword] = useState<boolean>(false);
  const [passwordError, setPasswordError] = useState<string>('');

  // Target size slider (KB or MB)
  const [unit, setUnit] = useState<'KB' | 'MB'>('KB');
  const [targetKb, setTargetKb] = useState<number>(200);
  const [clarityBias, setClarityBias] = useState<number>(65); // 20..95 quality hint
  const [grayscale, setGrayscale] = useState<boolean>(false);
  const [contrast, setContrast] = useState<number>(105);

  // Output state
  const [compressedBytes, setCompressedBytes] = useState<Uint8Array | null>(null);
  const [compressedSizeBytes, setCompressedSizeBytes] = useState<number>(0);
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [isCompressing, setIsCompressing] = useState<boolean>(false);
  const [progressText, setProgressText] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  const loadPdfMeta = useCallback(async (bytes: Uint8Array, password: string) => {
    setErrorMsg('');
    setPasswordError('');
    try {
      const count = await getPdfPageCount(bytes, password || undefined);
      setPageCount(count);
      setNeedsPassword(false);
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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setSourceFile(file);
    setOriginalSizeBytes(file.size);
    setCompressedBytes(null);
    setCompressedSizeBytes(0);
    setPreviewDataUrl('');
    setPdfPassword('');
    setNeedsPassword(false);

    // Smart initial target slider position (~45% of original size)
    const origKb = Math.max(50, Math.round(file.size / 1024));
    const suggestedKb = Math.min(2000, Math.max(50, Math.round((origKb * 0.45) / 10) * 10));
    if (origKb > 2200) {
      setUnit('MB');
      setTargetKb(Math.min(10000, Math.max(300, Math.round((origKb * 0.45) / 100) * 100)));
    } else {
      setUnit('KB');
      setTargetKb(suggestedKb);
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
      // Preserve exact original page dimensions & orientation (landscape stays landscape!)
      const newPage = newPdf.addPage([p.widthPt, p.heightPt]);
      newPage.drawImage(jpgImage, {
        x: 0,
        y: 0,
        width: p.widthPt,
        height: p.heightPt
      });
    }

    const outBytes = await newPdf.save();
    return {
      pdfBytes: outBytes,
      firstPagePreview: pages[0]?.dataUrl || ''
    };
  };

  const handleCompress = async () => {
    if (!originalBytes) return;
    setIsCompressing(true);
    setErrorMsg('');
    setProgressText('टार्गेट साईजसाठी तपासत आहे...');

    try {
      const targetBytes = Math.max(20, targetKb) * 1024;
      const perPageBudgetKb = Math.max(15, targetKb / Math.max(1, pageCount));

      // Candidate (scale, quality) schedule ordered from higher clarity to tighter compression
      const maxQ = Math.min(0.92, Math.max(0.45, clarityBias / 100));
      const candidates: Array<{ scale: number; quality: number }> = [
        { scale: perPageBudgetKb > 350 ? 2.0 : 1.55, quality: maxQ },
        { scale: perPageBudgetKb > 220 ? 1.55 : 1.3, quality: Math.max(0.35, maxQ * 0.78) },
        { scale: 1.25, quality: 0.48 },
        { scale: 1.05, quality: 0.38 },
        { scale: 0.9, quality: 0.3 },
        { scale: 0.75, quality: 0.24 }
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
          break;
        }
        // If already reasonably close (within +8%) on final passes, stop early
        if (i >= 2 && result.pdfBytes.length <= targetBytes * 1.05) {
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

  // Slider bounds based on active unit
  const sliderMin = unit === 'KB' ? 30 : 0.1;
  const sliderMax = unit === 'KB' ? 2000 : 15;
  const sliderStep = unit === 'KB' ? 10 : 0.1;
  const sliderValue =
    unit === 'KB'
      ? Math.min(2000, Math.max(30, targetKb))
      : Math.min(15, Math.max(0.1, Number((targetKb / 1024).toFixed(1))));

  const handleSliderChange = (val: number) => {
    if (unit === 'KB') {
      setTargetKb(Math.round(val));
    } else {
      setTargetKb(Math.round(val * 1024));
    }
  };

  const switchUnit = (nextUnit: 'KB' | 'MB') => {
    setUnit(nextUnit);
    if (nextUnit === 'MB' && targetKb < 100) {
      setTargetKb(512);
    } else if (nextUnit === 'KB' && targetKb > 2000) {
      setTargetKb(1000);
    }
  };

  const savedPercent =
    originalSizeBytes > 0 && compressedSizeBytes > 0
      ? Math.round(((originalSizeBytes - compressedSizeBytes) / originalSizeBytes) * 100)
      : 0;

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            PDF कॉम्प्रेसर (KB / MB स्लाईडर)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            स्लाईडर बारने हवी ती अचूक साईज (30 KB ते 15 MB) सेट करा · मूळ पेज आकार कायम राहतो
          </p>
        </div>

        {compressedBytes && (
          <button
            type="button"
            onClick={handleDownload}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            डाउनलोड ({formatBytes(compressedSizeBytes)})
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="mx-5 mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls */}
        <div className="lg:col-span-5 space-y-5">
          {/* Upload */}
          <label className="flex flex-col items-center justify-center p-5 border border-dashed border-slate-300 hover:border-slate-500 rounded-xl cursor-pointer bg-slate-50 transition-colors text-center">
            <Upload className="w-6 h-6 text-slate-700 mb-1.5" />
            <span className="text-xs font-semibold text-slate-900 truncate max-w-full">
              {sourceFile ? sourceFile.name : 'PDF फाईल निवडा'}
            </span>
            {originalSizeBytes > 0 ? (
              <span className="text-[11px] text-slate-600 font-mono tabular-nums mt-1">
                मूळ साईज: {formatBytes(originalSizeBytes)} · {pageCount} पाने
              </span>
            ) : (
              <span className="text-[11px] text-slate-500 mt-0.5">
                महाडीबीटी, महाऑनलाईन, नोकरी व दाखले PDF
              </span>
            )}
            <input
              type="file"
              accept="application/pdf"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>

          {/* Inline Password Box */}
          {needsPassword && (
            <form
              onSubmit={handleUnlock}
              className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 space-y-2.5"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
                <KeyRound className="w-4 h-4" />
                {passwordError}
              </div>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={pdfPassword}
                  onChange={(e) => setPdfPassword(e.target.value)}
                  placeholder="PDF पासवर्ड टाका..."
                  className="flex-1 px-3 py-1.5 text-xs bg-white border border-amber-300 rounded-md"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-amber-600 text-white text-xs font-semibold rounded-md cursor-pointer"
                >
                  अनलॉक
                </button>
              </div>
            </form>
          )}

          {/* Target Size Slider Control */}
          <div className="space-y-4 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900">
                टार्गेट फाईल साईज निवडा
              </span>

              {/* KB / MB Toggle */}
              <div className="inline-flex p-0.5 bg-slate-100 rounded-md">
                {(['KB', 'MB'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => switchUnit(u)}
                    className={`px-3 py-1 text-[11px] font-bold rounded transition-colors cursor-pointer ${
                      unit === u ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>

            {/* Large Readout + Direct Number Input */}
            <div className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
              <div>
                <div className="text-[11px] text-slate-500">हवी असलेली कमाल साईज</div>
                <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums leading-tight">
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
                className="w-24 px-2.5 py-1.5 text-sm font-mono font-bold text-right bg-white border border-slate-300 rounded-lg tabular-nums"
              />
            </div>

            {/* Main Smooth Slider Bar */}
            <div className="space-y-1">
              <input
                type="range"
                min={sliderMin}
                max={sliderMax}
                step={sliderStep}
                value={sliderValue}
                onChange={(e) => handleSliderChange(Number(e.target.value))}
                className="w-full h-2 accent-emerald-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500 tabular-nums">
                <span>{unit === 'KB' ? '30 KB' : '0.1 MB'}</span>
                <span>{unit === 'KB' ? '500 KB' : '3 MB'}</span>
                <span>{unit === 'KB' ? '1000 KB' : '7.5 MB'}</span>
                <span>{unit === 'KB' ? '2000 KB' : '15 MB'}</span>
              </div>
            </div>

            {/* Quick Govt Portal Presets */}
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { label: '50 KB', kb: 50, u: 'KB' as const },
                { label: '100 KB', kb: 100, u: 'KB' as const },
                { label: '200 KB', kb: 200, u: 'KB' as const },
                { label: '300 KB', kb: 300, u: 'KB' as const },
                { label: '500 KB', kb: 500, u: 'KB' as const },
                { label: '1 MB', kb: 1024, u: 'MB' as const },
                { label: '2 MB', kb: 2048, u: 'MB' as const },
                { label: '5 MB', kb: 5120, u: 'MB' as const }
              ].map((p) => {
                const active = Math.abs(targetKb - p.kb) < 10;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setUnit(p.u);
                      setTargetKb(p.kb);
                    }}
                    className={`py-1.5 text-[11px] font-semibold font-mono rounded-md border tabular-nums transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clarity & Scan Mode */}
          <div className="space-y-3 pt-4 border-t border-slate-200 text-xs">
            <label className="space-y-1 block">
              <div className="flex justify-between font-medium text-slate-700">
                <span>स्पष्टता / क्वालिटी</span>
                <span className="font-mono tabular-nums">{clarityBias}%</span>
              </div>
              <input
                type="range"
                min={25}
                max={95}
                value={clarityBias}
                onChange={(e) => setClarityBias(Number(e.target.value))}
                className="w-full accent-slate-900"
              />
            </label>

            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 cursor-pointer text-slate-800 font-medium">
                <input
                  type="checkbox"
                  checked={grayscale}
                  onChange={(e) => setGrayscale(e.target.checked)}
                  className="rounded accent-slate-900"
                />
                ब्लॅक अँड व्हाइट (जास्त बचत व स्पष्ट अक्षरे)
              </label>
            </div>

            {grayscale && (
              <label className="space-y-1 block">
                <div className="flex justify-between text-slate-600">
                  <span>मजकूर गडदपणा (Contrast)</span>
                  <span className="font-mono tabular-nums">{contrast}%</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={180}
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  className="w-full accent-slate-900"
                />
              </label>
            )}
          </div>

          <button
            type="button"
            disabled={!originalBytes || needsPassword || isCompressing}
            onClick={handleCompress}
            className="w-full py-3 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {isCompressing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                {progressText || 'कॉम्प्रेस होत आहे...'}
              </>
            ) : (
              `PDF कॉम्प्रेस करा (${unit === 'KB' ? `${sliderValue} KB` : `${sliderValue.toFixed(1)} MB`} पर्यंत)`
            )}
          </button>
        </div>

        {/* Right: Results & Live Page-1 Preview */}
        <div className="lg:col-span-7 bg-slate-50 rounded-xl border border-slate-200 p-5 flex flex-col justify-center min-h-[460px]">
          {compressedBytes ? (
            <div className="space-y-5">
              {/* Comparison Strip */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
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
                    <div className="text-xl font-bold font-mono text-emerald-700 tabular-nums">
                      {formatBytes(compressedSizeBytes)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                  <Check className="w-4 h-4" />
                  <span className="tabular-nums">
                    {savedPercent > 0 ? `${savedPercent}% साईज कमी झाली` : 'प्रोसेस पूर्ण'}
                  </span>
                </div>
              </div>

              {/* Progress ratio bar */}
              <div className="space-y-1">
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 transition-all"
                    style={{
                      width: `${Math.min(100, Math.max(4, Math.round((compressedSizeBytes / Math.max(1, originalSizeBytes)) * 100)))}%`
                    }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-slate-500 tabular-nums">
                  <span>टार्गेट: {formatBytes(targetKb * 1024)}</span>
                  <span>
                    {compressedSizeBytes <= targetKb * 1024
                      ? 'टार्गेट साईजच्या आत आहे'
                      : 'कमाल शक्य कॉम्प्रेशन लागू केले'}
                  </span>
                </div>
              </div>

              {/* Page 1 Preview to verify readability */}
              {previewDataUrl && (
                <div className="flex flex-col items-center">
                  <div className="text-[11px] text-slate-500 mb-2">
                    पान 1 प्रिव्ह्यू (डाउनलोडपूर्वी अक्षरे तपासा)
                  </div>
                  <img
                    src={previewDataUrl}
                    alt="Compressed page 1 preview"
                    className="max-h-[340px] object-contain bg-white border border-slate-300 shadow-sm"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={handleDownload}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                कॉम्प्रेस PDF डाउनलोड करा ({formatBytes(compressedSizeBytes)})
              </button>
            </div>
          ) : (
            <div className="text-center text-slate-500 py-14">
              <FileArchive className="w-10 h-10 mx-auto mb-3 text-slate-400" />
              <p className="text-sm font-semibold text-slate-700">
                डावीकडून PDF निवडा आणि स्लाईडर सेट करा
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                तुमची फाईल तुमच्याच ब्राउझरमध्ये कॉम्प्रेस होते — सर्व्हरवर अपलोड होत नाही त्यामुळे 100% सुरक्षित राहते.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
