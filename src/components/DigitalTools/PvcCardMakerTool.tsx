import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  CreditCard,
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
  Copy,
  Trash2,
  Users,
  ChevronLeft,
  ChevronRight,
  CheckCircle2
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
  CropRect,
  TextSmoothLevel,
  PvcFitMode
} from '../../utils/imageProcessors';
import { SmartUploadZone } from './SmartUploadZone';

export type GovCardCategory = 'national' | 'health' | 'transport' | 'other';

export interface GovCardPreset {
  id: string;
  category: GovCardCategory;
  label: string;
  shortLabel: string;
  sub: string;
  accent: string;
  passwordHint?: string;
  keywords?: string[];
  frontBox: FractionalBox;
  backBox: FractionalBox;
  pageForBack?: number;
}

const GOV_CARD_CATEGORY_LABELS: Record<GovCardCategory, string> = {
  national: 'राष्ट्रीय ओळख व कर (National ID & Tax)',
  health: 'आरोग्य व कल्याण (Health & Welfare)',
  transport: 'परिवहन व राज्य सेवा (Transport & State)',
  other: 'इतर कार्ड (Other / Custom)'
};

interface FractionalBox {
  x: number; // 0..1 fraction of natural width
  y: number; // 0..1 fraction of natural height
  w: number; // 0..1 fraction of natural width
  h: number; // 0..1 fraction of natural height
}

interface BatchCardItem {
  id: string;
  fileName: string;
  file: File;
  isPdf: boolean;
  pdfBytes?: Uint8Array;
  pdfPassword: string;
  needsPassword: boolean;
  passwordError: string;
  pdfPageCount: number;
  selectedPage: number;
  sourceImage: string;
  natWidth: number;
  natHeight: number;
  frontImage: string;
  backImage: string;
  status: 'loading' | 'locked' | 'ready' | 'cropped' | 'error';
  errorMsg?: string;
}

const CR80_RATIO = 85.6 / 53.98; // ~1.5858 (ISO/IEC 7810 ID-1)
const CARD_DPI_W = 1012; // 85.6mm at 300 DPI
const CARD_DPI_H = 638;  // 53.98mm at 300 DPI
const CARD_PT_W = 242.65; // 85.6mm in PDF points
const CARD_PT_H = 153.01; // 53.98mm in PDF points
const PDF_RENDER_SCALE = 4.5; // Ultra-sharp rendering (~324+ DPI native) for crisp micro-text, photos & QR codes

const GOV_CARD_PRESETS: GovCardPreset[] = [
  // National ID & Tax
  {
    id: 'aadhaar',
    category: 'national',
    label: 'आधार कार्ड (e-Aadhaar)',
    shortLabel: 'आधार (e-Aadhaar)',
    sub: 'UIDAI PDF / Photo',
    accent: 'bg-orange-600',
    passwordHint: 'e-Aadhaar पासवर्ड: नावाची पहिली 4 अक्षरे (CAPITAL) + जन्मवर्ष (उदा. RAHU1995)',
    keywords: ['aadhaar', 'aadhar', 'uidai', 'eaadhaar', 'e-aadhaar'],
    frontBox: { x: 0.068, y: 0.675, w: 0.425, h: 0.235 },
    backBox: { x: 0.506, y: 0.675, w: 0.425, h: 0.235 }
  },
  {
    id: 'pan-nsdl',
    category: 'national',
    label: 'पॅन कार्ड (NSDL / Protean e-PAN)',
    shortLabel: 'PAN (NSDL)',
    sub: 'Protean / NSDL',
    accent: 'bg-sky-700',
    passwordHint: 'e-PAN पासवर्ड: तुमची पूर्ण जन्मतारीख DDMMYYYY (उदा. 15081995)',
    keywords: ['nsdl', 'protean', 'epan', 'e-pan'],
    frontBox: { x: 0.06, y: 0.72, w: 0.42, h: 0.21 },
    backBox: { x: 0.52, y: 0.72, w: 0.42, h: 0.21 }
  },
  {
    id: 'pan-uti',
    category: 'national',
    label: 'पॅन कार्ड (UTIITSL e-PAN)',
    shortLabel: 'PAN (UTI)',
    sub: 'UTIITSL e-PAN',
    accent: 'bg-cyan-700',
    passwordHint: 'UTI e-PAN पासवर्ड: जन्मतारीख DDMMYYYY',
    keywords: ['uti', 'utiitsl'],
    frontBox: { x: 0.05, y: 0.72, w: 0.43, h: 0.215 },
    backBox: { x: 0.52, y: 0.72, w: 0.43, h: 0.215 }
  },
  {
    id: 'voter',
    category: 'national',
    label: 'मतदान कार्ड (e-EPIC / Voter ID)',
    shortLabel: 'मतदान (e-EPIC)',
    sub: 'ECI / NVSP',
    accent: 'bg-emerald-700',
    keywords: ['epic', 'voter', 'nvsp', 'eci'],
    frontBox: { x: 0.065, y: 0.125, w: 0.415, h: 0.205 },
    backBox: { x: 0.52, y: 0.125, w: 0.415, h: 0.205 }
  },
  {
    id: 'passport',
    category: 'national',
    label: 'पासपोर्ट (Indian Passport)',
    shortLabel: 'पासपोर्ट',
    sub: 'MEA / Bio & Address Page',
    accent: 'bg-slate-800',
    keywords: ['passport'],
    frontBox: { x: 0.08, y: 0.08, w: 0.84, h: 0.4 },
    backBox: { x: 0.08, y: 0.52, w: 0.84, h: 0.4 }
  },
  // Health & Welfare
  {
    id: 'abha',
    category: 'health',
    label: 'आभा हेल्थ कार्ड (ABHA)',
    shortLabel: 'ABHA हेल्थ कार्ड',
    sub: 'Ayushman Health ID (NHA)',
    accent: 'bg-teal-700',
    keywords: ['abha', 'abdm', 'health'],
    frontBox: { x: 0.016, y: 0.013, w: 0.968, h: 0.483 },
    backBox: { x: 0.016, y: 0.504, w: 0.968, h: 0.483 }
  },
  {
    id: 'ayushman',
    category: 'health',
    label: 'आयुष्मान भारत (PM-JAY)',
    shortLabel: 'आयुष्मान (PM-JAY)',
    sub: 'NHA Golden Card',
    accent: 'bg-amber-600',
    keywords: ['ayushman', 'pmjay', 'pm-jay', 'mjpjay', 'golden'],
    frontBox: { x: 0.11, y: 0.27, w: 0.37, h: 0.45 },
    backBox: { x: 0.52, y: 0.27, w: 0.37, h: 0.45 }
  },
  {
    id: 'eshram',
    category: 'health',
    label: 'ई-श्रम कार्ड (e-Shram UAN)',
    shortLabel: 'ई-श्रम (UAN)',
    sub: 'MoLE UAN Card',
    accent: 'bg-rose-700',
    keywords: ['eshram', 'e-shram', 'uan', 'shram'],
    frontBox: { x: 0.06, y: 0.2, w: 0.43, h: 0.22 },
    backBox: { x: 0.51, y: 0.2, w: 0.43, h: 0.22 }
  },
  {
    id: 'farmer',
    category: 'health',
    label: 'किसान / फार्मर आयडी (AgriStack)',
    shortLabel: 'किसान ID',
    sub: 'AgriStack / MHFR / PM-Kisan',
    accent: 'bg-green-700',
    keywords: ['farmer', 'agristack', 'mhfr', 'kisan', 'pmkisan'],
    frontBox: { x: 0.08, y: 0.14, w: 0.84, h: 0.36 },
    backBox: { x: 0.08, y: 0.52, w: 0.84, h: 0.36 }
  },
  {
    id: 'udid',
    category: 'health',
    label: 'दिव्यांगजन ओळखपत्र (UDID)',
    shortLabel: 'UDID कार्ड',
    sub: 'Unique Disability ID',
    accent: 'bg-blue-700',
    keywords: ['udid', 'disability', 'divyang'],
    frontBox: { x: 0.08, y: 0.12, w: 0.84, h: 0.37 },
    backBox: { x: 0.08, y: 0.52, w: 0.84, h: 0.37 }
  },
  // Transport & State Services
  {
    id: 'dl',
    category: 'transport',
    label: 'ड्रायव्हिंग लायसन्स (DL)',
    shortLabel: 'ड्रायव्हिंग लायसन्स (DL)',
    sub: 'Parivahan / mParivahan',
    accent: 'bg-indigo-700',
    keywords: ['licence', 'license', 'parivahan', 'mparivahan', '_dl', '-dl', ' dl'],
    frontBox: { x: 0.08, y: 0.15, w: 0.84, h: 0.36 },
    backBox: { x: 0.08, y: 0.53, w: 0.84, h: 0.36 }
  },
  {
    id: 'rc',
    category: 'transport',
    label: 'वाहन RC कार्ड (Vehicle RC)',
    shortLabel: 'वाहन RC',
    sub: 'Parivahan Registration Certificate',
    accent: 'bg-slate-700',
    keywords: ['rcbook', 'rc_book', 'rc-card', 'registration', 'vahan', '_rc', '-rc'],
    frontBox: { x: 0.08, y: 0.15, w: 0.84, h: 0.36 },
    backBox: { x: 0.08, y: 0.53, w: 0.84, h: 0.36 }
  },
  {
    id: 'ration',
    category: 'transport',
    label: 'स्मार्ट रेशन कार्ड (e-Ration)',
    shortLabel: 'रेशन कार्ड',
    sub: 'NFSA / Smart Ration',
    accent: 'bg-violet-700',
    keywords: ['ration', 'nfsa', 'eration'],
    frontBox: { x: 0.06, y: 0.1, w: 0.88, h: 0.4 },
    backBox: { x: 0.06, y: 0.52, w: 0.88, h: 0.4 }
  },
  {
    id: 'janaadhaar',
    category: 'transport',
    label: 'जन आधार / कुटुंब कार्ड (Family ID)',
    shortLabel: 'जन आधार / कुटुंब ID',
    sub: 'State Family Card / Samagra',
    accent: 'bg-amber-700',
    keywords: ['janaadhaar', 'jan-aadhaar', 'samagra', 'family'],
    frontBox: { x: 0.06, y: 0.12, w: 0.88, h: 0.38 },
    backBox: { x: 0.06, y: 0.52, w: 0.88, h: 0.38 }
  },
  {
    id: 'labour',
    category: 'transport',
    label: 'बांधकाम कामगार / लेबर कार्ड',
    shortLabel: 'कामगार कार्ड',
    sub: 'MBOCWWB / Labour Welfare',
    accent: 'bg-orange-700',
    keywords: ['labour', 'labor', 'kamgar', 'mbocwwb', 'bocw'],
    frontBox: { x: 0.08, y: 0.14, w: 0.84, h: 0.36 },
    backBox: { x: 0.08, y: 0.52, w: 0.84, h: 0.36 }
  },
  {
    id: 'apaar',
    category: 'transport',
    label: 'अपार / विद्यार्थी आयडी (APAAR / ABC)',
    shortLabel: 'APAAR / विद्यार्थी ID',
    sub: 'Ministry of Education / DigiLocker',
    accent: 'bg-indigo-600',
    keywords: ['apaar', 'abcid', 'abc-id', 'student'],
    frontBox: { x: 0.08, y: 0.16, w: 0.84, h: 0.36 },
    backBox: { x: 0.08, y: 0.54, w: 0.84, h: 0.36 }
  },
  // Other / Custom
  {
    id: 'custom',
    category: 'other',
    label: 'इतर कार्ड (Custom ID)',
    shortLabel: 'इतर / कस्टम',
    sub: 'Employee / School / Private / Any Card',
    accent: 'bg-slate-600',
    frontBox: { x: 0.12, y: 0.18, w: 0.76, h: 0.38 },
    backBox: { x: 0.12, y: 0.44, w: 0.76, h: 0.38 }
  }
];

function detectGovPresetFromFileName(fileName: string): GovCardPreset | null {
  const lower = fileName.toLowerCase();
  for (const preset of GOV_CARD_PRESETS) {
    if (!preset.keywords) continue;
    if (preset.keywords.some((kw) => lower.includes(kw))) {
      return preset;
    }
  }
  return null;
}

type SheetLayoutMode = 'single-pair' | 'a4-2' | 'a4-4' | 'a4-5';
type ExportFormat = 'png' | 'jpg' | 'jpeg';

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

function getLayoutCapacity(mode: SheetLayoutMode): number {
  if (mode === 'single-pair') return 1;
  if (mode === 'a4-2') return 2;
  if (mode === 'a4-4') return 4;
  return 5;
}

