import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { STFormData } from '../types/form';
import { Page1 } from './FormPreview/Page1';
import { Page2 } from './FormPreview/Page2';
import { Page3 } from './FormPreview/Page3';
import { Page4 } from './FormPreview/Page4';
import { Page5 } from './FormPreview/Page5';
import { Page6 } from './FormPreview/Page6';
import { OBCForm } from './FormPreview/OBCForm';
import { IncomeForm } from './FormPreview/IncomeForm';
import { SelfDeclarationForm } from './FormPreview/SelfDeclarationForm';
import { PanCardForm } from './FormPreview/PanCardForm';
import { KrushiFormPreview } from './FormPreview/KrushiFormPreview';
import { GharkulFormPreview } from './FormPreview/GharkulFormPreview';
import { ShoksandeshPreview } from './FormPreview/ShoksandeshPreview';
import { ResumePreview } from './FormPreview/ResumePreview';
import { KrushiFormData, GharkulFormData, ShoksandeshData, ResumeData } from '../types/extraForms';
import { generatePanPdfWithOverlays } from '../utils/panPdfGenerator';
import {
  exportDomElementsToCompressedPdf,
  fitPdfBytesToSizeRange,
  triggerBlobDownload
} from '../utils/formPdfExporter';
import {
  X,
  Download,
  FileText,
  Loader2,
  CheckCircle2,
  Printer,
  AlertCircle,
  ShieldCheck,
  Layers
} from 'lucide-react';

interface FormPdfDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  formData: STFormData;
  krushiData?: KrushiFormData;
  gharkulData?: GharkulFormData;
  shoksandeshData?: ShoksandeshData;
  resumeData?: ResumeData;
  totalPages: number;
  activePagePreview: number;
  onFallbackPrint: (all: boolean) => void;
}

const getCategoryTitle = (data: STFormData): string => {
  switch (data.activeFormCategory) {
    case 'ST_CASTE':
      return 'अनुसूचित जमाती (ST) जात प्रमाणपत्र';
    case 'OBC_SC_CASTE':
      return 'OBC / SC / VJNT / SBC जात प्रमाणपत्र';
    case 'INCOME_DECLARATION':
      return 'उत्पन्न प्रपत्र-अ (३ वर्षे)';
    case 'SELF_DECLARATIONS_16':
      return `स्वयं घोषणापत्र — ${data.activeSelfDeclarationType || 'रहिवास प्रमाणपत्र'}`;
    case 'KRUSHI_FORMS':
      return 'कृषी विभाग — हमीपत्र व संमतीपत्र';
    case 'GHARKUL_FORMS':
      return 'घरकुल व ग्रामपंचायत योजना संच';
    case 'SHOKSANDESH':
      return 'शोकसंदेश पत्रिका (B&W A4)';
    case 'RESUME':
      return 'रेझ्युमे / बायोडाटा (A4 + फोटो)';
    case 'PAN_CARD_49A':
      return data.panFormType === 'CORRECTION_CR01'
        ? 'पॅन कार्ड दुरुस्ती फॉर्म (CR-01)'
        : 'नवीन पॅन कार्ड फॉर्म (49A)';
    default:
      return 'शासकीय फॉर्म';
  }
};

const getFilePrefix = (data: STFormData): string => {
  switch (data.activeFormCategory) {
    case 'ST_CASTE':
      return 'ST_Caste_Form';
    case 'OBC_SC_CASTE':
      return 'OBC_SC_VJNT_SBC_Form';
    case 'INCOME_DECLARATION':
      return 'Income_Declaration';
    case 'SELF_DECLARATIONS_16':
      return 'Self_Declaration';
    case 'KRUSHI_FORMS':
      return 'Krushi_Form';
    case 'GHARKUL_FORMS':
      return 'Gharkul_Form';
    case 'SHOKSANDESH':
      return 'Shoksandesh_Patrika';
    case 'RESUME':
      return 'Resume_Biodata';
    case 'PAN_CARD_49A':
      return data.panFormType === 'CORRECTION_CR01' ? 'PAN_Correction_CR01' : 'PAN_New_Form49A';
    default:
      return 'MauliServices_Form';
  }
};

