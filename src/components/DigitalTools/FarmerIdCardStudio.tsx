import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import html2canvas from 'html2canvas-pro';
import QRCode from 'qrcode';
import JsBarcode from 'jsbarcode';
import { PDFDocument, rgb } from 'pdf-lib';
import {
  AlertCircle,
  CheckCircle2,
  Crop,
  Download,
  Eye,
  EyeOff,
  FileText,
  FileUp,
  Globe,
  ImagePlus,
  Layers,
  Loader2,
  Lock,
  MapPin,
  Phone,
  Plus,
  Printer,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sprout,
  Trash2,
  User,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AdminSettings } from '../../types/admin';
import {
  FarmerLandRow,
  ParsedFarmerData,
  prepareImageForAi,
  runAiParseFarmerPdf,
} from '../../utils/aiClient';
import { getPdfInfo, renderPdfPageToCanvas } from '../../utils/pdfWorker';
import bailgadiBgImg from '../../assets/images/maharashtra_farmer_bailgadi_bg_1798301218111.jpg';

type CardTemplateId = 'baliraja-bailgadi' | 'agri-record' | 'agristack-classic' | 'studio-pro';
type QrContentMode = 'summary' | 'id-only' | 'call';

type CardThemeId =
  | 'kisan-emerald'
  | 'sahyadri-navy'
  | 'harvest-saffron'
  | 'official-ivory'
  | 'obsidian-gold';

type CardLangMode = 'bilingual' | 'marathi' | 'english';
type PreviewMode = 'both' | 'front' | 'back';
type StudioTab = 'details' | 'land' | 'style';

interface CardThemePalette {
  id: CardThemeId;
  label: string;
  swatch: string;
  isDark: boolean;
  cardBg: string;
  cardBgEnd: string;
  headerBg: string;
  headerText: string;
  headerSub: string;
  accent: string;
  accentText: string;
  idBannerBg: string;
  idBannerBorder: string;
  idBannerLabel: string;
  idBannerDigits: string;
  textPrimary: string;
  textMuted: string;
  fieldLabel: string;
  panelBg: string;
  panelBorder: string;
  tableHeaderBg: string;
  tableHeaderText: string;
  tableRowAlt: string;
  tableBorder: string;
  totalBg: string;
  totalBorder: string;
  totalText: string;
  footerBg: string;
  footerText: string;
  watermarkColor: string;
}

const CARD_THEMES: CardThemePalette[] = [
  {
    id: 'kisan-emerald',
    label: 'Kisan Emerald Gold',
    swatch: '#065f46',
    isDark: false,
    cardBg: '#f6fbf8',
    cardBgEnd: '#e6f4ec',
    headerBg: 'linear-gradient(135deg, #064e3b 0%, #047857 62%, #059669 100%)',
    headerText: '#ffffff',
    headerSub: '#fde68a',
    accent: '#d97706',
    accentText: '#fffbeb',
    idBannerBg: 'linear-gradient(90deg, #064e3b 0%, #065f46 100%)',
    idBannerBorder: '#f59e0b',
    idBannerLabel: '#fcd34d',
    idBannerDigits: '#ffffff',
    textPrimary: '#0f172a',
    textMuted: '#334155',
    fieldLabel: '#065f46',
    panelBg: '#ffffff',
    panelBorder: '#bbf7d0',
    tableHeaderBg: '#065f46',
    tableHeaderText: '#fef3c7',
    tableRowAlt: '#ecf9f2',
    tableBorder: '#a7f3d0',
    totalBg: 'linear-gradient(90deg, #fef3c7 0%, #fde68a 100%)',
    totalBorder: '#d97706',
    totalText: '#78350f',
    footerBg: '#064e3b',
    footerText: '#d1fae5',
    watermarkColor: 'rgba(6, 95, 70, 0.06)',
  },
  {
    id: 'sahyadri-navy',
    label: 'Royal Sahyadri Navy',
    swatch: '#0f172a',
    isDark: false,
    cardBg: '#f8fafc',
    cardBgEnd: '#e9eff7',
    headerBg: 'linear-gradient(135deg, #0b162c 0%, #1e3a5f 65%, #1d4ed8 100%)',
    headerText: '#ffffff',
    headerSub: '#fcd34d',
    accent: '#c2922c',
    accentText: '#0f172a',
    idBannerBg: 'linear-gradient(90deg, #0f172a 0%, #1e293b 100%)',
    idBannerBorder: '#d9a441',
    idBannerLabel: '#fde047',
    idBannerDigits: '#ffffff',
    textPrimary: '#0f172a',
    textMuted: '#334155',
    fieldLabel: '#1e3a8a',
    panelBg: '#ffffff',
    panelBorder: '#cbd5e1',
    tableHeaderBg: '#0f172a',
    tableHeaderText: '#fde68a',
    tableRowAlt: '#f1f5f9',
    tableBorder: '#cbd5e1',
    totalBg: 'linear-gradient(90deg, #fef9c3 0%, #fde68a 100%)',
    totalBorder: '#ca8a04',
    totalText: '#713f12',
    footerBg: '#0f172a',
    footerText: '#cbd5e1',
    watermarkColor: 'rgba(15, 23, 42, 0.055)',
  },
  {
    id: 'harvest-saffron',
    label: 'Harvest Saffron',
    swatch: '#c2410c',
    isDark: false,
    cardBg: '#fffbf5',
    cardBgEnd: '#ffedd5',
    headerBg: 'linear-gradient(135deg, #7c2d12 0%, #c2410c 60%, #ea580c 100%)',
    headerText: '#ffffff',
    headerSub: '#fef08a',
    accent: '#166534',
    accentText: '#ffffff',
    idBannerBg: 'linear-gradient(90deg, #7c2d12 0%, #9a3412 100%)',
    idBannerBorder: '#fbbf24',
    idBannerLabel: '#fef08a',
    idBannerDigits: '#ffffff',
    textPrimary: '#1c1917',
    textMuted: '#44403c',
    fieldLabel: '#9a3412',
    panelBg: '#ffffff',
    panelBorder: '#fed7aa',
    tableHeaderBg: '#9a3412',
    tableHeaderText: '#fef9c3',
    tableRowAlt: '#fff7ed',
    tableBorder: '#fdba74',
    totalBg: 'linear-gradient(90deg, #dcfce7 0%, #bbf7d0 100%)',
    totalBorder: '#15803d',
    totalText: '#14532d',
    footerBg: '#7c2d12',
    footerText: '#ffedd5',
    watermarkColor: 'rgba(154, 52, 18, 0.06)',
  },
  {
    id: 'official-ivory',
    label: 'Classic Ivory Green',
    swatch: '#15803d',
    isDark: false,
    cardBg: '#ffffff',
    cardBgEnd: '#f8fafc',
    headerBg: 'linear-gradient(90deg, #14532d 0%, #166534 100%)',
    headerText: '#ffffff',
    headerSub: '#bbf7d0',
    accent: '#ea580c',
    accentText: '#ffffff',
    idBannerBg: '#fefce8',
    idBannerBorder: '#ca8a04',
    idBannerLabel: '#854d0e',
    idBannerDigits: '#0f172a',
    textPrimary: '#0f172a',
    textMuted: '#334155',
    fieldLabel: '#166534',
    panelBg: '#f8fafc',
    panelBorder: '#cbd5e1',
    tableHeaderBg: '#166534',
    tableHeaderText: '#ffffff',
    tableRowAlt: '#f0fdf4',
    tableBorder: '#bbf7d0',
    totalBg: '#f0fdf4',
    totalBorder: '#16a34a',
    totalText: '#14532d',
    footerBg: '#f1f5f9',
    footerText: '#334155',
    watermarkColor: 'rgba(22, 101, 52, 0.045)',
  },
  {
    id: 'obsidian-gold',
    label: 'Obsidian Gold',
    swatch: '#27272a',
    isDark: true,
    cardBg: '#111827',
    cardBgEnd: '#090d16',
    headerBg: 'linear-gradient(135deg, #1f2937 0%, #111827 55%, #78350f 100%)',
    headerText: '#fef3c7',
    headerSub: '#f59e0b',
    accent: '#f59e0b',
    accentText: '#0f172a',
    idBannerBg: 'linear-gradient(90deg, #451a03 0%, #78350f 50%, #451a03 100%)',
    idBannerBorder: '#fbbf24',
    idBannerLabel: '#fde68a',
    idBannerDigits: '#ffffff',
    textPrimary: '#f8fafc',
    textMuted: '#cbd5e1',
    fieldLabel: '#fbbf24',
    panelBg: 'rgba(255, 255, 255, 0.06)',
    panelBorder: 'rgba(251, 191, 36, 0.35)',
    tableHeaderBg: '#78350f',
    tableHeaderText: '#fef3c7',
    tableRowAlt: 'rgba(255, 255, 255, 0.05)',
    tableBorder: 'rgba(251, 191, 36, 0.25)',
    totalBg: 'linear-gradient(90deg, rgba(245,158,11,0.22) 0%, rgba(180,83,9,0.28) 100%)',
    totalBorder: '#f59e0b',
    totalText: '#fef08a',
    footerBg: '#030712',
    footerText: '#fde68a',
    watermarkColor: 'rgba(251, 191, 36, 0.08)',
  },
];

// Real CR80 dimensions at exact 85.6mm × 54mm ratio (1.5852:1)
const CARD_W = 514;
const CARD_H = 324;

interface EditableFarmerState {
  farmerId: string;
  enrollmentNo: string;
  nameEn: string;
  nameMr: string;
  gender: string;
  caste: string;
  areaType: string;
  dob: string;
  age: string;
  identifierNameEn: string;
  identifierNameMr: string;
  mobile: string;
  email: string;
  aadhaar: string;
  addressEn: string;
  addressMr: string;
  farmerType: string;
  occupation: string;
  registrationDate: string;
  downloadDate: string;
  totalAreaHectare: string;
  lands: FarmerLandRow[];
}

const EMPTY_STATE: EditableFarmerState = {
  farmerId: '',
  enrollmentNo: '',
  nameEn: '',
  nameMr: '',
  gender: '',
  caste: '',
  areaType: 'Rural',
  dob: '',
  age: '',
  identifierNameEn: '',
  identifierNameMr: '',
  mobile: '',
  email: '',
  aadhaar: '',
  addressEn: '',
  addressMr: '',
  farmerType: '',
  occupation: '',
  registrationDate: '',
  downloadDate: '',
  totalAreaHectare: '',
  lands: [],
};

/** Strictly generic non-personal placeholder sample so operators can inspect templates safely */
const GENERIC_TEMPLATE_STATE: EditableFarmerState = {
  farmerId: '00000000000',
  enrollmentNo: '00_000_0000_000000_000000',
  nameEn: 'FARMER FULL NAME',
  nameMr: 'शेतकऱ्याचे पूर्ण नाव',
  gender: 'Male',
  caste: 'GEN',
  areaType: 'Rural',
  dob: 'DD/MM/YYYY',
  age: '',
  identifierNameEn: 'Father / Spouse Name',
  identifierNameMr: 'वडील / पतीचे नाव',
  mobile: 'XXXXXXXXXX',
  email: '',
  aadhaar: '000000000000',
  addressEn: 'At. Village, Post. Office, Tal. Taluka, Dist. District - 000000',
  addressMr: 'मु. गावाचे नाव, पोस्ट. पोस्ट ऑफिस, ता. तालुका, जि. जिल्हा',
  farmerType: 'Owner',
  occupation: '',
  registrationDate: 'DD/MM/YYYY',
  downloadDate: 'DD/MM/YYYY',
  totalAreaHectare: '1.50',
  lands: [
    {
      state: 'MAHARASHTRA',
      district: 'जिल्हा',
      subDistrict: 'तालुका',
      village: 'गावाचे नाव',
      gatNo: '00',
      khataNo: '00',
      ownerName: '',
      ownerType: 'Single',
      shareType: 'Single',
      totalArea: '0.50',
      assignedArea: '0.50',
    },
    {
      state: 'MAHARASHTRA',
      district: 'जिल्हा',
      subDistrict: 'तालुका',
      village: 'गावाचे नाव',
      gatNo: '00/0',
      khataNo: '00',
      ownerName: '',
      ownerType: 'Joint',
      shareType: 'Joint',
      totalArea: '1.00',
      assignedArea: '1.00',
    },
  ],
};

function formatFarmerIdDisplay(raw: string, grouped: boolean): string {
  const clean = raw.replace(/\s+/g, '').trim();
  if (!clean) return '— — — — —';
  if (!grouped) return clean;
  if (clean.length === 11) {
    // Clean 4-3-4 grouping for 11-digit registry IDs
    return `${clean.slice(0, 4)} ${clean.slice(4, 7)} ${clean.slice(7)}`;
  }
  return clean.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatAadhaar(raw: string, masked: boolean): string {
  const clean = raw.replace(/\s+/g, '').slice(0, 12);
  if (!clean) return '';
  if (masked && clean.length >= 4 && /^\d+$/.test(clean)) {
    return `XXXX XXXX ${clean.slice(-4)}`;
  }
  if (/^\d+$/.test(clean)) {
    return clean.replace(/(\d{4})(?=\d)/g, '$1 ');
  }
  return clean;
}

function genderLabel(gender: string, mode: CardLangMode): string {
  const g = gender.trim().toLowerCase();
  if (!g) return '—';
  if (g.startsWith('m') || g.includes('पुरुष')) {
    return mode === 'marathi' ? 'पुरुष' : mode === 'english' ? 'Male' : 'Male';
  }
  if (g.startsWith('f') || g.includes('स्त्री') || g.includes('महिला')) {
    return mode === 'marathi' ? 'स्त्री' : mode === 'english' ? 'Female' : 'Female';
  }
  return gender;
}

function ownerTypeLabel(t: string, mode: CardLangMode): string {
  const low = t.trim().toLowerCase();
  if (!low) return '—';
  if (low.includes('single') || low.includes('एकल')) {
    return mode === 'english' ? 'Single' : 'एकल';
  }
  if (low.includes('joint') || low.includes('सामाईक')) {
    return mode === 'english' ? 'Joint' : 'सामाईक';
  }
  return t;
}

function haToAcreGuntha(haInput: string): string {
  const ha = parseFloat(String(haInput || '').replace(/[^\d.]/g, ''));
  if (!Number.isFinite(ha) || ha <= 0) return '';
  const totalAcres = ha * 2.47105381;
  let acres = Math.floor(totalAcres);
  let gunthas = Math.round((totalAcres - acres) * 40);
  if (gunthas >= 40) {
    acres += 1;
    gunthas = 0;
  }
  return `${acres} एकर ${gunthas} गुंठे`;
}

function formatAreaShort(val: string): string {
  const num = parseFloat(String(val || '').replace(/[^\d.]/g, ''));
  if (!Number.isFinite(num)) return val || '—';
  return Number(num.toFixed(4)).toString();
}

function todayFormatted(): string {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

function buildCropFromCanvas(
  source: HTMLCanvasElement,
  box: { x: number; y: number; w: number; h: number },
  padRatio = 0.04
): string {
  const sw = source.width;
  const sh = source.height;
  const padX = box.w * sw * padRatio;
  const padY = box.h * sh * padRatio;
  const sx = Math.max(0, Math.floor(box.x * sw - padX));
  const sy = Math.max(0, Math.floor(box.y * sh - padY));
  const sWidth = Math.min(sw - sx, Math.max(20, Math.ceil(box.w * sw + padX * 2)));
  const sHeight = Math.min(sh - sy, Math.max(20, Math.ceil(box.h * sh + padY * 2)));
  const out = document.createElement('canvas');
  out.width = sWidth;
  out.height = sHeight;
  const ctx = out.getContext('2d');
  if (!ctx) return '';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, sWidth, sHeight);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, sx, sy, sWidth, sHeight, 0, 0, sWidth, sHeight);
  return out.toDataURL('image/png');
}