function stripExtension(name: string): string {
  return name.replace(/\.[^.]+$/, '');
}

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

async function convertDataUrlToFormat(
  dataUrl: string,
  fmt: ExportFormat,
  quality = 0.99
): Promise<string> {
  if (fmt === 'png' && dataUrl.startsWith('data:image/png')) return dataUrl;
  const img = await loadImage(dataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);
  const mime = fmt === 'png' ? 'image/png' : 'image/jpeg';
  return canvas.toDataURL(mime, quality);
}

function clampFracBox(box: FractionalBox): FractionalBox {
  const w = Math.min(1, Math.max(0.05, box.w));
  const h = Math.min(1, Math.max(0.05, box.h));
  const x = Math.min(1 - w, Math.max(0, box.x));
  const y = Math.min(1 - h, Math.max(0, box.y));
  return { x, y, w, h };
}

/**
 * 100% Free offline client-side ABHA PDF/image layout detector.
 * Finds the two official royal-blue ABHA header bars and computes exact tight
 * Front & Back card bounds so neither the top blue bar nor "Gender / Female"
 * is ever cut off.
 */
async function detectAbhaCardBoxes(
  sourceImage: string,
  fileName: string
): Promise<{ frontBox: FractionalBox; backBox: FractionalBox } | null> {
  const defaultAbha = GOV_CARD_PRESETS.find((p) => p.id === 'abha');
  const fallback = defaultAbha
    ? { frontBox: defaultAbha.frontBox, backBox: defaultAbha.backBox }
    : null;
  const nameLooksAbha = /abha/i.test(fileName);

  try {
    const img = await loadImage(sourceImage);
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    if (!natW || !natH) return nameLooksAbha ? fallback : null;

    const pageAspect = natW / natH;
    // Standard NHA ABHA portrait PDF is 465×576 (~0.807)
    if (pageAspect < 0.62 || pageAspect > 1.02) {
      return nameLooksAbha ? fallback : null;
    }

    const scanW = Math.min(360, natW);
    const scanH = Math.max(1, Math.round((natH / natW) * scanW));
    const canvas = document.createElement('canvas');
    canvas.width = scanW;
    canvas.height = scanH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return nameLooksAbha ? fallback : null;
    ctx.drawImage(img, 0, 0, scanW, scanH);
    const { data } = ctx.getImageData(0, 0, scanW, scanH);

    // 1. Locate horizontal royal-blue ABHA header bands (dominant blue >= 55% of row width)
    const blueRows: Array<{ y: number; minX: number; maxX: number }> = [];
    for (let y = 0; y < scanH; y++) {
      let blueCnt = 0;
      let minX = scanW;
      let maxX = 0;
      for (let x = 0; x < scanW; x++) {
        const i = (y * scanW + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        if (b >= 100 && b - r >= 45 && b - g >= 30) {
          blueCnt++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
        }
      }
      if (blueCnt >= scanW * 0.55) {
        blueRows.push({ y, minX, maxX });
      }
    }

    const bands: Array<{ y0: number; y1: number; minX: number; maxX: number }> = [];
    for (const row of blueRows) {
      const last = bands[bands.length - 1];
      if (!last || row.y - last.y1 > Math.max(4, Math.round(scanH * 0.015))) {
        bands.push({ y0: row.y, y1: row.y, minX: row.minX, maxX: row.maxX });
      } else {
        last.y1 = row.y;
        if (row.minX < last.minX) last.minX = row.minX;
        if (row.maxX > last.maxX) last.maxX = row.maxX;
      }
    }

    const validBands = bands.filter((b) => b.y1 - b.y0 >= Math.round(scanH * 0.04));
    if (validBands.length < 2) {
      return nameLooksAbha ? fallback : null;
    }

    const topBand = validBands[0];
    const botBand = validBands[1];
    // Confirm standard front-over-back vertical arrangement
    if (topBand.y0 > scanH * 0.25 || botBand.y0 < scanH * 0.38) {
      return nameLooksAbha ? fallback : null;
    }

    const findCardBottom = (startY: number, limitY: number, x0: number, x1: number): number => {
      let lastContentY = startY;
      for (let y = startY; y <= limitY; y++) {
        let nonWhite = 0;
        for (let x = x0; x <= x1; x++) {
          const i = (y * scanW + x) * 4;
          if (data[i] < 246 || data[i + 1] < 246 || data[i + 2] < 246) nonWhite++;
        }
        if (nonWhite >= 3) {
          lastContentY = y;
        }
      }
      return lastContentY;
    };

    const padX = Math.max(2, Math.round(scanW * 0.005));
    const padY = Math.max(2, Math.round(scanH * 0.005));

    const fMinX = Math.max(0, topBand.minX - padX);
    const fMaxX = Math.min(scanW - 1, topBand.maxX + padX);
    const fStartY = Math.max(0, topBand.y0 - padY);
    const fRawEndY = findCardBottom(topBand.y1 + 2, Math.max(topBand.y1 + 4, botBand.y0 - 2), fMinX, fMaxX);
    const fEndY = Math.min(Math.max(fStartY + 10, botBand.y0 - 2), fRawEndY + padY);

    const bMinX = Math.max(0, botBand.minX - padX);
    const bMaxX = Math.min(scanW - 1, botBand.maxX + padX);
    const bStartY = Math.max(0, botBand.y0 - padY);
    const bRawEndY = findCardBottom(botBand.y1 + 2, scanH - 1, bMinX, bMaxX);
    const bEndY = Math.min(scanH - 1, bRawEndY + padY);

    return {
      frontBox: clampFracBox({
        x: fMinX / scanW,
        y: fStartY / scanH,
        w: (fMaxX - fMinX) / scanW,
        h: (fEndY - fStartY) / scanH
      }),
      backBox: clampFracBox({
        x: bMinX / scanW,
        y: bStartY / scanH,
        w: (bMaxX - bMinX) / scanW,
        h: (bEndY - bStartY) / scanH
      })
    };
  } catch {
    return nameLooksAbha ? fallback : null;
  }
}

/**
 * Preserves FULL ORIGINAL clarity AND exact natural aspect ratio without
 * stretching, squishing, or altering any inner card text, photo, or QR code.
 */
function computeCardOutputSize(srcW: number, srcH: number): { width: number; height: number } {
  const safeW = Math.max(1, Math.round(srcW));
  const safeH = Math.max(1, Math.round(srcH));
  if (safeW >= CARD_DPI_W || safeH >= CARD_DPI_H) {
    return { width: safeW, height: safeH };
  }
  const scale = Math.min(CARD_DPI_W / safeW, CARD_DPI_H / safeH);
  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale))
  };
}

/**
 * Draws an image centered inside a card box preserving 100% of its aspect ratio
 * (no stretching or cropping of text/edges). CR-80 locked crops fill edge-to-edge.
 */
function drawImageContainInBox(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number
) {
  const natW = Math.max(1, img.naturalWidth || img.width);
  const natH = Math.max(1, img.naturalHeight || img.height);
  const scale = Math.min(boxW / natW, boxH / natH);
  const drawW = natW * scale;
  const drawH = natH * scale;
  const dx = boxX + (boxW - drawW) / 2;
  const dy = boxY + (boxH - drawH) / 2;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

/**
 * Fits a PDF embedded image cleanly inside a target box without stretching.
 */
function fitImageInPdfBox(
  imgW: number,
  imgH: number,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number
): { x: number; y: number; width: number; height: number } {
  const safeW = Math.max(1, imgW);
  const safeH = Math.max(1, imgH);
  const scale = Math.min(boxW / safeW, boxH / safeH);
  const width = safeW * scale;
  const height = safeH * scale;
  return {
    x: boxX + (boxW - width) / 2,
    y: boxY + (boxH - height) / 2,
    width,
    height
  };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('read_failed'));
    reader.readAsDataURL(file);
  });
}

