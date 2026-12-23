import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  CreditCard,
  Upload,
  Download,
  Printer,
  RotateCw,
  Crop,
  Check,
  Layers,
  FileText,
  RefreshCw,
  Maximize2,
  Lock,
  Unlock,
  ArrowLeftRight,
  Sliders,
  KeyRound,
  AlertCircle,
  Sparkles,
  Copy
} from 'lucide-react';
import { PDFDocument, rgb } from 'pdf-lib';
import {
  renderPdfPageToDataUrl,
  getPdfPageCount,
  isPdfPasswordError
} from '../../utils/pdfWorker';
import {
  cropImageToDataUrl,
  downloadBlob,
  downloadDataUrl,
  loadImage,
  rotateImage90,
  CropRect
} from '../../utils/imageProcessors';

export interface GovCardPreset {
  id: string;
  label: string;
  shortLabel: string;
  sub: string;
  accent: string;
  passwordHint?: string;
  frontBox: { x: number; y: number; w: number; h: number }; // fractions of natural image
  backBox: { x: number; y: number; w: number; h: number };
  pageForBack?: number;
}

const CR80_RATIO = 85.6 / 53.98; // ~1.5858 (ISO/IEC 7810 ID-1)
const CARD_DPI_W = 1012; // 85.6mm at 300 DPI
const CARD_DPI_H = 638;  // 53.98mm at 300 DPI
const CARD_PT_W = 242.65; // 85.6mm in PDF points
const CARD_PT_H = 153.01; // 53.98mm in PDF points

const GOV_CARD_PRESETS: GovCardPreset[] = [
  {
    id: 'aadhaar',
    label: 'आधार कार्ड (e-Aadhaar)',
    shortLabel: 'आधार',
    sub: 'UIDAI PDF / Photo',
    accent: 'bg-orange-600',
    passwordHint: 'e-Aadhaar पासवर्ड: नावाची पहिली 4 अक्षरे (CAPITAL) + जन्मवर्ष (उदा. RAHU1995)',
    frontBox: { x: 0.068, y: 0.675, w: 0.425, h: 0.235 },
    backBox: { x: 0.506, y: 0.675, w: 0.425, h: 0.235 }
  },
  {
    id: 'pan-nsdl',
    label: 'पॅन कार्ड (NSDL e-PAN)',
    shortLabel: 'PAN NSDL',
    sub: 'Protean / NSDL',
    accent: 'bg-sky-700',
    passwordHint: 'e-PAN पासवर्ड: तुमची पूर्ण जन्मतारीख DDMMYYYY (उदा. 15081995)',
    frontBox: { x: 0.06, y: 0.72, w: 0.42, h: 0.21 },
    backBox: { x: 0.52, y: 0.72, w: 0.42, h: 0.21 }
  },
  {
    id: 'pan-uti',
    label: 'पॅन कार्ड (UTIITSL)',
    shortLabel: 'PAN UTI',
    sub: 'UTIITSL e-PAN',
    accent: 'bg-cyan-700',
    passwordHint: 'UTI e-PAN पासवर्ड: जन्मतारीख DDMMYYYY',
    frontBox: { x: 0.05, y: 0.72, w: 0.43, h: 0.215 },
    backBox: { x: 0.52, y: 0.72, w: 0.43, h: 0.215 }
  },
  {
    id: 'voter',
    label: 'मतदान कार्ड (e-EPIC)',
    shortLabel: 'मतदान',
    sub: 'NVSP / Voter ID',
    accent: 'bg-emerald-700',
    frontBox: { x: 0.065, y: 0.125, w: 0.415, h: 0.205 },
    backBox: { x: 0.52, y: 0.125, w: 0.415, h: 0.205 }
  },
  {
    id: 'dl',
    label: 'ड्रायव्हिंग लायसन्स (DL)',
    shortLabel: 'DL',
    sub: 'Parivahan / mParivahan',
    accent: 'bg-indigo-700',
    frontBox: { x: 0.08, y: 0.15, w: 0.84, h: 0.36 },
    backBox: { x: 0.08, y: 0.53, w: 0.84, h: 0.36 }
  },
  {
    id: 'ayushman',
    label: 'आयुष्मान भारत (PM-JAY)',
    shortLabel: 'आयुष्मान',
    sub: 'NHA Golden Card',
    accent: 'bg-amber-600',
    frontBox: { x: 0.08, y: 0.12, w: 0.84, h: 0.37 },
    backBox: { x: 0.08, y: 0.52, w: 0.84, h: 0.37 }
  },
  {
    id: 'eshram',
    label: 'ई-श्रम कार्ड (e-Shram)',
    shortLabel: 'ई-श्रम',
    sub: 'MoLE UAN Card',
    accent: 'bg-rose-700',
    frontBox: { x: 0.06, y: 0.2, w: 0.43, h: 0.22 },
    backBox: { x: 0.51, y: 0.2, w: 0.43, h: 0.22 }
  },
  {
    id: 'abha',
    label: 'आभा हेल्थ कार्ड (ABHA)',
    shortLabel: 'ABHA',
    sub: 'Ayushman Health ID',
    accent: 'bg-teal-700',
    frontBox: { x: 0.1, y: 0.16, w: 0.8, h: 0.35 },
    backBox: { x: 0.1, y: 0.53, w: 0.8, h: 0.35 }
  },
  {
    id: 'ration',
    label: 'रेशन कार्ड (Ration)',
    shortLabel: 'रेशन',
    sub: 'Smart / e-Ration',
    accent: 'bg-violet-700',
    frontBox: { x: 0.06, y: 0.1, w: 0.88, h: 0.4 },
    backBox: { x: 0.06, y: 0.52, w: 0.88, h: 0.4 }
  },
  {
    id: 'farmer',
    label: 'किसान / फार्मर आयडी',
    shortLabel: 'किसान ID',
    sub: 'AgriStack / PM-Kisan',
    accent: 'bg-green-700',
    frontBox: { x: 0.08, y: 0.14, w: 0.84, h: 0.36 },
    backBox: { x: 0.08, y: 0.52, w: 0.84, h: 0.36 }
  },
  {
    id: 'custom',
    label: 'इतर कार्ड (Custom)',
    shortLabel: 'कस्टम',
    sub: 'Student / Employee / ID',
    accent: 'bg-slate-700',
    frontBox: { x: 0.12, y: 0.18, w: 0.76, h: 0.38 },
    backBox: { x: 0.12, y: 0.44, w: 0.76, h: 0.38 }
  }
];