function triggerDownload(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/** Wheat/Agri emblem SVG (decorative, non-government seal) */
const AgriEmblem: React.FC<{ color: string; size?: number }> = ({ color, size = 30 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <circle cx="20" cy="20" r="18" stroke={color} strokeWidth="1.8" strokeOpacity="0.9" />
    <circle cx="20" cy="20" r="14" stroke={color} strokeWidth="0.9" strokeOpacity="0.55" strokeDasharray="2 2" />
    <path
      d="M20 30V13M20 26C16 25 13 22 13 18C17 18 19.5 21 20 26ZM20 26C24 25 27 22 27 18C23 18 20.5 21 20 26ZM20 20C16.5 19 14.5 16.5 14.5 13C17.8 13.5 19.6 16 20 20ZM20 20C23.5 19 25.5 16.5 25.5 13C22.2 13.5 20.4 16 20 20ZM20 13C18.5 11.5 18.5 9.2 20 8C21.5 9.2 21.5 11.5 20 13Z"
      stroke={color}
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Clean vector green leaf graphic used on AgriRecord template */
const MintLeafPair: React.FC<{ opacity?: number; size?: number; flip?: boolean }> = ({
  opacity = 1,
  size = 56,
  flip = false,
}) => (
  <svg
    width={size}
    height={size * 0.72}
    viewBox="0 0 70 50"
    fill="none"
    style={{ opacity, transform: flip ? 'scaleX(-1)' : undefined }}
    aria-hidden="true"
  >
    <path
      d="M12 44C14 26 26 12 48 9C46 27 33 41 12 44Z"
      fill="#157f49"
    />
    <path
      d="M13 43C24 30 34 20 46 11"
      stroke="#e9f8ee"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M35 45C42 32 52 24 66 24C62 38 51 46 35 45Z"
      fill="#4ca973"
    />
  </svg>
);

/** Clean minimalist stylized farmer avatar icon (generic illustration, NOT a real person) */
const FarmerHeaderIcon: React.FC = () => (
  <svg width="34" height="34" viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <circle cx="20" cy="20" r="19" fill="#0d5230" stroke="#7bd3a0" strokeWidth="1.2" />
    {/* Turban */}
    <path d="M12 16C12 10.5 28 10.5 28 16C26 14 14 14 12 16Z" fill="#f59e0b" />
    <path d="M11 16.5C15 14 25 14 29 16.5C28 18.5 12 18.5 11 16.5Z" fill="#d97706" />
    {/* Face */}
    <circle cx="20" cy="21" r="5.5" fill="#fbd38d" />
    <path d="M17.5 23.2C18.8 24.4 21.2 24.4 22.5 23.2" stroke="#78350f" strokeWidth="1.2" strokeLinecap="round" />
    {/* Kurta */}
    <path d="M10.5 34.5C11.5 28.5 28.5 28.5 29.5 34.5" fill="#fef3c7" />
    <path d="M17 29.2L20 33L23 29.2" stroke="#0f6b3d" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

/** Agri chevron leaf logo mark matching the AgriRecord header */
const AgriRecordLogo: React.FC = () => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
    <span style={{ fontSize: '18px', fontWeight: 900, color: '#ffffff', letterSpacing: '-0.02em', lineHeight: 1 }}>
      Agri
    </span>
    <svg width="16" height="22" viewBox="0 0 18 24" fill="none" aria-hidden="true">
      <path d="M2 7L9 13L16 7" stroke="#84cc16" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2 13L9 19L16 13" stroke="#a3e635" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2 2L9 8L16 2" stroke="#65a30d" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    <span style={{ fontSize: '15px', fontWeight: 700, color: '#d9f99d', letterSpacing: '-0.01em', lineHeight: 1 }}>
      record
    </span>
  </div>
);

/** Soft stylized Agri leaf-wordmark for the Ivory Gold template (distinct from any govt seal) */
const AgriStackStyleMark: React.FC = () => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '2px', fontFamily: 'Georgia, serif' }}>
    <span style={{ fontSize: '16px', fontWeight: 700, fontStyle: 'italic', color: '#1b6e37', letterSpacing: '-0.02em' }}>
      Agri
    </span>
    <svg width="18" height="24" viewBox="0 0 20 26" fill="none" aria-hidden="true">
      <path d="M10 24C10 15 10 8 10 2" stroke="#1b6e37" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M10 9C6 8 4 6 4 3C7 3 9 5 10 9Z" fill="#2f8f46" />
      <path d="M10 14C14 13 16 11 16 8C13 8 11 10 10 14Z" fill="#84cc16" />
      <path d="M10 18C6.5 17 4.5 15.5 4.5 13C7.2 13.5 9 15 10 18Z" fill="#1b6e37" />
    </svg>
    <span style={{ fontSize: '16px', fontWeight: 700, fontStyle: 'italic', color: '#d4a017', letterSpacing: '-0.02em' }}>
      Stack
    </span>
  </div>
);

export type FarmerIdPaymentAction = 'print' | 'pdf' | 'dual' | 'front' | 'back';

export interface FarmerIdCardStudioProps {
  fee?: number;
  isUnlocked?: boolean;
  allToolsUnlocked?: boolean;
  watermarkSettings?: AdminSettings['watermark'];
  onRequirePayment?: (action?: FarmerIdPaymentAction) => void;
  pendingPaymentAction?: {
    action: FarmerIdPaymentAction;
    nonce: number;
  } | null;
  onClearPendingAction?: () => void;
  onResetSingleCardPayment?: () => void;
}

const PERMANENT_WM_TEXT = 'MAULISERVICES.IN';
const PERMANENT_WM_SUBTEXT = 'डिजिटल फॉर्म्स, PDF, फोटो व सेवा टूल्स पोर्टल';
const LEGACY_WM_REGEX = /माऊली\s*डिजिटल|पाथवे\s*दिगर|पठावे\s*दिगर|अधिकृत\s*वापरासाठी\s*सबस्क्रिप्शन/;

const CardPaymentWatermark: React.FC<{
  fee: number;
  settings?: AdminSettings['watermark'];
  showFeePill?: boolean;
}> = ({ fee, settings, showFeePill = true }) => {
  if (settings && settings.enabled === false) return null;

  const safeText =
    !settings?.text?.trim() || LEGACY_WM_REGEX.test(settings.text)
      ? PERMANENT_WM_TEXT
      : settings.text;
  const safeSubText =
    !settings?.subText?.trim() || LEGACY_WM_REGEX.test(settings.subText)
      ? PERMANENT_WM_SUBTEXT
      : settings.subText;
  const wmColor = settings?.color || '#b91c1c';
  const wmOpacity = Math.min(0.75, Math.max(0.24, settings?.opacity ?? 0.3));
  const wmRotation = Number.isFinite(settings?.rotation) ? Number(settings?.rotation) : -26;
  const rawSize = Number.isFinite(settings?.fontSize) ? Number(settings?.fontSize) : 30;
  // Scale A4 font size (18..48px) proportionally for CR80 horizontal card width
  const cardFontSize = Math.max(13, Math.min(26, Math.round(rawSize * 0.62)));

  return (
    <div
      className="pointer-events-none select-none"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 40,
        overflow: 'hidden',
        borderRadius: 'inherit',
        backgroundColor: 'rgba(15, 23, 42, 0.06)',
      }}
      aria-hidden="true"
    >
      <div
        style={{
          position: 'absolute',
          inset: '-20px',
          opacity: wmOpacity,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-around',
          alignItems: 'center',
        }}
      >
        {[0, 1, 2].map((row) => (
          <div
            key={row}
            style={{
              transform: `rotate(${wmRotation}deg)`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              whiteSpace: 'nowrap',
            }}
          >
            <div
              style={{
                color: wmColor,
                borderTop: `2px solid ${wmColor}`,
                borderBottom: `2px solid ${wmColor}`,
                fontSize: `${cardFontSize}px`,
                lineHeight: 1.08,
                fontWeight: 900,
                letterSpacing: '0.09em',
                textTransform: 'uppercase',
                padding: '2px 14px',
                fontFamily: "'Mukta', 'Plus Jakarta Sans', sans-serif",
                textShadow: '0 1px 2px rgba(255,255,255,0.75)',
              }}
            >
              {safeText}
            </div>
            {safeSubText && (
              <div
                style={{
                  color: '#0f172a',
                  fontSize: '9px',
                  fontWeight: 800,
                  letterSpacing: '0.02em',
                  marginTop: '2px',
                  fontFamily: "'Mukta', 'Noto Sans Devanagari', sans-serif",
                  textShadow: '0 1px 2px rgba(255,255,255,0.85)',
                }}
              >
                {safeSubText}
              </div>
            )}
          </div>
        ))}
      </div>

      {showFeePill && fee > 0 && (
        <div
          style={{
            position: 'absolute',
            top: '8px',
            right: '8px',
            padding: '2px 8px',
            borderRadius: '6px',
            backgroundColor: 'rgba(185, 28, 28, 0.9)',
            color: '#ffffff',
            fontSize: '9.5px',
            fontWeight: 900,
            letterSpacing: '0.03em',
            fontFamily: "'Mukta', 'Plus Jakarta Sans', sans-serif",
            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.35)',
          }}
        >
          SAMPLE • पेमेंट बाकी ₹{fee}
        </div>
      )}
    </div>
  );
};

