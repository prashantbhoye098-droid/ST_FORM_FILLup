import React, { useState, useRef, useEffect } from 'react';
import {
  CreditCard,
  Upload,
  Download,
  Printer,
  RotateCw,
  Crop,
  CheckCircle2,
  Layers,
  FileText,
  Image as ImageIcon,
  HelpCircle,
  RefreshCw,
  Maximize2
} from 'lucide-react';
import { renderPdfPageToDataUrl, getPdfPageCount } from '../../utils/pdfWorker';
import {
  cropImageToDataUrl,
  downloadBlob,
  downloadDataUrl,
  loadImage,
  CropRect
} from '../../utils/imageProcessors';
import { PDFDocument } from 'pdf-lib';

export const PvcCardMakerTool: React.FC = () => {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [documentImage, setDocumentImage] = useState<string>('');
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pdfPageCount, setPdfPageCount] = useState<number>(1);
  const [selectedPage, setSelectedPage] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Active step: 'front' | 'back' | 'combined'
  const [activeStep, setActiveStep] = useState<'front' | 'back' | 'combined'>('front');

  // Cropped sides
  const [frontImage, setFrontImage] = useState<string>('');
  const [backImage, setBackImage] = useState<string>('');

  // Crop Box coordinates (relative to displayed image)
  const [cropBox, setCropBox] = useState<CropRect>({ x: 40, y: 40, width: 350, height: 220 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [initialBox, setInitialBox] = useState<CropRect>({ x: 40, y: 40, width: 350, height: 220 });
  const [isResizing, setIsResizing] = useState<boolean>(false);
  const [resizeHandle, setResizeHandle] = useState<string>('');

  // Settings
  const [cardType, setCardType] = useState<string>('aadhaar');
  const [roundedCorners, setRoundedCorners] = useState<boolean>(true);
  const [borderWidth, setBorderWidth] = useState<number>(1);

  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  // Handle Document Upload (PDF or Image)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSourceFile(file);
    setIsLoading(true);

    try {
      if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        const buffer = await file.arrayBuffer();
        const uint8 = new Uint8Array(buffer);
        setPdfBytes(uint8);
        const count = await getPdfPageCount(uint8);
        setPdfPageCount(count);
        setSelectedPage(1);

        const rendered = await renderPdfPageToDataUrl(uint8, 1, 2.0);
        setDocumentImage(rendered.dataUrl);
      } else {
        const reader = new FileReader();
        reader.onload = () => {
          setDocumentImage(reader.result as string);
          setPdfBytes(null);
          setPdfPageCount(1);
        };
        reader.readAsDataURL(file);
      }
    } catch (err) {
      console.error(err);
      alert('दस्तऐवज लोड करताना त्रुटी आली. कृपया वैध PDF किंवा इमेज निवडा.');
    } finally {
      setIsLoading(false);
    }
  };

  // Change PDF Page
  const handlePageChange = async (pageNum: number) => {
    if (!pdfBytes) return;
    setIsLoading(true);
    setSelectedPage(pageNum);
    try {
      const rendered = await renderPdfPageToDataUrl(pdfBytes, pageNum, 2.0);
      setDocumentImage(rendered.dataUrl);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  // Preset Auto-Crop Bounding Box for Aadhaar / PAN
  const handleAutoCropPreset = (type: 'front' | 'back') => {
    if (!imgRef.current) return;
    const { naturalWidth, naturalHeight } = imgRef.current;

    // Standard e-Aadhaar card is positioned at bottom of page 1
    // Front side is bottom-left, Back side is bottom-right
    const cardRatio = 85.6 / 53.98; // ~1.5858

    if (cardType === 'aadhaar') {
      const cardW = naturalWidth * 0.42;
      const cardH = cardW / cardRatio;
      const posY = naturalHeight * 0.67;

      if (type === 'front') {
        const posX = naturalWidth * 0.08;
        applyCropToActiveSide({ x: posX, y: posY, width: cardW, height: cardH });
      } else {
        const posX = naturalWidth * 0.51;
        applyCropToActiveSide({ x: posX, y: posY, width: cardW, height: cardH });
      }
    } else {
      // Standard centered card
      const cardW = naturalWidth * 0.8;
      const cardH = cardW / cardRatio;
      const posX = (naturalWidth - cardW) / 2;
      const posY = (naturalHeight - cardH) / 2;
      applyCropToActiveSide({ x: posX, y: posY, width: cardW, height: cardH });
    }
  };

  // Execute Crop from UI coordinates to Natural Image resolution
  const handleExecuteCrop = async () => {
    if (!imgRef.current || !documentImage) return;

    const img = imgRef.current;
    const scaleX = img.naturalWidth / img.clientWidth;
    const scaleY = img.naturalHeight / img.clientHeight;

    const naturalRect: CropRect = {
      x: Math.max(0, cropBox.x * scaleX),
      y: Math.max(0, cropBox.y * scaleY),
      width: cropBox.width * scaleX,
      height: cropBox.height * scaleY
    };

    try {
      const croppedDataUrl = await cropImageToDataUrl(documentImage, naturalRect, 'image/png');
      if (activeStep === 'front') {
        setFrontImage(croppedDataUrl);
        // Prompt operator to crop back side next
        setActiveStep('back');
      } else if (activeStep === 'back') {
        setBackImage(croppedDataUrl);
        setActiveStep('combined');
      }
    } catch (e) {
      console.error(e);
      alert('क्रॉप करताना त्रुटी आली.');
    }
  };

  const applyCropToActiveSide = async (naturalRect: CropRect) => {
    if (!documentImage) return;
    try {
      const croppedDataUrl = await cropImageToDataUrl(documentImage, naturalRect, 'image/png');
      if (activeStep === 'front') {
        setFrontImage(croppedDataUrl);
      } else if (activeStep === 'back') {
        setBackImage(croppedDataUrl);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Mouse handlers for dragging & resizing crop box
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
    setInitialBox({ ...cropBox });
  };

  const handleResizeStart = (e: React.MouseEvent, handle: string) => {
    e.stopPropagation();
    setIsResizing(true);
    setResizeHandle(handle);
    setDragStart({ x: e.clientX, y: e.clientY });
    setInitialBox({ ...cropBox });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!imgRef.current) return;
    const maxW = imgRef.current.clientWidth;
    const maxH = imgRef.current.clientHeight;

    if (isDragging) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      const newX = Math.min(Math.max(0, initialBox.x + dx), maxW - initialBox.width);
      const newY = Math.min(Math.max(0, initialBox.y + dy), maxH - initialBox.height);
      setCropBox((prev) => ({ ...prev, x: newX, y: newY }));
    } else if (isResizing) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      const cardRatio = 85.6 / 53.98;

      let newWidth = initialBox.width;
      let newHeight = initialBox.height;

      if (resizeHandle === 'se') {
        newWidth = Math.max(80, Math.min(maxW - initialBox.x, initialBox.width + dx));
        newHeight = newWidth / cardRatio;
      } else if (resizeHandle === 'sw') {
        newWidth = Math.max(80, initialBox.width - dx);
        newHeight = newWidth / cardRatio;
      }

      setCropBox((prev) => ({
        ...prev,
        width: Math.min(newWidth, maxW - prev.x),
        height: Math.min(newHeight, maxH - prev.y)
      }));
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setIsResizing(false);
  };

  // Single Side PDF Generation
  const downloadSideAsPdf = async (side: 'front' | 'back') => {
    const dataUrl = side === 'front' ? frontImage : backImage;
    if (!dataUrl) return;

    try {
      const pdfDoc = await PDFDocument.create();
      // Standard A4: 595.28 x 841.89 points
      const page = pdfDoc.addPage([595.28, 841.89]);

      // CR80 Card Size in points: 85.6mm = 242.6 pt, 53.98mm = 153.0 pt
      const cardPtW = 242.6;
      const cardPtH = 153.0;

      const pngImg = await pdfDoc.embedPng(dataUrl);

      // Center card on top of page
      const x = (595.28 - cardPtW) / 2;
      const y = 841.89 - cardPtH - 72; // 1 inch from top

      page.drawImage(pngImg, {
        x,
        y,
        width: cardPtW,
        height: cardPtH
      });

      const pdfBytes = await pdfDoc.save();
      downloadBlob(new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' }), `pvc_${side}_side.pdf`);
    } catch (e) {
      console.error(e);
      alert('PDF तयार करताना त्रुटी आली.');
    }
  };

  // Combined Front + Back PDF Generation
  const downloadCombinedAsPdf = async () => {
    if (!frontImage && !backImage) {
      alert('कृपया आधी पुढील (Front) किंवा मागील (Back) बाजू क्रॉप करा.');
      return;
    }

    try {
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([595.28, 841.89]); // A4

      const cardPtW = 242.6;
      const cardPtH = 153.0;
      const marginX = (595.28 - cardPtW) / 2;

      let currentY = 841.89 - cardPtH - 60;

      if (frontImage) {
        const frontPng = await pdfDoc.embedPng(frontImage);
        page.drawImage(frontPng, {
          x: marginX,
          y: currentY,
          width: cardPtW,
          height: cardPtH
        });
        currentY -= cardPtH + 20;
      }

      if (backImage) {
        const backPng = await pdfDoc.embedPng(backImage);
        page.drawImage(backPng, {
          x: marginX,
          y: currentY,
          width: cardPtW,
          height: cardPtH
        });
      }

      const pdfBytes = await pdfDoc.save();
      downloadBlob(new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' }), 'pvc_card_front_and_back.pdf');
    } catch (e) {
      console.error(e);
      alert('एकत्रित PDF तयार करताना त्रुटी आली.');
    }
  };

  // Generate Combined Canvas for High-Res Image Download
  const generateCombinedImage = async (format: 'image/jpeg' | 'image/png'): Promise<string> => {
    const canvas = document.createElement('canvas');
    // High-Res 300 DPI for standard PVC Card: 1012 x 638 px per card
    const cardPxW = 1012;
    const cardPxH = 638;

    canvas.width = cardPxW * 2 + 60;
    canvas.height = cardPxH + 40;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context error');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (frontImage) {
      const imgFront = await loadImage(frontImage);
      ctx.drawImage(imgFront, 20, 20, cardPxW, cardPxH);
      if (borderWidth > 0) {
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.strokeRect(20, 20, cardPxW, cardPxH);
      }
    }

    if (backImage) {
      const imgBack = await loadImage(backImage);
      ctx.drawImage(imgBack, cardPxW + 40, 20, cardPxW, cardPxH);
      if (borderWidth > 0) {
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.strokeRect(cardPxW + 40, 20, cardPxW, cardPxH);
      }
    }

    return canvas.toDataURL(format, 0.95);
  };

  const handleDownloadCombinedImage = async (format: 'image/jpeg' | 'image/png') => {
    try {
      const url = await generateCombinedImage(format);
      downloadDataUrl(url, `pvc_smart_card_front_back.${format === 'image/jpeg' ? 'jpg' : 'png'}`);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-4 sm:p-6 space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-100 text-indigo-700 rounded-lg">
              <CreditCard className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              PVC स्मार्ट कार्ड मेकर व ID क्रॉप (Front & Back)
            </h2>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            आधार कार्ड, पॅन कार्ड, मतदान कार्ड, आयुष्मान कार्डचे पुढील (Front) व मागील (Back) भाग स्वतंत्र किंवा एकत्रित PVC कार्ड फॉरमॅटमध्ये तयार करा.
          </p>
        </div>

        {/* Step Navigator */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveStep('front')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
              activeStep === 'front'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-200'
            }`}
          >
            १. पुढील बाजू (Front)
            {frontImage && <span className="ml-1 text-emerald-300">✓</span>}
          </button>
          <button
            type="button"
            onClick={() => setActiveStep('back')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
              activeStep === 'back'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-200'
            }`}
          >
            २. मागील बाजू (Back)
            {backImage && <span className="ml-1 text-emerald-300">✓</span>}
          </button>
          <button
            type="button"
            onClick={() => setActiveStep('combined')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
              activeStep === 'combined'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-200'
            }`}
          >
            ३. एकत्र PVC कार्ड (Print/Save)
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      {activeStep !== 'combined' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Crop Viewer */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-800">
                  {activeStep === 'front' ? '📌 पुढील बाजू (Front Side) क्रॉप करा' : '📌 मागील बाजू (Back Side) क्रॉप करा'}
                </span>
                <span className="text-[10px] bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded font-mono font-bold">
                  स्टँडर्ड PVC गुणोत्तर (CR80)
                </span>
              </div>

              {/* Quick Auto-Crop Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAutoCropPreset(activeStep)}
                  className="px-2.5 py-1 text-xs bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded shadow-2xs transition-colors flex items-center gap-1"
                  title="ई-आधार कार्डच्या खालच्या बाजूची कार्ड साईज आपोआप निवडा"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  ऑटो क्रॉप (Auto)
                </button>
                <button
                  type="button"
                  onClick={handleExecuteCrop}
                  className="px-3 py-1 text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded shadow-2xs transition-colors flex items-center gap-1"
                >
                  <Crop className="w-3.5 h-3.5" />
                  क्रॉप पूर्ण करा (Save)
                </button>
              </div>
            </div>

            {/* Document Canvas Container */}
            <div
              ref={containerRef}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              className="relative min-h-[420px] max-h-[620px] bg-slate-900 rounded-lg overflow-auto flex items-center justify-center p-4 select-none border border-slate-700"
            >
              {isLoading ? (
                <div className="text-center text-white py-12">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-indigo-400" />
                  <p className="text-xs font-medium">दस्तऐवज लोड होत आहे...</p>
                </div>
              ) : documentImage ? (
                <div className="relative inline-block">
                  <img
                    ref={imgRef}
                    src={documentImage}
                    alt="Document"
                    className="max-w-full max-h-[560px] object-contain shadow-lg"
                    draggable={false}
                  />

                  {/* Interactive Crop Box Overlay */}
                  <div
                    style={{
                      left: `${cropBox.x}px`,
                      top: `${cropBox.y}px`,
                      width: `${cropBox.width}px`,
                      height: `${cropBox.height}px`
                    }}
                    onMouseDown={handleMouseDown}
                    className="absolute border-2 border-amber-400 bg-amber-400/20 cursor-move shadow-2xl rounded-xs ring-1 ring-black/40"
                  >
                    {/* Corner Tag */}
                    <div className="absolute top-1 left-1 bg-amber-500 text-slate-950 text-[9px] font-black px-1 rounded shadow-xs pointer-events-none">
                      {activeStep === 'front' ? 'FRONT SIDE' : 'BACK SIDE'}
                    </div>

                    {/* Resize Handles */}
                    <div
                      onMouseDown={(e) => handleResizeStart(e, 'se')}
                      className="absolute -bottom-2 -right-2 w-4 h-4 bg-amber-400 border border-slate-900 rounded-full cursor-se-resize shadow-sm hover:scale-125 transition-transform"
                    />
                    <div
                      onMouseDown={(e) => handleResizeStart(e, 'sw')}
                      className="absolute -bottom-2 -left-2 w-4 h-4 bg-amber-400 border border-slate-900 rounded-full cursor-sw-resize shadow-sm hover:scale-125 transition-transform"
                    />
                  </div>
                </div>
              ) : (
                <div className="text-center text-slate-400 py-16">
                  <CreditCard className="w-12 h-12 mx-auto mb-3 text-slate-600" />
                  <p className="text-sm font-bold text-slate-300">कोणताही दस्तऐवज निवडलेला नाही</p>
                  <p className="text-xs text-slate-500 mt-1">
                    उजव्या बाजूने ई-आधार, पॅन कार्ड, मतदान कार्डची PDF किंवा फोटो निवडा
                  </p>
                </div>
              )}
            </div>

            {/* PDF Multi-page selector */}
            {pdfPageCount > 1 && (
              <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-xs">
                <span className="font-semibold text-slate-700">
                  PDF मधील पाने: एकूण {pdfPageCount} पाने
                </span>
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: pdfPageCount }, (_, i) => i + 1).map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handlePageChange(num)}
                      className={`px-2.5 py-1 rounded font-bold transition-colors ${
                        selectedPage === num
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      पान {num}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Upload & Live Previews */}
          <div className="lg:col-span-4 space-y-4">
            {/* Upload Box */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
              <label className="font-bold text-xs text-slate-800 block">
                १. कार्ड फाईल निवडा (PDF किंवा इमेज)
              </label>

              <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-indigo-300 hover:border-indigo-500 rounded-lg cursor-pointer bg-white transition-all text-center">
                <Upload className="w-7 h-7 text-indigo-600 mb-1" />
                <span className="text-xs font-bold text-indigo-900">
                  {sourceFile ? sourceFile.name : 'ई-आधार / पॅन कार्ड PDF किंवा फोटो निवडा'}
                </span>
                <span className="text-[10px] text-slate-500 mt-0.5">
                  PDF, JPG, PNG सपोर्टेड
                </span>
                <input
                  type="file"
                  accept="application/pdf,image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              {/* Card Type Selector */}
              <div>
                <label className="font-semibold text-[11px] text-slate-700 block mb-1">
                  कार्डचा प्रकार (Card Type):
                </label>
                <select
                  value={cardType}
                  onChange={(e) => setCardType(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white font-medium"
                >
                  <option value="aadhaar">आधार कार्ड (e-Aadhaar PDF)</option>
                  <option value="pan">पॅन कार्ड (PAN Card)</option>
                  <option value="voter">मतदान ओळखपत्र (Voter ID)</option>
                  <option value="ayushman">आयुष्मान भारत कार्ड (Ayushman Card)</option>
                  <option value="license">ड्रायव्हिंग लायसन्स (Driving License)</option>
                  <option value="other">इतर PVC स्मार्ट कार्ड</option>
                </select>
              </div>
            </div>

            {/* Individual Front & Back Status Cards */}
            <div className="space-y-3">
              {/* Front Preview */}
              <div className="border border-slate-200 rounded-xl p-3 bg-white shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    {frontImage ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <div className="w-2 h-2 rounded-full bg-slate-400" />
                    )}
                    पुढील बाजू (Front Side)
                  </span>
                  {frontImage && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                      क्रॉप झाले
                    </span>
                  )}
                </div>

                {frontImage ? (
                  <div className="space-y-2">
                    <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-100 p-1 flex justify-center">
                      <img src={frontImage} alt="Front" className="max-h-24 object-contain rounded" />
                    </div>
                    {/* User Specific Download Front Side */}
                    <div className="grid grid-cols-3 gap-1 pt-1">
                      <button
                        type="button"
                        onClick={() => downloadDataUrl(frontImage, 'pvc_front_side.jpg')}
                        className="px-2 py-1 bg-slate-800 hover:bg-slate-900 text-white font-bold text-[10px] rounded transition-colors text-center"
                      >
                        JPG
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadDataUrl(frontImage, 'pvc_front_side.png')}
                        className="px-2 py-1 bg-slate-800 hover:bg-slate-900 text-white font-bold text-[10px] rounded transition-colors text-center"
                      >
                        PNG
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadSideAsPdf('front')}
                        className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] rounded transition-colors text-center"
                      >
                        PDF
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 italic py-2 text-center bg-slate-50 rounded">
                    पुढील बाजू अजून क्रॉप केलेली नाही
                  </p>
                )}
              </div>

              {/* Back Preview */}
              <div className="border border-slate-200 rounded-xl p-3 bg-white shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    {backImage ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <div className="w-2 h-2 rounded-full bg-slate-400" />
                    )}
                    मागील बाजू (Back Side)
                  </span>
                  {backImage && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                      क्रॉप झाले
                    </span>
                  )}
                </div>

                {backImage ? (
                  <div className="space-y-2">
                    <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-100 p-1 flex justify-center">
                      <img src={backImage} alt="Back" className="max-h-24 object-contain rounded" />
                    </div>
                    {/* User Specific Download Back Side */}
                    <div className="grid grid-cols-3 gap-1 pt-1">
                      <button
                        type="button"
                        onClick={() => downloadDataUrl(backImage, 'pvc_back_side.jpg')}
                        className="px-2 py-1 bg-slate-800 hover:bg-slate-900 text-white font-bold text-[10px] rounded transition-colors text-center"
                      >
                        JPG
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadDataUrl(backImage, 'pvc_back_side.png')}
                        className="px-2 py-1 bg-slate-800 hover:bg-slate-900 text-white font-bold text-[10px] rounded transition-colors text-center"
                      >
                        PNG
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadSideAsPdf('back')}
                        className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] rounded transition-colors text-center"
                      >
                        PDF
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 italic py-2 text-center bg-slate-50 rounded">
                    मागील बाजू अजून क्रॉप केलेली नाही
                  </p>
                )}
              </div>
            </div>

            {/* Jump to Combined View */}
            {(frontImage || backImage) && (
              <button
                type="button"
                onClick={() => setActiveStep('combined')}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5"
              >
                <Layers className="w-4 h-4" />
                दोन्ही बाजू एकत्र पहा व प्रिंट करा →
              </button>
            )}
          </div>
        </div>
      ) : (
        /* STEP 3: COMBINED PVC CARD PRINT & DOWNLOAD VIEW */
        <div className="space-y-6">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                एकत्रित PVC कार्ड प्रिव्ह्यू (Front & Back Side Aligned)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                अधिकृत CR80 मानक (85.60 मिमी × 53.98 मिमी). फोटो प्रिंटर किंवा PVC कार्ड प्रिंटरवर थेट प्रिंट किंवा सेव्ह करा.
              </p>
            </div>

            {/* Download Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleDownloadCombinedImage('image/jpeg')}
                className="px-3 py-2 bg-slate-900 hover:bg-black text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                JPG डाउनलोड
              </button>
              <button
                type="button"
                onClick={() => handleDownloadCombinedImage('image/png')}
                className="px-3 py-2 bg-slate-900 hover:bg-black text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                PNG डाउनलोड
              </button>
              <button
                type="button"
                onClick={downloadCombinedAsPdf}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <FileText className="w-3.5 h-3.5" />
                A4 PDF डाउनलोड
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <Printer className="w-3.5 h-3.5" />
                थेट प्रिंट करा
              </button>
            </div>
          </div>

          {/* Combined Visual Sheet Preview */}
          <div className="border border-slate-300 rounded-xl p-8 bg-slate-200 flex flex-col items-center justify-center min-h-[380px]">
            <div className="bg-white p-6 rounded-lg shadow-xl border border-slate-300 flex flex-col sm:flex-row items-center gap-6">
              {/* Front Side */}
              <div className="space-y-1.5 text-center">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  पुढील बाजू (Front Side)
                </span>
                <div
                  className={`w-[290px] h-[183px] bg-slate-100 border border-slate-300 overflow-hidden flex items-center justify-center ${
                    roundedCorners ? 'rounded-xl' : 'rounded-none'
                  } shadow-md`}
                >
                  {frontImage ? (
                    <img src={frontImage} alt="Front" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xs text-slate-400">पुढील बाजू उपलब्ध नाही</span>
                  )}
                </div>
                <span className="text-[10px] text-slate-400 font-mono">८५.६ मिमी × ५४.० मिमी</span>
              </div>

              {/* Back Side */}
              <div className="space-y-1.5 text-center">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  मागील बाजू (Back Side)
                </span>
                <div
                  className={`w-[290px] h-[183px] bg-slate-100 border border-slate-300 overflow-hidden flex items-center justify-center ${
                    roundedCorners ? 'rounded-xl' : 'rounded-none'
                  } shadow-md`}
                >
                  {backImage ? (
                    <img src={backImage} alt="Back" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xs text-slate-400">मागील बाजू उपलब्ध नाही</span>
                  )}
                </div>
                <span className="text-[10px] text-slate-400 font-mono">८५.६ मिमी × ५४.० मिमी</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