type SheetLayoutMode = 'single-pair' | 'a4-2' | 'a4-4' | 'a4-5';

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export const PvcCardMakerTool: React.FC = () => {
  const [cardType, setCardType] = useState<string>('aadhaar');
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [documentImage, setDocumentImage] = useState<string>('');
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pdfPassword, setPdfPassword] = useState<string>('');
  const [needsPassword, setNeedsPassword] = useState<boolean>(false);
  const [passwordError, setPasswordError] = useState<string>('');
  const [pdfPageCount, setPdfPageCount] = useState<number>(1);
  const [selectedPage, setSelectedPage] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Workflow step
  const [activeStep, setActiveStep] = useState<'front' | 'back' | 'sheet'>('front');
  const [frontImage, setFrontImage] = useState<string>('');
  const [backImage, setBackImage] = useState<string>('');

  // Cropper state
  const [cropBox, setCropBox] = useState<CropRect>({ x: 32, y: 32, width: 280, height: 177 });
  const [aspectLocked, setAspectLocked] = useState<boolean>(true);
  const dragStateRef = useRef<{
    mode: 'move' | 'nw' | 'ne' | 'sw' | 'se' | null;
    startX: number;
    startY: number;
    initial: CropRect;
  }>({ mode: null, startX: 0, startY: 0, initial: { x: 0, y: 0, width: 0, height: 0 } });

  // Enhancement controls
  const [brightness, setBrightness] = useState<number>(100);
  const [contrast, setContrast] = useState<number>(100);
  const [saturation, setSaturation] = useState<number>(100);
  const [grayscale, setGrayscale] = useState<boolean>(false);
  const [showEnhance, setShowEnhance] = useState<boolean>(false);

  // Sheet / Print settings
  const [layoutMode, setLayoutMode] = useState<SheetLayoutMode>('single-pair');
  const [roundedCorners, setRoundedCorners] = useState<boolean>(true);
  const [showCutBorder, setShowCutBorder] = useState<boolean>(true);
  const [showCropMarks, setShowCropMarks] = useState<boolean>(true);
  const [cardGapMm, setCardGapMm] = useState<number>(6);
  const [sheetPreviewUrl, setSheetPreviewUrl] = useState<string>('');

  const imgRef = useRef<HTMLImageElement>(null);
  const activePreset = GOV_CARD_PRESETS.find((p) => p.id === cardType) || GOV_CARD_PRESETS[0];

  const loadPdfWithPassword = useCallback(
    async (bytes: Uint8Array, password: string, pageNum: number) => {
      setIsLoading(true);
      setErrorMsg('');
      setPasswordError('');
      try {
        const count = await getPdfPageCount(bytes, password || undefined);
        setPdfPageCount(count);
        const safePage = Math.min(Math.max(1, pageNum), count);
        setSelectedPage(safePage);
        // Render at high 3.0 scale so PVC card text & QR code stay razor-sharp at 300 DPI!
        const rendered = await renderPdfPageToDataUrl(
          bytes,
          safePage,
          2.6,
          'image/png',
          1,
          { password: password || undefined }
        );
        setDocumentImage(rendered.dataUrl);
        setNeedsPassword(false);
      } catch (err) {
        const pwErr = isPdfPasswordError(err);
        if (pwErr) {
          setNeedsPassword(true);
          setPasswordError(
            pwErr === 'incorrect'
              ? 'चुकीचा पासवर्ड! कृपया पुन्हा तपासून अचूक पासवर्ड टाका.'
              : 'ही PDF पासवर्डने सुरक्षित आहे. उघडण्यासाठी पासवर्ड टाका.'
          );
        } else {
          setErrorMsg('PDF लोड करताना अडचण आली. कृपया वैध PDF फाईल निवडा.');
        }
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setSourceFile(file);
    setErrorMsg('');
    setPasswordError('');
    setNeedsPassword(false);
    setPdfPassword('');
    setActiveStep('front');

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (isPdf) {
      try {
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        setPdfBytes(bytes);
        await loadPdfWithPassword(bytes, '', 1);
      } catch {
        setErrorMsg('फाईल वाचताना त्रुटी आली.');
      }
    } else if (file.type.startsWith('image/')) {
      setIsLoading(true);
      setPdfBytes(null);
      setPdfPageCount(1);
      const reader = new FileReader();
      reader.onload = () => {
        setDocumentImage(reader.result as string);
        setIsLoading(false);
      };
      reader.onerror = () => {
        setErrorMsg('इमेज वाचताना त्रुटी आली.');
        setIsLoading(false);
      };
      reader.readAsDataURL(file);
    } else {
      setErrorMsg('कृपया फक्त PDF, JPG किंवा PNG फाईल निवडा.');
    }
  };

  const handleUnlockPdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pdfBytes || !pdfPassword.trim()) return;
    await loadPdfWithPassword(pdfBytes, pdfPassword.trim(), 1);
  };

  const handlePageChange = async (pageNum: number) => {
    if (!pdfBytes) return;
    await loadPdfWithPassword(pdfBytes, pdfPassword.trim(), pageNum);
  };

  // Position crop box from current preset on the rendered image
  const placePresetBox = useCallback(
    (side: 'front' | 'back', presetId?: string) => {
      const img = imgRef.current;
      if (!img || img.clientWidth === 0 || img.clientHeight === 0) return;
      const preset = GOV_CARD_PRESETS.find((p) => p.id === (presetId ?? cardType)) || activePreset;
      const box = side === 'front' ? preset.frontBox : preset.backBox;

      const cw = img.clientWidth;
      const ch = img.clientHeight;
      let w = Math.min(cw - 8, Math.max(80, box.w * cw));
      let h = aspectLocked ? w / CR80_RATIO : Math.min(ch - 8, Math.max(50, box.h * ch));
      if (h > ch - 8) {
        h = ch - 8;
        if (aspectLocked) w = h * CR80_RATIO;
      }
      const x = Math.min(Math.max(0, box.x * cw), Math.max(0, cw - w));
      const y = Math.min(Math.max(0, box.y * ch), Math.max(0, ch - h));
      setCropBox({ x, y, width: w, height: h });
    },
    [cardType, activePreset, aspectLocked]
  );

  const handleImageLoad = () => {
    placePresetBox(activeStep === 'back' ? 'back' : 'front');
  };

  // Pointer drag / resize (works seamlessly on desktop mouse & mobile touch!)
  const startPointerAction = (
    e: React.PointerEvent,
    mode: 'move' | 'nw' | 'ne' | 'sw' | 'se'
  ) => {
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStateRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      initial: { ...cropBox }
    };
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st.mode || !imgRef.current) return;
      const maxW = imgRef.current.clientWidth;
      const maxH = imgRef.current.clientHeight;
      const dx = e.clientX - st.startX;
      const dy = e.clientY - st.startY;
      const init = st.initial;

      if (st.mode === 'move') {
        setCropBox({
          x: Math.min(Math.max(0, init.x + dx), Math.max(0, maxW - init.width)),
          y: Math.min(Math.max(0, init.y + dy), Math.max(0, maxH - init.height)),
          width: init.width,
          height: init.height
        });
        return;
      }

      let x = init.x;
      let y = init.y;
      let w = init.width;
      let h = init.height;
      const minW = 70;

      if (st.mode === 'se') {
        w = Math.min(maxW - init.x, Math.max(minW, init.width + dx));
        h = aspectLocked ? w / CR80_RATIO : Math.min(maxH - init.y, Math.max(45, init.height + dy));
        if (aspectLocked && y + h > maxH) {
          h = maxH - y;
          w = h * CR80_RATIO;
        }
      } else if (st.mode === 'sw') {
        const right = init.x + init.width;
        w = Math.min(right, Math.max(minW, init.width - dx));
        h = aspectLocked ? w / CR80_RATIO : Math.min(maxH - init.y, Math.max(45, init.height + dy));
        if (aspectLocked && y + h > maxH) {
          h = maxH - y;
          w = h * CR80_RATIO;
        }
        x = right - w;
      } else if (st.mode === 'ne') {
        const bottom = init.y + init.height;
        w = Math.min(maxW - init.x, Math.max(minW, init.width + dx));
        h = aspectLocked ? w / CR80_RATIO : Math.min(bottom, Math.max(45, init.height - dy));
        if (aspectLocked && bottom - h < 0) {
          h = bottom;
          w = h * CR80_RATIO;
        }
        y = bottom - h;
      } else if (st.mode === 'nw') {
        const right = init.x + init.width;
        const bottom = init.y + init.height;
        w = Math.min(right, Math.max(minW, init.width - dx));
        h = aspectLocked ? w / CR80_RATIO : Math.min(bottom, Math.max(45, init.height - dy));
        if (aspectLocked && bottom - h < 0) {
          h = bottom;
          w = h * CR80_RATIO;
        }
        x = right - w;
        y = bottom - h;
      }

      setCropBox({ x, y, width: w, height: h });
    };

    const onUp = () => {
      dragStateRef.current.mode = null;
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [aspectLocked]);

  const handleRotateSource = async () => {
    if (!documentImage) return;
    setIsLoading(true);
    try {
      const rotated = await rotateImage90(documentImage, true);
      setDocumentImage(rotated);
    } catch {
      setErrorMsg('इमेज फिरवताना त्रुटी आली.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCropActiveSide = async (advance = true) => {
    if (!imgRef.current || !documentImage) return;
    const img = imgRef.current;
    const scaleX = img.naturalWidth / img.clientWidth;
    const scaleY = img.naturalHeight / img.clientHeight;
    const rect: CropRect = {
      x: cropBox.x * scaleX,
      y: cropBox.y * scaleY,
      width: cropBox.width * scaleX,
      height: cropBox.height * scaleY
    };

    try {
      const cropped = await cropImageToDataUrl(
        documentImage,
        rect,
        'image/png',
        1,
        { brightness, contrast, saturation, grayscale },
        { width: CARD_DPI_W, height: CARD_DPI_H }
      );
      if (activeStep === 'front') {
        setFrontImage(cropped);
        if (advance) {
          setActiveStep('back');
          setTimeout(() => placePresetBox('back'), 30);
        }
      } else if (activeStep === 'back') {
        setBackImage(cropped);
        if (advance) setActiveStep('sheet');
      }
    } catch {
      setErrorMsg('कार्ड क्रॉप करताना त्रुटी आली.');
    }
  };

  const handleAutoCropBoth = async () => {
    if (!documentImage || !imgRef.current) return;
    const natW = imgRef.current.naturalWidth;
    const natH = imgRef.current.naturalHeight;
    const opts = { brightness, contrast, saturation, grayscale };
    try {
      const f = activePreset.frontBox;
      const b = activePreset.backBox;
      const fRect = { x: f.x * natW, y: f.y * natH, width: f.w * natW, height: f.h * natH };
      const bRect = { x: b.x * natW, y: b.y * natH, width: b.w * natW, height: b.h * natH };
      const [fImg, bImg] = await Promise.all([
        cropImageToDataUrl(documentImage, fRect, 'image/png', 1, opts, { width: CARD_DPI_W, height: CARD_DPI_H }),
        cropImageToDataUrl(documentImage, bRect, 'image/png', 1, opts, { width: CARD_DPI_W, height: CARD_DPI_H })
      ]);
      setFrontImage(fImg);
      setBackImage(bImg);
      setActiveStep('sheet');
    } catch {
      setErrorMsg('ऑटो-क्रॉप करताना त्रुटी आली.');
    }
  };

  // Build printable sheet canvas (300 DPI for exact CR-80 print dimensions!)
  const renderSheetCanvas = useCallback(
    async (dpiScale = 1): Promise<HTMLCanvasElement> => {
      const isA4 = layoutMode !== 'single-pair';
      // 300 DPI A4 = 2480 x 3508 px; scaled down for fast UI preview
      const pxPerMm = (300 / 25.4) * dpiScale;
      const cardW = Math.round(85.6 * pxPerMm);
      const cardH = Math.round(53.98 * pxPerMm);
      const gap = Math.round(cardGapMm * pxPerMm);
      const cornerR = roundedCorners ? Math.round(3.18 * pxPerMm) : 0;

      const canvas = document.createElement('canvas');
      if (isA4) {
        canvas.width = Math.round(210 * pxPerMm);
        canvas.height = Math.round(297 * pxPerMm);
      } else {
        const pad = Math.round(6 * pxPerMm);
        canvas.width = cardW * 2 + gap + pad * 2;
        canvas.height = cardH + pad * 2;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const frontEl = frontImage ? await loadImage(frontImage) : null;
      const backEl = backImage ? await loadImage(backImage) : null;

      const drawCard = (img: HTMLImageElement | null, x: number, y: number, label: string) => {
        ctx.save();
        drawRoundedRectPath(ctx, x, y, cardW, cardH, cornerR);
        ctx.fillStyle = '#f8fafc';
        ctx.fill();
        ctx.clip();
        if (img) {
          ctx.drawImage(img, x, y, cardW, cardH);
        } else {
          ctx.fillStyle = '#94a3b8';
          ctx.font = `600 ${Math.round(4 * pxPerMm)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(label, x + cardW / 2, y + cardH / 2);
        }
        ctx.restore();

        if (showCutBorder) {
          ctx.save();
          drawRoundedRectPath(ctx, x, y, cardW, cardH, cornerR);
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = Math.max(1, 0.25 * pxPerMm);
          ctx.setLineDash([Math.max(4, 2 * pxPerMm), Math.max(3, 1.5 * pxPerMm)]);
          ctx.stroke();
          ctx.restore();
        }

        if (showCropMarks) {
          const m = Math.round(3 * pxPerMm);
          ctx.save();
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = Math.max(1, 0.22 * pxPerMm);
          const corners = [
            [x, y, -1, -1],
            [x + cardW, y, 1, -1],
            [x, y + cardH, -1, 1],
            [x + cardW, y + cardH, 1, 1]
          ];
          for (const [cx, cy, sx, sy] of corners) {
            ctx.beginPath();
            ctx.moveTo(cx + sx * 1, cy);
            ctx.lineTo(cx + sx * m, cy);
            ctx.moveTo(cx, cy + sy * 1);
            ctx.lineTo(cx, cy + sy * m);
            ctx.stroke();
          }
          ctx.restore();
        }
      };

      if (!isA4) {
        const pad = Math.round(6 * pxPerMm);
        drawCard(frontEl, pad, pad, 'FRONT SIDE');
        drawCard(backEl, pad + cardW + gap, pad, 'BACK SIDE');
      } else {
        const copies = layoutMode === 'a4-2' ? 2 : layoutMode === 'a4-4' ? 4 : 5;
        const totalRowW = cardW * 2 + gap;
        const startX = Math.round((canvas.width - totalRowW) / 2);
        const startY = Math.round(10 * pxPerMm);
        const rowGap = copies === 5 ? Math.round(3.5 * pxPerMm) : Math.round(10 * pxPerMm);

        for (let r = 0; r < copies; r++) {
          const y = startY + r * (cardH + rowGap);
          if (y + cardH > canvas.height - 4 * pxPerMm) break;
          drawCard(frontEl, startX, y, 'FRONT');
          drawCard(backEl, startX + cardW + gap, y, 'BACK');
        }
      }

      return canvas;
    },
    [frontImage, backImage, layoutMode, roundedCorners, showCutBorder, showCropMarks, cardGapMm]
  );

  // Refresh live preview whenever sheet settings change
  useEffect(() => {
    if (activeStep !== 'sheet') return;
    let cancelled = false;
    (async () => {
      try {
        const canvas = await renderSheetCanvas(0.45);
        if (!cancelled) {
          setSheetPreviewUrl(canvas.toDataURL('image/png'));
        }
      } catch {
        // ignore transient preview failures
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeStep, renderSheetCanvas]);

  const handleDownloadSheetImage = async (format: 'image/png' | 'image/jpeg') => {
    try {
      const canvas = await renderSheetCanvas(1);
      const url = canvas.toDataURL(format, 0.96);
      downloadDataUrl(url, `pvc_${cardType}_${layoutMode}.${format === 'image/png' ? 'png' : 'jpg'}`);
    } catch {
      setErrorMsg('शीट डाउनलोड करताना त्रुटी आली.');
    }
  };

  const handleDownloadA4Pdf = async () => {
    if (!frontImage && !backImage) return;
    try {
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([595.28, 841.89]); // exact A4 points
      const copies =
        layoutMode === 'single-pair' ? 1 : layoutMode === 'a4-2' ? 2 : layoutMode === 'a4-4' ? 4 : 5;
      const gapPt = cardGapMm * 2.83465;
      const rowW = CARD_PT_W * 2 + gapPt;
      const startX = (595.28 - rowW) / 2;
      const topMargin = copies === 5 ? 24 : 48;
      const rowGapPt = copies === 5 ? 9 : 28;

      const frontPng = frontImage ? await pdfDoc.embedPng(frontImage) : null;
      const backPng = backImage ? await pdfDoc.embedPng(backImage) : null;

      for (let r = 0; r < copies; r++) {
        const y = 841.89 - topMargin - CARD_PT_H - r * (CARD_PT_H + rowGapPt);
        if (y < 14) break;
        if (frontPng) {
          page.drawImage(frontPng, { x: startX, y, width: CARD_PT_W, height: CARD_PT_H });
        }
        if (backPng) {
          page.drawImage(backPng, { x: startX + CARD_PT_W + gapPt, y, width: CARD_PT_W, height: CARD_PT_H });
        }
        if (showCutBorder) {
          const borderOpts = {
            width: CARD_PT_W,
            height: CARD_PT_H,
            borderColor: rgb(0.35, 0.4, 0.48),
            borderWidth: 0.6,
            borderDashArray: [3, 2]
          };
          if (frontPng) page.drawRectangle({ x: startX, y, ...borderOpts });
          if (backPng) page.drawRectangle({ x: startX + CARD_PT_W + gapPt, y, ...borderOpts });
        }
      }

      const bytes = await pdfDoc.save();
      downloadBlob(
        new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }),
        `pvc_${cardType}_CR80_${layoutMode}.pdf`
      );
    } catch {
      setErrorMsg('A4 PDF तयार करताना त्रुटी आली.');
    }
  };

  const handlePrintSheet = async () => {
    const canvas = await renderSheetCanvas(1);
    const dataUrl = canvas.toDataURL('image/png');
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) return;
    doc.open();
    doc.write(`<!doctype html><html><head><title>PVC Print</title><style>
      @page { size: A4 portrait; margin: 0; }
      body { margin: 0; display: flex; justify-content: center; align-items: flex-start; background: #fff; }
      img { width: ${layoutMode === 'single-pair' ? '185mm' : '210mm'}; height: auto; display: block; }
    </style></head><body><img src="${dataUrl}" /></body></html>`);
    doc.close();
    iframe.onload = () => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => document.body.removeChild(iframe), 1500);
    };
  };

  const previewFilter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${grayscale ? 0 : saturation}%)`;

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            PVC स्मार्ट कार्ड मेकर व सर्व शासकीय ID क्रॉप
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            मानक CR-80 साईज · 85.6 × 53.98 मिमी · 300 DPI प्रिंट · पासवर्ड PDF सपोर्ट
          </p>
        </div>

        {/* Step Segmented Control */}
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start lg:self-auto">
          <button
            type="button"
            onClick={() => {
              setActiveStep('front');
              setTimeout(() => placePresetBox('front'), 20);
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
              activeStep === 'front' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            १. पुढील बाजू
            {frontImage && <Check className="w-3.5 h-3.5 text-emerald-600" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveStep('back');
              setTimeout(() => placePresetBox('back'), 20);
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
              activeStep === 'back' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            २. मागील बाजू
            {backImage && <Check className="w-3.5 h-3.5 text-emerald-600" />}
          </button>
          <button
            type="button"
            onClick={() => setActiveStep('sheet')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeStep === 'sheet' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ३. A4 शीट व प्रिंट
          </button>
        </div>
      </div>

      {/* All Indian Gov ID Card Selector Strip */}
      <div className="px-5 py-3 bg-slate-50 border-b border-slate-200">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-slate-700">
            भारतीय शासकीय ID कार्ड निवडा
          </span>
          <span className="text-[11px] text-slate-500">{activePreset.label}</span>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {GOV_CARD_PRESETS.map((preset) => {
            const active = cardType === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setCardType(preset.id);
                  if (documentImage && activeStep !== 'sheet') {
                    placePresetBox(activeStep, preset.id);
                  }
                }}
                className={`px-3 py-1.5 rounded-lg border text-left transition-colors shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                }`}
              >
                <div className="text-xs font-semibold whitespace-nowrap">{preset.shortLabel}</div>
                <div className={`text-[10px] whitespace-nowrap ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                  {preset.sub}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline Error Banner */}
      {errorMsg && (
        <div className="mx-5 mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Step 1 & 2: Interactive Crop Workspace */}
      {activeStep !== 'sheet' ? (
        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Crop Canvas */}
          <div className="lg:col-span-8 space-y-3">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setAspectLocked((v) => !v)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border flex items-center gap-1 cursor-pointer ${
                    aspectLocked
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {aspectLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  CR-80 लॉक
                </button>
                <button
                  type="button"
                  disabled={!documentImage}
                  onClick={handleRotateSource}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  90° फिरवा
                </button>
                <button
                  type="button"
                  onClick={() => setShowEnhance((v) => !v)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border flex items-center gap-1 cursor-pointer ${
                    showEnhance
                      ? 'bg-slate-100 text-slate-900 border-slate-400'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  क्वालिटी / रंग
                </button>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  disabled={!documentImage}
                  onClick={() => placePresetBox(activeStep)}
                  className="px-2.5 py-1.5 text-xs font-semibold rounded-md border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  प्रीसेट बॉक्स
                </button>
                <button
                  type="button"
                  disabled={!documentImage}
                  onClick={handleAutoCropBoth}
                  className="px-2.5 py-1.5 text-xs font-semibold rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  दोन्ही ऑटो क्रॉप
                </button>
                <button
                  type="button"
                  disabled={!documentImage}
                  onClick={() => handleCropActiveSide(true)}
                  className="px-3.5 py-1.5 text-xs font-semibold rounded-md bg-slate-900 hover:bg-slate-800 text-white disabled:opacity-40 flex items-center gap-1.5 cursor-pointer"
                >
                  <Crop className="w-3.5 h-3.5" />
                  {activeStep === 'front' ? 'Front सेव्ह करा' : 'Back सेव्ह करा'}
                </button>
              </div>
            </div>

            {/* Optional Image Enhancement Bar */}
            {showEnhance && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                <label className="space-y-1">
                  <div className="flex justify-between text-slate-700">
                    <span>ब्राइटनेस</span>
                    <span className="font-mono tabular-nums">{brightness}%</span>
                  </div>
                  <input
                    type="range"
                    min={60}
                    max={170}
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className="w-full accent-slate-900"
                  />
                </label>
                <label className="space-y-1">
                  <div className="flex justify-between text-slate-700">
                    <span>कॉन्ट्रास्ट</span>
                    <span className="font-mono tabular-nums">{contrast}%</span>
                  </div>
                  <input
                    type="range"
                    min={70}
                    max={190}
                    value={contrast}
                    onChange={(e) => setContrast(Number(e.target.value))}
                    className="w-full accent-slate-900"
                  />
                </label>
                <label className="space-y-1">
                  <div className="flex justify-between text-slate-700">
                    <span>रंग गडदपणा</span>
                    <span className="font-mono tabular-nums">{saturation}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={180}
                    value={saturation}
                    onChange={(e) => setSaturation(Number(e.target.value))}
                    className="w-full accent-slate-900"
                  />
                </label>
                <div className="flex items-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBrightness(112);
                      setContrast(122);
                      setSaturation(110);
                      setGrayscale(false);
                    }}
                    className="flex-1 py-1.5 px-2 bg-slate-900 text-white rounded text-[11px] font-semibold cursor-pointer"
                  >
                    ऑटो क्लीन
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBrightness(100);
                      setContrast(100);
                      setSaturation(100);
                      setGrayscale(false);
                    }}
                    className="py-1.5 px-2 bg-white border border-slate-300 text-slate-700 rounded text-[11px] font-semibold cursor-pointer"
                  >
                    रीसेट
                  </button>
                </div>
              </div>
            )}

            {/* Password Unlock Form (Inline) */}
            {needsPassword && (
              <form
                onSubmit={handleUnlockPdf}
                className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-3"
              >
                <div className="flex items-start gap-2.5">
                  <KeyRound className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-950">
                    <div className="font-bold">{passwordError}</div>
                    {activePreset.passwordHint && (
                      <div className="text-amber-800 mt-0.5">{activePreset.passwordHint}</div>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={pdfPassword}
                    onChange={(e) => setPdfPassword(e.target.value)}
                    placeholder="PDF पासवर्ड येथे टाका..."
                    className="flex-1 px-3 py-2 text-xs border border-amber-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    type="submit"
                    disabled={!pdfPassword.trim() || isLoading}
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
                  >
                    अनलॉक करा
                  </button>
                </div>
              </form>
            )}

            {/* Main Interactive Canvas */}
            <div className="relative min-h-[430px] max-h-[640px] bg-slate-900 rounded-xl overflow-auto flex items-center justify-center p-4 select-none touch-none">
              {isLoading ? (
                <div className="text-center text-white py-16">
                  <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-2 text-slate-300" />
                  <p className="text-xs text-slate-300">दस्तऐवज तयार होत आहे...</p>
                </div>
              ) : documentImage ? (
                <div className="relative inline-block">
                  <img
                    ref={imgRef}
                    src={documentImage}
                    alt="Document for PVC crop"
                    onLoad={handleImageLoad}
                    style={{ filter: previewFilter }}
                    className="max-w-full max-h-[580px] object-contain block"
                    draggable={false}
                  />

                  {/* Crop Box with 4 corner resize handles & rule-of-thirds grid */}
                  <div
                    style={{
                      left: `${cropBox.x}px`,
                      top: `${cropBox.y}px`,
                      width: `${cropBox.width}px`,
                      height: `${cropBox.height}px`,
                      boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.58)'
                    }}
                    onPointerDown={(e) => startPointerAction(e, 'move')}
                    className="absolute border-2 border-amber-400 cursor-move"
                  >
                    {/* Rule of thirds alignment guides */}
                    <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 opacity-35">
                      <div className="border-r border-b border-white/70" />
                      <div className="border-r border-b border-white/70" />
                      <div className="border-b border-white/70" />
                      <div className="border-r border-b border-white/70" />
                      <div className="border-r border-b border-white/70" />
                      <div className="border-b border-white/70" />
                      <div className="border-r border-white/70" />
                      <div className="border-r border-white/70" />
                      <div />
                    </div>

                    <div className="absolute -top-6 left-0 bg-amber-400 text-slate-950 text-[10px] font-bold px-1.5 py-0.5 rounded-t whitespace-nowrap pointer-events-none">
                      {activeStep === 'front' ? 'FRONT SIDE' : 'BACK SIDE'} · 85.6×54mm
                    </div>

                    {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                      <div
                        key={corner}
                        onPointerDown={(e) => startPointerAction(e, corner)}
                        className={`absolute w-4 h-4 bg-white border-2 border-amber-500 rounded-sm shadow touch-none ${
                          corner === 'nw'
                            ? '-top-2 -left-2 cursor-nwse-resize'
                            : corner === 'ne'
                              ? '-top-2 -right-2 cursor-nesw-resize'
                              : corner === 'sw'
                                ? '-bottom-2 -left-2 cursor-nesw-resize'
                                : '-bottom-2 -right-2 cursor-nwse-resize'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <label className="text-center text-slate-300 py-16 px-8 cursor-pointer max-w-md">
                  <CreditCard className="w-10 h-10 mx-auto mb-3 text-slate-500" />
                  <p className="text-sm font-semibold text-white">
                    {activePreset.label} अपलोड करा
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    e-Aadhaar, e-PAN, e-EPIC किंवा कोणत्याही कार्डची PDF / JPG / PNG येथे निवडा
                  </p>
                  <span className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 bg-white text-slate-900 rounded-lg text-xs font-semibold hover:bg-slate-100">
                    <Upload className="w-3.5 h-3.5" />
                    फाईल निवडा
                  </span>
                  <input
                    type="file"
                    accept="application/pdf,image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {/* PDF Multi-Page Switcher */}
            {pdfPageCount > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-1">
                <span>एकूण {pdfPageCount} पाने</span>
                <div className="flex flex-wrap gap-1">
                  {Array.from({ length: pdfPageCount }, (_, i) => i + 1).map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handlePageChange(num)}
                      className={`px-2.5 py-1 rounded border font-medium tabular-nums cursor-pointer ${
                        selectedPage === num
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      पान {num}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Upload & Cropped Cards Preview */}
          <div className="lg:col-span-4 space-y-4">
            <label className="flex flex-col items-center justify-center p-4 border border-dashed border-slate-300 hover:border-slate-500 rounded-xl cursor-pointer bg-slate-50 transition-colors text-center">
              <Upload className="w-5 h-5 text-slate-700 mb-1.5" />
              <span className="text-xs font-semibold text-slate-900 truncate max-w-full">
                {sourceFile ? sourceFile.name : 'नवीन PDF किंवा फोटो निवडा'}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5">
                PDF (पासवर्डसह), JPG, PNG, WEBP
              </span>
              <input
                type="file"
                accept="application/pdf,image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            {activePreset.passwordHint && (
              <p className="text-[11px] text-slate-500 leading-relaxed px-1">
                {activePreset.passwordHint}
              </p>
            )}

            {/* Front Preview */}
            <div className="border border-slate-200 rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900">पुढील बाजू (Front)</span>
                <span className={frontImage ? 'text-emerald-700 font-medium' : 'text-slate-400'}>
                  {frontImage ? 'तयार' : 'बाकी'}
                </span>
              </div>
              {frontImage ? (
                <>
                  <img
                    src={frontImage}
                    alt="Cropped Front"
                    className={`w-full aspect-[85.6/53.98] object-cover border border-slate-200 ${
                      roundedCorners ? 'rounded-lg' : 'rounded-none'
                    }`}
                  />
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => downloadDataUrl(frontImage, `${cardType}_front_300dpi.png`)}
                      className="flex-1 py-1.5 bg-slate-900 text-white text-[11px] font-semibold rounded-md cursor-pointer"
                    >
                      PNG
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadDataUrl(frontImage, `${cardType}_front_300dpi.jpg`)}
                      className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold rounded-md cursor-pointer"
                    >
                      JPG
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBackImage(frontImage);
                      }}
                      title="Front चा फोटो Back मध्ये कॉपी करा"
                      className="px-2 py-1.5 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-md cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="aspect-[85.6/53.98] rounded-lg bg-slate-50 border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400">
                  क्रॉप केल्यावर येथे दिसेल
                </div>
              )}
            </div>

            {/* Back Preview */}
            <div className="border border-slate-200 rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900">मागील बाजू (Back)</span>
                <span className={backImage ? 'text-emerald-700 font-medium' : 'text-slate-400'}>
                  {backImage ? 'तयार' : 'बाकी'}
                </span>
              </div>
              {backImage ? (
                <>
                  <img
                    src={backImage}
                    alt="Cropped Back"
                    className={`w-full aspect-[85.6/53.98] object-cover border border-slate-200 ${
                      roundedCorners ? 'rounded-lg' : 'rounded-none'
                    }`}
                  />
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => downloadDataUrl(backImage, `${cardType}_back_300dpi.png`)}
                      className="flex-1 py-1.5 bg-slate-900 text-white text-[11px] font-semibold rounded-md cursor-pointer"
                    >
                      PNG
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadDataUrl(backImage, `${cardType}_back_300dpi.jpg`)}
                      className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold rounded-md cursor-pointer"
                    >
                      JPG
                    </button>
                  </div>
                </>
              ) : (
                <div className="aspect-[85.6/53.98] rounded-lg bg-slate-50 border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400">
                  क्रॉप केल्यावर येथे दिसेल
                </div>
              )}
            </div>

            {(frontImage || backImage) && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const tmp = frontImage;
                    setFrontImage(backImage);
                    setBackImage(tmp);
                  }}
                  className="px-3 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  title="Front आणि Back अदलाबदल करा"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  अदलाबदल
                </button>
                <button
                  type="button"
                  onClick={() => setActiveStep('sheet')}
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" />
                  A4 शीट व प्रिंट →
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Step 3: Print-Ready Sheet Output */
        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-5">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-900">प्रिंट लेआउट निवडा</div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'single-pair', label: '1 कार्ड', sub: 'Front + Back' },
                  { id: 'a4-2', label: 'A4 वर 2 कार्डे', sub: '4 बाजूसह' },
                  { id: 'a4-4', label: 'A4 वर 4 कार्डे', sub: '8 बाजूसह' },
                  { id: 'a4-5', label: 'A4 वर 5 कार्डे', sub: 'लॅमिनेशन शीट' }
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLayoutMode(item.id as SheetLayoutMode)}
                    className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      layoutMode === item.id
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-slate-400'
                    }`}
                  >
                    <div className="text-xs font-semibold">{item.label}</div>
                    <div className={`text-[10px] ${layoutMode === item.id ? 'text-slate-300' : 'text-slate-500'}`}>
                      {item.sub}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-200 text-xs">
              <label className="space-y-1 block">
                <div className="flex justify-between text-slate-700 font-medium">
                  <span>दोन्ही बाजूतील अंतर (Gap)</span>
                  <span className="font-mono tabular-nums">{cardGapMm} mm</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={18}
                  value={cardGapMm}
                  onChange={(e) => setCardGapMm(Number(e.target.value))}
                  className="w-full accent-slate-900"
                />
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-slate-800">
                <input
                  type="checkbox"
                  checked={roundedCorners}
                  onChange={(e) => setRoundedCorners(e.target.checked)}
                  className="rounded accent-slate-900"
                />
                गोल कोपरे (CR-80 · 3.18 mm)
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-800">
                <input
                  type="checkbox"
                  checked={showCutBorder}
                  onChange={(e) => setShowCutBorder(e.target.checked)}
                  className="rounded accent-slate-900"
                />
                कटिंग बॉर्डर (Dashed Line)
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-800">
                <input
                  type="checkbox"
                  checked={showCropMarks}
                  onChange={(e) => setShowCropMarks(e.target.checked)}
                  className="rounded accent-slate-900"
                />
                कोपऱ्यांवर कट मार्क्स (Crop Marks)
              </label>
            </div>

            <div className="space-y-2 pt-4 border-t border-slate-200">
              <button
                type="button"
                disabled={!frontImage && !backImage}
                onClick={handleDownloadA4Pdf}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg disabled:opacity-40 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                प्रिंट-रेडी A4 PDF डाउनलोड
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!frontImage && !backImage}
                  onClick={() => handleDownloadSheetImage('image/png')}
                  className="py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-900 text-xs font-semibold rounded-lg disabled:opacity-40 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  300 DPI PNG
                </button>
                <button
                  type="button"
                  disabled={!frontImage && !backImage}
                  onClick={() => handleDownloadSheetImage('image/jpeg')}
                  className="py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-900 text-xs font-semibold rounded-lg disabled:opacity-40 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  300 DPI JPG
                </button>
              </div>
              <button
                type="button"
                disabled={!frontImage && !backImage}
                onClick={handlePrintSheet}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg disabled:opacity-40 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                थेट प्रिंट काढा (100% Scale)
              </button>
            </div>
          </div>

          <div className="lg:col-span-8 bg-slate-100 rounded-xl p-6 flex items-center justify-center min-h-[460px] border border-slate-200">
            {sheetPreviewUrl ? (
              <img
                src={sheetPreviewUrl}
                alt="PVC Print Sheet Preview"
                className="max-h-[560px] w-auto object-contain bg-white shadow-lg border border-slate-200"
              />
            ) : (
              <div className="text-center text-slate-500">
                <CreditCard className="w-10 h-10 mx-auto mb-2 text-slate-400" />
                <p className="text-sm font-medium">आधी पुढील किंवा मागील बाजू क्रॉप करा</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