export const PvcCardMakerTool: React.FC = () => {
  const [cardType, setCardType] = useState<string>('aadhaar');
  const activePreset = useMemo(
    () => GOV_CARD_PRESETS.find((p) => p.id === cardType) || GOV_CARD_PRESETS[0],
    [cardType]
  );

  // Batch items queue (supports 1, 5, 10, 20+ persons!)
  const [items, setItems] = useState<BatchCardItem[]>([]);
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const itemsRef = useRef<BatchCardItem[]>([]);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const activeItem = useMemo(
    () => items.find((it) => it.id === activeItemId) || items[0] || null,
    [items, activeItemId]
  );

  // Shared crop template applied across ALL uploaded persons!
  const [frontTemplate, setFrontTemplate] = useState<FractionalBox>(activePreset.frontBox);
  const [backTemplate, setBackTemplate] = useState<FractionalBox>(activePreset.backBox);
  const [autoApplyOnUpload, setAutoApplyOnUpload] = useState<boolean>(true);
  const [hasCustomTemplate, setHasCustomTemplate] = useState<boolean>(false);

  // UI state
  const [activeStep, setActiveStep] = useState<'front' | 'back' | 'sheet'>('front');
  const [isBatchProcessing, setIsBatchProcessing] = useState<boolean>(false);
  const [batchProgressText, setBatchProgressText] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [passwordDraft, setPasswordDraft] = useState<string>('');
  const [isDragHover, setIsDragHover] = useState<boolean>(false);

  // Cropper UI box (in display px relative to imgRef)
  const [cropBox, setCropBox] = useState<CropRect>({ x: 32, y: 32, width: 280, height: 177 });
  const [aspectLocked, setAspectLocked] = useState<boolean>(true);
  const dragStateRef = useRef<{
    mode: 'move' | 'nw' | 'ne' | 'sw' | 'se' | null;
    startX: number;
    startY: number;
    initial: CropRect;
  }>({ mode: null, startX: 0, startY: 0, initial: { x: 0, y: 0, width: 0, height: 0 } });

  // Enhancement controls (shared across batch when applied)
  const [brightness, setBrightness] = useState<number>(100);
  const [contrast, setContrast] = useState<number>(100);
  const [saturation, setSaturation] = useState<number>(100);
  const [grayscale, setGrayscale] = useState<boolean>(false);
  const [smoothTextEnabled, setSmoothTextEnabled] = useState<boolean>(false);
  const [smoothTextLevel, setSmoothTextLevel] = useState<TextSmoothLevel>('light');
  const [pvcFitMode, setPvcFitMode] = useState<PvcFitMode>('smart');
  const [showEnhance, setShowEnhance] = useState<boolean>(false);

  // Sheet / Print settings — defaults to A4 5-person layout!
  const [layoutMode, setLayoutMode] = useState<SheetLayoutMode>('a4-5');
  const [roundedCorners, setRoundedCorners] = useState<boolean>(true);
  const [showCutBorder, setShowCutBorder] = useState<boolean>(true);
  const [showCropMarks, setShowCropMarks] = useState<boolean>(true);
  const [showNameTag, setShowNameTag] = useState<boolean>(false);
  const [cardGapMm, setCardGapMm] = useState<number>(6);
  const [rowGapMm, setRowGapMm] = useState<number>(3.8);
  const [sheetPageIndex, setSheetPageIndex] = useState<number>(0);
  const [sheetPreviewUrl, setSheetPreviewUrl] = useState<string>('');
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const imgRef = useRef<HTMLImageElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const notify = useCallback((msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? '' : curr));
    }, 4500);
  }, []);

  // Build enhancement options object (includes 100% free offline Marathi 1-bit text repair)
  const enhanceOpts = useMemo(
    () => ({
      brightness,
      contrast,
      saturation,
      grayscale,
      textSmooth: {
        enabled: smoothTextEnabled,
        level: smoothTextLevel
      }
    }),
    [brightness, contrast, saturation, grayscale, smoothTextEnabled, smoothTextLevel]
  );

  // Crop a single item using fractional Front & Back boxes at full original clarity
  const cropItemWithBoxes = useCallback(
    async (
      sourceImage: string,
      natW: number,
      natH: number,
      fBox: FractionalBox,
      bBox: FractionalBox,
      opts = enhanceOpts,
      fitMode: PvcFitMode = pvcFitMode
    ): Promise<{ frontImage: string; backImage: string }> => {
      const fRect: CropRect = {
        x: fBox.x * natW,
        y: fBox.y * natH,
        width: fBox.w * natW,
        height: fBox.h * natH
      };
      const bRect: CropRect = {
        x: bBox.x * natW,
        y: bBox.y * natH,
        width: bBox.w * natW,
        height: bBox.h * natH
      };
      const [frontImage, backImage] = await Promise.all([
        cropImageToDataUrl(
          sourceImage,
          fRect,
          'image/png',
          1,
          opts,
          computeCardOutputSize(fRect.width, fRect.height),
          fitMode
        ),
        cropImageToDataUrl(
          sourceImage,
          bRect,
          'image/png',
          1,
          opts,
          computeCardOutputSize(bRect.width, bRect.height),
          fitMode
        )
      ]);
      return { frontImage, backImage };
    },
    [enhanceOpts, pvcFitMode]
  );

  // Render PDF page for an item at high clarity
  const renderPdfItemPage = useCallback(
    async (item: BatchCardItem, password: string, pageNum: number): Promise<BatchCardItem> => {
      if (!item.pdfBytes) return item;
      try {
        const count = await getPdfPageCount(item.pdfBytes, password || undefined);
        const safePage = Math.min(Math.max(1, pageNum), count);
        const rendered = await renderPdfPageToDataUrl(
          item.pdfBytes,
          safePage,
          PDF_RENDER_SCALE,
          'image/png',
          1,
          { password: password || undefined }
        );
        const imgEl = await loadImage(rendered.dataUrl);
        return {
          ...item,
          pdfPassword: password,
          needsPassword: false,
          passwordError: '',
          pdfPageCount: count,
          selectedPage: safePage,
          sourceImage: rendered.dataUrl,
          natWidth: imgEl.naturalWidth,
          natHeight: imgEl.naturalHeight,
          status: item.frontImage || item.backImage ? 'cropped' : 'ready',
          errorMsg: undefined
        };
      } catch (err) {
        const pwErr = isPdfPasswordError(err);
        if (pwErr) {
          return {
            ...item,
            pdfPassword: password,
            needsPassword: true,
            passwordError:
              pwErr === 'incorrect'
                ? 'चुकीचा पासवर्ड! कृपया पुन्हा तपासून अचूक पासवर्ड टाका.'
                : 'ही PDF पासवर्डने सुरक्षित आहे. उघडण्यासाठी पासवर्ड टाका.',
            status: 'locked'
          };
        }
        return {
          ...item,
          status: 'error',
          errorMsg: 'PDF लोड करताना अडचण आली.'
        };
      }
    },
    []
  );

  // Ingest ONE OR MULTIPLE files at once (PDF, JPG, PNG, JPEG, WEBP)
  const processUploadedFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const incoming = Array.from(fileList).filter(
        (f) =>
          f.type === 'application/pdf' ||
          f.name.toLowerCase().endsWith('.pdf') ||
          f.type.startsWith('image/')
      );
      if (incoming.length === 0) {
        setErrorMsg('कृपया वैध PDF, JPG, JPEG किंवा PNG फाईल्स निवडा.');
        return;
      }

      setErrorMsg('');
      setIsBatchProcessing(true);
      setBatchProgressText(`${incoming.length} फाईल लोड होत आहेत...`);

      const newItems: BatchCardItem[] = [];
      let activeFrontTpl = frontTemplate;
      let activeBackTpl = backTemplate;
      let shouldCropNow = hasCustomTemplate && autoApplyOnUpload;
      let detectedAbha = false;

      for (let i = 0; i < incoming.length; i++) {
        const file = incoming[i];
        const id = makeId();
        const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
        setBatchProgressText(`लोड होत आहे: ${i + 1} / ${incoming.length} (${file.name})`);

        if (isPdf) {
          try {
            const buffer = await file.arrayBuffer();
            const bytes = new Uint8Array(buffer);
            const baseItem: BatchCardItem = {
              id,
              fileName: file.name,
              file,
              isPdf: true,
              pdfBytes: bytes,
              pdfPassword: '',
              needsPassword: false,
              passwordError: '',
              pdfPageCount: 1,
              selectedPage: 1,
              sourceImage: '',
              natWidth: 0,
              natHeight: 0,
              frontImage: '',
              backImage: '',
              status: 'loading'
            };
            let loaded = await renderPdfItemPage(baseItem, '', 1);
            if (loaded.status === 'ready' && loaded.sourceImage) {
              const abhaBoxes = await detectAbhaCardBoxes(loaded.sourceImage, file.name);
              if (abhaBoxes) {
                detectedAbha = true;
                activeFrontTpl = abhaBoxes.frontBox;
                activeBackTpl = abhaBoxes.backBox;
                setCardType('abha');
                setFrontTemplate(abhaBoxes.frontBox);
                setBackTemplate(abhaBoxes.backBox);
                setHasCustomTemplate(true);
                shouldCropNow = true;
                const cropped = await cropItemWithBoxes(
                  loaded.sourceImage,
                  loaded.natWidth,
                  loaded.natHeight,
                  abhaBoxes.frontBox,
                  abhaBoxes.backBox
                );
                loaded = { ...loaded, ...cropped, status: 'cropped' };
              } else {
                const matchedPreset = !hasCustomTemplate ? detectGovPresetFromFileName(file.name) : null;
                if (matchedPreset) {
                  activeFrontTpl = matchedPreset.frontBox;
                  activeBackTpl = matchedPreset.backBox;
                  setCardType(matchedPreset.id);
                  setFrontTemplate(matchedPreset.frontBox);
                  setBackTemplate(matchedPreset.backBox);
                }
                if (shouldCropNow) {
                  const cropped = await cropItemWithBoxes(
                    loaded.sourceImage,
                    loaded.natWidth,
                    loaded.natHeight,
                    activeFrontTpl,
                    activeBackTpl
                  );
                  loaded = { ...loaded, ...cropped, status: 'cropped' };
                }
              }
            }
            newItems.push(loaded);
          } catch {
            newItems.push({
              id,
              fileName: file.name,
              file,
              isPdf: true,
              pdfPassword: '',
              needsPassword: false,
              passwordError: '',
              pdfPageCount: 1,
              selectedPage: 1,
              sourceImage: '',
              natWidth: 0,
              natHeight: 0,
              frontImage: '',
              backImage: '',
              status: 'error',
              errorMsg: 'PDF वाचताना त्रुटी आली.'
            });
          }
        } else {
          try {
            const dataUrl = await readFileAsDataUrl(file);
            const imgEl = await loadImage(dataUrl);
            let item: BatchCardItem = {
              id,
              fileName: file.name,
              file,
              isPdf: false,
              pdfPassword: '',
              needsPassword: false,
              passwordError: '',
              pdfPageCount: 1,
              selectedPage: 1,
              sourceImage: dataUrl,
              natWidth: imgEl.naturalWidth,
              natHeight: imgEl.naturalHeight,
              frontImage: '',
              backImage: '',
              status: 'ready'
            };
            const abhaBoxes = await detectAbhaCardBoxes(dataUrl, file.name);
            if (abhaBoxes) {
              detectedAbha = true;
              activeFrontTpl = abhaBoxes.frontBox;
              activeBackTpl = abhaBoxes.backBox;
              setCardType('abha');
              setFrontTemplate(abhaBoxes.frontBox);
              setBackTemplate(abhaBoxes.backBox);
              setHasCustomTemplate(true);
              shouldCropNow = true;
              const cropped = await cropItemWithBoxes(
                dataUrl,
                imgEl.naturalWidth,
                imgEl.naturalHeight,
                abhaBoxes.frontBox,
                abhaBoxes.backBox
              );
              item = { ...item, ...cropped, status: 'cropped' };
            } else {
              const matchedPreset = !hasCustomTemplate ? detectGovPresetFromFileName(file.name) : null;
              if (matchedPreset) {
                activeFrontTpl = matchedPreset.frontBox;
                activeBackTpl = matchedPreset.backBox;
                setCardType(matchedPreset.id);
                setFrontTemplate(matchedPreset.frontBox);
                setBackTemplate(matchedPreset.backBox);
              }
              if (shouldCropNow) {
                const cropped = await cropItemWithBoxes(
                  dataUrl,
                  imgEl.naturalWidth,
                  imgEl.naturalHeight,
                  activeFrontTpl,
                  activeBackTpl
                );
                item = { ...item, ...cropped, status: 'cropped' };
              }
            }
            newItems.push(item);
          } catch {
            newItems.push({
              id,
              fileName: file.name,
              file,
              isPdf: false,
              pdfPassword: '',
              needsPassword: false,
              passwordError: '',
              pdfPageCount: 1,
              selectedPage: 1,
              sourceImage: '',
              natWidth: 0,
              natHeight: 0,
              frontImage: '',
              backImage: '',
              status: 'error',
              errorMsg: 'इमेज वाचताना त्रुटी आली.'
            });
          }
        }
      }

      setItems((prev) => {
        const merged = [...prev, ...newItems];
        return merged;
      });

      const firstUnlocked = newItems.find((it) => it.sourceImage);
      const firstAdded = firstUnlocked || newItems[0];
      if (firstAdded && !activeItemId) {
        setActiveItemId(firstAdded.id);
      } else if (itemsRef.current.length === 0 && firstAdded) {
        setActiveItemId(firstAdded.id);
      }

      setIsBatchProcessing(false);
      setBatchProgressText('');
      const lockedCount = newItems.filter((it) => it.needsPassword).length;
      if (detectedAbha) {
        notify(
          `✓ ABHA कार्ड आपोआप ओळखून मूळ PDF क्वालिटीने अचूक Front व Back क्रॉप तयार झाले! (${newItems.length} फाईल)`
        );
      } else if (shouldCropNow) {
        notify(
          `✓ ${newItems.length} फाईल जोडल्या आणि चालू क्रॉप सेटिंग आपोआप लागू झाली!` +
            (lockedCount ? ` (${lockedCount} PDF साठी पासवर्ड आवश्यक)` : '')
        );
      } else {
        notify(
          `✓ ${newItems.length} फाईल जोडल्या!` +
            (lockedCount
              ? ` (${lockedCount} PDF पासवर्डने सुरक्षित आहेत)`
              : ' आता १ वेळा क्रॉप सेट करून सर्वांवर लागू करा.')
        );
      }
    },
    [
      activeItemId,
      autoApplyOnUpload,
      backTemplate,
      cropItemWithBoxes,
      frontTemplate,
      hasCustomTemplate,
      notify,
      renderPdfItemPage
    ]
  );

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await processUploadedFiles(e.target.files);
    }
    e.target.value = '';
  };

  // Unlock password-protected PDF for active item (optionally tries same password on other locked PDFs!)
  const handleUnlockActivePdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem || !activeItem.pdfBytes || !passwordDraft.trim()) return;
    const pw = passwordDraft.trim();
    setIsBatchProcessing(true);
    setBatchProgressText('PDF अनलॉक होत आहे...');
    const updated = await renderPdfItemPage(activeItem, pw, 1);
    let finalItem = updated;
    if (updated.status === 'ready' && hasCustomTemplate && autoApplyOnUpload && updated.sourceImage) {
      const cropped = await cropItemWithBoxes(
        updated.sourceImage,
        updated.natWidth,
        updated.natHeight,
        frontTemplate,
        backTemplate
      );
      finalItem = { ...updated, ...cropped, status: 'cropped' };
    }
    setItems((prev) => prev.map((it) => (it.id === activeItem.id ? finalItem : it)));
    setPasswordDraft('');
    setIsBatchProcessing(false);
    setBatchProgressText('');
    if (!finalItem.needsPassword && finalItem.status !== 'error') {
      notify(`✓ ${finalItem.fileName} अनलॉक झाली!`);
    }
  };

  const handlePageChangeForActive = async (pageNum: number) => {
    if (!activeItem || !activeItem.isPdf || !activeItem.pdfBytes) return;
    setIsBatchProcessing(true);
    setBatchProgressText(`पान ${pageNum} लोड होत आहे...`);
    const updated = await renderPdfItemPage(activeItem, activeItem.pdfPassword, pageNum);
    setItems((prev) => prev.map((it) => (it.id === activeItem.id ? updated : it)));
    setIsBatchProcessing(false);
    setBatchProgressText('');
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => {
      const next = prev.filter((it) => it.id !== id);
      if (activeItemId === id) {
        setActiveItemId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleClearAllItems = () => {
    setItems([]);
    setActiveItemId(null);
    setSheetPreviewUrl('');
    setSheetPageIndex(0);
    setErrorMsg('');
  };

  // Position crop box from a fractional box on the currently displayed image
  const placeBoxFromFraction = useCallback(
    (box: FractionalBox) => {
      const img = imgRef.current;
      if (!img || img.clientWidth === 0 || img.clientHeight === 0) return;
      const cw = img.clientWidth;
      const ch = img.clientHeight;
      let w = Math.min(cw - 4, Math.max(60, box.w * cw));
      let h = aspectLocked ? w / CR80_RATIO : Math.min(ch - 4, Math.max(40, box.h * ch));
      if (h > ch - 4) {
        h = ch - 4;
        if (aspectLocked) w = h * CR80_RATIO;
      }
      const centerX = (box.x + box.w / 2) * cw;
      const centerY = (box.y + box.h / 2) * ch;
      const x = Math.min(Math.max(0, centerX - w / 2), Math.max(0, cw - w));
      const y = Math.min(Math.max(0, centerY - h / 2), Math.max(0, ch - h));
      setCropBox({ x, y, width: w, height: h });
    },
    [aspectLocked]
  );

  // Convert current visual cropBox to normalized fractional coordinates (0..1)
  const getCurrentBoxAsFraction = useCallback((): FractionalBox | null => {
    const img = imgRef.current;
    if (!img || img.clientWidth === 0 || img.clientHeight === 0) return null;
    return clampFracBox({
      x: cropBox.x / img.clientWidth,
      y: cropBox.y / img.clientHeight,
      w: cropBox.width / img.clientWidth,
      h: cropBox.height / img.clientHeight
    });
  }, [cropBox]);

  const placePresetBox = useCallback(
    (side: 'front' | 'back', presetId?: string) => {
      const preset = GOV_CARD_PRESETS.find((p) => p.id === (presetId ?? cardType)) || activePreset;
      const box = side === 'front' ? preset.frontBox : preset.backBox;
      if (side === 'front') setFrontTemplate(box);
      else setBackTemplate(box);
      placeBoxFromFraction(box);
    },
    [cardType, activePreset, placeBoxFromFraction]
  );

  const handleImageLoad = () => {
    placeBoxFromFraction(activeStep === 'back' ? backTemplate : frontTemplate);
  };

  // Update visual crop box when switching active card or Front/Back step
  useEffect(() => {
    if (activeStep === 'sheet') return;
    const t = window.setTimeout(() => {
      placeBoxFromFraction(activeStep === 'back' ? backTemplate : frontTemplate);
    }, 30);
    return () => window.clearTimeout(t);
  }, [activeItem?.id, activeItem?.selectedPage, activeStep, backTemplate, frontTemplate, placeBoxFromFraction]);

  // Pointer drag / resize for crop box (mouse & touch)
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
      const minW = 60;

      if (st.mode === 'se') {
        w = Math.min(maxW - init.x, Math.max(minW, init.width + dx));
        h = aspectLocked ? w / CR80_RATIO : Math.min(maxH - init.y, Math.max(40, init.height + dy));
        if (aspectLocked && y + h > maxH) {
          h = maxH - y;
          w = h * CR80_RATIO;
        }
      } else if (st.mode === 'sw') {
        const right = init.x + init.width;
        w = Math.min(right, Math.max(minW, init.width - dx));
        h = aspectLocked ? w / CR80_RATIO : Math.min(maxH - init.y, Math.max(40, init.height + dy));
        if (aspectLocked && y + h > maxH) {
          h = maxH - y;
          w = h * CR80_RATIO;
        }
        x = right - w;
      } else if (st.mode === 'ne') {
        const bottom = init.y + init.height;
        w = Math.min(maxW - init.x, Math.max(minW, init.width + dx));
        h = aspectLocked ? w / CR80_RATIO : Math.min(bottom, Math.max(40, init.height - dy));
        if (aspectLocked && bottom - h < 0) {
          h = bottom;
          w = h * CR80_RATIO;
        }
        y = bottom - h;
      } else if (st.mode === 'nw') {
        const right = init.x + init.width;
        const bottom = init.y + init.height;
        w = Math.min(right, Math.max(minW, init.width - dx));
        h = aspectLocked ? w / CR80_RATIO : Math.min(bottom, Math.max(40, init.height - dy));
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
      if (dragStateRef.current.mode && imgRef.current) {
        const img = imgRef.current;
        if (img.clientWidth > 0 && img.clientHeight > 0) {
          setCropBox((curr) => {
            const frac = clampFracBox({
              x: curr.x / img.clientWidth,
              y: curr.y / img.clientHeight,
              w: curr.width / img.clientWidth,
              h: curr.height / img.clientHeight
            });
            if (activeStep === 'front') setFrontTemplate(frac);
            else if (activeStep === 'back') setBackTemplate(frac);
            setHasCustomTemplate(true);
            return curr;
          });
        }
      }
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
  }, [aspectLocked, activeStep]);

  const handleRotateSource = async () => {
    if (!activeItem || !activeItem.sourceImage) return;
    setIsBatchProcessing(true);
    setBatchProgressText('इमेज फिरवली जात आहे...');
    try {
      const rotated = await rotateImage90(activeItem.sourceImage, true);
      const imgEl = await loadImage(rotated);
      setItems((prev) =>
        prev.map((it) =>
          it.id === activeItem.id
            ? { ...it, sourceImage: rotated, natWidth: imgEl.naturalWidth, natHeight: imgEl.naturalHeight }
            : it
        )
      );
    } catch {
      setErrorMsg('इमेज फिरवताना त्रुटी आली.');
    } finally {
      setIsBatchProcessing(false);
      setBatchProgressText('');
    }
  };

  // Save current side crop for ACTIVE card AND lock fractional template for batch
  const handleCropActiveSide = async (advance = true) => {
    if (!activeItem || !imgRef.current || !activeItem.sourceImage) return;
    const frac = getCurrentBoxAsFraction();
    if (!frac) return;

    const nextFrontFrac = activeStep === 'front' ? frac : frontTemplate;
    const nextBackFrac = activeStep === 'back' ? frac : backTemplate;
    if (activeStep === 'front') setFrontTemplate(frac);
    else setBackTemplate(frac);
    setHasCustomTemplate(true);

    const rect: CropRect = {
      x: frac.x * activeItem.natWidth,
      y: frac.y * activeItem.natHeight,
      width: frac.w * activeItem.natWidth,
      height: frac.h * activeItem.natHeight
    };

    try {
      const cropped = await cropImageToDataUrl(
        activeItem.sourceImage,
        rect,
        'image/png',
        1,
        enhanceOpts,
        computeCardOutputSize(rect.width, rect.height),
        pvcFitMode
      );
      setItems((prev) =>
        prev.map((it) => {
          if (it.id !== activeItem.id) return it;
          return {
            ...it,
            frontImage: activeStep === 'front' ? cropped : it.frontImage,
            backImage: activeStep === 'back' ? cropped : it.backImage,
            status: 'cropped'
          };
        })
      );

      if (advance) {
        if (activeStep === 'front') {
          setActiveStep('back');
          setTimeout(() => placeBoxFromFraction(nextBackFrac), 30);
        } else if (activeStep === 'back') {
          // If multiple cards are uploaded, offer instant view or keep user informed
          const readyOthers = items.filter((it) => it.id !== activeItem.id && it.sourceImage && !it.frontImage);
          if (readyOthers.length === 0) {
            setActiveStep('sheet');
            setSheetPageIndex(0);
          } else {
            notify(`✓ ${activeItem.fileName} क्रॉप झाले! आता "सर्व (${items.filter((i) => i.sourceImage).length}) कार्ड्सवर हीच सेटिंग लागू करा" वर क्लिक करा.`);
          }
          // keep templates synced
          setFrontTemplate(nextFrontFrac);
        }
      }
    } catch {
      setErrorMsg('कार्ड क्रॉप करताना त्रुटी आली.');
    }
  };

  // ONE-CLICK: Apply the SAME crop setting (Front + Back boxes + color enhancements) to ALL uploaded cards!
  const handleApplyCropToAll = async (goToSheet = true) => {
    const eligible = items.filter((it) => Boolean(it.sourceImage));
    if (eligible.length === 0) {
      setErrorMsg('कृपया आधी किमान १ फाईल अपलोड करा.');
      return;
    }

    // Grab latest box currently on screen if user moved it
    let fFrac = frontTemplate;
    let bFrac = backTemplate;
    if (activeStep === 'front' && imgRef.current) {
      const curr = getCurrentBoxAsFraction();
      if (curr) fFrac = curr;
    } else if (activeStep === 'back' && imgRef.current) {
      const curr = getCurrentBoxAsFraction();
      if (curr) bFrac = curr;
    }
    setFrontTemplate(fFrac);
    setBackTemplate(bFrac);
    setHasCustomTemplate(true);

    setIsBatchProcessing(true);
    setErrorMsg('');

    try {
      const updatedMap = new Map<string, { frontImage: string; backImage: string }>();
      for (let i = 0; i < eligible.length; i++) {
        const it = eligible[i];
        setBatchProgressText(`क्रॉप होत आहे: ${i + 1} / ${eligible.length} (${it.fileName})`);
        const res = await cropItemWithBoxes(
          it.sourceImage,
          it.natWidth,
          it.natHeight,
          fFrac,
          bFrac,
          enhanceOpts
        );
        updatedMap.set(it.id, res);
      }

      setItems((prev) =>
        prev.map((it) => {
          const hit = updatedMap.get(it.id);
          if (!hit) return it;
          return {
            ...it,
            frontImage: hit.frontImage,
            backImage: hit.backImage,
            status: 'cropped'
          };
        })
      );

      notify(`✓ सर्व ${eligible.length} व्यक्तींचे PVC कार्ड एकाच क्रॉप सेटिंगने अचूक तयार झाले!`);
      if (goToSheet) {
        setSheetPageIndex(0);
        setActiveStep('sheet');
      }
    } catch {
      setErrorMsg('सर्व कार्ड्स क्रॉप करताना त्रुटी आली.');
    } finally {
      setIsBatchProcessing(false);
      setBatchProgressText('');
    }
  };

  // Instant re-crop for the active card whenever Marathi text smoothing settings change
  const reapplySmoothToActiveCard = useCallback(
    async (nextEnabled: boolean, nextLevel: TextSmoothLevel) => {
      if (!activeItem?.sourceImage) return;
      if (!activeItem.frontImage && !activeItem.backImage) return;
      const nextOpts = {
        brightness,
        contrast,
        saturation,
        grayscale,
        textSmooth: { enabled: nextEnabled, level: nextLevel }
      };
      try {
        const res = await cropItemWithBoxes(
          activeItem.sourceImage,
          activeItem.natWidth,
          activeItem.natHeight,
          frontTemplate,
          backTemplate,
          nextOpts,
          pvcFitMode
        );
        setItems((prev) =>
          prev.map((it) =>
            it.id === activeItem.id
              ? {
                  ...it,
                  frontImage: it.frontImage ? res.frontImage : it.frontImage,
                  backImage: it.backImage ? res.backImage : it.backImage
                }
              : it
          )
        );
      } catch {
        // Keep previous preview if re-crop fails
      }
    },
    [
      activeItem,
      backTemplate,
      brightness,
      contrast,
      cropItemWithBoxes,
      frontTemplate,
      grayscale,
      pvcFitMode,
      saturation
    ]
  );

  // Instant re-fit for active card when switching between Smart / Full Fill / Contain modes
  const reapplyFitToActiveCard = useCallback(
    async (nextMode: PvcFitMode) => {
      setPvcFitMode(nextMode);
      if (!activeItem?.sourceImage) return;
      if (!activeItem.frontImage && !activeItem.backImage) return;
      try {
        const res = await cropItemWithBoxes(
          activeItem.sourceImage,
          activeItem.natWidth,
          activeItem.natHeight,
          frontTemplate,
          backTemplate,
          enhanceOpts,
          nextMode
        );
        setItems((prev) =>
          prev.map((it) =>
            it.id === activeItem.id
              ? {
                  ...it,
                  frontImage: it.frontImage ? res.frontImage : it.frontImage,
                  backImage: it.backImage ? res.backImage : it.backImage
                }
              : it
          )
        );
      } catch {
        // Keep previous preview if re-crop fails
      }
    },
    [activeItem, backTemplate, cropItemWithBoxes, enhanceOpts, frontTemplate]
  );

  // Switch card preset (e.g., Aadhaar, PAN, ABHA) and snap Front/Back template boxes
  const handleSelectCardPreset = useCallback(
    async (presetId: string) => {
      const preset = GOV_CARD_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      setCardType(presetId);

      let fBox = preset.frontBox;
      let bBox = preset.backBox;
      if (presetId === 'abha' && activeItem?.sourceImage) {
        const detected = await detectAbhaCardBoxes(activeItem.sourceImage, activeItem.fileName);
        if (detected) {
          fBox = detected.frontBox;
          bBox = detected.backBox;
        }
      }

      setFrontTemplate(fBox);
      setBackTemplate(bBox);
      setHasCustomTemplate(false);
      if (activeStep !== 'sheet') {
        const box = activeStep === 'front' ? fBox : bBox;
        setTimeout(() => placeBoxFromFraction(box), 20);
      }
      notify(`✓ ${preset.label} प्रीसेट लागू केले.`);
    },
    [activeItem, activeStep, notify, placeBoxFromFraction]
  );

  // All cropped cards ready for A4 sheets
  const croppedItems = useMemo(
    () => items.filter((it) => Boolean(it.frontImage) || Boolean(it.backImage)),
    [items]
  );

  // Build paginated A4 sheets showing STRICTLY the exact cards cropped:
  // 1 card cropped = 1 card pair shown, 5 cards cropped = 5 pairs shown, 6+ = auto-paginated.
  const sheetPages = useMemo<Array<{ items: Array<{ label: string; frontImage: string; backImage: string }>; pageNumber: number }>>(() => {
    const cap = getLayoutCapacity(layoutMode);
    if (croppedItems.length === 0) return [];

    const pages: Array<{ items: Array<{ label: string; frontImage: string; backImage: string }>; pageNumber: number }> = [];
    for (let i = 0; i < croppedItems.length; i += cap) {
      const chunk = croppedItems.slice(i, i + cap).map((it, idx) => ({
        label: `${i + idx + 1}. ${stripExtension(it.fileName)}`,
        frontImage: it.frontImage,
        backImage: it.backImage
      }));
      pages.push({ items: chunk, pageNumber: pages.length + 1 });
    }
    return pages;
  }, [croppedItems, layoutMode]);

  // Clamp sheetPageIndex safely
  useEffect(() => {
    if (sheetPageIndex >= sheetPages.length && sheetPages.length > 0) {
      setSheetPageIndex(sheetPages.length - 1);
    }
  }, [sheetPages.length, sheetPageIndex]);

  // Render ONE A4 sheet page canvas at exact CR-80 dimensions (300 DPI when dpiScale = 1!)
  const renderSheetPageCanvas = useCallback(
    async (pageIdx: number, dpiScale = 1): Promise<HTMLCanvasElement> => {
      const pageData = sheetPages[pageIdx];
      if (!pageData) throw new Error('No sheet data');

      const isA4 = layoutMode !== 'single-pair';
      const pxPerMm = (300 / 25.4) * dpiScale; // 300 DPI A4 = 2480 × 3508 px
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
        canvas.height = cardH + pad * 2 + (showNameTag ? Math.round(6 * pxPerMm) : 0);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const drawCard = (img: HTMLImageElement | null, x: number, y: number, placeholder: string) => {
        ctx.save();
        drawRoundedRectPath(ctx, x, y, cardW, cardH, cornerR);
        ctx.fillStyle = '#f8fafc';
        ctx.fill();
        ctx.clip();
        if (img) {
          drawImageContainInBox(ctx, img, x, y, cardW, cardH);
        } else {
          ctx.fillStyle = '#94a3b8';
          ctx.font = `600 ${Math.round(4 * pxPerMm)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(placeholder, x + cardW / 2, y + cardH / 2);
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
          const m = Math.round(2.8 * pxPerMm);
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

      const totalRowW = cardW * 2 + gap;
      const startX = isA4 ? Math.round((canvas.width - totalRowW) / 2) : Math.round(6 * pxPerMm);
      const effectiveRowGapMm = layoutMode === 'a4-5' ? rowGapMm : Math.max(8, rowGapMm + 4);
      const rowGap = Math.round(effectiveRowGapMm * pxPerMm);
      const startY = isA4
        ? layoutMode === 'a4-5' && pageData.items.length === 5
          ? Math.max(Math.round(3.5 * pxPerMm), Math.round((canvas.height - (5 * cardH + 4 * rowGap)) / 2))
          : Math.round(12 * pxPerMm)
        : Math.round(6 * pxPerMm);

      for (let r = 0; r < pageData.items.length; r++) {
        const entry = pageData.items[r];
        const y = startY + r * (cardH + rowGap);
        if (isA4 && y + cardH > canvas.height - 1 * pxPerMm) break;

        const [frontEl, backEl] = await Promise.all([
          entry.frontImage ? loadImage(entry.frontImage) : Promise.resolve(null),
          entry.backImage ? loadImage(entry.backImage) : Promise.resolve(null)
        ]);

        drawCard(frontEl, startX, y, 'FRONT');
        drawCard(backEl, startX + cardW + gap, y, 'BACK');

        if (showNameTag) {
          ctx.save();
          ctx.fillStyle = '#334155';
          ctx.font = `700 ${Math.max(8, Math.round(2.4 * pxPerMm))}px sans-serif`;
          ctx.textAlign = 'left';
          const shortName = entry.label.length > 34 ? `${entry.label.slice(0, 34)}…` : entry.label;
          ctx.fillText(shortName, Math.max(4, Math.round(3 * pxPerMm)), y + cardH / 2, Math.max(20, startX - Math.round(5 * pxPerMm)));
          ctx.restore();
        }
      }

      return canvas;
    },
    [sheetPages, layoutMode, roundedCorners, showCutBorder, showCropMarks, showNameTag, cardGapMm, rowGapMm]
  );

  // Refresh live preview whenever sheet settings or active page change
  useEffect(() => {
    if (activeStep !== 'sheet' || sheetPages.length === 0) {
      setSheetPreviewUrl('');
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const safeIdx = Math.min(sheetPageIndex, sheetPages.length - 1);
        const canvas = await renderSheetPageCanvas(safeIdx, 0.42);
        if (!cancelled) {
          setSheetPreviewUrl(canvas.toDataURL('image/png'));
        }
      } catch {
        // ignore transient preview error
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeStep, sheetPages, sheetPageIndex, renderSheetPageCanvas]);

  // Download sheet(s) in exact format: PNG (lossless), JPG (0.99), or JPEG (0.99)
  const handleDownloadSheets = async (fmt: ExportFormat, onlyCurrentPage = false) => {
    if (sheetPages.length === 0) return;
    setIsExporting(true);
    setErrorMsg('');
    try {
      const mime = fmt === 'png' ? 'image/png' : 'image/jpeg';
      const quality = fmt === 'png' ? 1 : 0.99;
      const indices = onlyCurrentPage
        ? [Math.min(sheetPageIndex, sheetPages.length - 1)]
        : sheetPages.map((_, i) => i);

      for (let k = 0; k < indices.length; k++) {
        const idx = indices[k];
        setBatchProgressText(
          `हाय-क्वालिटी ${fmt.toUpperCase()} तयार होत आहे (${k + 1}/${indices.length})...`
        );
        const canvas = await renderSheetPageCanvas(idx, 1); // FULL 300 DPI (2480×3508 px)!
        const url = canvas.toDataURL(mime, quality);
        const pageSuffix = sheetPages.length > 1 ? `_Page${idx + 1}of${sheetPages.length}` : '';
        const countLabel = croppedItems.length > 1 ? `${croppedItems.length}persons` : 'single';
        downloadDataUrl(url, `PVC_${cardType}_${layoutMode}_${countLabel}${pageSuffix}.${fmt}`);
        if (k < indices.length - 1) {
          await new Promise((r) => setTimeout(r, 350));
        }
      }
      notify(
        `✓ ${indices.length} ${fmt.toUpperCase()} फाईल (300 DPI ओरिजिनल क्लॅरिटी) डाउनलोड झाल्या!`
      );
    } catch {
      setErrorMsg('शीट डाउनलोड करताना त्रुटी आली.');
    } finally {
      setIsExporting(false);
      setBatchProgressText('');
    }
  };

  // Multi-page A4 PDF download (embeds ALL A4 pages with lossless PNG clarity!)
  const handleDownloadAllA4Pdf = async () => {
    if (sheetPages.length === 0) return;
    setIsExporting(true);
    setErrorMsg('');
    try {
      const pdfDoc = await PDFDocument.create();
      const gapPt = cardGapMm * 2.83465;
      const effectiveRowGapMm = layoutMode === 'a4-5' ? rowGapMm : Math.max(8, rowGapMm + 4);
      const rowGapPt = effectiveRowGapMm * 2.83465;
      const rowW = CARD_PT_W * 2 + gapPt;
      const startX = (595.28 - rowW) / 2;
      const total5Height = 5 * CARD_PT_H + 4 * rowGapPt;

      for (let p = 0; p < sheetPages.length; p++) {
        setBatchProgressText(`A4 PDF तयार होत आहे (${p + 1}/${sheetPages.length})...`);
        const page = pdfDoc.addPage([595.28, 841.89]);
        const entries = sheetPages[p].items;
        const topMargin =
          layoutMode === 'a4-5' && entries.length === 5
            ? Math.max(10, (841.89 - total5Height) / 2)
            : 34;

        for (let r = 0; r < entries.length; r++) {
          const entry = entries[r];
          const y = 841.89 - topMargin - CARD_PT_H - r * (CARD_PT_H + rowGapPt);
          if (y < 4) break;

          if (entry.frontImage) {
            const frontPng = await pdfDoc.embedPng(entry.frontImage);
            page.drawImage(frontPng, fitImageInPdfBox(frontPng.width, frontPng.height, startX, y, CARD_PT_W, CARD_PT_H));
          }
          if (entry.backImage) {
            const backPng = await pdfDoc.embedPng(entry.backImage);
            page.drawImage(
              backPng,
              fitImageInPdfBox(backPng.width, backPng.height, startX + CARD_PT_W + gapPt, y, CARD_PT_W, CARD_PT_H)
            );
          }
          if (showCutBorder) {
            const borderOpts = {
              width: CARD_PT_W,
              height: CARD_PT_H,
              borderColor: rgb(0.32, 0.37, 0.45),
              borderWidth: 0.6,
              borderDashArray: [3, 2]
            };
            if (entry.frontImage) page.drawRectangle({ x: startX, y, ...borderOpts });
            if (entry.backImage) {
              page.drawRectangle({ x: startX + CARD_PT_W + gapPt, y, ...borderOpts });
            }
          }
        }
      }

      const bytes = await pdfDoc.save();
      downloadBlob(
        new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }),
        `PVC_${cardType}_${croppedItems.length}persons_${sheetPages.length}pages_300DPI.pdf`
      );
      notify(`✓ ${sheetPages.length} पानांची हाय-क्वालिटी A4 PDF डाउनलोड झाली!`);
    } catch {
      setErrorMsg('A4 PDF तयार करताना त्रुटी आली.');
    } finally {
      setIsExporting(false);
      setBatchProgressText('');
    }
  };

  // Multi-page direct print at exact 100% scale (all A4 sheets!)
  const handlePrintAllSheets = async () => {
    if (sheetPages.length === 0) return;
    setIsExporting(true);
    setErrorMsg('');
    try {
      const urls: string[] = [];
      for (let p = 0; p < sheetPages.length; p++) {
        setBatchProgressText(`प्रिंटसाठी पान तयार होत आहे (${p + 1}/${sheetPages.length})...`);
        const canvas = await renderSheetPageCanvas(p, 1);
        urls.push(canvas.toDataURL('image/png'));
      }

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

      const pagesHtml = urls
        .map(
          (url) =>
            `<div class="sheet-page"><img src="${url}" /></div>`
        )
        .join('');

      doc.open();
      doc.write(`<!doctype html><html><head><title>PVC Card Print (5 per A4)</title><style>
        @page { size: A4 portrait; margin: 0; }
        html, body { margin: 0; padding: 0; background: #fff; }
        .sheet-page {
          width: 210mm;
          height: ${layoutMode === 'single-pair' ? 'auto' : '297mm'};
          display: flex;
          justify-content: center;
          align-items: flex-start;
          page-break-after: always;
          break-after: page;
        }
        .sheet-page:last-child { page-break-after: auto; break-after: auto; }
        img { width: ${layoutMode === 'single-pair' ? '185mm' : '210mm'}; height: auto; display: block; }
      </style></head><body>${pagesHtml}</body></html>`);
      doc.close();

      iframe.onload = () => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        }, 1800);
      };
    } catch {
      setErrorMsg('प्रिंट तयार करताना त्रुटी आली.');
    } finally {
      setIsExporting(false);
      setBatchProgressText('');
    }
  };

  // Single-card Front/Back download in true PNG / JPG / JPEG clarity
  const handleDownloadSingleFace = async (
    item: BatchCardItem,
    face: 'front' | 'back',
    fmt: ExportFormat
  ) => {
    const src = face === 'front' ? item.frontImage : item.backImage;
    if (!src) return;
    try {
      const out = await convertDataUrlToFormat(src, fmt, 0.99);
      const safeName = stripExtension(item.fileName).replace(/\s+/g, '_');
      downloadDataUrl(out, `${safeName}_${face}_300dpi.${fmt}`);
      notify(`✓ ${face === 'front' ? 'Front' : 'Back'} (${fmt.toUpperCase()}) डाउनलोड झाले!`);
    } catch {
      setErrorMsg(`${face === 'front' ? 'Front' : 'Back'} ${fmt.toUpperCase()} डाउनलोड करताना त्रुटी आली.`);
    }
  };

  // Single-card Front/Back exact CR-80 (85.6 × 53.98 mm) PDF download
  const handleDownloadSingleFacePdf = async (
    item: BatchCardItem,
    face: 'front' | 'back'
  ) => {
    const src = face === 'front' ? item.frontImage : item.backImage;
    if (!src) return;
    setIsExporting(true);
    setErrorMsg('');
    try {
      const pngDataUrl = await convertDataUrlToFormat(src, 'png', 1);
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([CARD_PT_W, CARD_PT_H]);
      const pngImg = await pdfDoc.embedPng(pngDataUrl);
      page.drawImage(pngImg, fitImageInPdfBox(pngImg.width, pngImg.height, 0, 0, CARD_PT_W, CARD_PT_H));
      const bytes = await pdfDoc.save();
      const safeName = stripExtension(item.fileName).replace(/\s+/g, '_');
      downloadBlob(
        new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }),
        `${safeName}_${face}_CR80_300dpi.pdf`
      );
      notify(`✓ ${face === 'front' ? 'Front' : 'Back'} (CR-80 PDF) डाउनलोड झाले!`);
    } catch {
      setErrorMsg(`${face === 'front' ? 'Front' : 'Back'} PDF तयार करताना त्रुटी आली.`);
    } finally {
      setIsExporting(false);
    }
  };

  // Special combined Front + Back image (side-by-side 300 DPI) for ONE card
  const handleDownloadSinglePairImage = async (
    item: BatchCardItem,
    fmt: ExportFormat
  ) => {
    if (!item.frontImage && !item.backImage) return;
    setIsExporting(true);
    setErrorMsg('');
    try {
      const pxPerMm = 300 / 25.4;
      const cardW = Math.round(85.6 * pxPerMm);
      const cardH = Math.round(53.98 * pxPerMm);
      const gap = Math.round(cardGapMm * pxPerMm);
      const pad = Math.round(6 * pxPerMm);
      const cornerR = roundedCorners ? Math.round(3.18 * pxPerMm) : 0;

      const canvas = document.createElement('canvas');
      canvas.width = cardW * 2 + gap + pad * 2;
      canvas.height = cardH + pad * 2;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const drawFace = async (src: string, x: number, placeholder: string) => {
        ctx.save();
        drawRoundedRectPath(ctx, x, pad, cardW, cardH, cornerR);
        ctx.fillStyle = '#f8fafc';
        ctx.fill();
        ctx.clip();
        if (src) {
          const el = await loadImage(src);
          drawImageContainInBox(ctx, el, x, pad, cardW, cardH);
        } else {
          ctx.fillStyle = '#94a3b8';
          ctx.font = `600 ${Math.round(4 * pxPerMm)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(placeholder, x + cardW / 2, pad + cardH / 2);
        }
        ctx.restore();
        if (showCutBorder) {
          ctx.save();
          drawRoundedRectPath(ctx, x, pad, cardW, cardH, cornerR);
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = Math.max(1, 0.25 * pxPerMm);
          ctx.setLineDash([Math.max(4, 2 * pxPerMm), Math.max(3, 1.5 * pxPerMm)]);
          ctx.stroke();
          ctx.restore();
        }
      };

      await drawFace(item.frontImage, pad, 'FRONT');
      await drawFace(item.backImage, pad + cardW + gap, 'BACK');

      const mime = fmt === 'png' ? 'image/png' : 'image/jpeg';
      const quality = fmt === 'png' ? 1 : 0.99;
      const safeName = stripExtension(item.fileName).replace(/\s+/g, '_');
      downloadDataUrl(
        canvas.toDataURL(mime, quality),
        `${safeName}_front_back_300dpi.${fmt}`
      );
      notify(`✓ Front + Back (${fmt.toUpperCase()}) डाउनलोड झाले!`);
    } catch {
      setErrorMsg('Front + Back इमेज तयार करताना त्रुटी आली.');
    } finally {
      setIsExporting(false);
    }
  };

  // Special 2-page CR-80 PDF (Page 1: Front, Page 2: Back) for duplex / PVC card printers
  const handleDownloadSinglePairPdf = async (item: BatchCardItem) => {
    if (!item.frontImage && !item.backImage) return;
    setIsExporting(true);
    setErrorMsg('');
    try {
      const pdfDoc = await PDFDocument.create();
      if (item.frontImage) {
        const pngData = await convertDataUrlToFormat(item.frontImage, 'png', 1);
        const p1 = pdfDoc.addPage([CARD_PT_W, CARD_PT_H]);
        const img1 = await pdfDoc.embedPng(pngData);
        p1.drawImage(img1, fitImageInPdfBox(img1.width, img1.height, 0, 0, CARD_PT_W, CARD_PT_H));
      }
      if (item.backImage) {
        const pngData = await convertDataUrlToFormat(item.backImage, 'png', 1);
        const p2 = pdfDoc.addPage([CARD_PT_W, CARD_PT_H]);
        const img2 = await pdfDoc.embedPng(pngData);
        p2.drawImage(img2, fitImageInPdfBox(img2.width, img2.height, 0, 0, CARD_PT_W, CARD_PT_H));
      }
      const bytes = await pdfDoc.save();
      const safeName = stripExtension(item.fileName).replace(/\s+/g, '_');
      downloadBlob(
        new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }),
        `${safeName}_front_back_CR80_2page.pdf`
      );
      notify('✓ Front + Back (२-पानी CR-80 PDF) डाउनलोड झाले!');
    } catch {
      setErrorMsg('Front + Back PDF तयार करताना त्रुटी आली.');
    } finally {
      setIsExporting(false);
    }
  };

  const previewFilter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${grayscale ? 0 : saturation}%)`;
  const unlockedCount = items.filter((it) => Boolean(it.sourceImage)).length;
  const lockedCount = items.filter((it) => it.needsPassword).length;

  return (
    <div
      className="bg-white rounded-xl border border-slate-200 overflow-hidden"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragHover(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDragHover(false);
      }}
      onDrop={async (e) => {
        e.preventDefault();
        setIsDragHover(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          await processUploadedFiles(e.dataTransfer.files);
        }
      }}
    >
      {/* Drag overlay banner */}
      {isDragHover && (
        <div className="bg-indigo-600 text-white text-center py-2.5 text-xs font-black tracking-wide">
          📂 ५ किंवा त्यापेक्षा जास्त PVC कार्ड PDF / फोटो येथे सोडा!
        </div>
      )}

      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            ऑल-इंडिया सरकारी PVC स्मार्ट कार्ड मेकर
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            16 सरकारी कार्ड प्रीसेट्स · CR-80 ऑटो-फिट (85.6 × 53.98 mm · Contain) · 300 DPI JPG / JPEG / PNG / PDF
          </p>
        </div>

        {/* Step Segmented Control */}
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start lg:self-auto">
          <button
            type="button"
            onClick={() => {
              setActiveStep('front');
              setTimeout(() => placeBoxFromFraction(frontTemplate), 20);
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
              activeStep === 'front' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            १. पुढील बाजू
            {activeItem?.frontImage && <Check className="w-3.5 h-3.5 text-emerald-600" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveStep('back');
              setTimeout(() => placeBoxFromFraction(backTemplate), 20);
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
              activeStep === 'back' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            २. मागील बाजू
            {activeItem?.backImage && <Check className="w-3.5 h-3.5 text-emerald-600" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setSheetPageIndex(0);
              setActiveStep('sheet');
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
              activeStep === 'sheet' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ३. A4 शीट ({croppedItems.length})
          </button>
        </div>
      </div>

      {/* Multi-File Batch Queue Bar */}
      <div className="px-5 py-3 bg-indigo-50/60 border-b border-indigo-200 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-950">
            <Users className="w-4 h-4 text-indigo-600" />
            <span>
              अपलोड केलेली कार्ड्स: {items.length}
              {croppedItems.length > 0 && (
                <span className="ml-1.5 text-emerald-700">
                  (क्रॉप तयार: {croppedItems.length} · A4 पाने: {sheetPages.length})
                </span>
              )}
              {lockedCount > 0 && (
                <span className="ml-1.5 text-amber-700">(पासवर्ड बाकी: {lockedCount})</span>
              )}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {unlockedCount > 0 && (
              <button
                type="button"
                disabled={isBatchProcessing}
                onClick={() => handleApplyCropToAll(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer shadow-xs disabled:opacity-50 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>हीच सेटिंग सर्व ({unlockedCount}) कार्ड्सवर लागू करा</span>
              </button>
            )}

            {items.length > 0 && (
              <button
                type="button"
                onClick={handleClearAllItems}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-red-200 hover:bg-red-50 text-red-700 text-xs font-bold cursor-pointer"
                title="सर्व फाईल्स काढा"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>सर्व हटवा</span>
              </button>
            )}
          </div>
        </div>

        {/* Auto-apply checkbox + batch progress */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <label className="flex items-center gap-1.5 text-slate-700 font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={autoApplyOnUpload}
              onChange={(e) => setAutoApplyOnUpload(e.target.checked)}
              className="w-3.5 h-3.5 accent-indigo-600 rounded"
            />
            <span>नवीन फाईल्स जोडताच चालू क्रॉप सेटिंग आपोआप लागू करा</span>
          </label>
          {batchProgressText && (
            <span className="inline-flex items-center gap-1.5 text-indigo-800 font-bold">
              <RefreshCw className="w-3 h-3 animate-spin" />
              {batchProgressText}
            </span>
          )}
        </div>

        {/* Scrollable Person Chips */}
        {items.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {items.map((it, idx) => {
              const isSelected = activeItem?.id === it.id;
              return (
                <div
                  key={it.id}
                  onClick={() => {
                    setActiveItemId(it.id);
                    setPasswordDraft('');
                  }}
                  className={`group flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs shrink-0 cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : it.needsPassword
                        ? 'bg-amber-50 text-amber-950 border-amber-300 hover:border-amber-500'
                        : it.status === 'cropped'
                          ? 'bg-emerald-50 text-emerald-950 border-emerald-300 hover:border-emerald-500'
                          : 'bg-white text-slate-800 border-slate-200 hover:border-indigo-400'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[10px] font-black flex items-center justify-center shrink-0 ${
                      isSelected ? 'bg-amber-400 text-slate-950' : 'bg-slate-200 text-slate-800'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="max-w-[130px] truncate font-semibold">{it.fileName}</span>
                  {it.needsPassword ? (
                    <KeyRound className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  ) : it.status === 'cropped' ? (
                    <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-emerald-400' : 'text-emerald-600'}`} />
                  ) : it.status === 'error' ? (
                    <AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                  ) : null}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveItem(it.id);
                    }}
                    className="ml-0.5 opacity-60 hover:opacity-100 hover:text-red-400 cursor-pointer"
                    title="ही फाईल काढा"
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Inline Status & Error Banners */}
      {statusMessage && (
        <div className="mx-5 mt-3 p-2.5 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}
      {errorMsg && (
        <div className="mx-5 mt-3 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Step 1 & 2: Interactive Crop Workspace */}
      {activeStep !== 'sheet' ? (
        <div className="studio-editor-grid p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Crop Canvas */}
          <div className="studio-preview-stage lg:col-span-8 space-y-3">

            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 flex-wrap">
                {items.length > 0 && (
                  <SmartUploadZone
                    variant="replace"
                    accent="indigo"
                    title="PDF / फोटो फाईल्स अपलोड करा"
                    buttonLabel="आणखी जोडा"
                    fileSummary={`${items.length} कार्ड फाईल${items.length > 1 ? '्स' : ''} लोड झाल्या आहेत`}
                    multiple
                    accept="application/pdf,image/*"
                    onFiles={(files) => void processUploadedFiles(files)}
                    onInputChange={handleFileInputChange}
                  />
                )}
                <button
                  type="button"
                  onClick={() => setAspectLocked((v) => !v)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                    aspectLocked
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {aspectLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  CR-80 लॉक
                </button>
                <div
                  className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200"
                  title="क्रॉप केलेले कार्ड PVC साईझमध्ये (85.6×53.98mm) कसे बसवायचे ते निवडा"
                >
                  {(
                    [
                      { id: 'smart', label: 'ऑटो फिट' },
                      { id: 'fill', label: 'पूर्ण फिट' },
                      { id: 'contain', label: 'न कापता' }
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        void reapplyFitToActiveCard(m.id);
                        notify(
                          m.id === 'fill'
                            ? '✓ पूर्ण फिट: सर्व बाजू PVC साईझमध्ये एज-टू-एज बसल्या.'
                            : m.id === 'smart'
                              ? '✓ ऑटो फिट: रिकाम्या पांढऱ्या कडा काढून PVC साईझमध्ये अचूक बसवले.'
                              : '✓ न कापता (Contain): मूळ प्रमाण सुरक्षित ठेवले.'
                        );
                      }}
                      className={`px-2 py-1 text-[11px] font-semibold rounded whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        pvcFitMode === m.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={!activeItem?.sourceImage}
                  onClick={handleRotateSource}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  90° फिरवा
                </button>
                <select
                  value={cardType}
                  onChange={(e) => void handleSelectCardPreset(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-semibold rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer max-w-[205px] truncate"
                  title="सर्व प्रमुख सरकारी कार्ड प्रकार निवडा"
                  aria-label="कार्ड प्रकार निवडा"
                >
                  {(['national', 'health', 'transport', 'other'] as GovCardCategory[]).map((cat) => (
                    <optgroup key={cat} label={GOV_CARD_CATEGORY_LABELS[cat]}>
                      {GOV_CARD_PRESETS.filter((p) => p.category === cat).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.shortLabel}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const next = !smoothTextEnabled;
                    setSmoothTextEnabled(next);
                    void reapplySmoothToActiveCard(next, smoothTextLevel);
                    notify(
                      next
                        ? '✓ मराठी टेक्स्ट स्मूथ चालू (मोफत / ऑफलाईन) — QR व फोटो सुरक्षित!'
                        : 'मराठी टेक्स्ट स्मूथ बंद (मूळ रॉ क्रॉप).'
                    );
                  }}
                  className={`px-2.5 py-1.5 text-xs font-bold rounded-md border flex items-center gap-1 cursor-pointer transition-colors ${
                    smoothTextEnabled
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                  title="ऐच्छिक: फक्त 1-bit तुटक मराठी अक्षरे हलकी स्मूथ करा (डिफॉल्ट मूळ PDF क्वालिटी)"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>मराठी स्मूथ {smoothTextEnabled ? 'चालू' : 'बंद'}</span>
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
                  disabled={!activeItem?.sourceImage}
                  onClick={() => placePresetBox(activeStep)}
                  className="px-2.5 py-1.5 text-xs font-semibold rounded-md border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  प्रीसेट बॉक्स
                </button>
                <button
                  type="button"
                  disabled={!activeItem?.sourceImage}
                  onClick={() => handleCropActiveSide(true)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-900 hover:bg-slate-800 text-white disabled:opacity-40 flex items-center gap-1.5 cursor-pointer"
                >
                  <Crop className="w-3.5 h-3.5" />
                  {activeStep === 'front' ? 'Front सेव्ह करा' : 'Back सेव्ह करा'}
                </button>
                <button
                  type="button"
                  disabled={unlockedCount === 0 || isBatchProcessing}
                  onClick={() => handleApplyCropToAll(true)}
                  className="px-3 py-1.5 text-xs font-black rounded-md bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-40 flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  सर्व ({unlockedCount}) कार्ड्स क्रॉप करा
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
                      setBrightness(110);
                      setContrast(120);
                      setSaturation(108);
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
                      setSmoothTextEnabled(false);
                      setSmoothTextLevel('light');
                      void reapplySmoothToActiveCard(false, 'light');
                    }}
                    className="py-1.5 px-2 bg-white border border-slate-300 text-slate-700 rounded text-[11px] font-semibold cursor-pointer"
                  >
                    रीसेट
                  </button>
                </div>

                {/* Free Offline Marathi 1-Bit Text Smoothing Controls */}
                <div className="col-span-2 sm:col-span-4 pt-2.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[11px] font-bold text-slate-800">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    <span>ABHA / PDF मराठी टेक्स्ट स्मूथ (मोफत · ऑफलाईन)</span>
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                      फोटो व QR सुरक्षित
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !smoothTextEnabled;
                        setSmoothTextEnabled(next);
                        void reapplySmoothToActiveCard(next, smoothTextLevel);
                      }}
                      className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer border ${
                        smoothTextEnabled
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {smoothTextEnabled ? 'चालू' : 'बंद'}
                    </button>
                    {smoothTextEnabled &&
                      (
                        [
                          { id: 'light', label: 'हल्का' },
                          { id: 'medium', label: 'मध्यम' },
                          { id: 'bold', label: 'जाड' }
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setSmoothTextLevel(opt.id);
                            void reapplySmoothToActiveCard(true, opt.id);
                          }}
                          className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer border ${
                            smoothTextLevel === opt.id
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            )}

            {/* Password Unlock Form for Active Locked PDF */}
            {activeItem?.needsPassword && (
              <form
                onSubmit={handleUnlockActivePdf}
                className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-3"
              >
                <div className="flex items-start gap-2.5">
                  <KeyRound className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-950">
                    <div className="font-bold">
                      {activeItem.fileName}: {activeItem.passwordError}
                    </div>
                    {activePreset.passwordHint && (
                      <div className="text-amber-800 mt-0.5">{activePreset.passwordHint}</div>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={passwordDraft}
                    onChange={(e) => setPasswordDraft(e.target.value)}
                    placeholder="PDF पासवर्ड येथे टाका..."
                    className="flex-1 px-3 py-2 text-xs border border-amber-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    type="submit"
                    disabled={!passwordDraft.trim() || isBatchProcessing}
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
                  >
                    अनलॉक करा
                  </button>
                </div>
              </form>
            )}

            {/* Main Interactive Canvas */}
            <div className={`relative min-h-[320px] lg:min-h-[420px] max-h-[560px] rounded-xl overflow-auto flex items-center justify-center select-none ${activeItem?.sourceImage || isBatchProcessing ? 'bg-slate-900 p-4 touch-none' : ''}`}>
              {isBatchProcessing && !activeItem?.sourceImage ? (
                <div className="text-center text-white py-16">
                  <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-2 text-slate-300" />
                  <p className="text-xs text-slate-300">{batchProgressText || 'दस्तऐवज तयार होत आहे...'}</p>
                </div>
              ) : activeItem?.sourceImage ? (
                <div className="relative inline-block">
                  <img
                    ref={imgRef}
                    src={activeItem.sourceImage}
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
                      {activeStep === 'front' ? 'FRONT SIDE' : 'BACK SIDE'} ·{' '}
                      {aspectLocked ? 'CR-80 (85.6×54mm)' : 'आयताकृती → CR-80 ऑटो-फिट'}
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
                <SmartUploadZone
                  variant="stage"
                  accent="indigo"
                  icon={<CreditCard className="w-7 h-7" />}
                  title="PVC कार्डसाठी PDF / फोटो येथे अपलोड करा"
                  subtitle="सर्व शासकीय व खाजगी कार्ड्स — एक किंवा अनेक फाईल्स एकत्र निवडू शकता. क्रॉप प्रिव्ह्यू याच बॉक्समध्ये दिसेल."
                  formats="PDF (पासवर्डसह) · PNG · JPG · JPEG"
                  buttonLabel="फाईल निवडा / अपलोड करा"
                  multiple
                  accept="application/pdf,image/*"
                  onFiles={(files) => void processUploadedFiles(files)}
                  onInputChange={handleFileInputChange}
                  className="min-h-[320px] lg:min-h-[420px]"
                />
              )}
            </div>

            {/* PDF Multi-Page Switcher for active file */}
            {activeItem && activeItem.pdfPageCount > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-1">
                <span>{activeItem.fileName}: एकूण {activeItem.pdfPageCount} पाने</span>
                <div className="flex flex-wrap gap-1">
                  {Array.from({ length: activeItem.pdfPageCount }, (_, i) => i + 1).map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handlePageChangeForActive(num)}
                      className={`px-2.5 py-1 rounded border font-medium tabular-nums cursor-pointer ${
                        activeItem.selectedPage === num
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

          {/* Right: Multi-Upload & Selected Person Cropped Preview */}
          <div className="studio-control-panel lg:col-span-4 space-y-3">

            {activePreset.passwordHint && (
              <p className="text-[11px] text-slate-500 leading-relaxed px-1">
                {activePreset.passwordHint}
              </p>
            )}

            <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-slate-600">
              <span>बाजू सुटल्यास मोड बदला:</span>
              <button
                type="button"
                onClick={() => {
                  const next: PvcFitMode = pvcFitMode === 'fill' ? 'smart' : 'fill';
                  void reapplyFitToActiveCard(next);
                  notify(
                    next === 'fill'
                      ? '✓ पूर्ण फिट लागू — रिकाम्या कडा निघून कार्ड पूर्ण PVC साईझमध्ये बसले!'
                      : '✓ ऑटो फिट लागू.'
                  );
                }}
                className="font-semibold text-indigo-700 hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                {pvcFitMode === 'fill' ? '✓ पूर्ण फिट चालू (एज-टू-एज)' : 'पूर्ण फिट करा →'}
              </button>
            </div>

            {/* Selected Person Front Preview */}
            <div className="border border-slate-200 rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-900 truncate max-w-[175px]">
                  पुढील बाजू (Front) {activeItem ? `· ${stripExtension(activeItem.fileName)}` : ''}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {activeItem?.frontImage && (
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) =>
                          prev.map((it) =>
                            it.id === activeItem.id ? { ...it, backImage: it.frontImage } : it
                          )
                        )
                      }
                      title="Front चा फोटो Back मध्ये कॉपी करा"
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded text-[10px] font-semibold cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      Back ला कॉपी
                    </button>
                  )}
                  <span className={activeItem?.frontImage ? 'text-emerald-700 font-medium' : 'text-slate-400'}>
                    {activeItem?.frontImage ? 'तयार' : 'बाकी'}
                  </span>
                </div>
              </div>
              {activeItem?.frontImage ? (
                <>
                  <img
                    src={activeItem.frontImage}
                    alt="Cropped Front"
                    className={`w-full aspect-[85.6/53.98] object-contain bg-white border border-slate-200 ${
                      roundedCorners ? 'rounded-lg' : 'rounded-none'
                    }`}
                  />
                  <div className="grid grid-cols-4 gap-1">
                    {(['jpg', 'jpeg', 'png'] as ExportFormat[]).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        disabled={isExporting}
                        onClick={() => handleDownloadSingleFace(activeItem, 'front', fmt)}
                        className={`py-1.5 text-[10.5px] font-bold rounded-md cursor-pointer uppercase flex items-center justify-center gap-0.5 disabled:opacity-40 ${
                          fmt === 'png'
                            ? 'bg-slate-900 hover:bg-slate-800 text-white'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                        }`}
                      >
                        <Download className="w-2.5 h-2.5" />
                        {fmt}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => handleDownloadSingleFacePdf(activeItem, 'front')}
                      className="py-1.5 text-[10.5px] font-bold rounded-md cursor-pointer uppercase bg-red-600 hover:bg-red-700 text-white flex items-center justify-center gap-0.5 disabled:opacity-40"
                    >
                      <FileText className="w-2.5 h-2.5" />
                      PDF
                    </button>
                  </div>
                </>
              ) : (
                <div className="aspect-[85.6/53.98] rounded-lg bg-slate-50 border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400">
                  क्रॉप केल्यावर येथे दिसेल
                </div>
              )}
            </div>

            {/* Selected Person Back Preview */}
            <div className="border border-slate-200 rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900 truncate max-w-[190px]">
                  मागील बाजू (Back) {activeItem ? `· ${stripExtension(activeItem.fileName)}` : ''}
                </span>
                <span className={activeItem?.backImage ? 'text-emerald-700 font-medium' : 'text-slate-400'}>
                  {activeItem?.backImage ? 'तयार' : 'बाकी'}
                </span>
              </div>
              {activeItem?.backImage ? (
                <>
                  <img
                    src={activeItem.backImage}
                    alt="Cropped Back"
                    className={`w-full aspect-[85.6/53.98] object-contain bg-white border border-slate-200 ${
                      roundedCorners ? 'rounded-lg' : 'rounded-none'
                    }`}
                  />
                  <div className="grid grid-cols-4 gap-1">
                    {(['jpg', 'jpeg', 'png'] as ExportFormat[]).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        disabled={isExporting}
                        onClick={() => handleDownloadSingleFace(activeItem, 'back', fmt)}
                        className={`py-1.5 text-[10.5px] font-bold rounded-md cursor-pointer uppercase flex items-center justify-center gap-0.5 disabled:opacity-40 ${
                          fmt === 'png'
                            ? 'bg-slate-900 hover:bg-slate-800 text-white'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                        }`}
                      >
                        <Download className="w-2.5 h-2.5" />
                        {fmt}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => handleDownloadSingleFacePdf(activeItem, 'back')}
                      className="py-1.5 text-[10.5px] font-bold rounded-md cursor-pointer uppercase bg-red-600 hover:bg-red-700 text-white flex items-center justify-center gap-0.5 disabled:opacity-40"
                    >
                      <FileText className="w-2.5 h-2.5" />
                      PDF
                    </button>
                  </div>
                </>
              ) : (
                <div className="aspect-[85.6/53.98] rounded-lg bg-slate-50 border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400">
                  क्रॉप केल्यावर येथे दिसेल
                </div>
              )}
            </div>

            {activeItem && (activeItem.frontImage || activeItem.backImage) && (
              <div className="space-y-2">
                <div className="border border-indigo-200 bg-indigo-50/40 rounded-xl p-2.5 space-y-1.5">
                  <div className="text-[11px] font-bold text-indigo-950">
                    Front + Back एकत्र स्पेशल डाउनलोड
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {(['jpg', 'jpeg', 'png'] as ExportFormat[]).map((fmt) => (
                      <button
                        key={`pair-${fmt}`}
                        type="button"
                        disabled={isExporting}
                        onClick={() => handleDownloadSinglePairImage(activeItem, fmt)}
                        className="py-1.5 text-[10.5px] font-bold rounded-md cursor-pointer uppercase bg-white border border-indigo-200 hover:bg-indigo-100 text-indigo-950 disabled:opacity-40"
                      >
                        {fmt}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => handleDownloadSinglePairPdf(activeItem)}
                      className="py-1.5 text-[10.5px] font-bold rounded-md cursor-pointer uppercase bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-40"
                    >
                      PDF
                    </button>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setItems((prev) =>
                        prev.map((it) =>
                          it.id === activeItem.id
                            ? { ...it, frontImage: it.backImage, backImage: it.frontImage }
                            : it
                        )
                      )
                    }
                    className="px-3 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    title="Front आणि Back अदलाबदल करा"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    अदलाबदल
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSheetPageIndex(0);
                      setActiveStep('sheet');
                    }}
                    className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    A4 शीट ({croppedItems.length} व्यक्ती) →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Step 3: Multi-Page Print-Ready A4 Sheet Output (5 Persons Per A4!) */
        <div className="studio-editor-grid p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="studio-control-panel lg:col-span-4 space-y-4">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-900 tabular-nums">
                प्रिंट लेआउट (तयार कार्ड्स: {croppedItems.length} · या पानावर: {sheetPages[sheetPageIndex]?.items.length ?? 0})
              </div>
              <p className="text-[11px] text-slate-500">
                जेवढी कार्ड्स क्रॉप केली आहेत तेवढीच A4 शीटवर दिसतात (१ क्रॉप = १ कार्ड, ५ क्रॉप = ५ कार्ड्स).
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'a4-5', label: 'A4 (कमाल 5 कार्ड्स)', sub: '5 पर्यंत Front + Back' },
                  { id: 'a4-4', label: 'A4 (कमाल 4 कार्ड्स)', sub: '4 पर्यंत Front + Back' },
                  { id: 'a4-2', label: 'A4 (कमाल 2 कार्ड्स)', sub: '2 पर्यंत Front + Back' },
                  { id: 'single-pair', label: 'फक्त 1 कार्ड जोडी', sub: 'Front + Back' }
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setLayoutMode(item.id as SheetLayoutMode);
                      setSheetPageIndex(0);
                    }}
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
              {sheetPages.length > 1 && (
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900 font-semibold">
                  एकूण <b>{croppedItems.length} व्यक्ती</b> असल्याने आपोआप <b>{sheetPages.length} A4 पाने</b> तयार झाली आहेत.
                </div>
              )}
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-200 text-xs">
              <label className="space-y-1 block">
                <div className="flex justify-between text-slate-700 font-medium">
                  <span>Front–Back मधील अंतर</span>
                  <span className="font-mono tabular-nums">{cardGapMm} mm</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={18}
                  step={0.5}
                  value={cardGapMm}
                  onChange={(e) => setCardGapMm(Number(e.target.value))}
                  className="w-full accent-slate-900"
                />
              </label>

              {layoutMode === 'a4-5' && (
                <label className="space-y-1 block">
                  <div className="flex justify-between text-slate-700 font-medium">
                    <span>२ ओळींमधील उभे अंतर (Row Gap)</span>
                    <span className="font-mono tabular-nums">{rowGapMm} mm</span>
                  </div>
                  <input
                    type="range"
                    min={1.5}
                    max={5.5}
                    step={0.2}
                    value={rowGapMm}
                    onChange={(e) => setRowGapMm(Number(e.target.value))}
                    className="w-full accent-slate-900"
                  />
                </label>
              )}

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
              <label className="flex items-center gap-2 cursor-pointer text-slate-800">
                <input
                  type="checkbox"
                  checked={showNameTag}
                  onChange={(e) => setShowNameTag(e.target.checked)}
                  className="rounded accent-slate-900"
                />
                डाव्या मार्जिनवर लहान क्र./फाईल नाव दाखवा
              </label>
            </div>

            {/* Download Formats: PNG, JPG, JPEG, Multi-Page A4 PDF & Print */}
            <div className="space-y-2.5 pt-4 border-t border-slate-200">
              <div className="text-[11px] font-bold text-slate-700 flex items-center justify-between">
                <span>ओरिजिनल क्लॅरिटी डाउनलोड (300 DPI):</span>
                {sheetPages.length > 1 && (
                  <span className="text-emerald-700">{sheetPages.length} पाने</span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(['png', 'jpg', 'jpeg'] as ExportFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    disabled={sheetPages.length === 0 || isExporting}
                    onClick={() => handleDownloadSheets(fmt, false)}
                    className={`py-2 text-xs font-black rounded-lg disabled:opacity-40 flex items-center justify-center gap-1 cursor-pointer uppercase border ${
                      fmt === 'png'
                        ? 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-600'
                        : 'bg-white hover:bg-slate-50 text-slate-900 border-slate-300'
                    }`}
                  >
                    <Download className="w-3.5 h-3.5" />
                    {fmt}
                  </button>
                ))}
              </div>

              {sheetPages.length > 1 && (
                <div className="grid grid-cols-3 gap-1.5">
                  {(['png', 'jpg', 'jpeg'] as ExportFormat[]).map((fmt) => (
                    <button
                      key={`curr-${fmt}`}
                      type="button"
                      disabled={sheetPages.length === 0 || isExporting}
                      onClick={() => handleDownloadSheets(fmt, true)}
                      className="py-1.5 text-[10px] font-bold rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 cursor-pointer uppercase"
                    >
                      पान {sheetPageIndex + 1} · {fmt}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                disabled={sheetPages.length === 0 || isExporting}
                onClick={handleDownloadAllA4Pdf}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg disabled:opacity-40 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                {sheetPages.length > 1
                  ? `सर्व ${sheetPages.length} पानांची A4 PDF डाउनलोड`
                  : 'प्रिंट-रेडी A4 PDF डाउनलोड'}
              </button>

              <button
                type="button"
                disabled={sheetPages.length === 0 || isExporting}
                onClick={handlePrintAllSheets}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg disabled:opacity-40 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                {sheetPages.length > 1
                  ? `सर्व ${sheetPages.length} A4 पाने प्रिंट करा (100% Scale)`
                  : 'थेट प्रिंट काढा (100% Scale)'}
              </button>

              {unlockedCount > 0 && (
                <button
                  type="button"
                  disabled={isBatchProcessing}
                  onClick={() => handleApplyCropToAll(false)}
                  className="w-full py-2 bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 text-[11px] font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  रंग/क्रॉप बदलून सर्व कार्ड्स पुन्हा तयार करा
                </button>
              )}
            </div>

            {/* Special Separate Front / Back / Pair Downloads inside Sheet Tab */}
            {activeItem && (activeItem.frontImage || activeItem.backImage) && (
              <div className="space-y-2.5 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-indigo-950">
                    स्वतंत्र Front व Back डाउनलोड (Special)
                  </span>
                  {croppedItems.length > 1 && (
                    <select
                      value={activeItem.id}
                      onChange={(e) => setActiveItemId(e.target.value)}
                      className="text-[10.5px] font-semibold border border-slate-300 rounded-md px-1.5 py-0.5 bg-white max-w-[125px]"
                    >
                      {croppedItems.map((it, idx) => (
                        <option key={it.id} value={it.id}>
                          {idx + 1}. {stripExtension(it.fileName)}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {activeItem.frontImage && (
                  <div className="space-y-1">
                    <div className="text-[10.5px] font-bold text-slate-600">Front मात्र (85.6×54mm):</div>
                    <div className="grid grid-cols-4 gap-1">
                      {(['jpg', 'jpeg', 'png'] as ExportFormat[]).map((fmt) => (
                        <button
                          key={`sh-f-${fmt}`}
                          type="button"
                          disabled={isExporting}
                          onClick={() => handleDownloadSingleFace(activeItem, 'front', fmt)}
                          className="py-1.5 text-[10px] font-bold uppercase rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer disabled:opacity-40"
                        >
                          {fmt}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={isExporting}
                        onClick={() => handleDownloadSingleFacePdf(activeItem, 'front')}
                        className="py-1.5 text-[10px] font-bold uppercase rounded-md bg-red-600 hover:bg-red-700 text-white cursor-pointer disabled:opacity-40"
                      >
                        PDF
                      </button>
                    </div>
                  </div>
                )}

                {activeItem.backImage && (
                  <div className="space-y-1">
                    <div className="text-[10.5px] font-bold text-slate-600">Back मात्र (85.6×54mm):</div>
                    <div className="grid grid-cols-4 gap-1">
                      {(['jpg', 'jpeg', 'png'] as ExportFormat[]).map((fmt) => (
                        <button
                          key={`sh-b-${fmt}`}
                          type="button"
                          disabled={isExporting}
                          onClick={() => handleDownloadSingleFace(activeItem, 'back', fmt)}
                          className="py-1.5 text-[10px] font-bold uppercase rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer disabled:opacity-40"
                        >
                          {fmt}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={isExporting}
                        onClick={() => handleDownloadSingleFacePdf(activeItem, 'back')}
                        className="py-1.5 text-[10px] font-bold uppercase rounded-md bg-red-600 hover:bg-red-700 text-white cursor-pointer disabled:opacity-40"
                      >
                        PDF
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <div className="text-[10.5px] font-bold text-indigo-800">Front + Back जोडी (2-Page PDF / इमेज):</div>
                  <div className="grid grid-cols-4 gap-1">
                    {(['jpg', 'jpeg', 'png'] as ExportFormat[]).map((fmt) => (
                      <button
                        key={`sh-p-${fmt}`}
                        type="button"
                        disabled={isExporting}
                        onClick={() => handleDownloadSinglePairImage(activeItem, fmt)}
                        className="py-1.5 text-[10px] font-bold uppercase rounded-md bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-950 cursor-pointer disabled:opacity-40"
                      >
                        {fmt}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => handleDownloadSinglePairPdf(activeItem)}
                      className="py-1.5 text-[10px] font-bold uppercase rounded-md bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer disabled:opacity-40"
                    >
                      PDF
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right: Paginated A4 Sheet Preview */}
          <div className="studio-preview-stage lg:col-span-8 bg-slate-100 rounded-xl p-4 flex flex-col items-center justify-center min-h-[340px] border border-slate-200 space-y-4">
            {sheetPages.length > 1 && (
              <div className="flex items-center gap-3 bg-white px-3 py-1.5 rounded-full border border-slate-200 shadow-xs text-xs font-bold text-slate-800">
                <button
                  type="button"
                  disabled={sheetPageIndex === 0}
                  onClick={() => setSheetPageIndex((p) => Math.max(0, p - 1))}
                  className="p-1 rounded-full hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span>
                  A4 पान {sheetPageIndex + 1} / {sheetPages.length} ({sheetPages[sheetPageIndex]?.items.length || 0} व्यक्ती)
                </span>
                <button
                  type="button"
                  disabled={sheetPageIndex >= sheetPages.length - 1}
                  onClick={() => setSheetPageIndex((p) => Math.min(sheetPages.length - 1, p + 1))}
                  className="p-1 rounded-full hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {sheetPreviewUrl ? (
              <img
                src={sheetPreviewUrl}
                alt={`PVC Print Sheet Page ${sheetPageIndex + 1}`}
                className="max-h-[580px] w-auto object-contain bg-white shadow-lg border border-slate-200"
              />
            ) : (
              <div className="text-center text-slate-500 space-y-2">
                <CreditCard className="w-10 h-10 mx-auto text-slate-400" />
                <p className="text-sm font-medium">आधी १ किंवा अधिक फाईल्स अपलोड करून क्रॉप लागू करा</p>
                <button
                  type="button"
                  onClick={() => setActiveStep('front')}
                  className="px-4 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  ← क्रॉप स्क्रीनवर जा
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