export const FarmerIdCardStudio: React.FC<FarmerIdCardStudioProps> = ({
  fee = 0,
  isUnlocked = true,
  allToolsUnlocked = false,
  watermarkSettings,
  onRequirePayment,
  pendingPaymentAction,
  onClearPendingAction,
  onResetSingleCardPayment,
}) => {
  const isPaymentLocked = Boolean(fee > 0 && !isUnlocked);
  const antiScreenshotEnabled = watermarkSettings?.antiScreenshotEnabled !== false;
  const showWatermark = isPaymentLocked && watermarkSettings?.enabled !== false;
  const [printSheetImages, setPrintSheetImages] = useState<{ front: string; back: string } | null>(null);
  const lastExecutedNonceRef = useRef<number | null>(null);

  const [farmer, setFarmer] = useState<EditableFarmerState>(EMPTY_STATE);
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');
  const [sourceCanvasRefData, setSourceCanvasRefData] = useState<{
    canvas: HTMLCanvasElement | null;
    box: { x: number; y: number; w: number; h: number } | null;
  }>({ canvas: null, box: null });

  const [photoZoom, setPhotoZoom] = useState<number>(1);
  const [photoOffsetY, setPhotoOffsetY] = useState<number>(0);
  const [photoBright, setPhotoBright] = useState<number>(104);
  const [photoContrast, setPhotoContrast] = useState<number>(106);

  // Default to Maharashtra Baliraja Bailgadi Heritage template!
  const [templateId, setTemplateId] = useState<CardTemplateId>('baliraja-bailgadi');
  const [qrMode, setQrMode] = useState<QrContentMode>('summary');
  const [qrPayloadText, setQrPayloadText] = useState<string>('');
  const [themeId, setThemeId] = useState<CardThemeId>('kisan-emerald');
  const [langMode, setLangMode] = useState<CardLangMode>('bilingual');
  const [previewMode, setPreviewMode] = useState<PreviewMode>('both');
  const [activeTab, setActiveTab] = useState<StudioTab>('details');
  const [maskAadhaar, setMaskAadhaar] = useState<boolean>(false);
  const [groupFarmerId, setGroupFarmerId] = useState<boolean>(true);
  const [showQr, setShowQr] = useState<boolean>(true);
  const [showBarcode, setShowBarcode] = useState<boolean>(true);
  const [showAcreGuntha, setShowAcreGuntha] = useState<boolean>(true);
  const [previewScale, setPreviewScale] = useState<number>(0.92);
  const [customCenterMark, setCustomCenterMark] = useState<string>('mauliservices.in');
  const [helplineText, setHelplineText] = useState<string>('mauliservices.in');

  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [parseStage, setParseStage] = useState<string>('');
  const [parseError, setParseError] = useState<string>('');
  const [parseSuccess, setParseSuccess] = useState<string>('');
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [isGenericPreview, setIsGenericPreview] = useState<boolean>(false);

  const [isExporting, setIsExporting] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [barcodeDataUrl, setBarcodeDataUrl] = useState<string>('');
  const [cropNudgeOpen, setCropNudgeOpen] = useState<boolean>(false);
  const [cropBoxDraft, setCropBoxDraft] = useState<{ x: number; y: number; w: number; h: number }>({
    x: 0.79,
    y: 0.125,
    w: 0.08,
    h: 0.11,
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const frontCardRef = useRef<HTMLDivElement | null>(null);
  const backCardRef = useRef<HTMLDivElement | null>(null);

  const theme = useMemo(
    () => CARD_THEMES.find((t) => t.id === themeId) || CARD_THEMES[0],
    [themeId]
  );

  // Auto-compute total area if user cleared totalAreaHectare
  const computedTotalHa = useMemo(() => {
    const manual = farmer.totalAreaHectare.trim();
    if (manual) return manual;
    const sum = farmer.lands.reduce((acc, row) => {
      const val = parseFloat(String(row.assignedArea || row.totalArea || '0').replace(/[^\d.]/g, ''));
      return Number.isFinite(val) ? acc + val : acc;
    }, 0);
    return sum > 0 ? Number(sum.toFixed(4)).toString() : '';
  }, [farmer.totalAreaHectare, farmer.lands]);

  const acreGunthaText = useMemo(() => haToAcreGuntha(computedTotalHa), [computedTotalHa]);
  const primaryVillage = farmer.lands[0]?.village || '';
  const primaryDistrict = farmer.lands[0]?.district || '';
  const hasAnyData = Boolean(
    farmer.farmerId || farmer.nameEn || farmer.nameMr || farmer.mobile || farmer.lands.length > 0
  );

  // Live Scannable QR Code generation (crisp quiet zone + compact payload for fast phone camera scan)
  useEffect(() => {
    let active = true;
    const cleanId = (farmer.farmerId || '').replace(/\s+/g, '');
    const cleanMob = (farmer.mobile || '').replace(/\D+/g, '');
    let payload = '';

    if (qrMode === 'id-only') {
      payload = cleanId ? `FARMER ID: ${cleanId}` : 'FARMER ID CARD';
    } else if (qrMode === 'call' && cleanMob.length >= 10) {
      payload = `tel:+91${cleanMob.slice(-10)}`;
    } else {
      const compactName = (farmer.nameEn || farmer.nameMr || '').trim();
      const gatList = farmer.lands
        .slice(0, 3)
        .map((l) => `${l.gatNo || '-'}/${l.khataNo || '-'}`)
        .filter((s) => s !== '-/-')
        .join(', ');
      payload = [
        'FARMER CARD',
        cleanId ? `ID: ${cleanId}` : 'ID: PENDING',
        compactName ? `Name: ${compactName}` : '',
        cleanMob ? `Mob: ${cleanMob}` : '',
        farmer.dob ? `DOB: ${farmer.dob}` : '',
        farmer.caste ? `Cat: ${farmer.caste}` : '',
        primaryVillage ? `Village: ${primaryVillage}${primaryDistrict ? ', ' + primaryDistrict : ''}` : '',
        gatList ? `Gat/Khata: ${gatList}` : '',
        computedTotalHa ? `Area: ${computedTotalHa} Ha` : '',
      ]
        .filter(Boolean)
        .join('\n');
    }

    setQrPayloadText(payload);

    QRCode.toDataURL(payload, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 360,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [
    qrMode,
    farmer.farmerId,
    farmer.nameEn,
    farmer.nameMr,
    farmer.mobile,
    farmer.dob,
    farmer.caste,
    primaryVillage,
    primaryDistrict,
    computedTotalHa,
    farmer.lands,
  ]);

  // Live Code128 Barcode generation for Studio Pro Back Side
  useEffect(() => {
    const code = (farmer.farmerId || farmer.enrollmentNo || 'FARMERID').replace(/[^A-Za-z0-9_-]/g, '');
    if (!code) {
      setBarcodeDataUrl('');
      return;
    }
    try {
      const canvas = document.createElement('canvas');
      JsBarcode(canvas, code, {
        format: 'CODE128',
        displayValue: false,
        height: 28,
        width: 1.5,
        margin: 0,
        background: 'transparent',
        lineColor: theme.isDark ? '#fde68a' : '#0f172a',
      });
      setBarcodeDataUrl(canvas.toDataURL('image/png'));
    } catch {
      setBarcodeDataUrl('');
    }
  }, [farmer.farmerId, farmer.enrollmentNo, theme.isDark]);

  const applyCropNudge = () => {
    if (!sourceCanvasRefData.canvas) return;
    const cropped = buildCropFromCanvas(sourceCanvasRefData.canvas, cropBoxDraft, 0);
    if (cropped) {
      setPhotoDataUrl(cropped);
      setSourceCanvasRefData((prev) => ({ ...prev, box: cropBoxDraft }));
    }
  };

  const applyParsedResult = (parsed: ParsedFarmerData, highResCanvas: HTMLCanvasElement | null) => {
    setFarmer({
      farmerId: parsed.farmerId || '',
      enrollmentNo: parsed.enrollmentNo || '',
      nameEn: parsed.nameEn || '',
      nameMr: parsed.nameMr || '',
      gender: parsed.gender || '',
      caste: parsed.caste || '',
      areaType: 'Rural',
      dob: parsed.dob || '',
      age: parsed.age || '',
      identifierNameEn: parsed.identifierNameEn || '',
      identifierNameMr: parsed.identifierNameMr || '',
      mobile: parsed.mobile || '',
      email: parsed.email || '',
      aadhaar: parsed.aadhaar || '',
      addressEn: parsed.addressEn || '',
      addressMr: parsed.addressMr || '',
      farmerType: parsed.farmerType || '',
      occupation: parsed.occupation || '',
      registrationDate: parsed.registrationDate || '',
      downloadDate: todayFormatted(),
      totalAreaHectare: parsed.totalAreaHectare || '',
      lands: parsed.lands || [],
    });
    setIsGenericPreview(false);

    if (highResCanvas && parsed.photoBox?.found) {
      const box = {
        x: parsed.photoBox.x,
        y: parsed.photoBox.y,
        w: parsed.photoBox.w,
        h: parsed.photoBox.h,
      };
      setCropBoxDraft(box);
      setSourceCanvasRefData({ canvas: highResCanvas, box });
      const cropped = buildCropFromCanvas(highResCanvas, box, 0.02);
      if (cropped) setPhotoDataUrl(cropped);
    } else if (highResCanvas) {
      setSourceCanvasRefData({ canvas: highResCanvas, box: null });
    }
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    // Reset per-card payment when loading a brand-new farmer's file (unless active subscription)
    if (!allToolsUnlocked && fee > 0 && isUnlocked) {
      onResetSingleCardPayment?.();
    }
    setParseError('');
    setParseSuccess('');
    setUploadedFileName(file.name);
    setIsParsing(true);
    setParseStage('फाईल वाचत आहोत...');

    try {
      const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
      const isImg = /^image\//i.test(file.type) || /\.(jpg|jpeg|png|webp)$/i.test(file.name);
      if (!isPdf && !isImg) {
        throw new Error('कृपया वैध Farmer Registration PDF किंवा JPG/PNG/WebP फोटो अपलोड करा.');
      }

      let highResCanvas: HTMLCanvasElement | null = null;
      let page1ForAi = '';
      let datePageForAi: string | undefined;

      if (isPdf) {
        setParseStage('PDF पान १ हाय-रिझोल्यूशनवर रेंडर करत आहोत...');
        const buf = await file.arrayBuffer();
        const info = await getPdfInfo(buf);
        const p1 = await renderPdfPageToCanvas(buf, 1, 3.0);
        highResCanvas = p1.canvas;
        const p1Raw = p1.canvas.toDataURL('image/jpeg', 0.92);
        const prepared = await prepareImageForAi(p1Raw, 1800, 0.88);
        page1ForAi = prepared.dataUrl;

        if (info.numPages >= 3) {
          setParseStage('नोंदणी तारीख तपासत आहोत (पान ३)...');
          const pLast = await renderPdfPageToCanvas(buf, info.numPages, 1.3);
          const pLastRaw = pLast.canvas.toDataURL('image/jpeg', 0.82);
          const preparedLast = await prepareImageForAi(pLastRaw, 1100, 0.78);
          datePageForAi = preparedLast.dataUrl;
        }
      } else {
        setParseStage('फोटो तयार करत आहोत...');
        const rawUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('फोटो वाचता आला नाही.'));
          reader.readAsDataURL(file);
        });
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('फोटो लोड झाला नाही.'));
          el.src = rawUrl;
        });
        const c = document.createElement('canvas');
        c.width = img.naturalWidth || img.width;
        c.height = img.naturalHeight || img.height;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0);
        }
        highResCanvas = c;
        const prepared = await prepareImageForAi(rawUrl, 1800, 0.88);
        page1ForAi = prepared.dataUrl;
      }

      setParseStage('शेतकरी माहिती, Farmer ID, फोटो व जमीन तपशील काढत आहोत...');
      const parsed = await runAiParseFarmerPdf(page1ForAi, 'image/jpeg', datePageForAi, 'image/jpeg');
      applyParsedResult(parsed, highResCanvas);

      const photoStatus = parsed.photoBox?.found ? 'फोटो ऑटो-क्रॉप झाला' : 'फोटो वेगळा अपलोड करा';
      const aadhaarNote = parsed.aadhaar ? '' : ' • आधार क्र. PDF मध्ये नसल्याने डावीकडे भरू शकता.';
      setParseSuccess(
        `माहिती तयार! Farmer ID: ${parsed.farmerId || '—'} · ${parsed.lands.length} जमीन नोंदी · ${photoStatus}${aadhaarNote}`
      );
      setActiveTab('details');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'PDF वाचताना त्रुटी आली.';
      setParseError(msg);
    } finally {
      setIsParsing(false);
      setParseStage('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleManualPhotoUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
        setPhotoZoom(1);
        setPhotoOffsetY(0);
      }
    };
    reader.readAsDataURL(file);
    if (photoInputRef.current) photoInputRef.current.value = '';
  };

  const updateField = <K extends keyof EditableFarmerState>(
    key: K,
    value: EditableFarmerState[K]
  ) => {
    setFarmer((prev) => ({ ...prev, [key]: value }));
  };

  const updateLandRow = (index: number, patch: Partial<FarmerLandRow>) => {
    setFarmer((prev) => ({
      ...prev,
      lands: prev.lands.map((row, idx) => (idx === index ? { ...row, ...patch } : row)),
    }));
  };

  const addLandRow = () => {
    setFarmer((prev) => ({
      ...prev,
      lands: [
        ...prev.lands,
        {
          state: 'MAHARASHTRA',
          district: prev.lands[0]?.district || '',
          subDistrict: prev.lands[0]?.subDistrict || '',
          village: prev.lands[0]?.village || '',
          gatNo: '',
          khataNo: '',
          ownerName: prev.nameMr || prev.nameEn || '',
          ownerType: 'Single',
          shareType: 'Single',
          totalArea: '',
          assignedArea: '',
        },
      ],
    }));
  };

  const removeLandRow = (index: number) => {
    setFarmer((prev) => ({
      ...prev,
      lands: prev.lands.filter((_, idx) => idx !== index),
    }));
  };

  const loadGenericPreview = () => {
    setFarmer(GENERIC_TEMPLATE_STATE);
    setPhotoDataUrl('');
    setSourceCanvasRefData({ canvas: null, box: null });
    setIsGenericPreview(true);
    setParseError('');
    setParseSuccess('कोरा प्लेसहोल्डर नमुना भरला आहे (कोणाचाही वैयक्तिक डेटा नाही). खऱ्या ग्राहकासाठी PDF अपलोड करा.');
  };

  const resetAll = () => {
    if (!allToolsUnlocked && fee > 0 && isUnlocked) {
      onResetSingleCardPayment?.();
    }
    setFarmer(EMPTY_STATE);
    setPhotoDataUrl('');
    setSourceCanvasRefData({ canvas: null, box: null });
    setUploadedFileName('');
    setIsGenericPreview(false);
    setParseError('');
    setParseSuccess('');
    setCropNudgeOpen(false);
  };

  const captureCardCanvas = async (el: HTMLDivElement | null, scale = 4): Promise<HTMLCanvasElement> => {
    if (!el) throw new Error('कार्ड प्रिव्ह्यू उपलब्ध नाही.');
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    return html2canvas(el, {
      scale,
      useCORS: true,
      allowTaint: true,
      backgroundColor: null,
      logging: false,
      width: CARD_W,
      height: CARD_H,
    });
  };

  const safeSlug = (farmer.farmerId || farmer.nameEn || 'farmer_id').replace(/[^A-Za-z0-9_-]+/g, '_');

  const exportSinglePng = async (side: 'front' | 'back') => {
    if (isPaymentLocked) {
      onRequirePayment?.(side);
      return;
    }
    setIsExporting(side);
    setParseError('');
    try {
      const target = side === 'front' ? frontCardRef.current : backCardRef.current;
      if (!target) {
        setPreviewMode('both');
        await new Promise((r) => setTimeout(r, 140));
      }
      const el = side === 'front' ? frontCardRef.current : backCardRef.current;
      const canvas = await captureCardCanvas(el, 4);
      triggerDownload(canvas.toDataURL('image/png'), `Farmer_ID_${safeSlug}_${side}.png`);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'PNG डाउनलोड करता आला नाही.');
    } finally {
      setIsExporting('');
    }
  };

  const exportDualPng = async () => {
    if (isPaymentLocked) {
      onRequirePayment?.('dual');
      return;
    }
    setIsExporting('dual');
    setParseError('');
    try {
      if (previewMode !== 'both') {
        setPreviewMode('both');
        await new Promise((r) => setTimeout(r, 160));
      }
      const [fCanvas, bCanvas] = await Promise.all([
        captureCardCanvas(frontCardRef.current, 3),
        captureCardCanvas(backCardRef.current, 3),
      ]);
      const gap = 48;
      const pad = 48;
      const out = document.createElement('canvas');
      out.width = fCanvas.width + bCanvas.width + gap + pad * 2;
      out.height = Math.max(fCanvas.height, bCanvas.height) + pad * 2 + 42;
      const ctx = out.getContext('2d');
      if (!ctx) throw new Error('Canvas त्रुटी.');
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.drawImage(fCanvas, pad, pad + 34);
      ctx.drawImage(bCanvas, pad + fCanvas.width + gap, pad + 34);
      ctx.fillStyle = '#334155';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FRONT SIDE', pad + fCanvas.width / 2, pad + 18);
      ctx.fillText('BACK SIDE', pad + fCanvas.width + gap + bCanvas.width / 2, pad + 18);
      triggerDownload(out.toDataURL('image/png'), `Farmer_ID_${safeSlug}_Front_Back.png`);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Front+Back PNG तयार करता आला नाही.');
    } finally {
      setIsExporting('');
    }
  };

  const exportPrintA4Pdf = async () => {
    if (isPaymentLocked) {
      onRequirePayment?.('pdf');
      return;
    }
    setIsExporting('pdf');
    setParseError('');
    try {
      if (previewMode !== 'both') {
        setPreviewMode('both');
        await new Promise((r) => setTimeout(r, 160));
      }
      const [fCanvas, bCanvas] = await Promise.all([
        captureCardCanvas(frontCardRef.current, 4),
        captureCardCanvas(backCardRef.current, 4),
      ]);

      const pdfDoc = await PDFDocument.create();
      const A4_W = 595.28;
      const A4_H = 841.89;
      const mmToPt = 72 / 25.4;
      const cardWPt = 85.6 * mmToPt;
      const cardHPt = 54.0 * mmToPt;
      const page = pdfDoc.addPage([A4_W, A4_H]);

      const fBytes = await fetch(fCanvas.toDataURL('image/png')).then((r) => r.arrayBuffer());
      const bBytes = await fetch(bCanvas.toDataURL('image/png')).then((r) => r.arrayBuffer());
      const fImg = await pdfDoc.embedPng(fBytes);
      const bImg = await pdfDoc.embedPng(bBytes);

      const gapPt = 18;
      const totalW = cardWPt * 2 + gapPt;
      const startX = (A4_W - totalW) / 2;
      const topY = A4_H - 96 - cardHPt;

      const drawCutGuides = (x: number, y: number, w: number, h: number) => {
        page.drawRectangle({
          x: x - 1.5,
          y: y - 1.5,
          width: w + 3,
          height: h + 3,
          borderColor: rgb(0.55, 0.6, 0.68),
          borderWidth: 0.6,
          borderDashArray: [3, 2],
        });
        const tick = 8;
        const off = 5;
        const c = rgb(0.2, 0.25, 0.35);
        page.drawLine({ start: { x: x - off - tick, y }, end: { x: x - off, y }, thickness: 0.5, color: c });
        page.drawLine({ start: { x: x - off - tick, y: y + h }, end: { x: x - off, y: y + h }, thickness: 0.5, color: c });
        page.drawLine({ start: { x: x + w + off, y }, end: { x: x + w + off + tick, y }, thickness: 0.5, color: c });
        page.drawLine({ start: { x: x + w + off, y: y + h }, end: { x: x + w + off + tick, y: y + h }, thickness: 0.5, color: c });
      };

      page.drawImage(fImg, { x: startX, y: topY, width: cardWPt, height: cardHPt });
      drawCutGuides(startX, topY, cardWPt, cardHPt);
      page.drawImage(bImg, { x: startX + cardWPt + gapPt, y: topY, width: cardWPt, height: cardHPt });
      drawCutGuides(startX + cardWPt + gapPt, topY, cardWPt, cardHPt);

      page.drawText('CR80 PVC Farmer ID Print Sheet (Exact 85.6mm x 54mm - Print at 100% / Actual Size)', {
        x: 78,
        y: A4_H - 58,
        size: 10,
        color: rgb(0.2, 0.25, 0.35),
      });
      page.drawText('FRONT SIDE', {
        x: startX + cardWPt / 2 - 28,
        y: topY + cardHPt + 10,
        size: 8.5,
        color: rgb(0.35, 0.4, 0.5),
      });
      page.drawText('BACK SIDE', {
        x: startX + cardWPt + gapPt + cardWPt / 2 - 26,
        y: topY + cardHPt + 10,
        size: 8.5,
        color: rgb(0.35, 0.4, 0.5),
      });

      const secondY = topY - 210;
      page.drawText('Fold & Laminate Ready (Zero-Gap Join):', {
        x: startX,
        y: secondY + cardHPt + 12,
        size: 9,
        color: rgb(0.3, 0.35, 0.45),
      });
      page.drawImage(fImg, { x: startX, y: secondY, width: cardWPt, height: cardHPt });
      page.drawImage(bImg, { x: startX + cardWPt, y: secondY, width: cardWPt, height: cardHPt });
      drawCutGuides(startX, secondY, cardWPt * 2, cardHPt);
      page.drawLine({
        start: { x: startX + cardWPt, y: secondY - 6 },
        end: { x: startX + cardWPt, y: secondY + cardHPt + 6 },
        thickness: 0.6,
        color: rgb(0.85, 0.25, 0.25),
        dashArray: [3, 3],
      });

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      triggerDownload(url, `Farmer_ID_${safeSlug}_A4_CR80_Print.pdf`);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'A4 Print PDF तयार करता आला नाही.');
    } finally {
      setIsExporting('');
    }
  };

  const printCardSheet = async () => {
    if (isPaymentLocked) {
      onRequirePayment?.('print');
      return;
    }
    setIsExporting('print');
    setParseError('');
    try {
      if (previewMode !== 'both') {
        setPreviewMode('both');
        await new Promise((r) => setTimeout(r, 160));
      }
      const [fCanvas, bCanvas] = await Promise.all([
        captureCardCanvas(frontCardRef.current, 4),
        captureCardCanvas(backCardRef.current, 4),
      ]);
      const frontUrl = fCanvas.toDataURL('image/png');
      const backUrl = bCanvas.toDataURL('image/png');
      setPrintSheetImages({ front: frontUrl, back: backUrl });
      document.body.classList.add('printing-farmer-id');

      const cleanup = () => {
        document.body.classList.remove('printing-farmer-id');
        setPrintSheetImages(null);
        window.removeEventListener('afterprint', cleanup);
      };
      window.addEventListener('afterprint', cleanup);

      window.setTimeout(() => {
        window.print();
        window.setTimeout(cleanup, 1200);
      }, 180);
    } catch (err) {
      document.body.classList.remove('printing-farmer-id');
      setParseError(err instanceof Error ? err.message : 'प्रिंट प्रिव्ह्यू तयार करता आला नाही.');
    } finally {
      setIsExporting('');
    }
  };

  // Block Ctrl+P / Cmd+P bypass when payment is required (just like Certificate Forms)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 'P')) {
        if (isPaymentLocked) {
          e.preventDefault();
          onRequirePayment?.('print');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPaymentLocked, onRequirePayment]);

  // Auto-run queued print/download action right after payment succeeds (same as Certificate Forms!)
  useEffect(() => {
    if (!pendingPaymentAction || !isUnlocked) return;
    if (lastExecutedNonceRef.current === pendingPaymentAction.nonce) return;
    lastExecutedNonceRef.current = pendingPaymentAction.nonce;
    const action = pendingPaymentAction.action;
    onClearPendingAction?.();
    const t = window.setTimeout(() => {
      if (action === 'print') void printCardSheet();
      else if (action === 'pdf') void exportPrintA4Pdf();
      else if (action === 'dual') void exportDualPng();
      else if (action === 'front') void exportSinglePng('front');
      else if (action === 'back') void exportSinglePng('back');
    }, 220);
    return () => window.clearTimeout(t);
  }, [pendingPaymentAction, isUnlocked]);

  /* ════════════════════════════════════════════════════════════════
     TEMPLATE 1: AGRI RECORD — शेती परिचय पत्र (Forest Green + Mint)
     ════════════════════════════════════════════════════════════════ */
  const renderAgriRecordFront = () => {
    const aadhaarDisplay = formatAadhaar(farmer.aadhaar, maskAadhaar);
    const idDisplay = formatFarmerIdDisplay(farmer.farmerId, groupFarmerId);

    return (
      <div
        ref={frontCardRef}
        style={{
          width: `${CARD_W}px`,
          height: `${CARD_H}px`,
          borderRadius: '10px',
          background: 'linear-gradient(155deg, #f3faf4 0%, #e7f6ea 65%, #d9f0df 100%)',
          fontFamily: "'Mukta', 'Noto Sans Devanagari', 'Plus Jakarta Sans', sans-serif",
          color: '#0f172a',
          position: 'relative',
          overflow: 'hidden',
          boxSizing: 'border-box',
          border: '1px solid #8fc9a2',
        }}
      >
        {/* Soft leaf accents on right */}
        <div style={{ position: 'absolute', right: '-14px', top: '44px', opacity: 0.16, pointerEvents: 'none' }}>
          <MintLeafPair size={110} />
        </div>
        <div style={{ position: 'absolute', left: '110px', bottom: '40px', opacity: 0.08, pointerEvents: 'none' }}>
          <MintLeafPair size={135} flip />
        </div>

        {/* Solid Forest-Green Top Header */}
        <div
          style={{
            background: '#0d6838',
            height: '50px',
            padding: '0 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'relative',
          }}
        >
          <AgriRecordLogo />
          <div
            style={{
              fontSize: '21px',
              fontWeight: 800,
              color: '#ffffff',
              letterSpacing: '0.01em',
              lineHeight: 1,
            }}
          >
            {langMode === 'english' ? 'Farmer Profile Card' : 'शेती परिचय पत्र'}
          </div>
          <FarmerHeaderIcon />
        </div>

        {/* Main Body */}
        <div
          style={{
            display: 'flex',
            gap: '14px',
            padding: '15px 16px 10px',
            height: '218px',
            boxSizing: 'border-box',
            position: 'relative',
            alignItems: 'flex-start',
          }}
        >
          {/* Left Photo + Leaf Accent */}
          <div style={{ width: '96px', flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '92px',
                height: '108px',
                backgroundColor: '#ffffff',
                padding: '4px',
                borderRadius: '4px',
                border: '1px solid #8fc9a2',
                boxShadow: '0 3px 8px rgba(13, 104, 56, 0.14)',
                boxSizing: 'border-box',
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  backgroundColor: '#eef5f0',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {photoDataUrl ? (
                  <img
                    src={photoDataUrl}
                    alt="Farmer"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      objectPosition: `center ${50 + photoOffsetY}%`,
                      transform: `scale(${photoZoom})`,
                      filter: `brightness(${photoBright}%) contrast(${photoContrast}%)`,
                    }}
                  />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', color: '#4d7c5f', fontSize: '9px', fontWeight: 700, gap: '3px' }}>
                    <User size={28} strokeWidth={1.6} />
                    <span>फोटो</span>
                  </div>
                )}
              </div>
            </div>
            <MintLeafPair size={62} opacity={0.95} />
          </div>

          {/* Center Details */}
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '2px' }}>
            {/* Name */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '5px', lineHeight: 1.24 }}>
              <span style={{ fontSize: '12px', fontWeight: 800, color: '#0d6838', whiteSpace: 'nowrap' }}>
                {langMode === 'english' ? 'Name :' : 'नाव :'}
              </span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {langMode === 'marathi' ? farmer.nameMr || farmer.nameEn || '—' : farmer.nameEn || farmer.nameMr || '—'}
                </div>
                {langMode === 'bilingual' && (farmer.nameMr || farmer.nameEn) && (
                  <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#1e293b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {farmer.nameMr || ''}
                  </div>
                )}
              </div>
            </div>

            {/* DOB */}
            <div style={{ fontSize: '12px', lineHeight: 1.2 }}>
              <span style={{ fontWeight: 800, color: '#0d6838' }}>
                {langMode === 'english' ? 'DOB : ' : 'जन्म दिनांक / DOB : '}
              </span>
              <span style={{ fontWeight: 700, color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>
                {farmer.dob || '—'}
              </span>
            </div>

            {/* Gender */}
            <div style={{ fontSize: '12px', lineHeight: 1.2 }}>
              <span style={{ fontWeight: 800, color: '#0d6838' }}>
                {langMode === 'english' ? 'Gender : ' : 'लिंग / Gender : '}
              </span>
              <span style={{ fontWeight: 700, color: '#0f172a' }}>
                {genderLabel(farmer.gender, langMode)}
              </span>
            </div>

            {/* Mobile */}
            <div style={{ fontSize: '12px', lineHeight: 1.2 }}>
              <span style={{ fontWeight: 800, color: '#0d6838' }}>
                {langMode === 'english' ? 'Mobile : ' : 'मोबाईल / Mobile : '}
              </span>
              <span style={{ fontWeight: 700, color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>
                {farmer.mobile || '—'}
              </span>
            </div>

            {/* Aadhaar */}
            <div style={{ fontSize: '12px', lineHeight: 1.2 }}>
              <span style={{ fontWeight: 800, color: '#0d6838' }}>
                {langMode === 'english' ? 'Aadhaar No : ' : 'आधार नं / Aadhaar No : '}
              </span>
              <span style={{ fontWeight: 700, color: '#0f172a', fontVariantNumeric: 'tabular-nums', fontFamily: "'JetBrains Mono', monospace", fontSize: '11.5px' }}>
                {aadhaarDisplay || '—'}
              </span>
            </div>
          </div>

          {/* Right Square QR Code */}
          {showQr && (
            <div
              style={{
                width: '92px',
                flexShrink: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                paddingTop: '48px',
              }}
            >
              <div
                style={{
                  backgroundColor: '#ffffff',
                  padding: '4px',
                  borderRadius: '4px',
                  border: '1px solid #cbd5e1',
                }}
              >
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt="Farmer QR" style={{ width: '82px', height: '82px', display: 'block', imageRendering: 'pixelated' }} />
                ) : (
                  <div style={{ width: '82px', height: '82px' }} />
                )}
              </div>
            </div>
          )}
        </div>

        {/* Highlighted Forest-Green Farmer ID Footer Strip */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: '56px',
            background: '#0d6838',
            padding: '0 22px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '22px',
          }}
        >
          <span
            style={{
              fontSize: '20px',
              fontWeight: 800,
              color: '#facc15',
              lineHeight: 1,
            }}
          >
            {langMode === 'english' ? 'Farmer ID' : 'फार्मर आयडी'}
          </span>
          <span
            style={{
              fontFamily: "'JetBrains Mono', ui-monospace, monospace",
              fontSize: '22px',
              fontWeight: 800,
              color: '#ffffff',
              letterSpacing: '0.06em',
              fontVariantNumeric: 'tabular-nums',
              lineHeight: 1,
            }}
          >
            {idDisplay}
          </span>
        </div>
      </div>
    );
  };

  const renderAgriRecordBack = () => {
    const visibleLands = farmer.lands.slice(0, 6);
    const extraCount = Math.max(0, farmer.lands.length - visibleLands.length);
    const addressText =
      langMode === 'english'
        ? farmer.addressEn || farmer.addressMr
        : farmer.addressMr || farmer.addressEn;

    return (
      <div
        ref={backCardRef}
        style={{
          width: `${CARD_W}px`,
          height: `${CARD_H}px`,
          borderRadius: '10px',
          background: 'linear-gradient(155deg, #f8fcf9 0%, #eef8f1 70%, #e4f3e8 100%)',
          fontFamily: "'Mukta', 'Noto Sans Devanagari', 'Plus Jakarta Sans', sans-serif",
          color: '#0f172a',
          position: 'relative',
          overflow: 'hidden',
          boxSizing: 'border-box',
          border: '1px solid #8fc9a2',
          padding: '22px 26px 46px',
        }}
      >
        {/* Top-right decorative sage leaves */}
        <div style={{ position: 'absolute', right: '14px', top: '8px', opacity: 0.25, pointerEvents: 'none' }}>
          <MintLeafPair size={96} />
        </div>

        {/* Address Block */}
        <div style={{ position: 'relative', marginBottom: '18px' }}>
          <div style={{ fontSize: '14px', fontWeight: 800, color: '#0d6838', marginBottom: '4px' }}>
            {langMode === 'english' ? 'Full Address' : 'संपूर्ण पत्ता / Address'}
          </div>
          <div style={{ fontSize: '12px', fontWeight: 700, color: '#1e293b', lineHeight: 1.35 }}>
            {addressText || '—'}
          </div>
        </div>

        {/* Land Details Section */}
        <div style={{ position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '6px' }}>
            <div style={{ fontSize: '14px', fontWeight: 800, color: '#0d6838' }}>
              {langMode === 'english' ? 'Land Details' : 'जमिनीची माहिती / Land Details'}
            </div>
            {computedTotalHa && (
              <div style={{ fontSize: '10.5px', fontWeight: 800, color: '#0d6838', fontVariantNumeric: 'tabular-nums' }}>
                {langMode === 'english' ? 'Total: ' : 'एकूण: '}
                {computedTotalHa} {langMode === 'english' ? 'Ha' : 'हे.आर'}
                {showAcreGuntha && acreGunthaText ? ` (${acreGunthaText})` : ''}
              </div>
            )}
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10.5px' }}>
            <thead>
              <tr style={{ color: '#0d6838', borderBottom: '1.5px solid #9bd1ad' }}>
                <th style={{ padding: '4px 4px', textAlign: 'left', fontWeight: 800 }}>जिल्हा</th>
                <th style={{ padding: '4px 4px', textAlign: 'left', fontWeight: 800 }}>तालुका</th>
                <th style={{ padding: '4px 4px', textAlign: 'left', fontWeight: 800 }}>गाव</th>
                <th style={{ padding: '4px 4px', textAlign: 'center', fontWeight: 800 }}>गट नं.</th>
                <th style={{ padding: '4px 4px', textAlign: 'center', fontWeight: 800 }}>खाते नं.</th>
                <th style={{ padding: '4px 4px', textAlign: 'right', fontWeight: 800 }}>क्षेत्र हे.आर</th>
              </tr>
            </thead>
            <tbody>
              {visibleLands.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '20px 6px', textAlign: 'center', color: '#475569', fontStyle: 'italic' }}>
                    PDF अपलोड करा किंवा डावीकडे जमीन तपशील जोडा
                  </td>
                </tr>
              ) : (
                visibleLands.map((row, idx) => (
                  <tr
                    key={`${row.gatNo}-${row.khataNo}-${idx}`}
                    style={{ borderBottom: '1px solid #d4ebdb', color: '#0f172a' }}
                  >
                    <td style={{ padding: '4px 4px', fontWeight: 600 }}>{row.district || '—'}</td>
                    <td style={{ padding: '4px 4px', fontWeight: 600 }}>{row.subDistrict || '—'}</td>
                    <td style={{ padding: '4px 4px', fontWeight: 600 }}>{row.village || '—'}</td>
                    <td style={{ padding: '4px 4px', textAlign: 'center', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                      {row.gatNo || '—'}
                    </td>
                    <td style={{ padding: '4px 4px', textAlign: 'center', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                      {row.khataNo || '—'}
                    </td>
                    <td style={{ padding: '4px 4px', textAlign: 'right', fontWeight: 800, fontVariantNumeric: 'tabular-nums', fontFamily: "'JetBrains Mono', monospace" }}>
                      {formatAreaShort(row.assignedArea || row.totalArea)}
                    </td>
                  </tr>
                ))
              )}
              {extraCount > 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: '3px 4px', textAlign: 'center', fontSize: '9px', fontWeight: 700, color: '#0d6838' }}>
                    + {extraCount} अधिक जमीन नोंदी
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Soft bottom notice bar with leaf accents */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: '38px',
            backgroundColor: '#cbead3',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 14px',
            borderTop: '1px solid #a2d5b2',
          }}
        >
          <div style={{ transform: 'translateY(-4px)' }}>
            <MintLeafPair size={38} opacity={0.9} />
          </div>
          <span
            style={{
              fontSize: '10.5px',
              fontWeight: 700,
              color: '#0f172a',
              textAlign: 'center',
            }}
          >
            This card is only for personal use not for Govt. identity
          </span>
          <div style={{ transform: 'translateY(-4px)' }}>
            <MintLeafPair size={38} opacity={0.9} flip />
          </div>
        </div>
      </div>
    );
  };

  /* ════════════════════════════════════════════════════════════════
     TEMPLATE 2: AGRISTACK STYLE — IVORY GOLD (Personal Info Copy, NO Govt Emblem)
     ════════════════════════════════════════════════════════════════ */
  const renderAgriStackClassicFront = () => {
    const aadhaarDisplay = formatAadhaar(farmer.aadhaar, maskAadhaar);
    const idDisplay = formatFarmerIdDisplay(farmer.farmerId, groupFarmerId);

    return (
      <div
        ref={frontCardRef}
        style={{
          width: `${CARD_W}px`,
          height: `${CARD_H}px`,
          borderRadius: '14px',
          background: 'linear-gradient(180deg, #fffefb 0%, #f8f5e8 58%, #efe9d1 100%)',
          fontFamily: "'Noto Serif Devanagari', 'Mukta', Georgia, serif",
          color: '#111827',
          position: 'relative',
          overflow: 'hidden',
          boxSizing: 'border-box',
          border: '1px solid #d6cfb3',
        }}
      >
        {/* Subtle decorative sunrise field glow behind footer */}
        <svg
          width={CARD_W}
          height={CARD_H}
          viewBox="0 0 514 324"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          aria-hidden="true"
        >
          <ellipse cx="260" cy="295" rx="220" ry="70" fill="rgba(163, 200, 95, 0.14)" />
          <circle cx="320" cy="200" r="95" fill="rgba(250, 204, 21, 0.08)" />
        </svg>

        {/* Top Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px 8px',
            position: 'relative',
          }}
        >
          <AgriStackStyleMark />
          <div style={{ textAlign: 'center', lineHeight: 1.2 }}>
            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#ea580c' }}>
              शेतकरी माहिती संकलन
            </div>
            <div style={{ fontSize: '17px', fontWeight: 800, color: '#15803d', letterSpacing: '0.01em' }}>
              {langMode === 'english' ? 'Farmer Registry Card' : 'शेतकरी ओळखपत्र'}
            </div>
          </div>
          <AgriEmblem color="#15803d" size={34} />
        </div>

        {/* Middle Row: Vertical Approval Date + Photo + Details + QR */}
        <div
          style={{
            display: 'flex',
            alignItems: 'stretch',
            gap: '10px',
            padding: '6px 18px 0 8px',
            height: '180px',
            position: 'relative',
          }}
        >
          {/* Left rotated Approval Date */}
          <div
            style={{
              width: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                transform: 'rotate(-90deg)',
                whiteSpace: 'nowrap',
                fontSize: '8.5px',
                fontWeight: 700,
                color: '#1f2937',
                letterSpacing: '0.02em',
              }}
            >
              Approval Date : {farmer.registrationDate || 'DD/MM/YYYY'}
            </div>
          </div>

          {/* Portrait Photo */}
          <div
            style={{
              width: '110px',
              height: '144px',
              borderRadius: '3px',
              border: '1.5px solid #475569',
              backgroundColor: '#e5e7eb',
              overflow: 'hidden',
              flexShrink: 0,
              alignSelf: 'center',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {photoDataUrl ? (
              <img
                src={photoDataUrl}
                alt="Farmer"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: `center ${50 + photoOffsetY}%`,
                  transform: `scale(${photoZoom})`,
                  filter: `brightness(${photoBright}%) contrast(${photoContrast}%)`,
                }}
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', color: '#475569', fontSize: '9px', fontWeight: 700, gap: '3px' }}>
                <User size={30} strokeWidth={1.6} />
                <span>फोटो</span>
              </div>
            )}
          </div>

          {/* Details Table */}
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', fontSize: '12px', lineHeight: 1.48 }}>
            {[
              { k: 'नाम', v: farmer.nameMr || farmer.nameEn || '—' },
              { k: 'Name', v: farmer.nameEn || farmer.nameMr || '—' },
              { k: 'Gender', v: genderLabel(farmer.gender, 'english') },
              { k: 'DOB', v: farmer.dob || '—' },
              { k: 'Caste', v: farmer.caste || '—' },
              { k: 'Area', v: farmer.areaType || 'Rural' },
              { k: 'Aadhaar', v: aadhaarDisplay || '—' },
            ].map((row) => (
              <div key={row.k} style={{ display: 'flex', gap: '8px', alignItems: 'baseline' }}>
                <span style={{ width: '58px', fontWeight: 700, color: '#111827', flexShrink: 0 }}>{row.k}</span>
                <span
                  style={{
                    fontWeight: 700,
                    color: '#111827',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {row.v}
                </span>
              </div>
            ))}
          </div>

          {/* Right QR positioned lower like the attached layout */}
          {showQr && (
            <div style={{ width: '96px', flexShrink: 0, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: '4px' }}>
              <div style={{ backgroundColor: '#ffffff', padding: '4px', border: '1px solid #cbd5e1' }}>
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt="Farmer QR" style={{ width: '82px', height: '82px', display: 'block', imageRendering: 'pixelated' }} />
                ) : (
                  <div style={{ width: '82px', height: '82px' }} />
                )}
              </div>
            </div>
          )}
        </div>

        {/* Centered Highlighted Green Farmer ID */}
        <div
          style={{
            marginTop: '10px',
            padding: '0 22px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <span
            style={{
              fontFamily: 'Georgia, serif',
              fontSize: '18.5px',
              fontWeight: 800,
              color: '#15803d',
              letterSpacing: '0.02em',
              whiteSpace: 'nowrap',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            Farmer ID : {idDisplay}
          </span>
          <div style={{ flex: 1, height: '2.5px', background: '#d4a017', borderRadius: '2px' }} />
        </div>

        {/* Gold Divider + Footer */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            padding: '0 18px 10px',
          }}
        >
          <div style={{ height: '2.5px', background: '#d4a017', marginBottom: '7px', borderRadius: '2px' }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11.5px', fontWeight: 700, color: '#111827' }}>
            <span>Maharashtra Farmer Registry · Personal Use Copy</span>
            <span style={{ fontSize: '9px', fontWeight: 600, color: '#64748b' }}>Not a Govt. Issued ID</span>
          </div>
        </div>
      </div>
    );
  };

  const renderAgriStackClassicBack = () => {
    const visibleLands = farmer.lands.slice(0, 4);
    const extraCount = Math.max(0, farmer.lands.length - visibleLands.length);
    const addressBlock =
      langMode === 'marathi'
        ? farmer.addressMr || farmer.addressEn
        : farmer.addressEn || farmer.addressMr;

    return (
      <div
        ref={backCardRef}
        style={{
          width: `${CARD_W}px`,
          height: `${CARD_H}px`,
          borderRadius: '14px',
          background: 'linear-gradient(180deg, #fffefb 0%, #f8f5e8 58%, #efe9d1 100%)',
          fontFamily: "'Noto Serif Devanagari', 'Mukta', Georgia, serif",
          color: '#111827',
          position: 'relative',
          overflow: 'hidden',
          boxSizing: 'border-box',
          border: '1px solid #d6cfb3',
        }}
      >
        {/* Decorative warm field wave */}
        <svg
          width={CARD_W}
          height={CARD_H}
          viewBox="0 0 514 324"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          aria-hidden="true"
        >
          <ellipse cx="260" cy="300" rx="230" ry="65" fill="rgba(163, 200, 95, 0.14)" />
        </svg>

        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px 8px',
            position: 'relative',
          }}
        >
          <AgriStackStyleMark />
          <div style={{ textAlign: 'center', lineHeight: 1.2 }}>
            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#ea580c' }}>
              शेतकरी जमीन व पत्ता तपशील
            </div>
            <div style={{ fontSize: '15px', fontWeight: 800, color: '#15803d' }}>
              Land &amp; Address Summary
            </div>
          </div>
          <AgriEmblem color="#d97706" size={34} />
        </div>

        {/* Body with vertical Download Date */}
        <div style={{ display: 'flex', gap: '8px', padding: '8px 22px 0 8px', position: 'relative' }}>
          <div
            style={{
              width: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                transform: 'rotate(-90deg)',
                whiteSpace: 'nowrap',
                fontSize: '8.5px',
                fontWeight: 700,
                color: '#1f2937',
                letterSpacing: '0.02em',
              }}
            >
              Download Date : {farmer.downloadDate || todayFormatted()}
            </div>
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            {/* Address */}
            <div style={{ marginBottom: '12px' }}>
              <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#111827' }}>Address:</div>
              <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#1f2937', lineHeight: 1.4, marginTop: '2px' }}>
                {farmer.identifierNameEn ? `S/o, ${farmer.identifierNameEn}, ` : ''}
                {addressBlock || '—'}
              </div>
            </div>

            {/* Bold Outlined Khata | Khasra | Area Table */}
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '11.5px',
                border: '1.8px solid #1f2937',
                backgroundColor: 'rgba(255,255,255,0.72)',
              }}
            >
              <thead>
                <tr style={{ borderBottom: '1.8px solid #1f2937' }}>
                  <th style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, borderRight: '1px solid #374151' }}>
                    {langMode === 'marathi' ? 'खाते क्र.' : 'Khata'}
                  </th>
                  <th style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, borderRight: '1px solid #374151' }}>
                    {langMode === 'marathi' ? 'गट / खसरा क्र.' : 'Khasra (Gat No.)'}
                  </th>
                  <th style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800 }}>
                    {langMode === 'marathi' ? 'क्षेत्र (हेक्टर)' : 'Area (Ha)'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleLands.length === 0 ? (
                  <tr>
                    <td colSpan={3} style={{ padding: '18px 8px', textAlign: 'center', color: '#475569', fontSize: '10.5px' }}>
                      PDF अपलोड करा किंवा डावीकडे जमीन नोंदी जोडा
                    </td>
                  </tr>
                ) : (
                  visibleLands.map((row, idx) => (
                    <tr key={`${row.gatNo}-${row.khataNo}-${idx}`} style={{ borderTop: '1px solid #374151' }}>
                      <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, borderRight: '1px solid #374151', fontVariantNumeric: 'tabular-nums' }}>
                        {row.khataNo || '—'}
                      </td>
                      <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, borderRight: '1px solid #374151', fontVariantNumeric: 'tabular-nums' }}>
                        {row.gatNo || '—'}
                      </td>
                      <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                        {formatAreaShort(row.assignedArea || row.totalArea)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            {/* Total Land readout */}
            {(computedTotalHa || extraCount > 0) && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '7px', fontSize: '10px', fontWeight: 800, color: '#15803d' }}>
                <span>{extraCount > 0 ? `+ ${extraCount} अधिक नोंदी` : `एकूण नोंदी: ${farmer.lands.length}`}</span>
                <span>
                  एकूण क्षेत्र: {computedTotalHa || '0'} हेक्टर
                  {showAcreGuntha && acreGunthaText ? ` (${acreGunthaText})` : ''}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Gold Divider + Bottom Contact Strip */}
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '0 18px 11px' }}>
          <div style={{ height: '2.5px', background: '#d4a017', marginBottom: '8px', borderRadius: '2px' }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', fontWeight: 800, color: '#111827' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <Phone size={13} />
              <span>{farmer.mobile || '—'}</span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <Globe size={13} />
              <span>{helplineText || 'mauliservices.in'}</span>
            </span>
            <span style={{ fontSize: '8.5px', fontWeight: 600, color: '#64748b' }}>
              Personal Use Copy Only
            </span>
          </div>
        </div>
      </div>
    );
  };

  /* ════════════════════════════════════════════════════════════════
     TEMPLATE 3: ULTRA PRO STUDIO (5 Custom Luxury Themes)
     ════════════════════════════════════════════════════════════════ */
  const renderStudioProFront = () => {
    const aadhaarDisplay = formatAadhaar(farmer.aadhaar, maskAadhaar);
    const idDisplay = formatFarmerIdDisplay(farmer.farmerId, groupFarmerId);

    const lbl = (mr: string, en: string) =>
      langMode === 'marathi' ? mr : langMode === 'english' ? en : mr;

    return (
      <div
        ref={frontCardRef}
        style={{
          width: `${CARD_W}px`,
          height: `${CARD_H}px`,
          borderRadius: '18px',
          background: `linear-gradient(155deg, ${theme.cardBg} 0%, ${theme.cardBgEnd} 100%)`,
          fontFamily: "'Mukta', 'Noto Sans Devanagari', 'Plus Jakarta Sans', sans-serif",
          color: theme.textPrimary,
          position: 'relative',
          overflow: 'hidden',
          boxSizing: 'border-box',
          border: `1.5px solid ${theme.idBannerBorder}`,
        }}
      >
        <svg
          width={CARD_W}
          height={CARD_H}
          viewBox="0 0 514 324"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          aria-hidden="true"
        >
          <circle cx="460" cy="240" r="145" fill="none" stroke={theme.watermarkColor} strokeWidth="26" />
          <circle cx="460" cy="240" r="95" fill="none" stroke={theme.watermarkColor} strokeWidth="14" strokeDasharray="10 8" />
          <circle cx="42" cy="95" r="88" fill="none" stroke={theme.watermarkColor} strokeWidth="18" />
        </svg>

        <div
          style={{
            background: theme.headerBg,
            color: theme.headerText,
            padding: '10px 16px 9px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'relative',
            borderBottom: `2.5px solid ${theme.idBannerBorder}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AgriEmblem color={theme.headerSub} size={34} />
            <div style={{ lineHeight: 1.15 }}>
              <div style={{ fontSize: '15px', fontWeight: 800, color: theme.headerText }}>
                {langMode === 'english' ? 'FARMER ID CARD' : 'शेतकरी ओळखपत्र'}
                {langMode === 'bilingual' && (
                  <span style={{ fontSize: '11px', fontWeight: 700, opacity: 0.92, marginLeft: '7px' }}>
                    | FARMER ID CARD
                  </span>
                )}
              </div>
              <div style={{ fontSize: '9.5px', fontWeight: 600, color: theme.headerSub, letterSpacing: '0.04em' }}>
                {langMode === 'english'
                  ? 'PERSONAL FARMER REGISTRY COPY'
                  : 'शेतकरी नोंदणी माहिती संकलन ओळखपत्र'}
              </div>
            </div>
          </div>
          <div style={{ textAlign: 'right', lineHeight: 1.15 }}>
            <div
              style={{
                fontSize: '9px',
                fontWeight: 800,
                padding: '2.5px 7px',
                borderRadius: '4px',
                backgroundColor: 'rgba(255,255,255,0.16)',
                border: `1px solid ${theme.headerSub}`,
                color: theme.headerSub,
              }}
            >
              PROFILE
            </div>
            <div style={{ fontSize: '8.5px', opacity: 0.85, marginTop: '2px', color: theme.headerText }}>
              {farmer.caste ? `CAT: ${farmer.caste}` : farmer.farmerType || 'OWNER'}
            </div>
          </div>
        </div>

        <div
          style={{
            margin: '10px 14px 0',
            padding: '5px 12px',
            borderRadius: '8px',
            background: theme.idBannerBg,
            border: `1.5px solid ${theme.idBannerBorder}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'relative',
          }}
        >
          <span style={{ fontSize: '9px', fontWeight: 800, color: theme.idBannerLabel, lineHeight: 1.1 }}>
            {langMode === 'english' ? 'FARMER ID' : 'फार्मर आयडी'}
            <br />
            <span style={{ fontSize: '7.5px', opacity: 0.9 }}>UNIQUE ID NO.</span>
          </span>
          <div
            style={{
              fontFamily: "'JetBrains Mono', ui-monospace, monospace",
              fontSize: '21px',
              fontWeight: 800,
              letterSpacing: '0.06em',
              color: theme.idBannerDigits,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {idDisplay}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            gap: '12px',
            padding: '10px 14px 0',
            position: 'relative',
            alignItems: 'stretch',
            height: '186px',
          }}
        >
          <div style={{ width: '98px', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '5px' }}>
            <div
              style={{
                width: '98px',
                height: '122px',
                borderRadius: '9px',
                overflow: 'hidden',
                border: `2px solid ${theme.idBannerBorder}`,
                backgroundColor: theme.isDark ? '#1f2937' : '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {photoDataUrl ? (
                <img
                  src={photoDataUrl}
                  alt="Farmer"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: `center ${50 + photoOffsetY}%`,
                    transform: `scale(${photoZoom})`,
                    filter: `brightness(${photoBright}%) contrast(${photoContrast}%)`,
                  }}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', color: theme.textMuted, fontSize: '9px', fontWeight: 700, gap: '4px', opacity: 0.65 }}>
                  <User size={28} strokeWidth={1.6} />
                  <span>फोटो</span>
                </div>
              )}
            </div>
            <div style={{ backgroundColor: theme.panelBg, border: `1px solid ${theme.panelBorder}`, borderRadius: '6px', padding: '3px 5px', textAlign: 'center', lineHeight: 1.2 }}>
              <div style={{ fontSize: '7.5px', fontWeight: 700, color: theme.fieldLabel }}>{lbl('प्रकार', 'TYPE')}</div>
              <div style={{ fontSize: '9.5px', fontWeight: 800, color: theme.textPrimary }}>{farmer.farmerType || 'Owner'}</div>
            </div>
          </div>

          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', paddingBottom: '2px' }}>
            <div style={{ borderBottom: `1px solid ${theme.panelBorder}`, paddingBottom: '4px' }}>
              <div style={{ fontSize: '8.5px', fontWeight: 700, color: theme.fieldLabel }}>
                {lbl('शेतकऱ्याचे नाव', 'FARMER NAME')}
              </div>
              {(langMode === 'marathi' || langMode === 'bilingual') && (
                <div style={{ fontSize: '16px', fontWeight: 800, lineHeight: 1.18, color: theme.textPrimary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {farmer.nameMr || farmer.nameEn || '—'}
                </div>
              )}
              {(langMode === 'english' || langMode === 'bilingual') && (
                <div style={{ fontSize: langMode === 'english' ? '15px' : '11.5px', fontWeight: 800, lineHeight: 1.18, color: langMode === 'english' ? theme.textPrimary : theme.textMuted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {farmer.nameEn || farmer.nameMr || '—'}
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr 0.72fr', gap: '5px 8px', marginTop: '4px' }}>
              <div>
                <div style={{ fontSize: '8px', fontWeight: 700, color: theme.fieldLabel }}>{lbl('जन्मतारीख / DOB', 'DOB')}</div>
                <div style={{ fontSize: '11.5px', fontWeight: 800, color: theme.textPrimary, fontVariantNumeric: 'tabular-nums' }}>{farmer.dob || '—'}</div>
              </div>
              <div>
                <div style={{ fontSize: '8px', fontWeight: 700, color: theme.fieldLabel }}>{lbl('लिंग', 'GENDER')}</div>
                <div style={{ fontSize: '11px', fontWeight: 800, color: theme.textPrimary }}>{genderLabel(farmer.gender, langMode)}</div>
              </div>
              <div>
                <div style={{ fontSize: '8px', fontWeight: 700, color: theme.fieldLabel }}>{lbl('प्रवर्ग', 'CASTE')}</div>
                <div style={{ display: 'inline-block', fontSize: '10.5px', fontWeight: 800, color: theme.accentText, backgroundColor: theme.accent, padding: '0 6px', borderRadius: '4px', lineHeight: 1.35 }}>
                  {farmer.caste || '—'}
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.15fr', gap: '6px 8px', marginTop: '5px' }}>
              <div style={{ backgroundColor: theme.panelBg, border: `1px solid ${theme.panelBorder}`, borderRadius: '6px', padding: '3px 7px' }}>
                <div style={{ fontSize: '7.5px', fontWeight: 700, color: theme.fieldLabel }}>{lbl('मोबाईल क्र.', 'MOBILE')}</div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '11.5px', fontWeight: 800, color: theme.textPrimary }}>{farmer.mobile || '—'}</div>
              </div>
              <div style={{ backgroundColor: theme.panelBg, border: `1px solid ${theme.panelBorder}`, borderRadius: '6px', padding: '3px 7px' }}>
                <div style={{ fontSize: '7.5px', fontWeight: 700, color: theme.fieldLabel }}>{lbl('आधार क्र.', 'AADHAAR')}</div>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '11px', fontWeight: 800, color: aadhaarDisplay ? theme.textPrimary : theme.textMuted }}>{aadhaarDisplay || '—'}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px', fontSize: '9px', fontWeight: 700, color: theme.textMuted }}>
              <span>{farmer.identifierNameMr || farmer.identifierNameEn ? `${lbl('पालक: ', 'S/O: ')}${farmer.identifierNameMr || farmer.identifierNameEn}` : ''}</span>
              {farmer.registrationDate && <span>{farmer.registrationDate}</span>}
            </div>
          </div>

          {showQr && (
            <div style={{ width: '76px', flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: '4px' }}>
              <div style={{ backgroundColor: '#ffffff', padding: '4px', borderRadius: '7px', border: `1.5px solid ${theme.idBannerBorder}` }}>
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt="Farmer QR" style={{ width: '64px', height: '64px', display: 'block', imageRendering: 'pixelated' }} />
                ) : (
                  <div style={{ width: '64px', height: '64px' }} />
                )}
              </div>
              <div style={{ fontSize: '7px', fontWeight: 800, color: theme.fieldLabel, marginTop: '3px' }}>SCAN VERIFY</div>
            </div>
          )}
        </div>

        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            background: theme.footerBg,
            color: theme.footerText,
            padding: '5px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '8.5px',
            fontWeight: 700,
          }}
        >
          <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            {farmer.enrollmentNo ? `ENR: ${farmer.enrollmentNo}` : 'PERSONAL USE COPY'}
          </span>
          <span>{customCenterMark || 'mauliservices.in'}</span>
        </div>
      </div>
    );
  };

  const renderStudioProBack = () => {
    const visibleLands = farmer.lands.slice(0, 5);
    const extraCount = Math.max(0, farmer.lands.length - visibleLands.length);
    const addressPrimary = langMode === 'english' ? farmer.addressEn || farmer.addressMr : farmer.addressMr || farmer.addressEn;
    const addressSecondary = langMode === 'bilingual' && farmer.addressMr && farmer.addressEn ? farmer.addressEn : '';

    return (
      <div
        ref={backCardRef}
        style={{
          width: `${CARD_W}px`,
          height: `${CARD_H}px`,
          borderRadius: '18px',
          background: `linear-gradient(155deg, ${theme.cardBg} 0%, ${theme.cardBgEnd} 100%)`,
          fontFamily: "'Mukta', 'Noto Sans Devanagari', 'Plus Jakarta Sans', sans-serif",
          color: theme.textPrimary,
          position: 'relative',
          overflow: 'hidden',
          boxSizing: 'border-box',
          border: `1.5px solid ${theme.idBannerBorder}`,
        }}
      >
        <div
          style={{
            background: theme.headerBg,
            color: theme.headerText,
            padding: '8px 15px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: `2.5px solid ${theme.idBannerBorder}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MapPin size={15} color={theme.headerSub} />
            <span style={{ fontSize: '12.5px', fontWeight: 800 }}>
              {langMode === 'english' ? 'ADDRESS & LAND DETAILS' : 'पत्ता व शेतजमिनीचा तपशील'}
            </span>
          </div>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '10.5px', fontWeight: 800, color: theme.headerSub, backgroundColor: 'rgba(0,0,0,0.22)', padding: '2px 8px', borderRadius: '4px' }}>
            ID: {farmer.farmerId || '—'}
          </div>
        </div>

        <div style={{ padding: '9px 14px 0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ backgroundColor: theme.panelBg, border: `1px solid ${theme.panelBorder}`, borderLeft: `3.5px solid ${theme.accent}`, borderRadius: '7px', padding: '6px 10px' }}>
            <div style={{ fontSize: '8.5px', fontWeight: 800, color: theme.fieldLabel }}>{langMode === 'english' ? 'ADDRESS' : 'रहिवासी पत्ता (ADDRESS)'}</div>
            <div style={{ fontSize: '11.5px', fontWeight: 700, color: theme.textPrimary }}>{addressPrimary || '—'}</div>
            {addressSecondary && <div style={{ fontSize: '9px', color: theme.textMuted }}>{addressSecondary}</div>}
          </div>

          <div style={{ borderRadius: '8px', overflow: 'hidden', border: `1px solid ${theme.tableBorder}`, backgroundColor: theme.panelBg }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9.5px' }}>
              <thead>
                <tr style={{ backgroundColor: theme.tableHeaderBg, color: theme.tableHeaderText }}>
                  <th style={{ padding: '4.5px 6px', textAlign: 'left', fontWeight: 800 }}>गाव / तालुका</th>
                  <th style={{ padding: '4.5px 6px', textAlign: 'center', fontWeight: 800, width: '64px' }}>गट क्र.</th>
                  <th style={{ padding: '4.5px 6px', textAlign: 'center', fontWeight: 800, width: '64px' }}>खाते क्र.</th>
                  <th style={{ padding: '4.5px 6px', textAlign: 'center', fontWeight: 800, width: '66px' }}>प्रकार</th>
                  <th style={{ padding: '4.5px 8px', textAlign: 'right', fontWeight: 800, width: '88px' }}>क्षेत्र (हे.)</th>
                </tr>
              </thead>
              <tbody>
                {visibleLands.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '16px 8px', textAlign: 'center', color: theme.textMuted, fontStyle: 'italic' }}>
                      PDF अपलोड करा किंवा डाव्या पॅनेलमधून शेतजमीन तपशील जोडा
                    </td>
                  </tr>
                ) : (
                  visibleLands.map((row, idx) => (
                    <tr key={`${row.gatNo}-${row.khataNo}-${idx}`} style={{ backgroundColor: idx % 2 === 1 ? theme.tableRowAlt : 'transparent', borderTop: `1px solid ${theme.tableBorder}` }}>
                      <td style={{ padding: '4px 6px', fontWeight: 700, color: theme.textPrimary }}>{row.village || '—'}{row.subDistrict ? `, ${row.subDistrict}` : ''}</td>
                      <td style={{ padding: '4px 6px', textAlign: 'center', fontWeight: 800 }}>{row.gatNo || '—'}</td>
                      <td style={{ padding: '4px 6px', textAlign: 'center', fontWeight: 800 }}>{row.khataNo || '—'}</td>
                      <td style={{ padding: '4px 6px', textAlign: 'center', fontWeight: 700, color: theme.textMuted }}>{ownerTypeLabel(row.ownerType, langMode)}</td>
                      <td style={{ padding: '4px 8px', textAlign: 'right', fontWeight: 800, fontFamily: "'JetBrains Mono', monospace" }}>{formatAreaShort(row.assignedArea || row.totalArea)}</td>
                    </tr>
                  ))
                )}
                {extraCount > 0 && (
                  <tr style={{ borderTop: `1px solid ${theme.tableBorder}` }}>
                    <td colSpan={5} style={{ padding: '3px 8px', textAlign: 'center', fontSize: '8.5px', fontWeight: 700, color: theme.textMuted }}>
                      + {extraCount} अधिक जमीन नोंदी
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div style={{ background: theme.totalBg, border: `1.5px solid ${theme.totalBorder}`, borderRadius: '8px', padding: '6px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: theme.totalText }}>
            <div>
              <div style={{ fontSize: '8.5px', fontWeight: 800 }}>एकूण शेतजमीन क्षेत्र ({farmer.lands.length || 0} गट/खाती)</div>
              {showAcreGuntha && acreGunthaText && <div style={{ fontSize: '10px', fontWeight: 800 }}>अंदाजे: {acreGunthaText}</div>}
            </div>
            <div>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '18px', fontWeight: 900 }}>{computedTotalHa || '0.000'}</span>
              <span style={{ fontSize: '10.5px', fontWeight: 800, marginLeft: '4px' }}>हेक्टर</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '2px' }}>
            {showBarcode && barcodeDataUrl ? (
              <img src={barcodeDataUrl} alt="Farmer ID Barcode" style={{ height: '28px', maxWidth: '175px', objectFit: 'contain' }} />
            ) : (
              <div />
            )}
            <div style={{ fontSize: '8px', fontWeight: 700, color: theme.textMuted }}>Personal reference copy</div>
          </div>
        </div>

        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: theme.footerBg, color: theme.footerText, padding: '5px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '8px', fontWeight: 700 }}>
          <span>This card is only for personal use not for Govt. identity</span>
          <span>{customCenterMark || 'mauliservices.in'}</span>
        </div>
      </div>
    );
  };

  /* ════════════════════════════════════════════════════════════════
     TEMPLATE 0 (FEATURED): बळीराजा बैलगाडी — महाराष्ट्र शेतकरी ओळखपत्र
     ════════════════════════════════════════════════════════════════ */
  const renderBalirajaBailgadiFront = () => {
    const aadhaarDisplay = formatAadhaar(farmer.aadhaar, maskAadhaar);
    const idDisplay = formatFarmerIdDisplay(farmer.farmerId, groupFarmerId);

    return (
      <div
        ref={frontCardRef}
        style={{
          width: `${CARD_W}px`,
          height: `${CARD_H}px`,
          borderRadius: '14px',
          backgroundColor: '#fcfaf2',
          fontFamily: "'Mukta', 'Noto Sans Devanagari', 'Plus Jakarta Sans', sans-serif",
          color: '#0f172a',
          position: 'relative',
          overflow: 'hidden',
          boxSizing: 'border-box',
          border: '2px solid #c28b22',
        }}
      >
        {/* Background: Sunlit Maharashtra Farmer Driving Bullock Cart (बैलगाडी) */}
        <img
          src={bailgadiBgImg}
          alt=""
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'right bottom',
            opacity: 0.72,
            pointerEvents: 'none',
          }}
        />
        {/* Soft left readability veil so text stays razor crisp while farmer & bailgadi shine clearly */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(92deg, rgba(254,252,244,0.96) 0%, rgba(252,250,240,0.88) 44%, rgba(246,251,244,0.38) 72%, rgba(255,251,235,0.12) 100%)',
            pointerEvents: 'none',
          }}
        />

        {/* Rich Maharashtra Forest-Green + Saffron Heritage Top Bar */}
        <div
          style={{
            position: 'relative',
            height: '50px',
            background: 'linear-gradient(100deg, #0a4d2c 0%, #0f6838 56%, #b45309 100%)',
            borderBottom: '2.5px solid #f5b942',
            padding: '0 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
            <AgriEmblem color="#fde68a" size={32} />
            <div style={{ lineHeight: 1.12 }}>
              <div style={{ fontSize: '17px', fontWeight: 900, color: '#ffffff', letterSpacing: '0.01em' }}>
                {langMode === 'english' ? 'MAHARASHTRA FARMER CARD' : 'बळीराजा शेतकरी ओळखपत्र'}
              </div>
              <div style={{ fontSize: '9px', fontWeight: 700, color: '#fef08a', letterSpacing: '0.04em' }}>
                {langMode === 'english'
                  ? 'BALIRAJA HERITAGE · PERSONAL FARMER PROFILE'
                  : 'महाराष्ट्र कृषी परिचय पत्र · शेती सन्मान कार्ड'}
              </div>
            </div>
          </div>
          <div
            style={{
              backgroundColor: 'rgba(255,255,255,0.18)',
              border: '1px solid rgba(254,240,138,0.75)',
              color: '#fef9c3',
              padding: '3px 8px',
              borderRadius: '6px',
              fontSize: '8.5px',
              fontWeight: 800,
              letterSpacing: '0.05em',
            }}
          >
            {farmer.caste ? `प्रवर्ग: ${farmer.caste}` : 'महाराष्ट्र'}
          </div>
        </div>

        {/* Main Body: Photo + Details + Crisp Scannable QR */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px',
            padding: '12px 14px 8px',
            height: '220px',
            boxSizing: 'border-box',
          }}
        >
          {/* Left Portrait Frame */}
          <div style={{ width: '92px', flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
            <div
              style={{
                width: '90px',
                height: '112px',
                borderRadius: '9px',
                backgroundColor: '#ffffff',
                padding: '3px',
                border: '2px solid #c28b22',
                boxShadow: '0 4px 12px rgba(10, 77, 44, 0.22)',
                boxSizing: 'border-box',
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: '6px',
                  overflow: 'hidden',
                  backgroundColor: '#f1f5f9',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {photoDataUrl ? (
                  <img
                    src={photoDataUrl}
                    alt="Farmer"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      objectPosition: `center ${50 + photoOffsetY}%`,
                      transform: `scale(${photoZoom})`,
                      filter: `brightness(${photoBright}%) contrast(${photoContrast}%)`,
                    }}
                  />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', color: '#475569', fontSize: '9px', fontWeight: 700, gap: '3px' }}>
                    <User size={28} strokeWidth={1.6} />
                    <span>फोटो</span>
                  </div>
                )}
              </div>
            </div>
            {/* Mini Scannable Badge below photo */}
            <div
              style={{
                backgroundColor: 'rgba(10, 77, 44, 0.92)',
                color: '#fef08a',
                borderRadius: '5px',
                padding: '2.5px 7px',
                fontSize: '8.5px',
                fontWeight: 800,
                letterSpacing: '0.02em',
                whiteSpace: 'nowrap',
              }}
            >
              {farmer.farmerType || 'शेतकरी खातेदार'}
            </div>
          </div>

          {/* Center Details Column */}
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '5px' }}>
            <div
              style={{
                backgroundColor: 'rgba(255,255,255,0.72)',
                borderLeft: '3.5px solid #c28b22',
                borderRadius: '6px',
                padding: '4px 8px',
                backdropFilter: 'blur(2px)',
              }}
            >
              <div style={{ fontSize: '8px', fontWeight: 800, color: '#0a4d2c', letterSpacing: '0.04em' }}>
                {langMode === 'english' ? 'FARMER NAME' : 'शेतकऱ्याचे नाव / NAME'}
              </div>
              {(langMode === 'marathi' || langMode === 'bilingual') && (
                <div style={{ fontSize: '15px', fontWeight: 900, color: '#0f172a', lineHeight: 1.18, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {farmer.nameMr || farmer.nameEn || '—'}
                </div>
              )}
              {(langMode === 'english' || langMode === 'bilingual') && (
                <div style={{ fontSize: langMode === 'english' ? '14px' : '11px', fontWeight: 800, color: langMode === 'english' ? '#0f172a' : '#334155', lineHeight: 1.18, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {farmer.nameEn || farmer.nameMr || '—'}
                </div>
              )}
            </div>

            <div
              style={{
                backgroundColor: 'rgba(255,255,255,0.74)',
                borderRadius: '6px',
                padding: '5px 8px',
                display: 'grid',
                gridTemplateColumns: '1.1fr 0.9fr',
                gap: '4px 8px',
                fontSize: '10.5px',
                lineHeight: 1.2,
              }}
            >
              <div>
                <span style={{ fontSize: '8px', fontWeight: 800, color: '#0a4d2c', display: 'block' }}>
                  जन्मतारीख / DOB
                </span>
                <strong style={{ color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>
                  {farmer.dob || '—'}
                </strong>
              </div>
              <div>
                <span style={{ fontSize: '8px', fontWeight: 800, color: '#0a4d2c', display: 'block' }}>
                  लिंग / Gender
                </span>
                <strong style={{ color: '#0f172a' }}>{genderLabel(farmer.gender, langMode)}</strong>
              </div>
              <div>
                <span style={{ fontSize: '8px', fontWeight: 800, color: '#0a4d2c', display: 'block' }}>
                  मोबाईल / Mobile
                </span>
                <strong style={{ color: '#0f172a', fontFamily: "'JetBrains Mono', monospace", fontSize: '10.5px' }}>
                  {farmer.mobile || '—'}
                </strong>
              </div>
              <div>
                <span style={{ fontSize: '8px', fontWeight: 800, color: '#0a4d2c', display: 'block' }}>
                  आधार / Aadhaar
                </span>
                <strong style={{ color: '#0f172a', fontFamily: "'JetBrains Mono', monospace", fontSize: '10px' }}>
                  {aadhaarDisplay || '—'}
                </strong>
              </div>
            </div>

            {(primaryVillage || computedTotalHa) && (
              <div
                style={{
                  backgroundColor: 'rgba(10, 77, 44, 0.86)',
                  color: '#fefce8',
                  borderRadius: '5px',
                  padding: '3px 8px',
                  fontSize: '9px',
                  fontWeight: 800,
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '6px',
                }}
              >
                <span>{primaryVillage ? `गाव: ${primaryVillage}` : ''}</span>
                <span>{computedTotalHa ? `एकूण: ${computedTotalHa} हे.` : ''}</span>
              </div>
            )}
          </div>

          {/* Right Crisp High-Contrast QR Code (Guaranteed Fast Scan) */}
          {showQr && (
            <div
              style={{
                width: '98px',
                flexShrink: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'flex-start',
                paddingTop: '2px',
              }}
            >
              <div
                style={{
                  backgroundColor: '#ffffff',
                  padding: '5px',
                  borderRadius: '8px',
                  border: '2px solid #0a4d2c',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.22)',
                }}
              >
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="Farmer QR"
                    style={{
                      width: '84px',
                      height: '84px',
                      display: 'block',
                      imageRendering: 'pixelated',
                    }}
                  />
                ) : (
                  <div style={{ width: '84px', height: '84px' }} />
                )}
              </div>
              <span
                style={{
                  marginTop: '3px',
                  backgroundColor: '#0a4d2c',
                  color: '#fde68a',
                  fontSize: '7.5px',
                  fontWeight: 800,
                  padding: '1.5px 6px',
                  borderRadius: '4px',
                  letterSpacing: '0.05em',
                }}
              >
                SCAN QR
              </span>
            </div>
          )}
        </div>

        {/* Highlighted Bottom Farmer ID Banner */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: '54px',
            background: 'linear-gradient(95deg, #0a4d2c 0%, #115e38 68%, #9a3412 100%)',
            borderTop: '2.5px solid #f5b942',
            padding: '0 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '15px', fontWeight: 900, color: '#fde047', letterSpacing: '0.02em' }}>
              {langMode === 'english' ? 'FARMER ID' : 'फार्मर आयडी'}
            </span>
            <span
              style={{
                fontFamily: "'JetBrains Mono', ui-monospace, monospace",
                fontSize: '21px',
                fontWeight: 900,
                color: '#ffffff',
                letterSpacing: '0.07em',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {idDisplay}
            </span>
          </div>
          <span style={{ fontSize: '8.5px', fontWeight: 700, color: '#fef9c3', opacity: 0.92 }}>
            {customCenterMark || 'mauliservices.in'}
          </span>
        </div>
      </div>
    );
  };

  const renderBalirajaBailgadiBack = () => {
    const visibleLands = farmer.lands.slice(0, 5);
    const extraCount = Math.max(0, farmer.lands.length - visibleLands.length);
    const addressText =
      langMode === 'english'
        ? farmer.addressEn || farmer.addressMr
        : farmer.addressMr || farmer.addressEn;

    return (
      <div
        ref={backCardRef}
        style={{
          width: `${CARD_W}px`,
          height: `${CARD_H}px`,
          borderRadius: '14px',
          backgroundColor: '#fcfaf2',
          fontFamily: "'Mukta', 'Noto Sans Devanagari', 'Plus Jakarta Sans', sans-serif",
          color: '#0f172a',
          position: 'relative',
          overflow: 'hidden',
          boxSizing: 'border-box',
          border: '2px solid #c28b22',
        }}
      >
        {/* Background bullock cart softly faded behind land table */}
        <img
          src={bailgadiBgImg}
          alt=""
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'right bottom',
            opacity: 0.34,
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(115deg, rgba(254,252,245,0.92) 0%, rgba(249,252,247,0.82) 60%, rgba(255,251,235,0.58) 100%)',
            pointerEvents: 'none',
          }}
        />

        {/* Header */}
        <div
          style={{
            position: 'relative',
            height: '40px',
            background: 'linear-gradient(100deg, #0a4d2c 0%, #0f6838 62%, #b45309 100%)',
            borderBottom: '2px solid #f5b942',
            padding: '0 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px', color: '#ffffff', fontSize: '13px', fontWeight: 900 }}>
            <MapPin size={14} color="#fde047" />
            <span>{langMode === 'english' ? 'ADDRESS & LAND DETAILS' : 'संपूर्ण पत्ता व शेतजमिनीचा तपशील'}</span>
          </div>
          <span
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '10.5px',
              fontWeight: 800,
              color: '#fef08a',
              backgroundColor: 'rgba(0,0,0,0.22)',
              padding: '2px 8px',
              borderRadius: '4px',
            }}
          >
            ID: {farmer.farmerId || '—'}
          </span>
        </div>

        {/* Content */}
        <div style={{ position: 'relative', padding: '10px 14px 40px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div
            style={{
              backgroundColor: 'rgba(255,255,255,0.84)',
              borderLeft: '3.5px solid #b45309',
              border: '1px solid #e2d9be',
              borderLeftWidth: '3.5px',
              borderLeftColor: '#b45309',
              borderRadius: '7px',
              padding: '5px 10px',
            }}
          >
            <div style={{ fontSize: '8.5px', fontWeight: 800, color: '#0a4d2c' }}>
              {langMode === 'english' ? 'PERMANENT ADDRESS' : 'संपूर्ण पत्ता / ADDRESS'}
            </div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: '#0f172a', lineHeight: 1.3 }}>
              {addressText || '—'}
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'rgba(255,255,255,0.86)',
              borderRadius: '8px',
              overflow: 'hidden',
              border: '1.2px solid #86b999',
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9.8px' }}>
              <thead>
                <tr style={{ backgroundColor: '#0a4d2c', color: '#fef08a' }}>
                  <th style={{ padding: '4px 6px', textAlign: 'left', fontWeight: 800 }}>जिल्हा</th>
                  <th style={{ padding: '4px 6px', textAlign: 'left', fontWeight: 800 }}>तालुका</th>
                  <th style={{ padding: '4px 6px', textAlign: 'left', fontWeight: 800 }}>गाव</th>
                  <th style={{ padding: '4px 5px', textAlign: 'center', fontWeight: 800 }}>गट क्र.</th>
                  <th style={{ padding: '4px 5px', textAlign: 'center', fontWeight: 800 }}>खाते क्र.</th>
                  <th style={{ padding: '4px 6px', textAlign: 'right', fontWeight: 800 }}>क्षेत्र (हे.)</th>
                </tr>
              </thead>
              <tbody>
                {visibleLands.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '16px 8px', textAlign: 'center', color: '#475569', fontStyle: 'italic' }}>
                      PDF अपलोड करा किंवा डावीकडे शेतजमीन तपशील जोडा
                    </td>
                  </tr>
                ) : (
                  visibleLands.map((row, idx) => (
                    <tr
                      key={`${row.gatNo}-${row.khataNo}-${idx}`}
                      style={{
                        borderTop: '1px solid #cce3d4',
                        backgroundColor: idx % 2 === 1 ? 'rgba(236,248,240,0.72)' : 'transparent',
                      }}
                    >
                      <td style={{ padding: '3.5px 6px', fontWeight: 700 }}>{row.district || '—'}</td>
                      <td style={{ padding: '3.5px 6px', fontWeight: 700 }}>{row.subDistrict || '—'}</td>
                      <td style={{ padding: '3.5px 6px', fontWeight: 700 }}>{row.village || '—'}</td>
                      <td style={{ padding: '3.5px 5px', textAlign: 'center', fontWeight: 800 }}>{row.gatNo || '—'}</td>
                      <td style={{ padding: '3.5px 5px', textAlign: 'center', fontWeight: 800 }}>{row.khataNo || '—'}</td>
                      <td style={{ padding: '3.5px 6px', textAlign: 'right', fontWeight: 800, fontFamily: "'JetBrains Mono', monospace" }}>
                        {formatAreaShort(row.assignedArea || row.totalArea)}
                      </td>
                    </tr>
                  ))
                )}
                {extraCount > 0 && (
                  <tr style={{ borderTop: '1px solid #cce3d4' }}>
                    <td colSpan={6} style={{ padding: '2.5px 6px', textAlign: 'center', fontSize: '8.5px', fontWeight: 700, color: '#0a4d2c' }}>
                      + {extraCount} अधिक जमीन नोंदी
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Highlighted Total Land Area */}
          <div
            style={{
              background: 'linear-gradient(95deg, #fef3c7 0%, #fde68a 100%)',
              border: '1.5px solid #c28b22',
              borderRadius: '8px',
              padding: '5px 12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              color: '#78350f',
            }}
          >
            <div>
              <div style={{ fontSize: '8.5px', fontWeight: 800 }}>
                एकूण शेतजमीन क्षेत्र ({farmer.lands.length || 0} गट/खाती)
              </div>
              {showAcreGuntha && acreGunthaText && (
                <div style={{ fontSize: '10px', fontWeight: 800 }}>अंदाजे: {acreGunthaText}</div>
              )}
            </div>
            <div>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '19px', fontWeight: 900 }}>
                {computedTotalHa || '0.000'}
              </span>
              <span style={{ fontSize: '10.5px', fontWeight: 800, marginLeft: '4px' }}>हेक्टर</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: '30px',
            background: '#0a4d2c',
            borderTop: '2px solid #f5b942',
            padding: '0 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '8.5px',
            fontWeight: 700,
            color: '#fef9c3',
          }}
        >
          <span>This card is only for personal use not for Govt. identity</span>
          <span>{customCenterMark || 'mauliservices.in'}</span>
        </div>
      </div>
    );
  };

  const renderFrontCard = () => {
    if (templateId === 'baliraja-bailgadi') return renderBalirajaBailgadiFront();
    if (templateId === 'agri-record') return renderAgriRecordFront();
    if (templateId === 'agristack-classic') return renderAgriStackClassicFront();
    return renderStudioProFront();
  };

  const renderBackCard = () => {
    if (templateId === 'baliraja-bailgadi') return renderBalirajaBailgadiBack();
    if (templateId === 'agri-record') return renderAgriRecordBack();
    if (templateId === 'agristack-classic') return renderAgriStackClassicBack();
    return renderStudioProBack();
  };

  return (
    <div
      className="space-y-4"
      onContextMenu={(e) => {
        if (antiScreenshotEnabled && isPaymentLocked) {
          e.preventDefault();
        }
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,image/jpeg,image/png,image/webp"
        onChange={(e) => handleFileUpload(e.target.files?.[0])}
        className="hidden"
      />
      <input
        ref={photoInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => handleManualPhotoUpload(e.target.files?.[0])}
        className="hidden"
      />

      {/* ─── TOP ULTRA PRO STUDIO BAR ─── */}
      <div className="rounded-2xl bg-slate-950 text-white border border-slate-800 px-4 py-3.5 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-amber-500 flex items-center justify-center shrink-0 shadow-md">
              <Sprout className="w-5 h-5 text-slate-950" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
                  फार्मर ID कार्ड स्टुडिओ
                </h3>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase tracking-wider">
                  4 Designs · CR80 PVC
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                AgriStack PDF अपलोड करा → आपोआप फोटो, Farmer ID, आधार, मोबाईल व गट/खाते क्षेत्र कार्डवर भरा!
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isParsing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer transition-colors disabled:opacity-60"
            >
              {isParsing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileUp className="w-3.5 h-3.5" />}
              <span>{isParsing ? 'वाचत आहे...' : 'PDF / फोटो अपलोड'}</span>
            </button>
            <button
              type="button"
              onClick={loadGenericPreview}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-amber-200 font-bold text-xs cursor-pointer transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>कोरा नमुना भरा</span>
            </button>
            {hasAnyData && (
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/5 hover:bg-rose-500/20 border border-white/10 text-slate-300 hover:text-rose-200 font-bold text-xs cursor-pointer transition-colors"
                title="सर्व साफ करा"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {(isParsing || parseError || parseSuccess) && (
          <div className="mt-3 pt-2.5 border-t border-slate-800/90 text-xs">
            {isParsing && (
              <div className="flex items-center gap-2 text-emerald-300 font-semibold">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>{parseStage || 'PDF मधून माहिती काढत आहोत...'}</span>
              </div>
            )}
            {!isParsing && parseError && (
              <div className="flex items-start gap-2 text-rose-300 font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{parseError}</span>
              </div>
            )}
            {!isParsing && parseSuccess && !parseError && (
              <div className="flex flex-wrap items-center gap-2 text-emerald-300 font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{parseSuccess}</span>
                {isGenericPreview && (
                  <span className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-200 text-[10px] font-bold">
                    BLANK TEMPLATE
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ─── MAIN SPLIT STUDIO WORKSPACE ─── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT CONTROL PANEL */}
        <div className="xl:col-span-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFileUpload(e.dataTransfer.files?.[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            className="m-3 p-3.5 rounded-xl border-2 border-dashed border-emerald-400/70 dark:border-emerald-500/40 bg-emerald-50/60 dark:bg-emerald-950/25 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer transition-colors text-center"
          >
            <div className="flex items-center justify-center gap-2 text-emerald-800 dark:text-emerald-300 font-extrabold text-xs">
              <FileText className="w-4 h-4" />
              <span>{uploadedFileName || 'Farmer Registration PDF येथे ड्रॉप करा'}</span>
            </div>
            <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 mt-0.5">
              AgriStack PDF, JPG किंवा PNG — स्कॅन केलेल्या PDF मधूनही आपोआप वाचन
            </p>
          </div>

          <div className="grid grid-cols-3 border-y border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
            {(
              [
                { id: 'details', label: '01 माहिती' },
                { id: 'land', label: `02 जमीन (${farmer.lands.length})` },
                { id: 'style', label: '03 डिझाईन' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-2.5 text-xs font-extrabold transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 border-b-2 border-emerald-600'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-3.5 space-y-3 max-h-[610px] overflow-y-auto">
            {activeTab === 'details' && (
              <>
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
                  <label className="block text-[11px] font-extrabold text-amber-900 dark:text-amber-300 mb-1">
                    Farmer ID नंबर (कार्डवर हायलाईट) *
                  </label>
                  <input
                    type="text"
                    value={farmer.farmerId}
                    onChange={(e) => updateField('farmerId', e.target.value)}
                    placeholder="उदा. 0000 000 0000"
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-amber-300 dark:border-amber-700 text-sm font-mono font-extrabold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      शेतकऱ्याचे नाव (मराठी)
                    </label>
                    <input
                      type="text"
                      value={farmer.nameMr}
                      onChange={(e) => updateField('nameMr', e.target.value)}
                      placeholder="शेतकऱ्याचे पूर्ण नाव"
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Farmer Name (English)
                    </label>
                    <input
                      type="text"
                      value={farmer.nameEn}
                      onChange={(e) => updateField('nameEn', e.target.value)}
                      placeholder="FARMER FULL NAME"
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">लिंग</label>
                    <select
                      value={farmer.gender}
                      onChange={(e) => updateField('gender', e.target.value)}
                      className="w-full px-2 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
                    >
                      <option value="">निवडा</option>
                      <option value="Male">Male / पुरुष</option>
                      <option value="Female">Female / स्त्री</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">जन्मतारीख</label>
                    <input
                      type="text"
                      value={farmer.dob}
                      onChange={(e) => updateField('dob', e.target.value)}
                      placeholder="DD/MM/YYYY"
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">प्रवर्ग</label>
                    <input
                      type="text"
                      value={farmer.caste}
                      onChange={(e) => updateField('caste', e.target.value)}
                      placeholder="GEN / OBC / SC / ST"
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">मोबाईल नंबर</label>
                    <input
                      type="text"
                      value={farmer.mobile}
                      onChange={(e) => updateField('mobile', e.target.value)}
                      placeholder="10 अंकी मोबाईल क्र."
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-mono font-semibold text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">आधार नंबर</label>
                      <button
                        type="button"
                        onClick={() => setMaskAadhaar((v) => !v)}
                        className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 cursor-pointer"
                      >
                        {maskAadhaar ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        <span>{maskAadhaar ? 'पूर्ण पहा' : 'मास्क करा'}</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      maxLength={14}
                      value={farmer.aadhaar}
                      onChange={(e) => updateField('aadhaar', e.target.value.replace(/[^\d\s]/g, ''))}
                      placeholder="12 अंकी आधार क्र."
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-mono font-semibold text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">परिसर (Rural/Urban)</label>
                    <select
                      value={farmer.areaType}
                      onChange={(e) => updateField('areaType', e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
                    >
                      <option value="Rural">Rural / ग्रामीण</option>
                      <option value="Urban">Urban / शहरी</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">Approval / नोंदणी तारीख</label>
                    <input
                      type="text"
                      value={farmer.registrationDate}
                      onChange={(e) => updateField('registrationDate', e.target.value)}
                      placeholder="DD/MM/YYYY"
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">वडील / पालक (मराठी)</label>
                    <input
                      type="text"
                      value={farmer.identifierNameMr}
                      onChange={(e) => updateField('identifierNameMr', e.target.value)}
                      placeholder="पालकांचे नाव"
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">Download Date (Back)</label>
                    <input
                      type="text"
                      value={farmer.downloadDate}
                      onChange={(e) => updateField('downloadDate', e.target.value)}
                      placeholder={todayFormatted()}
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">Enrollment Number</label>
                  <input
                    type="text"
                    value={farmer.enrollmentNo}
                    onChange={(e) => updateField('enrollmentNo', e.target.value)}
                    placeholder="नोंदणी क्रमांक"
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">पत्ता (मराठी — Back Side)</label>
                  <textarea
                    rows={2}
                    value={farmer.addressMr}
                    onChange={(e) => updateField('addressMr', e.target.value)}
                    placeholder="मु. ... पोस्ट. ... ता. ... जि. ..."
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">Address (English — Back Side)</label>
                  <textarea
                    rows={2}
                    value={farmer.addressEn}
                    onChange={(e) => updateField('addressEn', e.target.value)}
                    placeholder="AT. ... POST. ... TAL. ... DIST. ..."
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </>
            )}

            {activeTab === 'land' && (
              <>
                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="text-[11px] font-extrabold text-emerald-900 dark:text-emerald-300">एकूण क्षेत्र (हेक्टर)</label>
                    {acreGunthaText && (
                      <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">≈ {acreGunthaText}</span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={farmer.totalAreaHectare}
                    onChange={(e) => updateField('totalAreaHectare', e.target.value)}
                    placeholder={computedTotalHa ? `ऑटो: ${computedTotalHa}` : 'उदा. 0.50'}
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-emerald-300 dark:border-emerald-700 text-sm font-mono font-extrabold text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-2.5">
                  {farmer.lands.map((row, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold text-slate-800 dark:text-slate-200">जमीन नोंद #{idx + 1}</span>
                        <button type="button" onClick={() => removeLandRow(idx)} className="p-1 rounded-md text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer" title="नोंद काढा">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <input type="text" value={row.district} onChange={(e) => updateLandRow(idx, { district: e.target.value })} placeholder="जिल्हा" className="px-2 py-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white" />
                        <input type="text" value={row.subDistrict} onChange={(e) => updateLandRow(idx, { subDistrict: e.target.value })} placeholder="तालुका" className="px-2 py-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white" />
                        <input type="text" value={row.village} onChange={(e) => updateLandRow(idx, { village: e.target.value })} placeholder="गाव" className="px-2 py-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white" />
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <div>
                          <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">गट क्र.</label>
                          <input type="text" value={row.gatNo} onChange={(e) => updateLandRow(idx, { gatNo: e.target.value })} placeholder="00" className="w-full px-2 py-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white" />
                        </div>
                        <div>
                          <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">खाते क्र.</label>
                          <input type="text" value={row.khataNo} onChange={(e) => updateLandRow(idx, { khataNo: e.target.value })} placeholder="00" className="w-full px-2 py-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white" />
                        </div>
                        <div>
                          <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">क्षेत्र (हे.)</label>
                          <input type="text" value={row.assignedArea} onChange={(e) => updateLandRow(idx, { assignedArea: e.target.value, totalArea: e.target.value })} placeholder="0.50" className="w-full px-2 py-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-slate-900 dark:text-white" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={addLandRow}
                  className="w-full py-2.5 rounded-xl border border-dashed border-emerald-400 text-emerald-700 dark:text-emerald-300 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>नवीन गट / खाते नोंद जोडा</span>
                </button>
              </>
            )}

            {activeTab === 'style' && (
              <>
                {/* Card Template Picker */}
                <div className="space-y-2">
                  <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-200">
                    कार्ड डिझाईन टेम्पलेट निवडा
                  </label>
                  <div className="space-y-1.5">
                    {(
                      [
                        { id: 'baliraja-bailgadi', name: 'बळीराजा बैलगाडी · महाराष्ट्र विशेष', desc: 'बॅकग्राउंडमध्ये बैलगाडी चालवणारा शेतकरी, भगवा-हिरवा लूक व हाय-स्पीड QR', swatch: '#b45309' },
                        { id: 'agri-record', name: 'Agri Record · शेती परिचय पत्र', desc: 'हिरवे हेडर, मिंट कार्ड व तळाशी पिवळा फार्मर आयडी', swatch: '#0d6838' },
                        { id: 'agristack-classic', name: 'Ivory Gold · AgriStack स्टाईल', desc: 'क्रीम-गोल्ड बॅकग्राउंड, उभी Approval Date व Khata/Khasra तक्ता', swatch: '#d4a017' },
                        { id: 'studio-pro', name: 'Ultra Pro Studio (5 थीम्स)', desc: 'लक्झरी ग्रेडियंट कार्ड, बारकोड व ५ रंग थीम्स', swatch: '#0f172a' },
                      ] as const
                    ).map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setTemplateId(tpl.id)}
                        className={`w-full text-left px-3 py-2.5 rounded-xl border cursor-pointer transition-colors ${
                          templateId === tpl.id
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-950 dark:text-emerald-100'
                            : 'bg-slate-50 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-xs font-extrabold">
                            <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: tpl.swatch }} />
                            <span>{tpl.name}</span>
                          </span>
                          {templateId === tpl.id && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                        </div>
                        <p className="text-[10.5px] opacity-75 mt-0.5 pl-5">{tpl.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Theme swatches only for Studio Pro */}
                {templateId === 'studio-pro' && (
                  <div>
                    <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-200 mb-1.5">
                      Studio Pro रंग थीम
                    </label>
                    <div className="grid grid-cols-1 gap-1.5">
                      {CARD_THEMES.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setThemeId(t.id)}
                          className={`flex items-center justify-between px-3 py-2 rounded-xl border text-left text-xs font-bold cursor-pointer ${
                            themeId === t.id
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200'
                              : 'bg-slate-50 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span className="w-4 h-4 rounded-full" style={{ background: t.swatch }} />
                            <span>{t.label}</span>
                          </span>
                          {themeId === t.id && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Farmer Photo Controls */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">शेतकरी फोटो सेटिंग्ज</span>
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>फोटो बदला</span>
                    </button>
                  </div>

                  {photoDataUrl && (
                    <div className="space-y-2">
                      <label className="block text-[10.5px] font-bold text-slate-600 dark:text-slate-400">
                        Zoom: {Math.round(photoZoom * 100)}%
                        <input type="range" min={0.9} max={2.2} step={0.05} value={photoZoom} onChange={(e) => setPhotoZoom(parseFloat(e.target.value))} className="w-full accent-emerald-600 mt-0.5" />
                      </label>
                      <label className="block text-[10.5px] font-bold text-slate-600 dark:text-slate-400">
                        उभी स्थिती (Top / Bottom)
                        <input type="range" min={-30} max={30} step={1} value={photoOffsetY} onChange={(e) => setPhotoOffsetY(parseInt(e.target.value, 10))} className="w-full accent-emerald-600 mt-0.5" />
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="block text-[10.5px] font-bold text-slate-600 dark:text-slate-400">
                          प्रकाश ({photoBright}%)
                          <input type="range" min={75} max={135} step={1} value={photoBright} onChange={(e) => setPhotoBright(parseInt(e.target.value, 10))} className="w-full accent-amber-500 mt-0.5" />
                        </label>
                        <label className="block text-[10.5px] font-bold text-slate-600 dark:text-slate-400">
                          कॉन्ट्रास्ट ({photoContrast}%)
                          <input type="range" min={80} max={140} step={1} value={photoContrast} onChange={(e) => setPhotoContrast(parseInt(e.target.value, 10))} className="w-full accent-amber-500 mt-0.5" />
                        </label>
                      </div>
                    </div>
                  )}

                  {sourceCanvasRefData.canvas && (
                    <div className="pt-1 border-t border-slate-200 dark:border-slate-800">
                      <button type="button" onClick={() => setCropNudgeOpen((v) => !v)} className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 cursor-pointer">
                        <Crop className="w-3.5 h-3.5" />
                        <span>{cropNudgeOpen ? 'PDF क्रॉप बॉक्स लपवा' : 'PDF मधून फोटो पुन्हा क्रॉप करा'}</span>
                      </button>
                      {cropNudgeOpen && (
                        <div className="mt-2 space-y-1.5 text-[10.5px]">
                          {(['x', 'y', 'w', 'h'] as const).map((k) => (
                            <label key={k} className="block font-bold text-slate-600 dark:text-slate-400">
                              {k.toUpperCase()}: {Math.round(cropBoxDraft[k] * 1000)}
                              <input
                                type="range"
                                min={k === 'w' || k === 'h' ? 30 : 0}
                                max={k === 'w' || k === 'h' ? 300 : 950}
                                value={Math.round(cropBoxDraft[k] * 1000)}
                                onChange={(e) => setCropBoxDraft((prev) => ({ ...prev, [k]: parseInt(e.target.value, 10) / 1000 }))}
                                className="w-full accent-indigo-600"
                              />
                            </label>
                          ))}
                          <button type="button" onClick={applyCropNudge} className="w-full py-1.5 rounded-lg bg-indigo-600 text-white font-bold text-[11px] cursor-pointer">
                            नवीन क्रॉप लागू करा
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Language & Display Toggles */}
                <div className="space-y-2">
                  <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-200">कार्डवरील भाषा</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'bilingual', label: 'दोन्ही' },
                        { id: 'marathi', label: 'मराठी' },
                        { id: 'english', label: 'English' },
                      ] as const
                    ).map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setLangMode(l.id)}
                        className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer border ${
                          langMode === l.id
                            ? 'bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 border-slate-900 dark:border-emerald-400'
                            : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Scannable QR Code Settings & Live Data Preview */}
                <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-2">
                  <div className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200">
                    QR कोड सेटिंग्ज (फोन कॅमेऱ्याने स्कॅन होईल)
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'summary', label: 'पूर्ण माहिती' },
                        { id: 'id-only', label: 'फक्त ID' },
                        { id: 'call', label: 'थेट कॉल' },
                      ] as const
                    ).map((qm) => (
                      <button
                        key={qm.id}
                        type="button"
                        onClick={() => setQrMode(qm.id)}
                        className={`py-1.5 rounded-lg text-[10.5px] font-bold cursor-pointer border ${
                          qrMode === qm.id
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {qm.label}
                      </button>
                    ))}
                  </div>
                  {qrPayloadText && (
                    <pre className="text-[9.5px] leading-snug font-mono bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border border-emerald-200/80 dark:border-emerald-900 rounded-lg p-2 whitespace-pre-wrap break-all max-h-24 overflow-y-auto">
                      {qrPayloadText}
                    </pre>
                  )}
                </div>

                <div className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {[
                    { checked: groupFarmerId, set: setGroupFarmerId, label: 'Farmer ID गटामध्ये दाखवा' },
                    { checked: showQr, set: setShowQr, label: 'Front वर QR कोड दाखवा' },
                    { checked: showBarcode, set: setShowBarcode, label: 'Studio Pro Back वर Barcode दाखवा' },
                    { checked: showAcreGuntha, set: setShowAcreGuntha, label: 'हेक्टर सोबत एकर/गुंठे दाखवा' },
                  ].map((opt) => (
                    <label key={opt.label} className="flex items-center gap-2 cursor-pointer py-0.5">
                      <input type="checkbox" checked={opt.checked} onChange={(e) => opt.set(e.target.checked)} className="accent-emerald-600 rounded" />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-300 mb-1">वेबसाईट मार्क</label>
                    <input type="text" value={helplineText} onChange={(e) => setHelplineText(e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white" />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-300 mb-1">Studio तळाशी नाव</label>
                    <input type="text" value={customCenterMark} onChange={(e) => setCustomCenterMark(e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white" />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* RIGHT LIVE CANVAS & EXPORT DESK */}
        <div className="xl:col-span-8 space-y-3">
          {/* Quick Template Switcher + View Controls */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow-sm">
            {/* Template Switcher Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'baliraja-bailgadi', label: 'बळीराजा बैलगाडी', dot: '#b45309' },
                  { id: 'agri-record', label: 'Agri Record', dot: '#0d6838' },
                  { id: 'agristack-classic', label: 'Ivory Gold', dot: '#d4a017' },
                  { id: 'studio-pro', label: 'Studio Pro', dot: '#0f172a' },
                ] as const
              ).map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setTemplateId(tpl.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-colors border ${
                    templateId === tpl.id
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-transparent hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full border border-white/60" style={{ backgroundColor: tpl.dot }} />
                  <span>{tpl.label}</span>
                </button>
              ))}
            </div>

            {/* Side & Zoom Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5">
                {(
                  [
                    { id: 'both', label: 'दोन्ही' },
                    { id: 'front', label: 'Front' },
                    { id: 'back', label: 'Back' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPreviewMode(m.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold cursor-pointer ${
                      previewMode === m.id
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg px-2 py-1">
                <button type="button" onClick={() => setPreviewScale((s) => Math.max(0.55, Number((s - 0.1).toFixed(2))))} className="p-0.5 text-slate-700 dark:text-slate-200 cursor-pointer" aria-label="Zoom out">
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200 min-w-[38px] text-center">
                  {Math.round(previewScale * 100)}%
                </span>
                <button type="button" onClick={() => setPreviewScale((s) => Math.min(1.25, Number((s + 0.1).toFixed(2))))} className="p-0.5 text-slate-700 dark:text-slate-200 cursor-pointer" aria-label="Zoom in">
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Certificate-Forms-Style Watermark Status & Quick Print/PDF Strip */}
            <div className="w-full pt-2 mt-1 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {isPaymentLocked ? (
                  <button
                    type="button"
                    onClick={() => onRequirePayment?.('pdf')}
                    className="inline-flex items-center gap-1.5 text-[11.5px] font-extrabold text-rose-700 dark:text-rose-400 hover:underline cursor-pointer"
                    title="वॉटरमार्क काढण्यासाठी क्लिक करा"
                  >
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    <span className="tabular-nums">वॉटरमार्क काढा ₹{fee}</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] font-extrabold text-emerald-700 dark:text-emerald-400">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      वॉटरमार्कमुक्त
                      {allToolsUnlocked
                        ? ' · सबस्क्रिप्शन'
                        : fee > 0
                        ? ' · पेमेंट पूर्ण'
                        : ''}
                    </span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={exportPrintA4Pdf}
                  disabled={Boolean(isExporting)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-[11.5px] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {isPaymentLocked ? (
                    <Lock className="w-3.5 h-3.5 text-amber-300" />
                  ) : isExporting === 'pdf' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>PDF डाउनलोड</span>
                </button>
                <button
                  type="button"
                  onClick={printCardSheet}
                  disabled={Boolean(isExporting)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-[11.5px] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {isPaymentLocked ? (
                    <Lock className="w-3.5 h-3.5 text-slate-900" />
                  ) : isExporting === 'print' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Printer className="w-3.5 h-3.5" />
                  )}
                  <span>प्रिंट करा</span>
                </button>
              </div>
            </div>
          </div>

          {/* Dot-Grid Studio Preview Canvas */}
          <div
            className={`rounded-2xl border border-slate-200 dark:border-slate-800 studio-dot-grid p-4 sm:p-6 overflow-x-auto shadow-inner ${
              isPaymentLocked && antiScreenshotEnabled ? 'select-none' : ''
            }`}
          >
            <div className="flex flex-col items-center gap-6 min-w-fit mx-auto">
              {(previewMode === 'both' || previewMode === 'front') && (
                <div className="flex flex-col items-center gap-2">
                  <div className="flex items-center gap-2 text-[11px] font-extrabold tracking-wider uppercase text-slate-600 dark:text-slate-300">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Front Side · पुढील बाजू (85.6mm × 54mm)</span>
                  </div>
                  <div
                    onContextMenu={(e) => {
                      if (isPaymentLocked && antiScreenshotEnabled) e.preventDefault();
                    }}
                    style={{ width: `${Math.round(CARD_W * previewScale)}px`, height: `${Math.round(CARD_H * previewScale)}px` }}
                    className="relative"
                  >
                    <div
                      style={{
                        transform: `scale(${previewScale})`,
                        transformOrigin: 'top left',
                        borderRadius: templateId === 'studio-pro' ? '18px' : templateId === 'agristack-classic' || templateId === 'baliraja-bailgadi' ? '14px' : '10px',
                        boxShadow: '0 22px 48px -18px rgba(15, 23, 42, 0.38)',
                        position: 'relative',
                        overflow: 'hidden',
                      }}
                    >
                      {renderFrontCard()}
                      {showWatermark && (
                        <CardPaymentWatermark fee={fee} settings={watermarkSettings} />
                      )}
                    </div>
                  </div>
                </div>
              )}

              {(previewMode === 'both' || previewMode === 'back') && (
                <div className="flex flex-col items-center gap-2">
                  <div className="flex items-center gap-2 text-[11px] font-extrabold tracking-wider uppercase text-slate-600 dark:text-slate-300">
                    <Layers className="w-3.5 h-3.5 text-amber-600" />
                    <span>Back Side · मागील बाजू (पत्ता व शेतजमीन तपशील)</span>
                  </div>
                  <div
                    onContextMenu={(e) => {
                      if (isPaymentLocked && antiScreenshotEnabled) e.preventDefault();
                    }}
                    style={{ width: `${Math.round(CARD_W * previewScale)}px`, height: `${Math.round(CARD_H * previewScale)}px` }}
                    className="relative"
                  >
                    <div
                      style={{
                        transform: `scale(${previewScale})`,
                        transformOrigin: 'top left',
                        borderRadius: templateId === 'studio-pro' ? '18px' : templateId === 'agristack-classic' || templateId === 'baliraja-bailgadi' ? '14px' : '10px',
                        boxShadow: '0 22px 48px -18px rgba(15, 23, 42, 0.38)',
                        position: 'relative',
                        overflow: 'hidden',
                      }}
                    >
                      {renderBackCard()}
                      {showWatermark && (
                        <CardPaymentWatermark fee={fee} settings={watermarkSettings} />
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* High-DPI Print & Export Deck (Watermark-locked until payment completes) */}
          {isPaymentLocked ? (
            <div className="rounded-2xl bg-gradient-to-r from-slate-950 via-amber-950/90 to-slate-950 text-white border border-amber-500/50 p-4 flex flex-wrap items-center justify-between gap-3 shadow-lg">
              <div className="space-y-0.5">
                <div className="text-xs sm:text-sm font-extrabold text-amber-300 flex items-center gap-1.5">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>वॉटरमार्कमुक्त प्रिंट व डाउनलोड लॉक आहे (₹{fee})</span>
                </div>
                <p className="text-[11px] text-slate-200">
                  तुमचे कार्ड येथे तपासून घ्या. पेमेंट होताच वॉटरमार्क लगेच निघून तुमची प्रिंट / PDF / HD PNG आपोआप सुरू होईल!
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onRequirePayment?.('print')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs cursor-pointer transition-colors shadow-md"
                >
                  <Lock className="w-4 h-4" />
                  <span>₹{fee} पे करून अनलॉक करा</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRequirePayment?.('print')}
                  className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 font-bold text-xs cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-300" />
                  <span>प्रिंट</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRequirePayment?.('pdf')}
                  className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 font-bold text-xs cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 text-amber-300" />
                  <span>A4 PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRequirePayment?.('dual')}
                  className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 font-bold text-xs cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 text-amber-300" />
                  <span>PNG</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-950 text-white border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3 shadow-lg">
              <div>
                <div className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                  <Printer className="w-4 h-4" />
                  <span>HD PVC Print Export (600 DPI क्रिस्प क्वालिटी)</span>
                  {fee > 0 && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                      {allToolsUnlocked ? 'सबस्क्रिप्शन अनलॉक' : 'वॉटरमार्कमुक्त'}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  A4 प्रिंट किंवा PDF मध्ये अचूक 85.6mm × 54mm कटिंग गाईडसह दोनही बाजू — PVC ट्रे किंवा लॅमिनेशनसाठी रेडी!
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={printCardSheet}
                  disabled={Boolean(isExporting)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs cursor-pointer transition-colors disabled:opacity-60"
                >
                  {isExporting === 'print' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4" />}
                  <span>थेट प्रिंट करा</span>
                </button>
                <button
                  type="button"
                  onClick={exportPrintA4Pdf}
                  disabled={Boolean(isExporting)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs cursor-pointer transition-colors disabled:opacity-60"
                >
                  {isExporting === 'pdf' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  <span>A4 Print PDF</span>
                </button>
                <button
                  type="button"
                  onClick={exportDualPng}
                  disabled={Boolean(isExporting)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer transition-colors disabled:opacity-60"
                >
                  {isExporting === 'dual' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  <span>Front+Back PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportSinglePng('front')}
                  disabled={Boolean(isExporting)}
                  className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs cursor-pointer transition-colors disabled:opacity-60"
                >
                  {isExporting === 'front' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  <span>Front</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportSinglePng('back')}
                  disabled={Boolean(isExporting)}
                  className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs cursor-pointer transition-colors disabled:opacity-60"
                >
                  {isExporting === 'back' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  <span>Back</span>
                </button>
              </div>
            </div>
          )}

          {/* Dedicated A4 CR80 Direct Print Portal (Hidden on Screen, Exact Size on Print) */}
          {typeof document !== 'undefined' &&
            printSheetImages &&
            createPortal(
              <div className="farmer-id-print-portal">
                <div
                  style={{
                    width: '100%',
                    padding: '10mm 8mm',
                    fontFamily: "'Mukta', 'Plus Jakarta Sans', sans-serif",
                    color: '#0f172a',
                  }}
                >
                  <div style={{ textAlign: 'center', fontSize: '10pt', fontWeight: 700, marginBottom: '6mm' }}>
                    CR80 PVC Farmer ID Print Sheet · Exact 85.6mm × 54mm (Print at 100% / Actual Size)
                  </div>

                  {/* Side-by-side with cutting gap */}
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '6mm', marginBottom: '12mm' }}>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '8pt', fontWeight: 700, marginBottom: '2mm', color: '#334155' }}>
                        FRONT SIDE
                      </div>
                      <div
                        style={{
                          position: 'relative',
                          width: '85.6mm',
                          height: '54mm',
                          border: '0.3mm dashed #64748b',
                          overflow: 'hidden',
                        }}
                      >
                        <img
                          src={printSheetImages.front}
                          alt="Farmer ID Front"
                          style={{ width: '85.6mm', height: '54mm', display: 'block' }}
                        />
                        {isPaymentLocked && (
                          <CardPaymentWatermark fee={fee} settings={watermarkSettings} showFeePill={true} />
                        )}
                      </div>
                    </div>

                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '8pt', fontWeight: 700, marginBottom: '2mm', color: '#334155' }}>
                        BACK SIDE
                      </div>
                      <div
                        style={{
                          position: 'relative',
                          width: '85.6mm',
                          height: '54mm',
                          border: '0.3mm dashed #64748b',
                          overflow: 'hidden',
                        }}
                      >
                        <img
                          src={printSheetImages.back}
                          alt="Farmer ID Back"
                          style={{ width: '85.6mm', height: '54mm', display: 'block' }}
                        />
                        {isPaymentLocked && (
                          <CardPaymentWatermark fee={fee} settings={watermarkSettings} showFeePill={true} />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Zero-gap Fold & Laminate pair */}
                  <div style={{ textAlign: 'center', fontSize: '8.5pt', fontWeight: 700, marginBottom: '2.5mm', color: '#334155' }}>
                    Fold & Laminate Ready (Zero-Gap Join)
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <div
                      style={{
                        display: 'flex',
                        border: '0.3mm dashed #475569',
                        position: 'relative',
                        overflow: 'hidden',
                      }}
                    >
                      <div style={{ position: 'relative', width: '85.6mm', height: '54mm' }}>
                        <img
                          src={printSheetImages.front}
                          alt="Farmer ID Front Fold"
                          style={{ width: '85.6mm', height: '54mm', display: 'block' }}
                        />
                        {isPaymentLocked && (
                          <CardPaymentWatermark fee={fee} settings={watermarkSettings} showFeePill={true} />
                        )}
                      </div>
                      <div
                        style={{
                          position: 'relative',
                          width: '85.6mm',
                          height: '54mm',
                          borderLeft: '0.3mm dashed #dc2626',
                        }}
                      >
                        <img
                          src={printSheetImages.back}
                          alt="Farmer ID Back Fold"
                          style={{ width: '85.6mm', height: '54mm', display: 'block' }}
                        />
                        {isPaymentLocked && (
                          <CardPaymentWatermark fee={fee} settings={watermarkSettings} showFeePill={true} />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>,
              document.body
            )}
        </div>
      </div>
    </div>
  );
};
