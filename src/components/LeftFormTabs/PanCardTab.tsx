import React, { useState } from 'react';
import { STFormData } from '../../types/form';
import {
  generatePanPdfWithOverlays,
  renderPdfPagesToImages
} from '../../utils/panPdfGenerator';
import {
  fitPdfBytesToSizeRange,
  triggerBlobDownload
} from '../../utils/formPdfExporter';
import {
  Upload,
  Camera,
  PenTool,
  Download,
  Printer,
  Sparkles,
  Sliders,
  CheckCircle,
  RotateCcw,
  FileText,
  Loader2,
  FileCheck2,
  Trash2,
  ShieldCheck,
  Lock,
  Crop
} from 'lucide-react';
import { ImageCropModal, CropMode } from '../ImageCropModal';

interface PanCardTabProps {
  data: STFormData;
  onChange: (updates: Partial<STFormData>) => void;
  onRequestPrint?: () => void;
  isPaymentActive?: boolean;
  isPaid?: boolean;
  onRequirePayment?: () => void;
}

export const PanCardTab: React.FC<PanCardTabProps> = ({
  data,
  onChange,
  onRequestPrint,
  isPaymentActive = false,
  isPaid = false,
  onRequirePayment
}) => {
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const [showPhotoAdjustments, setShowPhotoAdjustments] = useState(true);
  const [showSignAdjustments, setShowSignAdjustments] = useState(false);
  const [cropState, setCropState] = useState<{ src: string; mode: CropMode } | null>(null);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [downloadedSizeKb, setDownloadedSizeKb] = useState<number | null>(null);
  const [panPageSelection, setPanPageSelection] = useState<'both' | '1' | '2'>('both');
  const [downloadStatusMsg, setDownloadStatusMsg] = useState('');
  const [dragOver, setDragOver] = useState<string | null>(null);

  const isCorrection = data.panFormType === 'CORRECTION_CR01';

  // Clear / Delete Uploaded PDF for Privacy
  const handleClearPdf = () => {
    onChange({
      panPdfFileName: '',
      panPdfBytes: undefined,
      panPage1ImageUrl: '',
      panPage2ImageUrl: '',
      applicantPhotoUrl: '',
      applicantSignatureUrl: ''
    });
  };

  // 1. Switch Form Mode: New PAN vs PAN Correction
  const handleSelectMode = (type: 'NEW_49A' | 'CORRECTION_CR01') => {
    if (type === 'CORRECTION_CR01') {
      onChange({
        panFormType: 'CORRECTION_CR01',
        panPdfFileName: data.panPdfBytes ? data.panPdfFileName : '',
        panSignPage2X: 53.5,
        panSignPage2Y: 41.0,
        panSignPage2Width: 38.0,
        panSignPage2Height: 5.2,
        panPage1ImageUrl: data.panPdfBytes ? data.panPage1ImageUrl : '',
        panPage2ImageUrl: data.panPdfBytes ? data.panPage2ImageUrl : ''
      });
    } else {
      onChange({
        panFormType: 'NEW_49A',
        panPdfFileName: data.panPdfBytes ? data.panPdfFileName : '',
        panSignPage2X: 56.5,
        panSignPage2Y: 90.0,
        panSignPage2Width: 36.5,
        panSignPage2Height: 5.0,
        panPage1ImageUrl: data.panPdfBytes ? data.panPage1ImageUrl : '',
        panPage2ImageUrl: data.panPdfBytes ? data.panPage2ImageUrl : ''
      });
    }
  };

  // 2. Handle ANY Uploaded PAN PDF (New or Correction)
  const processPdfFile = async (file: File) => {

    try {
      setIsLoadingPdf(true);
      const buffer = await file.arrayBuffer();
      const uint8 = new Uint8Array(buffer);

      // Auto-detect if file is a Correction Form based on filename
      const fname = file.name.toLowerCase();
      const detectedCorrection =
        fname.includes('corr') ||
        fname.includes('cr') ||
        fname.includes('change') ||
        file.name.startsWith('Q') ||
        file.name.startsWith('U-Q');

      const nextType = detectedCorrection ? 'CORRECTION_CR01' : 'NEW_49A';

      // Render Page 1 and Page 2 as images for instant preview
      try {
        const { page1, page2 } = await renderPdfPagesToImages(uint8);
        onChange({
          panFormType: nextType,
          panPdfFileName: file.name,
          panPdfBytes: uint8,
          panPage1ImageUrl: page1,
          panPage2ImageUrl: page2,
          panSignPage2X: detectedCorrection ? 53.5 : 56.5,
          panSignPage2Y: detectedCorrection ? 41.0 : 90.0,
          panSignPage2Width: detectedCorrection ? 38.0 : 36.5,
          panSignPage2Height: detectedCorrection ? 5.2 : 5.0
        });
      } catch (renderErr) {
        console.warn('PDF.js render fallback, saving bytes', renderErr);
        onChange({
          panFormType: nextType,
          panPdfFileName: file.name,
          panPdfBytes: uint8,
          panSignPage2X: detectedCorrection ? 53.5 : 56.5,
          panSignPage2Y: detectedCorrection ? 41.0 : 90.0,
          panSignPage2Width: detectedCorrection ? 38.0 : 36.5,
          panSignPage2Height: detectedCorrection ? 5.2 : 5.0
        });
      }

      alert(
        `✓ ${file.name} यशस्वीरित्या लोड झाली! (${detectedCorrection ? 'पॅन दुरुस्ती (Correction CR-01)' : 'नवीन पॅन (Form 49A)'} प्रकार आपोआप ओळखला आणि स्वाक्षरी अचूक सेट केली).`
      );
    } catch (err) {
      console.error('Failed to load PDF', err);
      alert('PDF लोड करताना त्रुटी आली. कृपया वैध २-पानी PAN PDF फाईल निवडा.');
    } finally {
      setIsLoadingPdf(false);
    }
  };

  // 3. Handle Photo Upload -> Opens Cropper Automatically
  const processPhotoFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => setCropState({ src: reader.result as string, mode: 'photo' });
    reader.readAsDataURL(file);
  };
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processPhotoFile(file);
    e.target.value = '';
  };

  // 4. Handle Signature Upload -> Opens Cropper Automatically
  const processSignatureFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => setCropState({ src: reader.result as string, mode: 'signature' });
    reader.readAsDataURL(file);
  };
  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processSignatureFile(file);
    e.target.value = '';
  };

  // Drag & drop directly on the upload/preview boxes
  const dropProps = (key: string, onFile: (f: File) => void) => ({
    onDragOver: (e: React.DragEvent) => { e.preventDefault(); setDragOver(key); },
    onDragLeave: () => setDragOver(null),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault(); setDragOver(null);
      const file = e.dataTransfer.files?.[0];
      if (file) onFile(file);
    }
  });

  // 5. Download Completed PAN PDF (STRICTLY Payment-Gated, 500 KB – 1024 KB)
  const handleDownloadGeneratedPdf = async () => {
    if (isPaymentActive && !isPaid) {
      onRequirePayment?.();
      return;
    }

    if (!data.panPdfBytes) {
      alert('कृपया आधी अर्जदाराचा २-पानी PAN PDF फॉर्म अपलोड करा. त्यानंतर त्यावर फोटो व सही आपोआप जोडून पूर्ण फाईल डाउनलोड होईल.');
      return;
    }

    try {
      setIsGeneratingPdf(true);
      setDownloadStatusMsg('फोटो व स्वाक्षरी PDF वर जोडली जात आहे...');
      setDownloadedSizeKb(null);

      const blob = await generatePanPdfWithOverlays({
        pdfUrlOrBytes: data.panPdfBytes,
        photoDataUrl: data.applicantPhotoUrl,
        signatureDataUrl: data.applicantSignatureUrl,
        crossSign: data.panCrossSignEnabled !== false,
        isCorrection: isCorrection,
        photo1X: data.panPhoto1X,
        photo1Y: data.panPhoto1Y,
        photo1Width: data.panPhoto1Width,
        photo1Height: data.panPhoto1Height,
        photo2X: data.panPhoto2X,
        photo2Y: data.panPhoto2Y,
        photo2Width: data.panPhoto2Width,
        photo2Height: data.panPhoto2Height,
        signPage2X: data.panSignPage2X,
        signPage2Y: data.panSignPage2Y,
        signPage2Width: data.panSignPage2Width,
        signPage2Height: data.panSignPage2Height
      });

      const rawBytes = new Uint8Array(await blob.arrayBuffer());
      const pageNumbers =
        panPageSelection === '1' ? [1] : panPageSelection === '2' ? [2] : [1, 2];

      const fitted = await fitPdfBytesToSizeRange({
        pdfBytes: rawBytes,
        pageNumbers,
        minKb: 500,
        maxKb: 1024,
        onProgress: (msg) => setDownloadStatusMsg(msg)
      });

      const prefix = isCorrection ? 'PAN_Correction_CR01' : 'PAN_New_Form49A';
      const pageTag =
        panPageSelection === '1' ? 'Page1' : panPageSelection === '2' ? 'Page2' : 'Pages1to2';
      triggerBlobDownload(
        fitted.blob,
        `${prefix}_${pageTag}_${data.applicantName ? data.applicantName.replace(/\s+/g, '_') : 'Completed'}.pdf`
      );

      setDownloadedSizeKb(fitted.sizeKb);
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 5000);
    } catch (err) {
      console.error('PDF generation error', err);
      alert('PDF तयार करताना त्रुटी आली. कृपया ब्राउझर प्रिंट पर्याय वापरा.');
    } finally {
      setIsGeneratingPdf(false);
      setDownloadStatusMsg('');
    }
  };

  const handleResetPhotoPositions = () => {
    onChange({
      panPhoto1X: 4.2,
      panPhoto1Y: 13.0,
      panPhoto1Width: 16.5,
      panPhoto1Height: 15.2,
      panPhoto2X: 79.5,
      panPhoto2Y: 13.0,
      panPhoto2Width: 16.5,
      panPhoto2Height: 15.2
    });
  };

  const handleResetSignaturePositions = () => {
    onChange({
      panSignPage2X: isCorrection ? 53.5 : 56.5,
      panSignPage2Y: isCorrection ? 41.0 : 90.0,
      panSignPage2Width: isCorrection ? 38.0 : 36.5,
      panSignPage2Height: isCorrection ? 5.2 : 5.0
    });
  };

  return (
    <div className="space-y-4 text-xs">
      {/* 1. PAN FORM TYPE SELECTOR: New PAN vs PAN Correction */}
      <div className="bg-gradient-to-br from-[#081426] via-[#0b1e3a] to-[#13294d] p-3 rounded-2xl border border-orange-400/30 shadow-[0_18px_40px_-24px_rgba(8,20,38,0.9)] space-y-2 shadow-sm text-white">
        <div className="flex items-center justify-between px-1">
          <span className="font-extrabold text-[11px] text-amber-300 uppercase tracking-wide flex items-center gap-1.5">
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>पॅन फॉर्म प्रकार निवडा (Select PAN Type):</span>
          </span>
          <span className="text-[10px] text-slate-400">१-क्लिक अचूक जागा</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {/* New PAN Mode */}
          <button
            type="button"
            onClick={() => handleSelectMode('NEW_49A')}
            className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between ${
              !isCorrection
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white border-orange-300 shadow-md ring-2 ring-orange-400/50'
                : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-black text-xs">१. नवीन पॅन (Form 49A)</span>
              {!isCorrection && <CheckCircle className="w-4 h-4 text-white" />}
            </div>
            <span className="text-[10px] opacity-90 leading-tight">
              स्वाक्षरी Page 2 च्या **शेवटी खाली** (Bottom)
            </span>
          </button>

          {/* PAN Correction Mode */}
          <button
            type="button"
            onClick={() => handleSelectMode('CORRECTION_CR01')}
            className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between ${
              isCorrection
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white border-orange-300 shadow-md ring-2 ring-orange-400/50'
                : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-black text-xs">२. पॅन दुरुस्ती (CR-01)</span>
              {isCorrection && <CheckCircle className="w-4 h-4 text-white" />}
            </div>
            <span className="text-[10px] opacity-90 leading-tight">
              स्वाक्षरी Page 2 च्या **मध्यावर वरती** (Middle)
            </span>
          </button>
        </div>
      </div>

      {/* Info Notice about current mode */}
      <div
        className={`p-2.5 rounded-xl border flex items-center gap-2 ${
          isCorrection
            ? 'bg-orange-50 border-orange-300 text-[#081426]'
            : 'bg-orange-50 border-orange-300 text-[#081426]'
        }`}
      >
        <Sparkles className="w-4 h-4 shrink-0 text-amber-500" />
        <span className="text-[11px] font-bold leading-relaxed">
          {isCorrection ? (
            <>
              <b>पॅन दुरुस्ती (CR-01) सक्रिय आहे:</b> Page 2 वरील स्वाक्षरी आपोआप वर सरकवून मध्यभागी अधिकृत जागेवर सेट केली आहे.
            </>
          ) : (
            <>
              <b>नवीन पॅन (Form 49A) सक्रिय आहे:</b> Page 2 वरील स्वाक्षरी खालील अधिकृत बॉक्समध्ये सेट आहे.
            </>
          )}
        </span>
      </div>

      {/* STEP 1: UPLOAD ANY PAN PDF FILE (New or Correction) */}
      <div {...dropProps('pdf', (f) => void processPdfFile(f))} className={`border-2 border-dashed rounded-2xl p-4 text-center space-y-2.5 shadow-sm transition-all ${dragOver === 'pdf' ? 'border-orange-500 bg-orange-100/80 scale-[1.01]' : 'border-orange-400/70 bg-gradient-to-b from-orange-50/80 to-white hover:border-orange-500'}`}>
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white ring-4 ring-orange-100 flex items-center justify-center mx-auto shadow-sm">
          {isLoadingPdf ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <FileText className="w-4 h-4" />
          )}
        </div>

        <div>
          <span className="font-black text-[#081426] text-[13px] flex items-center justify-center gap-2"><span className="w-6 h-6 rounded-full bg-orange-500 text-white text-[11px] font-black flex items-center justify-center shrink-0">१</span>
            अर्जदाराचा PAN PDF फॉर्म अपलोड करा (Upload Any PAN PDF)
          </span>
          {data.panPdfBytes ? (
            <div className="mt-2 p-2 bg-emerald-100/90 border border-emerald-300 rounded-lg flex items-center justify-between text-left">
              <div className="flex items-center gap-1.5 truncate max-w-[220px]">
                <CheckCircle className="w-4 h-4 text-emerald-700 shrink-0" />
                <span className="text-[11px] font-bold text-emerald-950 truncate">
                  {data.panPdfFileName || 'PAN_Application.pdf'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleClearPdf}
                className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold rounded flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                title="ग्राहक डेटा सुरक्षिततेसाठी ही फाईल हटवा"
              >
                <Trash2 className="w-3 h-3" />
                <span>फाईल हटवा (Clear)</span>
              </button>
            </div>
          ) : (
            <p className="text-[10px] text-slate-500 mt-0.5">
              सध्याची फाईल: <span className="text-slate-500 italic">कोणतीही फाईल निवडलेली नाही</span>
            </p>
          )}
        </div>

        <label className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 active:scale-95 text-white font-black text-xs rounded-lg cursor-pointer shadow-sm transition-all hover:scale-101">
          <Upload className="w-3.5 h-3.5" />
          <span>{isLoadingPdf ? 'PDF लोड होत आहे...' : data.panPdfBytes ? 'दुसरी PDF बदला' : 'पॅन PDF फाईल निवडा (Auto-Detect)'}</span>
          <input
            type="file"
            accept="application/pdf"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void processPdfFile(f); e.target.value = ''; }}
            disabled={isLoadingPdf}
            className="hidden"
          />
        </label>
        <p className="text-[10px] font-semibold text-orange-700">
          किंवा PDF फाईल थेट या बॉक्समध्ये ड्रॅग-अँड-ड्रॉप करा
        </p>
        
        <div className="p-2 bg-white/90 border border-orange-200 rounded-lg text-[10px] text-slate-600 flex items-start gap-1.5 text-left">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
          <span>
            <b>ग्राहक गोपनीयता हमी:</b> अर्जदाराचा कोणताही वैयक्तिक डेटा किंवा PDF सर्व्हरवर सेव्ह केली जात नाही. सर्व प्रक्रिया थेट तुमच्या ब्राऊझरमध्ये तात्पुरती होते.
          </span>
        </div>
      </div>

      {/* STEP 2: PASSPORT PHOTO UPLOAD + PHOTO 1 & 2 SETTINGS */}
      <div className="border border-slate-200 rounded-2xl p-4 bg-white space-y-3 shadow-[0_16px_38px_-28px_rgba(8,20,38,0.65)]">
        <div className="flex items-center justify-between">
          <label className="font-black text-[#081426] text-[13px] flex items-center gap-2">
            <Camera className="w-5 h-5 text-orange-500" />
            <span className="w-6 h-6 rounded-full bg-orange-500 text-white text-[11px] font-black flex items-center justify-center shrink-0">२</span><span>पासपोर्ट फोटो (Page 1 वरील २ फोटो बॉक्स) *</span>
          </label>
          <span className="text-[10px] bg-[#081426] text-amber-300 font-black px-2.5 py-1 rounded-full">
            ३.५ × ४.५ सेमी
          </span>
        </div>

        <div className="flex items-center gap-3.5">
          <label
            {...dropProps('photo', processPhotoFile)}
            title="फोटो निवडण्यासाठी क्लिक करा किंवा फोटो इथे ड्रॅग करा"
            className={`w-[76px] h-[94px] border-2 border-dashed rounded-2xl overflow-hidden flex flex-col items-center justify-center gap-1 shrink-0 cursor-pointer transition-all ${dragOver === 'photo' ? 'border-orange-500 bg-orange-100 scale-[1.03]' : 'border-orange-400/70 bg-orange-50/60 hover:border-orange-500'}`}
          >
            {data.applicantPhotoUrl ? (
              <img src={data.applicantPhotoUrl} alt="Passport Photo" className="w-full h-full object-cover" />
            ) : (
              <>
                <Camera className="w-6 h-6 text-orange-500" />
                <span className="text-[9px] text-slate-500 font-black text-center px-1 leading-tight">फोटो इथे टाका / क्लिक करा</span>
              </>
            )}
            <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
          </label>

          <div className="flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl font-black text-xs min-h-[40px] cursor-pointer shadow-xs transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>{data.applicantPhotoUrl ? 'फोटो बदला' : 'पासपोर्ट फोटो निवडा'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
              {data.applicantPhotoUrl && (
                <button
                  type="button"
                  onClick={() => setCropState({ src: data.applicantPhotoUrl, mode: 'photo' })}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 rounded-lg font-bold text-[11px] cursor-pointer transition-colors"
                  title="फोटो पुन्हा क्रॉप करा"
                >
                  <Crop className="w-3.5 h-3.5" />
                  <span>क्रॉप करा</span>
                </button>
              )}
              {data.applicantPhotoUrl && (
                <button type="button" onClick={() => onChange({ applicantPhotoUrl: '' })} className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg font-bold text-[11px] cursor-pointer transition-colors" title="फोटो काढा">
                  <Trash2 className="w-3.5 h-3.5" /><span>काढा</span>
                </button>
              )}
            </div>
            <p className="text-[10px] text-slate-600 leading-relaxed font-medium">
              ✓ फोटो निवडताच <b>क्रॉप टूल</b> आपोआप उघडेल. WhatsApp वरचा कोणताही फोटो फिरवून अचूक क्रॉप करा. (ड्रॅग-अँड-ड्रॉप उपलब्ध)
            </p>
          </div>
        </div>

        {/* Photo 1 & Photo 2 Fine Adjustments (Directly under Photo Upload) */}
        <div className="border border-orange-200/80 rounded-xl p-3 bg-orange-50/40 space-y-2 mt-2">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setShowPhotoAdjustments(!showPhotoAdjustments)}
              className="font-black text-[#081426] text-[11px] flex items-center gap-1.5 hover:text-orange-600 cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5 text-blue-600" />
              <span>
                {showPhotoAdjustments
                  ? 'फोटो १ व फोटो २ सेटिंग लपवा'
                  : 'फोटो १ व फोटो २ ची जागा व आकार सेट करा (+/-)'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleResetPhotoPositions}
              className="text-[10px] text-slate-500 hover:text-red-600 flex items-center gap-1 cursor-pointer font-bold"
            >
              <RotateCcw className="w-3 h-3" />
              <span>रीसेट</span>
            </button>
          </div>

          {showPhotoAdjustments && (
            <div className="space-y-2 pt-2 border-t border-orange-100 text-[11px]">
              {/* Left Photo (Photo 1) */}
              <div className="bg-white p-2.5 rounded-xl border border-slate-200 space-y-1.5">
                <span className="font-black text-[#081426] block">फोटो १ (Page 1 डावा फोटो)</span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-600 flex justify-between">
                      <span>डावीकडून (X):</span>
                      <span className="font-bold">{(data.panPhoto1X ?? 4.2).toFixed(1)}%</span>
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="20"
                      step="0.2"
                      value={data.panPhoto1X ?? 4.2}
                      onChange={(e) => onChange({ panPhoto1X: Number(e.target.value) })}
                      className="w-full accent-orange-500 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-600 flex justify-between">
                      <span>वरून (Y):</span>
                      <span className="font-bold">{(data.panPhoto1Y ?? 13.0).toFixed(1)}%</span>
                    </label>
                    <input
                      type="range"
                      min="5"
                      max="25"
                      step="0.2"
                      value={data.panPhoto1Y ?? 13.0}
                      onChange={(e) => onChange({ panPhoto1Y: Number(e.target.value) })}
                      className="w-full accent-orange-500 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-600 flex justify-between">
                      <span>रुंदी (Width):</span>
                      <span className="font-bold">{(data.panPhoto1Width ?? 16.5).toFixed(1)}%</span>
                    </label>
                    <input
                      type="range"
                      min="10"
                      max="24"
                      step="0.2"
                      value={data.panPhoto1Width ?? 16.5}
                      onChange={(e) => onChange({ panPhoto1Width: Number(e.target.value) })}
                      className="w-full accent-orange-500 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-600 flex justify-between">
                      <span>उंची (Height):</span>
                      <span className="font-bold">{(data.panPhoto1Height ?? 15.2).toFixed(1)}%</span>
                    </label>
                    <input
                      type="range"
                      min="10"
                      max="22"
                      step="0.2"
                      value={data.panPhoto1Height ?? 15.2}
                      onChange={(e) => onChange({ panPhoto1Height: Number(e.target.value) })}
                      className="w-full accent-orange-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Right Photo (Photo 2) */}
              <div className="bg-white p-2.5 rounded-xl border border-slate-200 space-y-1.5">
                <span className="font-black text-[#081426] block">फोटो २ (Page 1 उजवा फोटो)</span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-600 flex justify-between">
                      <span>डावीकडून (X):</span>
                      <span className="font-bold">{(data.panPhoto2X ?? 79.5).toFixed(1)}%</span>
                    </label>
                    <input
                      type="range"
                      min="65"
                      max="95"
                      step="0.2"
                      value={data.panPhoto2X ?? 79.5}
                      onChange={(e) => onChange({ panPhoto2X: Number(e.target.value) })}
                      className="w-full accent-orange-500 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-600 flex justify-between">
                      <span>वरून (Y):</span>
                      <span className="font-bold">{(data.panPhoto2Y ?? 13.0).toFixed(1)}%</span>
                    </label>
                    <input
                      type="range"
                      min="5"
                      max="25"
                      step="0.2"
                      value={data.panPhoto2Y ?? 13.0}
                      onChange={(e) => onChange({ panPhoto2Y: Number(e.target.value) })}
                      className="w-full accent-orange-500 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-600 flex justify-between">
                      <span>रुंदी (Width):</span>
                      <span className="font-bold">{(data.panPhoto2Width ?? 16.5).toFixed(1)}%</span>
                    </label>
                    <input
                      type="range"
                      min="10"
                      max="24"
                      step="0.2"
                      value={data.panPhoto2Width ?? 16.5}
                      onChange={(e) => onChange({ panPhoto2Width: Number(e.target.value) })}
                      className="w-full accent-orange-500 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-600 flex justify-between">
                      <span>उंची (Height):</span>
                      <span className="font-bold">{(data.panPhoto2Height ?? 15.2).toFixed(1)}%</span>
                    </label>
                    <input
                      type="range"
                      min="10"
                      max="22"
                      step="0.2"
                      value={data.panPhoto2Height ?? 15.2}
                      onChange={(e) => onChange({ panPhoto2Height: Number(e.target.value) })}
                      className="w-full accent-orange-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* STEP 3: SIGNATURE UPLOAD + SIGNATURE SETTINGS */}
      <div className="border border-slate-200 rounded-2xl p-4 bg-white space-y-3 shadow-[0_16px_38px_-28px_rgba(8,20,38,0.65)]">
        <div className="flex items-center justify-between">
          <label className="font-black text-[#081426] text-[13px] flex items-center gap-2">
            <PenTool className="w-5 h-5 text-orange-500" />
            <span className="w-6 h-6 rounded-full bg-orange-500 text-white text-[11px] font-black flex items-center justify-center shrink-0">३</span><span>स्वाक्षरी / अंगठा (Page 2 {isCorrection ? 'मध्यभागी वरती' : 'खाली उजव्या कोपऱ्यात'}) *</span>
          </label>
          <span className="text-[10px] bg-[#081426] text-amber-300 font-black px-2.5 py-1 rounded-full">
            {isCorrection ? 'मध्यावर' : 'शेवटी'}
          </span>
        </div>

        <div className="flex items-center gap-3.5">
          <label
            {...dropProps('sign', processSignatureFile)}
            title="सही निवडण्यासाठी क्लिक करा किंवा सही इथे ड्रॅग करा"
            className={`w-28 h-[68px] border-2 border-dashed rounded-2xl overflow-hidden flex flex-col items-center justify-center gap-1 shrink-0 cursor-pointer p-1 transition-all ${dragOver === 'sign' ? 'border-orange-500 bg-orange-100 scale-[1.03]' : 'border-orange-400/70 bg-orange-50/60 hover:border-orange-500'}`}
          >
            {data.applicantSignatureUrl ? (
              <img src={data.applicantSignatureUrl} alt="Signature" className="max-h-full max-w-full object-contain" />
            ) : (
              <>
                <PenTool className="w-6 h-6 text-orange-500" />
                <span className="text-[9px] text-slate-500 font-black text-center px-1 leading-tight">सही इथे टाका / क्लिक करा</span>
              </>
            )}
            <input type="file" accept="image/*" onChange={handleSignatureUpload} className="hidden" />
          </label>

          <div className="flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl font-black text-xs min-h-[40px] cursor-pointer shadow-xs transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>{data.applicantSignatureUrl ? 'स्वाक्षरी बदला' : 'स्वाक्षरी अपलोड करा'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleSignatureUpload}
                  className="hidden"
                />
              </label>
              {data.applicantSignatureUrl && (
                <button
                  type="button"
                  onClick={() => setCropState({ src: data.applicantSignatureUrl, mode: 'signature' })}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 rounded-lg font-bold text-[11px] cursor-pointer transition-colors"
                  title="सही पुन्हा क्रॉप व स्वच्छ करा"
                >
                  <Crop className="w-3.5 h-3.5" />
                  <span>क्रॉप करा</span>
                </button>
              )}
              {data.applicantSignatureUrl && (
                <button type="button" onClick={() => onChange({ applicantSignatureUrl: '' })} className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg font-bold text-[11px] cursor-pointer transition-colors" title="सही काढा">
                  <Trash2 className="w-3.5 h-3.5" /><span>काढा</span>
                </button>
              )}
            </div>
            <p className="text-[10px] text-slate-600 leading-relaxed font-medium">
              ✓ सही निवडताच <b>क्रॉप व स्वच्छ B&amp;W टूल</b> आपोआप उघडेल. (ड्रॅग-अँड-ड्रॉप उपलब्ध)
            </p>
          </div>
        </div>

        {/* Cross signature toggle */}
        <div className="pt-1.5 border-t border-orange-100">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={data.panCrossSignEnabled !== false}
              onChange={(e) => onChange({ panCrossSignEnabled: e.target.checked })}
              className="w-5 h-5 text-orange-500 rounded accent-orange-500"
            />
            <span className="text-[11px] font-bold text-slate-800">
              Page 1 वरील डाव्या फोटोवर नियमानुसार तिरपी क्रॉस सही (Cross Sign) लावा
            </span>
          </label>
        </div>

        {/* Page 2 Signature Fine Adjustments (Directly under Signature Upload) */}
        <div className="border border-orange-200/80 rounded-xl p-3 bg-orange-50/40 space-y-2">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setShowSignAdjustments(!showSignAdjustments)}
              className="font-black text-[#081426] text-[11px] flex items-center gap-1.5 hover:text-orange-600 cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5 text-emerald-600" />
              <span>
                {showSignAdjustments
                  ? 'स्वाक्षरी सेटिंग लपवा'
                  : 'Page 2 स्वाक्षरीची जागा बारीक सरकवा (+/-)'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleResetSignaturePositions}
              className="text-[10px] text-slate-500 hover:text-red-600 flex items-center gap-1 cursor-pointer font-bold"
            >
              <RotateCcw className="w-3 h-3" />
              <span>रीसेट</span>
            </button>
          </div>

          {showSignAdjustments && (
            <div className="bg-white p-2.5 rounded-xl border border-slate-200 space-y-1.5 text-[11px]">
              <span className="font-black text-[#081426] block">
                Page 2 स्वाक्षरी जागा (सध्या: {isCorrection ? 'दुरुस्ती फॉर्म' : 'नवीन फॉर्म'})
              </span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-600 flex justify-between">
                    <span>डावीकडून (X):</span>
                    <span className="font-bold">
                      {(data.panSignPage2X ?? (isCorrection ? 53.5 : 56.5)).toFixed(1)}%
                    </span>
                  </label>
                  <input
                    type="range"
                    min="35"
                    max="80"
                    step="0.2"
                    value={data.panSignPage2X ?? (isCorrection ? 53.5 : 56.5)}
                    onChange={(e) => onChange({ panSignPage2X: Number(e.target.value) })}
                    className="w-full accent-orange-500 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-600 flex justify-between">
                    <span>वरून (Y):</span>
                    <span className="font-bold">
                      {(data.panSignPage2Y ?? (isCorrection ? 41.0 : 90.0)).toFixed(1)}%
                    </span>
                  </label>
                  <input
                    type="range"
                    min="20"
                    max="98"
                    step="0.2"
                    value={data.panSignPage2Y ?? (isCorrection ? 41.0 : 90.0)}
                    onChange={(e) => onChange({ panSignPage2Y: Number(e.target.value) })}
                    className="w-full accent-orange-500 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-600 flex justify-between">
                    <span>रुंदी (Width):</span>
                    <span className="font-bold">
                      {(data.panSignPage2Width ?? (isCorrection ? 38.0 : 36.5)).toFixed(1)}%
                    </span>
                  </label>
                  <input
                    type="range"
                    min="18"
                    max="50"
                    step="0.5"
                    value={data.panSignPage2Width ?? (isCorrection ? 38.0 : 36.5)}
                    onChange={(e) => onChange({ panSignPage2Width: Number(e.target.value) })}
                    className="w-full accent-orange-500 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-600 flex justify-between">
                    <span>उंची (Height):</span>
                    <span className="font-bold">
                      {(data.panSignPage2Height ?? (isCorrection ? 5.2 : 5.0)).toFixed(1)}%
                    </span>
                  </label>
                  <input
                    type="range"
                    min="3"
                    max="12"
                    step="0.2"
                    value={data.panSignPage2Height ?? (isCorrection ? 5.2 : 5.0)}
                    onChange={(e) => onChange({ panSignPage2Height: Number(e.target.value) })}
                    className="w-full accent-orange-500 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* STEP 4: DOWNLOAD & PRINT ACTIONS */}
      <div className="space-y-2.5 pt-1">
        {/* Page selection for PAN PDF */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
            <span>डाउनलोडसाठी पाने निवडा:</span>
            <span className="text-orange-600 font-black">आकार: 500 KB – 1024 KB</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { key: 'both', label: 'दोन्ही पाने (1–2)' },
                { key: '1', label: 'फक्त पृष्ठ 1' },
                { key: '2', label: 'फक्त पृष्ठ 2' }
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setPanPageSelection(opt.key)}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                  panPageSelection === opt.key
                    ? 'bg-[#081426] text-amber-300 border-[#081426] shadow-2xs'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-orange-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadGeneratedPdf}
          disabled={isGeneratingPdf || isLoadingPdf}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-xs rounded-xl shadow-md transition-all active:scale-98 cursor-pointer disabled:opacity-50 hover:shadow-lg"
        >
          {isGeneratingPdf ? (
            <span className="flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{downloadStatusMsg || 'PAN PDF तयार होत आहे (500–1024 KB)...'}</span>
            </span>
          ) : (
            <>
              {isPaymentActive && !isPaid ? (
                <Lock className="w-4 h-4 text-amber-300 shrink-0" />
              ) : (
                <Download className="w-4 h-4 text-white shrink-0" />
              )}
              <span>
                {isCorrection ? 'दुरुस्ती' : 'नवीन'} PAN PDF डाउनलोड (500–1024 KB)
              </span>
              {isPaymentActive && !isPaid && (
                <span className="ml-1 px-2 py-0.5 bg-amber-400 text-slate-950 text-[10px] font-black rounded-md shadow-2xs">
                  पेमेंट आवश्यक
                </span>
              )}
            </>
          )}
        </button>

        {downloadSuccess && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-300 rounded-lg text-emerald-900 text-xs font-bold flex items-center justify-center gap-1.5">
            <CheckCircle className="w-5 h-5 text-orange-500 shrink-0" />
            <span>
              ✓ PAN PDF यशस्वीरित्या डाउनलोड झाली!
              {downloadedSizeKb ? ` (आकार: ${downloadedSizeKb} KB)` : ''}
            </span>
          </div>
        )}

        {onRequestPrint && (
          <button
            type="button"
            onClick={onRequestPrint}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-900 hover:bg-black text-amber-300 font-extrabold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>ब्राउझरने दोन्ही पाने प्रिंट करा</span>
          </button>
        )}
      </div>

      {/* Interactive Auto-Crop Modal for Photo & Signature */}
      <ImageCropModal
        isOpen={cropState !== null}
        imageSrc={cropState?.src || ''}
        mode={cropState?.mode || 'photo'}
        onConfirm={(croppedUrl) => {
          if (cropState?.mode === 'photo') {
            onChange({ applicantPhotoUrl: croppedUrl });
          } else if (cropState?.mode === 'signature') {
            onChange({ applicantSignatureUrl: croppedUrl });
          }
        }}
        onSkip={(originalUrl) => {
          if (cropState?.mode === 'photo') {
            onChange({ applicantPhotoUrl: originalUrl });
          } else if (cropState?.mode === 'signature') {
            onChange({ applicantSignatureUrl: originalUrl });
          }
        }}
        onClose={() => setCropState(null)}
      />
    </div>
  );
};