export const FormPdfDownloadModal: React.FC<FormPdfDownloadModalProps> = ({
  isOpen,
  onClose,
  formData,
  krushiData,
  gharkulData,
  shoksandeshData,
  resumeData,
  totalPages,
  activePagePreview,
  onFallbackPrint
}) => {
  const isPan = formData.activeFormCategory === 'PAN_CARD_49A';
  const minKb = isPan ? 500 : 100;
  const maxKb = isPan ? 1024 : 400;

  const [fromPage, setFromPage] = useState(1);
  const [toPage, setToPage] = useState(Math.max(1, totalPages));
  const [isExporting, setIsExporting] = useState(false);
  const [progressMsg, setProgressMsg] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastResult, setLastResult] = useState<{ sizeKb: number; pageRange: string } | null>(null);

  const captureRootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      const safeTotal = Math.max(1, totalPages);
      if (activePagePreview >= 1 && activePagePreview <= safeTotal) {
        setFromPage(activePagePreview);
        setToPage(activePagePreview);
      } else {
        setFromPage(1);
        setToPage(safeTotal);
      }
      setErrorMsg('');
      setLastResult(null);
      setProgressMsg('');
      setProgressPct(0);
    }
  }, [isOpen, totalPages, activePagePreview, formData.activeFormCategory]);

  if (!isOpen) return null;

  const safeFrom = Math.max(1, Math.min(fromPage, Math.max(1, totalPages)));
  const safeTo = Math.max(safeFrom, Math.min(toPage, Math.max(1, totalPages)));
  const selectedPages: number[] = [];
  for (let p = safeFrom; p <= safeTo; p++) {
    selectedPages.push(p);
  }

  // Clean unwatermarked copy for paid export capture
  const cleanExportData: STFormData = {
    ...formData,
    isWatermarkRemoved: true,
    watermarkEnabled: false
  };

  const pageLabel =
    selectedPages.length === 1
      ? `पृष्ठ_${selectedPages[0]}`
      : `पाने_${safeFrom}_ते_${safeTo}`;
  const rawApplicantName =
    formData.activeFormCategory === 'RESUME' && resumeData?.fullName?.trim()
      ? resumeData.fullName
      : formData.applicantName || 'Form';
  const applicantSlug = rawApplicantName
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 32);
  const finalFileName = `${getFilePrefix(formData)}_${pageLabel}_${applicantSlug}.pdf`;

  const renderOffscreenPage = (pageNum: number) => {
    if (formData.activeFormCategory === 'ST_CASTE') {
      return (
        <>
          {pageNum === 1 && <Page1 data={cleanExportData} />}
          {pageNum === 2 && <Page2 data={cleanExportData} />}
          {pageNum === 3 && <Page3 data={cleanExportData} />}
          {pageNum === 4 && <Page4 data={cleanExportData} />}
          {pageNum === 5 && <Page5 data={cleanExportData} />}
          {pageNum === 6 && <Page6 data={cleanExportData} />}
        </>
      );
    }
    if (formData.activeFormCategory === 'OBC_SC_CASTE') {
      return <OBCForm data={cleanExportData} pageNumber={pageNum} />;
    }
    if (formData.activeFormCategory === 'INCOME_DECLARATION') {
      return <IncomeForm data={cleanExportData} />;
    }
    if (formData.activeFormCategory === 'SELF_DECLARATIONS_16') {
      return <SelfDeclarationForm data={cleanExportData} />;
    }
    if (formData.activeFormCategory === 'PAN_CARD_49A') {
      return <PanCardForm data={cleanExportData} pageNumber={(pageNum === 2 ? 2 : 1) as 1 | 2} />;
    }
    if (formData.activeFormCategory === 'KRUSHI_FORMS' && krushiData) {
      return (
        <KrushiFormPreview
          data={krushiData}
          pageNumber={pageNum}
          watermarkEnabled={false}
          isWatermarkRemoved
        />
      );
    }
    if (formData.activeFormCategory === 'GHARKUL_FORMS' && gharkulData) {
      return (
        <GharkulFormPreview
          data={gharkulData}
          pageNumber={pageNum}
          watermarkEnabled={false}
          isWatermarkRemoved
        />
      );
    }
    if (formData.activeFormCategory === 'SHOKSANDESH' && shoksandeshData) {
      return (
        <ShoksandeshPreview
          data={shoksandeshData}
          watermarkEnabled={false}
          isWatermarkRemoved
        />
      );
    }
    if (formData.activeFormCategory === 'RESUME' && resumeData) {
      return (
        <ResumePreview
          data={resumeData}
          watermarkEnabled={false}
          isWatermarkRemoved
        />
      );
    }
    return null;
  };

  const handleDownload = async () => {
    setErrorMsg('');
    setLastResult(null);
    setIsExporting(true);
    setProgressPct(5);
    setProgressMsg('डाउनलोड सुरू होत आहे...');

    try {
      // Special high-fidelity path for uploaded PAN PDF files
      if (isPan && formData.panPdfBytes) {
        setProgressMsg('फोटो व स्वाक्षरी PAN PDF वर जोडली जात आहे...');
        setProgressPct(12);
        const overlayBlob = await generatePanPdfWithOverlays({
          pdfUrlOrBytes: formData.panPdfBytes,
          photoDataUrl: formData.applicantPhotoUrl,
          signatureDataUrl: formData.applicantSignatureUrl,
          crossSign: formData.panCrossSignEnabled !== false,
          isCorrection: formData.panFormType === 'CORRECTION_CR01',
          photo1X: formData.panPhoto1X,
          photo1Y: formData.panPhoto1Y,
          photo1Width: formData.panPhoto1Width,
          photo1Height: formData.panPhoto1Height,
          photo2X: formData.panPhoto2X,
          photo2Y: formData.panPhoto2Y,
          photo2Width: formData.panPhoto2Width,
          photo2Height: formData.panPhoto2Height,
          signPage2X: formData.panSignPage2X,
          signPage2Y: formData.panSignPage2Y,
          signPage2Width: formData.panSignPage2Width,
          signPage2Height: formData.panSignPage2Height
        });

        const overlayBytes = new Uint8Array(await overlayBlob.arrayBuffer());
        const fitted = await fitPdfBytesToSizeRange({
          pdfBytes: overlayBytes,
          pageNumbers: selectedPages,
          minKb,
          maxKb,
          onProgress: (msg, pct) => {
            setProgressMsg(msg);
            setProgressPct(pct);
          }
        });

        triggerBlobDownload(fitted.blob, finalFileName);
        setLastResult({
          sizeKb: fitted.sizeKb,
          pageRange: selectedPages.length === 1 ? `पृष्ठ ${safeFrom}` : `पाने ${safeFrom} ते ${safeTo}`
        });
        return;
      }

      // Standard DOM-to-PDF capture for ST, OBC/SC/VJNT, Income, Self-Declaration & PAN preview
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 120)))
      );

      const container = captureRootRef.current;
      if (!container) {
        throw new Error('ऑफस्क्रीन पृष्ठ तयार झाले नाही. कृपया पुन्हा प्रयत्न करा.');
      }

      const pageNodes = Array.from(container.querySelectorAll('.a4-page')) as HTMLElement[];
      if (!pageNodes.length) {
        throw new Error('निवडलेल्या पानांची रचना सापडली नाही.');
      }

      const result = await exportDomElementsToCompressedPdf({
        elements: pageNodes,
        minKb,
        maxKb,
        fileName: finalFileName,
        baseScale: isPan ? 2.2 : selectedPages.length >= 5 ? 1.55 : 1.9,
        onProgress: (msg, pct) => {
          setProgressMsg(msg);
          setProgressPct(pct);
        }
      });

      triggerBlobDownload(result.blob, finalFileName);
      setLastResult({
        sizeKb: result.sizeKb,
        pageRange: selectedPages.length === 1 ? `पृष्ठ ${safeFrom}` : `पाने ${safeFrom} ते ${safeTo}`
      });
    } catch (err: any) {
      console.error('Form PDF export failed:', err);
      setErrorMsg(err?.message || 'PDF तयार करताना त्रुटी आली. कृपया पुन्हा प्रयत्न करा.');
    } finally {
      setIsExporting(false);
    }
  };

  const pageOptions = Array.from({ length: Math.max(1, totalPages) }, (_, idx) => idx + 1);

  return (
    <>
      <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 overflow-hidden font-devanagari">
          {/* Header */}
          <div className="brand-hero px-5 py-4 flex items-center justify-between text-white">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5 text-amber-300" />
              </div>
              <div className="min-w-0">
                <h2 className="font-black text-base leading-tight">PDF डाउनलोड करा</h2>
                <p className="text-[11px] text-white/80 truncate">{getCategoryTitle(formData)}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isExporting}
              className="p-1.5 rounded-lg hover:bg-white/15 text-white/90 cursor-pointer disabled:opacity-40"
              aria-label="बंद करा"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 space-y-4 text-xs">
            {/* Unlocked status */}
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>स्वच्छ वॉटरमार्कमुक्त PDF • लक्ष्य आकार: {minKb} KB – {maxKb} KB</span>
            </div>

            {/* Page Range Selection */}
            {totalPages > 1 ? (
              <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between">
                  <span className="font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span>कोणती पाने डाउनलोड करायची ते निवडा</span>
                  </span>
                  <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                    एकूण {totalPages} पाने
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      पानापासून (From)
                    </label>
                    <select
                      value={safeFrom}
                      onChange={(e) => {
                        const next = Number(e.target.value);
                        setFromPage(next);
                        if (next > toPage) setToPage(next);
                      }}
                      disabled={isExporting}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold text-slate-900 dark:text-slate-100"
                    >
                      {pageOptions.map((p) => (
                        <option key={p} value={p}>
                          पृष्ठ {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      पानापर्यंत (To)
                    </label>
                    <select
                      value={safeTo}
                      onChange={(e) => setToPage(Number(e.target.value))}
                      disabled={isExporting}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold text-slate-900 dark:text-slate-100"
                    >
                      {pageOptions
                        .filter((p) => p >= safeFrom)
                        .map((p) => (
                          <option key={p} value={p}>
                            पृष्ठ {p}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                {/* Quick Range Buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => {
                      setFromPage(1);
                      setToPage(totalPages);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                      safeFrom === 1 && safeTo === totalPages
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600 hover:border-indigo-400'
                    }`}
                  >
                    सर्व पाने (1 ते {totalPages})
                  </button>
                  {activePagePreview >= 1 && activePagePreview <= totalPages && (
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => {
                        setFromPage(activePagePreview);
                        setToPage(activePagePreview);
                      }}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                        safeFrom === activePagePreview && safeTo === activePagePreview
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600 hover:border-indigo-400'
                      }`}
                    >
                      फक्त पृष्ठ {activePagePreview}
                    </button>
                  )}
                  <span className="ml-auto text-[11px] font-bold text-slate-600 dark:text-slate-400">
                    निवड: {selectedPages.length} {selectedPages.length === 1 ? 'पृष्ठ' : 'पाने'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span className="font-bold text-slate-700 dark:text-slate-200">पृष्ठ संख्या</span>
                <span className="font-black text-indigo-700 dark:text-indigo-300">१ A4 पृष्ठ</span>
              </div>
            )}

            {/* Progress Bar */}
            {isExporting && (
              <div className="space-y-1.5 p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                <div className="flex items-center justify-between text-[11px] font-bold text-indigo-900 dark:text-indigo-200">
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{progressMsg}</span>
                  </span>
                  <span>{progressPct}%</span>
                </div>
                <div className="w-full h-2 bg-indigo-200/70 dark:bg-indigo-900 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(5, progressPct))}%` }}
                  />
                </div>
              </div>
            )}

            {/* Success Banner */}
            {lastResult && !isExporting && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-emerald-200 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="leading-snug">
                  <div className="font-black">PDF यशस्वीरित्या डाउनलोड झाली!</div>
                  <div className="text-[11px] mt-0.5">
                    {lastResult.pageRange} • फाईल आकार: <b>{lastResult.sizeKb} KB</b> (लक्ष्य {minKb}–{maxKb} KB)
                  </div>
                </div>
              </div>
            )}

            {/* Error Banner */}
            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-700 text-red-900 dark:text-red-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span className="font-bold">{errorMsg}</span>
              </div>
            )}

            {/* Warning when PAN PDF isn't uploaded yet */}
            {isPan && !formData.panPdfBytes && (
              <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-[11px] font-medium">
                टीप: सध्या प्रिव्ह्यूमधील नमुना पॅन फॉर्म PDF होईल. मूळ अर्जदाराच्या PAN PDF वर फोटो व सही जोडण्यासाठी डाव्या पॅनलमध्ये PDF अपलोड करा.
              </div>
            )}

            {/* Main Action Buttons */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleDownload}
                disabled={isExporting}
                className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-black text-sm shadow-md flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>PDF तयार होत आहे...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>
                      {selectedPages.length > 1
                        ? `पाने ${safeFrom} ते ${safeTo} PDF डाउनलोड करा (${minKb}–${maxKb} KB)`
                        : `पृष्ठ ${safeFrom} PDF डाउनलोड करा (${minKb}–${maxKb} KB)`}
                    </span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => {
                    onClose();
                    onFallbackPrint(selectedPages.length > 1);
                  }}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>त्याऐवजी ब्राउझर प्रिंट करा</span>
                </button>
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={onClose}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  बंद करा
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Offscreen full-size pure-white A4 capture container (unaffected by zoom or mobile tab) */}
      {! (isPan && formData.panPdfBytes) &&
        createPortal(
          <div
            ref={captureRootRef}
            aria-hidden="true"
            style={{
              position: 'fixed',
              left: '-12000px',
              top: 0,
              width: '210mm',
              background: '#ffffff',
              color: '#000000',
              zIndex: -1,
              pointerEvents: 'none'
            }}
          >
            {selectedPages.map((p) => (
              <div key={p} style={{ marginBottom: '8px', background: '#ffffff' }}>
                {renderOffscreenPage(p)}
              </div>
            ))}
          </div>,
          document.body
        )}
    </>
  );
};
