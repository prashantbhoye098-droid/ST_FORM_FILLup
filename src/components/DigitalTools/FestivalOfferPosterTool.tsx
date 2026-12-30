import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Printer,
  Copy,
  Check,
  Upload,
  Trash2,
  Palette,
  Type,
  Store,
  Sliders,
  Save,
  RotateCcw,
  Image as ImageIcon,
  UserRound
} from 'lucide-react';

import diwaliBg from '../../assets/images/diwali_poster_bg_1798645118504.jpg';
import gudhipadwaBg from '../../assets/images/gudhipadwa_poster_bg_1798645120525.jpg';
import ganeshBg from '../../assets/images/ganesh_poster_bg_1798645118517.jpg';
import shivjayantiBg from '../../assets/images/shivjayanti_poster_bg_1798645120888.jpg';
import ambedkarBg from '../../assets/images/ambedkar_poster_bg_1798645120489.jpg';
import sevaKendraBg from '../../assets/images/seva_kendra_bg_1798645119776.jpg';

type PosterSizeId = 'square' | 'portrait' | 'status' | 'a4';
type TextPosition = 'top' | 'middle' | 'bottom';
type BorderStyle = 'royal' | 'double' | 'minimal' | 'none';
type FooterStyle = 'dark' | 'glass' | 'strip';
type LogoShape = 'circle' | 'rounded';
type PosterTemplateId =
  | 'seva-main'
  | 'diwali'
  | 'gudhipadwa'
  | 'ganesh'
  | 'shivjayanti'
  | 'ambedkar'
  | 'national'
  | 'offer';

interface PosterTemplate {
  id: PosterTemplateId;
  shortName: string;
  bgImage?: string;
  bg1: string;
  bg2: string;
  accent: string;
  textPrimary: string;
  textMuted: string;
  defaultPos: TextPosition;
  defaultScrim: number;
  defaultAlign: 'center' | 'left';
  motif?: 'tricolor' | 'offer-burst';
  badge: string;
  headline: string;
  subline: string;
  offerStamp: string;
  services: string[];
  showServicesDefault: boolean;
  footerNote: string;
}

const POSTER_SIZES: Record<PosterSizeId, { label: string; w: number; h: number; sub: string }> = {
  square: { label: 'WhatsApp', w: 1080, h: 1080, sub: '1:1' },
  portrait: { label: 'Instagram', w: 1080, h: 1350, sub: '4:5' },
  status: { label: 'स्टेटस', w: 1080, h: 1620, sub: '2:3' },
  a4: { label: 'A4 प्रिंट', w: 1240, h: 1754, sub: 'प्रिंट' }
};

const FONT_OPTIONS = [
  { id: 'noto', label: 'क्लीन आधुनिक (Noto)', family: '"Noto Sans Devanagari", "Mukta", sans-serif' },
  { id: 'rozha', label: 'शाही हेडिंग (Rozha One)', family: '"Rozha One", "Noto Serif Devanagari", serif' },
  { id: 'yatra', label: 'सण उत्सव (Yatra One)', family: '"Yatra One", "Noto Sans Devanagari", sans-serif' },
  { id: 'khand', label: 'बोल्ड जाहिरात (Khand)', family: '"Khand", "Noto Sans Devanagari", sans-serif' },
  { id: 'mukta', label: 'संतुलित (Mukta)', family: '"Mukta", "Noto Sans Devanagari", sans-serif' }
];

const TEMPLATES: PosterTemplate[] = [
  {
    id: 'seva-main',
    shortName: 'सेवा केंद्र',
    bgImage: sevaKendraBg,
    bg1: '#0f172a',
    bg2: '#1e3a8a',
    accent: '#fbbf24',
    textPrimary: '#ffffff',
    textMuted: '#dbeafe',
    defaultPos: 'top',
    defaultScrim: 30,
    defaultAlign: 'center',
    badge: 'जलद व विश्वासार्ह डिजिटल सेवा',
    headline: 'आमच्याकडे सर्व ऑनलाइन कामे केली जातात',
    subline: 'एकाच छताखाली सर्व डिजिटल, प्रिंट व अर्ज सेवा',
    offerStamp: 'तात्काळ सेवा',
    services: [
      'पॅन कार्ड नवीन / दुरुस्ती',
      'जात / उत्पन्न / रहिवासी दाखला',
      'पासपोर्ट फोटो व PVC कार्ड प्रिंट',
      'MahaDBT / भरती व शिष्यवृत्ती अर्ज',
      'रेझ्युमे / बायोडाटा व मराठी टायपिंग',
      'PDF कॉम्प्रेस / झेरॉक्स / स्कॅन'
    ],
    showServicesDefault: true,
    footerNote: 'वेळ: सकाळी ९:०० ते रात्री ८:०० · तात्काळ सेवेसाठी संपर्क साधा'
  },
  {
    id: 'diwali',
    shortName: 'दिवाळी',
    bgImage: diwaliBg,
    bg1: '#2e1042',
    bg2: '#6b21a8',
    accent: '#fde047',
    textPrimary: '#fffbeb',
    textMuted: '#f5d0fe',
    defaultPos: 'middle',
    defaultScrim: 18,
    defaultAlign: 'center',
    badge: 'दीपावलीच्या मंगलमय शुभेच्छा',
    headline: 'शुभ दीपावली व नूतन वर्ष!',
    subline: 'तेजोमय प्रकाशाने आपले जीवन सुख, समृद्धी व आरोग्याने उजळून निघो हीच मनःपूर्वक सदिच्छा.',
    offerStamp: '',
    services: [
      'दिवाळीनिमित्त सर्व प्रिंट सेवेवर खास सवलत',
      'फोटो प्रिंट, लॅमिनेशन व PVC स्मार्ट कार्ड'
    ],
    showServicesDefault: false,
    footerNote: 'आपणास व आपल्या परिवारास दीपावलीच्या हार्दिक शुभेच्छा!'
  },
  {
    id: 'gudhipadwa',
    shortName: 'गुढीपाडवा',
    bgImage: gudhipadwaBg,
    bg1: '#7c2d12',
    bg2: '#b45309',
    accent: '#fde047',
    textPrimary: '#ffffff',
    textMuted: '#fef3c7',
    defaultPos: 'middle',
    defaultScrim: 28,
    defaultAlign: 'left',
    badge: 'हिंदू नववर्ष · गुढीपाडवा',
    headline: 'गुढीपाडव्याच्या हार्दिक शुभेच्छा!',
    subline: 'मराठी नववर्ष आपणास सुख, शांती, समृद्धी आणि उत्तम आरोग्य घेऊन येवो.',
    offerStamp: '',
    services: ['सर्व ऑनलाइन अर्ज, फोटो व PVC कार्ड सेवा'],
    showServicesDefault: false,
    footerNote: 'आपणा सर्वांना मराठी नववर्षाच्या मनःपूर्वक शुभेच्छा!'
  },
  {
    id: 'ganesh',
    shortName: 'गणेशोत्सव',
    bgImage: ganeshBg,
    bg1: '#7f1d1d',
    bg2: '#9a3412',
    accent: '#fde047',
    textPrimary: '#fffbeb',
    textMuted: '#fde68a',
    defaultPos: 'bottom',
    defaultScrim: 22,
    defaultAlign: 'center',
    badge: 'श्री गणेशाय नमः',
    headline: 'गणेशोत्सवाच्या हार्दिक शुभेच्छा!',
    subline: 'सुखकर्ता दुःखहर्ता बाप्पा आपल्या सर्व मनोकामना पूर्ण करोत.',
    offerStamp: '',
    services: ['डिजिटल आमंत्रण, फोटो प्रिंट व ऑनलाइन सेवा'],
    showServicesDefault: false,
    footerNote: 'गणपती बाप्पा मोरया, मंगलमूर्ती मोरया!'
  },
  {
    id: 'shivjayanti',
    shortName: 'शिवजयंती',
    bgImage: shivjayantiBg,
    bg1: '#7c2d12',
    bg2: '#c2410c',
    accent: '#fde047',
    textPrimary: '#ffffff',
    textMuted: '#ffedd5',
    defaultPos: 'bottom',
    defaultScrim: 28,
    defaultAlign: 'center',
    badge: '१९ फेब्रुवारी · शिवजयंती',
    headline: 'छत्रपती शिवाजी महाराज जयंतीच्या हार्दिक शुभेच्छा!',
    subline: 'अखंड महाराष्ट्राचे आराध्य दैवत, रयतेचे राजे यांना मानाचा मुजरा.',
    offerStamp: '',
    services: [],
    showServicesDefault: false,
    footerNote: 'जय जिजाऊ, जय शिवराय!'
  },
  {
    id: 'ambedkar',
    shortName: 'आंबेडकर जयंती',
    bgImage: ambedkarBg,
    bg1: '#172554',
    bg2: '#1d4ed8',
    accent: '#fde68a',
    textPrimary: '#ffffff',
    textMuted: '#dbeafe',
    defaultPos: 'middle',
    defaultScrim: 18,
    defaultAlign: 'center',
    badge: '१४ एप्रिल · भीम जयंती',
    headline: 'डॉ. बाबासाहेब आंबेडकर जयंतीच्या हार्दिक शुभेच्छा!',
    subline: 'भारतरत्न व भारतीय राज्यघटनेचे शिल्पकार यांना विनम्र अभिवादन.',
    offerStamp: '',
    services: [],
    showServicesDefault: false,
    footerNote: 'शिका, संघटित व्हा आणि संघर्ष करा!'
  },
  {
    id: 'national',
    shortName: 'स्वातंत्र्य दिन',
    bg1: '#0f172a',
    bg2: '#1e293b',
    accent: '#ff9933',
    textPrimary: '#ffffff',
    textMuted: '#e2e8f0',
    defaultPos: 'middle',
    defaultScrim: 10,
    defaultAlign: 'center',
    motif: 'tricolor',
    badge: 'वंदे मातरम् · जय हिंद',
    headline: 'स्वातंत्र्य दिनाच्या हार्दिक शुभेच्छा!',
    subline: 'आपला देश, आपला अभिमान — सर्व नागरिकांना मंगलमय शुभेच्छा.',
    offerStamp: '',
    services: [],
    showServicesDefault: false,
    footerNote: 'जय जवान, जय किसान, जय विज्ञान!'
  },
  {
    id: 'offer',
    shortName: 'महा-ऑफर',
    bgImage: sevaKendraBg,
    bg1: '#064e3b',
    bg2: '#047857',
    accent: '#fbbf24',
    textPrimary: '#ffffff',
    textMuted: '#d1fae5',
    defaultPos: 'top',
    defaultScrim: 36,
    defaultAlign: 'center',
    motif: 'offer-burst',
    badge: 'मर्यादित काळासाठी खास ऑफर',
    headline: 'सर्व ऑनलाइन व प्रिंट सेवेवर खास सवलत!',
    subline: 'विद्यार्थी, महिला व शेतकऱ्यांसाठी झटपट व किफायतशीर सेवा',
    offerStamp: '२०% सूट',
    services: [
      'पासपोर्ट फोटो (८ कॉपी) — खास दर',
      'PVC कार्ड कलर प्रिंट — ५ मिनिटांत',
      'रेझ्युमे / बायोडाटा डिझाईन व प्रिंट',
      'MahaDBT / भरती फॉर्म PDF सेटिंग'
    ],
    showServicesDefault: true,
    footerNote: 'आजच भेट द्या किंवा WhatsApp वर कागदपत्रे पाठवा!'
  }
];

const SHOP_STORAGE_KEY = 'mauli_poster_studio_shop_v1';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const out: string[] = [];
  let line = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = line + ' ' + words[i];
    if (ctx.measureText(test).width <= maxW) line = test;
    else {
      out.push(line);
      line = words[i];
    }
  }
  out.push(line);
  return out;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  blurPx: number
) {
  ctx.save();
  if (blurPx > 0) {
    ctx.filter = `blur(${blurPx}px)`;
  }
  const scale = Math.max((w + blurPx * 2) / img.width, (h + blurPx * 2) / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  ctx.restore();
}

function drawStarburstBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  color: string,
  text: string,
  fontFam: string
) {
  const spikes = 16;
  const innerR = outerR * 0.82;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.14);
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / spikes;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = color;
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const parts = text.trim().split(/\s+/);
  if (parts.length >= 2) {
    ctx.font = `800 ${Math.round(outerR * 0.34)}px ${fontFam}`;
    ctx.fillText(parts[0], 0, -outerR * 0.16);
    ctx.font = `700 ${Math.round(outerR * 0.28)}px ${fontFam}`;
    ctx.fillText(parts.slice(1).join(' '), 0, outerR * 0.2);
  } else {
    ctx.font = `800 ${Math.round(outerR * 0.32)}px ${fontFam}`;
    ctx.fillText(text, 0, 0);
  }
  ctx.restore();
}

function drawBorder(
  ctx: CanvasRenderingContext2D,
  style: BorderStyle,
  w: number,
  h: number,
  accent: string
) {
  if (style === 'none') return;
  ctx.save();
  const pad = 26;
  if (style === 'royal') {
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, pad, pad, w - pad * 2, h - pad * 2, 24);
    ctx.stroke();
    ctx.globalAlpha = 0.32;
    ctx.lineWidth = 1.8;
    drawRoundedRect(ctx, pad + 11, pad + 11, w - (pad + 11) * 2, h - (pad + 11) * 2, 18);
    ctx.stroke();
    // Ornamental corner diamonds
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = accent;
    const corners = [
      [pad + 11, pad + 11],
      [w - pad - 11, pad + 11],
      [pad + 11, h - pad - 11],
      [w - pad - 11, h - pad - 11]
    ];
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 11);
      ctx.lineTo(cx + 11, cy);
      ctx.lineTo(cx, cy + 11);
      ctx.lineTo(cx - 11, cy);
      ctx.closePath();
      ctx.fill();
    }
  } else if (style === 'double') {
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 3;
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pad + 10, pad + 10, w - (pad + 10) * 2, h - (pad + 10) * 2);
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, pad, pad, w - pad * 2, h - pad * 2, 22);
    ctx.stroke();
  }
  ctx.restore();
}

export const FestivalOfferPosterTool: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgUploadRef = useRef<HTMLInputElement | null>(null);
  const logoUploadRef = useRef<HTMLInputElement | null>(null);
  const portraitUploadRef = useRef<HTMLInputElement | null>(null);

  const [tab, setTab] = useState<'design' | 'content' | 'style' | 'branding'>('design');
  const [sizeId, setSizeId] = useState<PosterSizeId>('portrait');
  const [templateId, setTemplateId] = useState<PosterTemplateId>('seva-main');

  const tpl0 = TEMPLATES[0];
  const [badge, setBadge] = useState(tpl0.badge);
  const [headline, setHeadline] = useState(tpl0.headline);
  const [subline, setSubline] = useState(tpl0.subline);
  const [offerStamp, setOfferStamp] = useState(tpl0.offerStamp);
  const [servicesText, setServicesText] = useState(tpl0.services.join('\n'));
  const [showServices, setShowServices] = useState(tpl0.showServicesDefault);
  const [footerNote, setFooterNote] = useState(tpl0.footerNote);

  // Pro styling controls
  const [fontId, setFontId] = useState('rozha');
  const [textPos, setTextPos] = useState<TextPosition>(tpl0.defaultPos);
  const [textAlign, setTextAlign] = useState<'center' | 'left'>(tpl0.defaultAlign);
  const [headlineScale, setHeadlineScale] = useState(100);
  const [scrimOpacity, setScrimOpacity] = useState(tpl0.defaultScrim);
  const [bgBlur, setBgBlur] = useState(0);
  const [borderStyle, setBorderStyle] = useState<BorderStyle>('royal');
  const [textShadow, setTextShadow] = useState(true);
  const [customAccent, setCustomAccent] = useState('');
  const [footerStyle, setFooterStyle] = useState<FooterStyle>('dark');
  const [logoShape, setLogoShape] = useState<LogoShape>('circle');

  // Shop / Branding (restored from localStorage if saved)
  const [shopName, setShopName] = useState('माऊली डिजिटल सेवा केंद्र');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [website, setWebsite] = useState('mauliservices.in');
  const [savedToast, setSavedToast] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  // Uploaded images
  const [customBgUrl, setCustomBgUrl] = useState('');
  const [customBgImg, setCustomBgImg] = useState<HTMLImageElement | null>(null);
  const [logoUrl, setLogoUrl] = useState('');
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [portraitUrl, setPortraitUrl] = useState('');
  const [portraitImg, setPortraitImg] = useState<HTMLImageElement | null>(null);

  const [templateBgCache, setTemplateBgCache] = useState<Record<string, HTMLImageElement>>({});

  // Restore saved shop branding once
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SHOP_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.shopName) setShopName(saved.shopName);
      if (typeof saved.ownerName === 'string') setOwnerName(saved.ownerName);
      if (typeof saved.phone === 'string') setPhone(saved.phone);
      if (typeof saved.address === 'string') setAddress(saved.address);
      if (typeof saved.website === 'string') setWebsite(saved.website);
      if (saved.logoUrl) {
        setLogoUrl(saved.logoUrl);
        loadImage(saved.logoUrl).then((img) => {
          if (img) setLogoImg(img);
        });
      }
      if (saved.portraitUrl) {
        setPortraitUrl(saved.portraitUrl);
        loadImage(saved.portraitUrl).then((img) => {
          if (img) setPortraitImg(img);
        });
      }
    } catch {
      // Ignore corrupt storage
    }
  }, []);

  // Preload built-in festival artwork images
  useEffect(() => {
    let active = true;
    TEMPLATES.forEach((tpl) => {
      if (!tpl.bgImage) return;
      loadImage(tpl.bgImage).then((img) => {
        if (active && img) {
          setTemplateBgCache((prev) => (prev[tpl.id] ? prev : { ...prev, [tpl.id]: img }));
        }
      });
    });
    return () => {
      active = false;
    };
  }, []);

  const activeTemplate = useMemo(
    () => TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0],
    [templateId]
  );
  const accent = customAccent || activeTemplate.accent;
  const size = POSTER_SIZES[sizeId];
  const activeFont = FONT_OPTIONS.find((f) => f.id === fontId) || FONT_OPTIONS[0];
  const bodyFont = '"Noto Sans Devanagari", "Mukta", sans-serif';

  const applyTemplate = (tpl: PosterTemplate) => {
    setTemplateId(tpl.id);
    setCustomBgUrl('');
    setCustomBgImg(null);
    setCustomAccent('');
    setBadge(tpl.badge);
    setHeadline(tpl.headline);
    setSubline(tpl.subline);
    setOfferStamp(tpl.offerStamp);
    setServicesText(tpl.services.join('\n'));
    setShowServices(tpl.showServicesDefault);
    setFooterNote(tpl.footerNote);
    setTextPos(tpl.defaultPos);
    setTextAlign(tpl.defaultAlign);
    setScrimOpacity(tpl.defaultScrim);
    setBgBlur(0);
    setFontId(tpl.id === 'seva-main' || tpl.id === 'offer' ? 'khand' : 'rozha');
  };

  const handleFileImage = (
    e: React.ChangeEvent<HTMLInputElement>,
    onDone: (url: string, img: HTMLImageElement) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || '');
      loadImage(url).then((img) => {
        if (img) onDone(url, img);
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const saveBranding = () => {
    try {
      localStorage.setItem(
        SHOP_STORAGE_KEY,
        JSON.stringify({ shopName, ownerName, phone, address, website, logoUrl, portraitUrl })
      );
      setSavedToast(true);
      window.setTimeout(() => setSavedToast(false), 2000);
    } catch {
      // Storage full fallback
    }
  };

  // Live HD Canvas render
  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      try {
        if ((document as any).fonts?.ready) await (document as any).fonts.ready;
      } catch {
        // Ignore font load errors
      }
      if (cancelled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const { w, h } = size;
      canvas.width = w;
      canvas.height = h;

      // 1. Background artwork / custom photo / rich gradient
      const bgImg = customBgImg || templateBgCache[activeTemplate.id] || null;
      if (bgImg) {
        drawCoverImage(ctx, bgImg, w, h, bgBlur);
      } else {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, activeTemplate.bg1);
        g.addColorStop(1, activeTemplate.bg2);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      // Special tricolor ribbon for national day template (when no custom photo overrides)
      if (!customBgImg && activeTemplate.motif === 'tricolor') {
        const band = Math.round(h * 0.048);
        ctx.fillStyle = '#FF9933';
        ctx.fillRect(0, 0, w, band);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, band, w, Math.round(band * 0.72));
        ctx.fillStyle = '#138808';
        ctx.fillRect(0, Math.round(band * 1.72), w, band);
        ctx.save();
        ctx.strokeStyle = '#1e3a8a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(w / 2, band + band * 0.36, band * 0.27, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Smart readability scrim (gradient vignette so artwork still pops!)
      if (scrimOpacity > 0) {
        const alpha = scrimOpacity / 100;
        const sg = ctx.createLinearGradient(0, 0, 0, h);
        if (textPos === 'bottom') {
          sg.addColorStop(0, `rgba(10,12,24,${(alpha * 0.25).toFixed(2)})`);
          sg.addColorStop(0.42, `rgba(10,12,24,${(alpha * 0.55).toFixed(2)})`);
          sg.addColorStop(1, `rgba(10,12,24,${Math.min(0.92, alpha + 0.35).toFixed(2)})`);
        } else if (textPos === 'middle') {
          sg.addColorStop(0, `rgba(10,12,24,${(alpha * 0.55).toFixed(2)})`);
          sg.addColorStop(0.5, `rgba(10,12,24,${Math.min(0.85, alpha + 0.2).toFixed(2)})`);
          sg.addColorStop(1, `rgba(10,12,24,${Math.min(0.9, alpha + 0.3).toFixed(2)})`);
        } else {
          sg.addColorStop(0, `rgba(10,12,24,${Math.min(0.88, alpha + 0.22).toFixed(2)})`);
          sg.addColorStop(0.6, `rgba(10,12,24,${(alpha * 0.6).toFixed(2)})`);
          sg.addColorStop(1, `rgba(10,12,24,${Math.min(0.9, alpha + 0.28).toFixed(2)})`);
        }
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, w, h);
      }

      // 3. Ornamental Border Frame
      drawBorder(ctx, borderStyle, w, h, accent);

      // 4. Optional Offer Starburst Stamp (top-right corner)
      if (offerStamp.trim()) {
        drawStarburstBadge(
          ctx,
          w - 132,
          142,
          82,
          accent,
          offerStamp.trim(),
          bodyFont
        );
      }

      // 5. Optional Shop Logo (top-left or top-center)
      const contentX = 76;
      const contentW = textAlign === 'left' && activeTemplate.id === 'gudhipadwa' ? w * 0.6 : w - contentX * 2;
      const footerH = footerStyle === 'strip' ? 148 : sizeId === 'square' ? 196 : 228;
      const maxBodyY = h - footerH - 46;

      let y =
        textPos === 'top'
          ? Math.round(h * 0.085)
          : textPos === 'middle'
          ? Math.round(h * 0.26)
          : Math.round(h * 0.48);

      if (logoImg) {
        const ls = sizeId === 'square' ? 92 : 108;
        const lx = textAlign === 'left' ? contentX : w / 2 - ls / 2;
        const ly = textPos === 'bottom' ? 68 : y;
        ctx.save();
        ctx.fillStyle = '#ffffff';
        if (logoShape === 'circle') {
          ctx.beginPath();
          ctx.arc(lx + ls / 2, ly + ls / 2, ls / 2 + 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = accent;
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(lx + ls / 2, ly + ls / 2, ls / 2, 0, Math.PI * 2);
          ctx.clip();
        } else {
          drawRoundedRect(ctx, lx - 4, ly - 4, ls + 8, ls + 8, 20);
          ctx.fill();
          ctx.strokeStyle = accent;
          ctx.lineWidth = 4;
          ctx.stroke();
          drawRoundedRect(ctx, lx, ly, ls, ls, 16);
          ctx.clip();
        }
        const sc = Math.max(ls / logoImg.width, ls / logoImg.height);
        ctx.drawImage(
          logoImg,
          lx + (ls - logoImg.width * sc) / 2,
          ly + (ls - logoImg.height * sc) / 2,
          logoImg.width * sc,
          logoImg.height * sc
        );
        ctx.restore();
        if (textPos !== 'bottom') y += ls + 24;
      }

      const alignX = textAlign === 'left' ? contentX : w / 2;
      ctx.textAlign = textAlign;

      // 6. Kicker / Festival Ribbon
      if (badge.trim()) {
        const bf = Math.round(w * 0.024);
        ctx.font = `700 ${bf}px ${bodyFont}`;
        const bw = Math.min(contentW, ctx.measureText(badge.trim()).width + 48);
        const bh = Math.round(w * 0.052);
        const bx = textAlign === 'left' ? contentX : (w - bw) / 2;
        ctx.save();
        ctx.fillStyle = accent;
        ctx.shadowColor = 'rgba(0,0,0,0.3)';
        ctx.shadowBlur = 10;
        drawRoundedRect(ctx, bx, y, bw, bh, bh / 2);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badge.trim(), bx + bw / 2, y + bh / 2 + 1);
        y += bh + 28;
        ctx.textAlign = textAlign;
      }

      // 7. Headline (Pro Display Typography)
      const hSize = Math.round(w * 0.068 * (headlineScale / 100));
      ctx.font = `700 ${hSize}px ${activeFont.family}`;
      ctx.fillStyle = activeTemplate.textPrimary;
      ctx.textBaseline = 'top';
      ctx.save();
      if (textShadow) {
        ctx.shadowColor = 'rgba(0,0,0,0.68)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 4;
      }
      const hLines = wrapLines(ctx, headline.trim() || 'शुभेच्छा!', contentW);
      for (const ln of hLines.slice(0, 3)) {
        if (y + hSize > maxBodyY - 40) break;
        ctx.fillText(ln, alignX, y);
        y += hSize * 1.24;
      }
      ctx.restore();
      y += 10;

      // 8. Subline
      if (subline.trim() && y < maxBodyY - 40) {
        const sSize = Math.round(w * 0.0285);
        ctx.font = `600 ${sSize}px ${bodyFont}`;
        ctx.fillStyle = activeTemplate.textMuted;
        ctx.save();
        if (textShadow) {
          ctx.shadowColor = 'rgba(0,0,0,0.65)';
          ctx.shadowBlur = 12;
        }
        const sLines = wrapLines(ctx, subline.trim(), contentW);
        for (const ln of sLines.slice(0, 3)) {
          if (y + sSize > maxBodyY - 24) break;
          ctx.fillText(ln, alignX, y);
          y += sSize * 1.38;
        }
        ctx.restore();
        y += 22;
      }

      // 9. Services Checklist Card
      const sItems = servicesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 6);
      if (showServices && sItems.length > 0 && y < maxBodyY - 105) {
        const cols = sItems.length >= 4 && sizeId !== 'status' ? 2 : 1;
        const rows = Math.ceil(sItems.length / cols);
        const rowH = sizeId === 'square' ? 54 : 64;
        const gap = 12;
        const pad = 20;
        const boxW = textAlign === 'left' && contentW < w - 160 ? w - contentX * 2 : contentW;
        const boxH = Math.min(maxBodyY - y, rows * rowH + (rows - 1) * gap + pad * 2);

        ctx.save();
        ctx.fillStyle = 'rgba(15,23,42,0.72)';
        drawRoundedRect(ctx, contentX, y, boxW, boxH, 20);
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        const cellW = (boxW - pad * 2 - (cols - 1) * gap) / cols;
        const itemFont = Math.round(w * 0.0235);
        ctx.font = `600 ${itemFont}px ${bodyFont}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';

        sItems.forEach((item, idx) => {
          const r = Math.floor(idx / cols);
          const c = idx % cols;
          const ix = contentX + pad + c * (cellW + gap);
          const iy = y + pad + r * (rowH + gap);
          if (iy + rowH > y + boxH - 4) return;
          ctx.fillStyle = 'rgba(255,255,255,0.09)';
          drawRoundedRect(ctx, ix, iy, cellW, rowH, 12);
          ctx.fill();
          ctx.fillStyle = accent;
          ctx.beginPath();
          ctx.arc(ix + 20, iy + rowH / 2, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillText(item, ix + 36, iy + rowH / 2 + 1, cellW - 46);
        });
      }

      // 10. Footer Branding Bar (+ Optional Proprietor Portrait!)
      const fy = h - footerH - 28;
      const fx = 52;
      const fw = w - 104;
      const fh = footerH - 12;

      ctx.save();
      if (footerStyle === 'dark') {
        ctx.fillStyle = 'rgba(10,14,28,0.92)';
        drawRoundedRect(ctx, fx, fy, fw, fh, 22);
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3;
        ctx.stroke();
      } else if (footerStyle === 'glass') {
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        drawRoundedRect(ctx, fx, fy, fw, fh, 22);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.fillStyle = accent;
        drawRoundedRect(ctx, fx, fy, fw, fh, 18);
        ctx.fill();
      }
      ctx.restore();

      const hasPortrait = !!portraitImg;
      const pr = Math.min(62, fh * 0.42);
      const px = fx + fw - pr - 24;
      const py = fy + fh / 2;
      if (hasPortrait && portraitImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, pr + 4, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.clip();
        const sc = Math.max((pr * 2) / portraitImg.width, (pr * 2) / portraitImg.height);
        ctx.drawImage(
          portraitImg,
          px - (portraitImg.width * sc) / 2,
          py - (portraitImg.height * sc) / 2,
          portraitImg.width * sc,
          portraitImg.height * sc
        );
        ctx.restore();
      }

      const fCenter = hasPortrait ? fx + (fw - pr * 2 - 34) / 2 : w / 2;
      const fMaxW = hasPortrait ? fw - pr * 2 - 68 : fw - 44;
      const isStrip = footerStyle === 'strip';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      let ty = fy + (isStrip ? 18 : 22);

      if (shopName.trim()) {
        ctx.font = `800 ${Math.round(w * (isStrip ? 0.032 : 0.036))}px ${bodyFont}`;
        ctx.fillStyle = isStrip ? '#0f172a' : accent;
        ctx.fillText(shopName.trim(), fCenter, ty, fMaxW);
        ty += Math.round(w * (isStrip ? 0.042 : 0.048));
      }

      const contactLine = [
        ownerName.trim() ? ownerName.trim() : '',
        phone.trim() ? `संपर्क: ${phone.trim()}` : '',
        website.trim() ? website.trim() : ''
      ]
        .filter(Boolean)
        .join('  |  ');

      if (contactLine) {
        ctx.font = `700 ${Math.round(w * 0.023)}px ${bodyFont}`;
        ctx.fillStyle = isStrip ? '#1e293b' : '#ffffff';
        ctx.fillText(contactLine, fCenter, ty, fMaxW);
        ty += Math.round(w * 0.033);
      }

      if (address.trim() && !isStrip) {
        ctx.font = `500 ${Math.round(w * 0.02)}px ${bodyFont}`;
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText(address.trim(), fCenter, ty, fMaxW);
        ty += Math.round(w * 0.028);
      }

      if (footerNote.trim() && !isStrip && ty < fy + fh - 30) {
        ctx.font = `600 ${Math.round(w * 0.0195)}px ${bodyFont}`;
        ctx.fillStyle = '#fde68a';
        ctx.fillText(footerNote.trim(), fCenter, ty + 2, fMaxW);
      }
    };

    render();
    return () => {
      cancelled = true;
    };
  }, [
    size,
    sizeId,
    activeTemplate,
    templateBgCache,
    customBgImg,
    logoImg,
    portraitImg,
    logoShape,
    badge,
    headline,
    subline,
    offerStamp,
    servicesText,
    showServices,
    footerNote,
    shopName,
    ownerName,
    phone,
    address,
    website,
    accent,
    activeFont,
    textPos,
    textAlign,
    headlineScale,
    scrimOpacity,
    bgBlur,
    borderStyle,
    textShadow,
    footerStyle
  ]);

  const exportPoster = (format: 'png' | 'jpeg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL(format === 'png' ? 'image/png' : 'image/jpeg', 0.94);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mauliservices-${templateId}-${sizeId}.${format === 'png' ? 'png' : 'jpg'}`;
    a.click();
  };

  const handlePrint = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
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
    if (!doc) {
      document.body.removeChild(iframe);
      return;
    }
    doc.open();
    doc.write(
      `<!doctype html><html><head><title>${shopName.replace(/</g, '&lt;') || 'Poster'}</title><style>body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#fff}img{max-width:100%;max-height:100vh;object-fit:contain}@media print{img{width:100%;height:auto}}</style></head><body><img src="${dataUrl}" /></body></html>`
    );
    doc.close();
    const img = doc.querySelector('img');
    const doPrint = () => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      window.setTimeout(() => {
        if (document.body.contains(iframe)) document.body.removeChild(iframe);
      }, 1500);
    };
    if (img && !img.complete) img.onload = doPrint;
    else window.setTimeout(doPrint, 120);
  };

  const handleCopyShareText = async () => {
    const msg = [
      `*${headline}*`,
      subline,
      offerStamp ? `ऑफर: *${offerStamp}*` : '',
      showServices && servicesText.trim()
        ? '\n' +
          servicesText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
            .map((s) => `• ${s}`)
            .join('\n')
        : '',
      `\n*${shopName}*`,
      ownerName ? ownerName : '',
      phone ? `संपर्क: ${phone}` : '',
      address ? `पत्ता: ${address}` : '',
      website ? `वेबसाईट: ${website}` : ''
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(msg);
      setCopiedMsg(true);
      window.setTimeout(() => setCopiedMsg(false), 2000);
    } catch {
      // ignore
    }
  };

  const SWATCHES = ['#fbbf24', '#fde047', '#f97316', '#38bdf8', '#4ade80', '#fb7185', '#ffffff'];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left: Pro Smart Studio Control Panel */}
      <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight leading-snug">
              सण व ऑफर पोस्टर स्टुडिओ
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ओरिजिनल मराठी सणांचे फोटो, स्टुडिओ फॉन्ट्स, लोगो आणि HD एक्सपोर्ट.
            </p>
          </div>
          <button
            type="button"
            onClick={() => applyTemplate(activeTemplate)}
            title="डिझाईन रीसेट करा"
            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 cursor-pointer shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* 4-Tab Segmented Bar */}
        <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          {[
            { id: 'design', label: 'डिझाईन', icon: Palette },
            { id: 'content', label: 'मजकूर', icon: Type },
            { id: 'style', label: 'स्टाईल', icon: Sliders },
            { id: 'branding', label: 'ब्रँडिंग', icon: Store }
          ].map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id as typeof tab)}
                className={`py-2 px-1 rounded-lg text-[11px] font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                  active
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Design Templates & Aspect Ratios */}
        {tab === 'design' && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                पोस्टर आकार (Aspect Ratio)
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {(Object.keys(POSTER_SIZES) as PosterSizeId[]).map((sid) => {
                  const active = sizeId === sid;
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => setSizeId(sid)}
                      className={`py-2 px-1 rounded-xl border text-center cursor-pointer transition-colors ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="text-[11px] font-bold">{POSTER_SIZES[sid].label}</div>
                      <div className={`text-[10px] ${active ? 'text-indigo-100' : 'text-slate-400'}`}>
                        {POSTER_SIZES[sid].sub}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  ओरिजिनल सण व सेवा केंद्र डिझाईन्स
                </label>
                <span className="text-[11px] text-slate-400">{TEMPLATES.length} टेम्पलेट्स</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2">
                {TEMPLATES.map((tpl) => {
                  const active = tpl.id === templateId && !customBgUrl;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      className={`group relative h-20 rounded-xl overflow-hidden border-2 text-left cursor-pointer transition-all ${
                        active
                          ? 'border-amber-500 ring-2 ring-amber-400/40'
                          : 'border-slate-200 dark:border-slate-700 hover:border-amber-400'
                      }`}
                      style={{
                        background: tpl.bgImage
                          ? undefined
                          : `linear-gradient(135deg, ${tpl.bg1}, ${tpl.bg2})`
                      }}
                    >
                      {tpl.bgImage && (
                        <img
                          src={tpl.bgImage}
                          alt={tpl.shortName}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent flex items-end p-2">
                        <span className="text-[11px] font-bold text-white leading-tight">
                          {tpl.shortName}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Background Photo Upload */}
            <div className="pt-1 border-t border-slate-200 dark:border-slate-800">
              <input
                ref={bgUploadRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  handleFileImage(e, (url, img) => {
                    setCustomBgUrl(url);
                    setCustomBgImg(img);
                  })
                }
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => bgUploadRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold cursor-pointer hover:opacity-90"
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>स्वतःचा बॅकग्राउंड फोटो अपलोड करा</span>
                </button>
                {customBgUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomBgUrl('');
                      setCustomBgImg(null);
                    }}
                    className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 cursor-pointer"
                    title="कस्टम फोटो काढा"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Content & Offer */}
        {tab === 'content' && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">वरची ओळ (Kicker)</label>
                <input
                  type="text"
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">ऑफर स्टॅम्प (रिकामे = लपवा)</label>
                <input
                  type="text"
                  value={offerStamp}
                  onChange={(e) => setOfferStamp(e.target.value)}
                  placeholder="उदा. २०% सूट"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">मुख्य शीर्षक (Headline)</label>
              <textarea
                rows={2}
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">उप-संदेश (Sub-message)</label>
              <textarea
                rows={2}
                value={subline}
                onChange={(e) => setSubline(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={showServices}
                onChange={(e) => setShowServices(e.target.checked)}
                className="w-4 h-4 rounded"
              />
              <span>सेवांची यादी / ऑफर बॉक्स दाखवा</span>
            </label>
            {showServices && (
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  सेवा यादी (प्रत्येक ओळीवर १ सेवा, कमाल ६)
                </label>
                <textarea
                  rows={5}
                  value={servicesText}
                  onChange={(e) => setServicesText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>
            )}
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">तळाचा शुभेच्छा / टीप संदेश</label>
              <input
                type="text"
                value={footerNote}
                onChange={(e) => setFooterNote(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          </div>
        )}

        {/* Tab 3: Pro Smart Style Controls */}
        {tab === 'style' && (
          <div className="space-y-3.5 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">मराठी हेडिंग फॉन्ट</label>
              <select
                value={fontId}
                onChange={(e) => setFontId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">मजकूराची जागा</label>
                <div className="grid grid-cols-3 gap-1">
                  {([
                    { id: 'top', label: 'वर' },
                    { id: 'middle', label: 'मध्य' },
                    { id: 'bottom', label: 'खाली' }
                  ] as Array<{ id: TextPosition; label: string }>).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setTextPos(p.id)}
                      className={`py-1.5 rounded-lg font-bold border cursor-pointer ${
                        textPos === p.id
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">अलाइनमेंट</label>
                <div className="grid grid-cols-2 gap-1">
                  {([
                    { id: 'center', label: 'मध्यभागी' },
                    { id: 'left', label: 'डावीकडे' }
                  ] as Array<{ id: 'center' | 'left'; label: string }>).map((al) => (
                    <button
                      key={al.id}
                      type="button"
                      onClick={() => setTextAlign(al.id)}
                      className={`py-1.5 rounded-lg font-bold border cursor-pointer ${
                        textAlign === al.id
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {al.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <div>
                <div className="flex justify-between font-bold text-slate-700 dark:text-slate-300 mb-1">
                  <span>शीर्षक आकार</span>
                  <span className="tabular-nums">{headlineScale}%</span>
                </div>
                <input
                  type="range"
                  min={70}
                  max={135}
                  value={headlineScale}
                  onChange={(e) => setHeadlineScale(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
              <div>
                <div className="flex justify-between font-bold text-slate-700 dark:text-slate-300 mb-1">
                  <span>फोटोवर गडदपणा (मजकूर स्पष्ट दिसायला)</span>
                  <span className="tabular-nums">{scrimOpacity}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={75}
                  value={scrimOpacity}
                  onChange={(e) => setScrimOpacity(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
              <div>
                <div className="flex justify-between font-bold text-slate-700 dark:text-slate-300 mb-1">
                  <span>बॅकग्राउंड ब्लर (Focus Effect)</span>
                  <span className="tabular-nums">{bgBlur}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  value={bgBlur}
                  onChange={(e) => setBgBlur(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">बॉर्डर डिझाईन</label>
              <div className="grid grid-cols-4 gap-1">
                {([
                  { id: 'royal', label: 'रॉयल गोल्ड' },
                  { id: 'double', label: 'डबल' },
                  { id: 'minimal', label: 'मॉडर्न' },
                  { id: 'none', label: 'नाही' }
                ] as Array<{ id: BorderStyle; label: string }>).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBorderStyle(b.id)}
                    className={`py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      borderStyle === b.id
                        ? 'bg-amber-500 text-slate-950 border-amber-500'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">हायलाइट रंग</label>
              <div className="flex flex-wrap items-center gap-2">
                {SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setCustomAccent(hex)}
                    className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                      accent === hex ? 'border-slate-900 dark:border-white scale-110' : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={hex}
                  />
                ))}
                <input
                  type="color"
                  value={accent}
                  onChange={(e) => setCustomAccent(e.target.value)}
                  className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent"
                  title="इतर रंग निवडा"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={textShadow}
                onChange={(e) => setTextShadow(e.target.checked)}
                className="w-4 h-4 rounded"
              />
              <span>अक्षरांना स्टुडिओ शॅडो द्या</span>
            </label>
          </div>
        )}

        {/* Tab 4: Shop Branding, Logo & Owner Photo */}
        {tab === 'branding' && (
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">सेवा केंद्र / दुकानाचे नाव</label>
              <input
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">संचालक / शुभेच्छुक नाव</label>
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="उदा. श्री. राजेश पाटील"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">मोबाईल / WhatsApp</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="उदा. 98XXXXXXXX"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">पत्ता</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="दुकानाचा पूर्ण पत्ता"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">वेबसाईट</label>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">फुटर पट्टी स्टाईल</label>
              <div className="grid grid-cols-3 gap-1">
                {([
                  { id: 'dark', label: 'डार्क गोल्ड' },
                  { id: 'glass', label: 'ग्लास कार्ड' },
                  { id: 'strip', label: 'रंगीत पट्टी' }
                ] as Array<{ id: FooterStyle; label: string }>).map((fs) => (
                  <button
                    key={fs.id}
                    type="button"
                    onClick={() => setFooterStyle(fs.id)}
                    className={`py-1.5 rounded-lg font-bold border cursor-pointer ${
                      footerStyle === fs.id
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {fs.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Logo Upload */}
            <div className="pt-1 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700 dark:text-slate-300">दुकानाचा लोगो</span>
                <div className="flex gap-1">
                  {(['circle', 'rounded'] as LogoShape[]).map((sh) => (
                    <button
                      key={sh}
                      type="button"
                      onClick={() => setLogoShape(sh)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                        logoShape === sh ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-300 text-slate-600'
                      }`}
                    >
                      {sh === 'circle' ? 'गोल' : 'चौकोन'}
                    </button>
                  ))}
                </div>
              </div>
              <input
                ref={logoUploadRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  handleFileImage(e, (url, img) => {
                    setLogoUrl(url);
                    setLogoImg(img);
                  })
                }
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => logoUploadRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 font-bold cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>लोगो निवडा</span>
                </button>
                {logoUrl && (
                  <>
                    <img src={logoUrl} alt="Logo" className="w-9 h-9 rounded-full object-cover border border-slate-300" />
                    <button
                      type="button"
                      onClick={() => {
                        setLogoImg(null);
                        setLogoUrl('');
                      }}
                      className="p-2 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Owner / Shubechhuk Photo Upload */}
            <div className="pt-1 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <span className="font-bold text-slate-700 dark:text-slate-300 block">
                मालक / शुभेच्छुक फोटो (फुटरमध्ये गोल्डन फ्रेम)
              </span>
              <input
                ref={portraitUploadRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  handleFileImage(e, (url, img) => {
                    setPortraitUrl(url);
                    setPortraitImg(img);
                  })
                }
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => portraitUploadRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 text-white font-bold cursor-pointer"
                >
                  <UserRound className="w-3.5 h-3.5" />
                  <span>फोटो निवडा</span>
                </button>
                {portraitUrl && (
                  <>
                    <img src={portraitUrl} alt="Portrait" className="w-9 h-9 rounded-full object-cover border-2 border-amber-400" />
                    <button
                      type="button"
                      onClick={() => {
                        setPortraitImg(null);
                        setPortraitUrl('');
                      }}
                      className="p-2 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={saveBranding}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
            >
              {savedToast ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              <span>{savedToast ? 'माहिती जतन झाली!' : 'ही दुकान माहिती पुढच्या वेळेसाठी जतन करा'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Right: Sticky Live HD Canvas Studio Preview */}
      <div className="lg:col-span-7 lg:sticky lg:top-20 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
            लाईव्ह HD प्रिव्ह्यू · {size.w} × {size.h} px
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => exportPoster('png')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>HD PNG</span>
            </button>
            <button
              type="button"
              onClick={() => exportPoster('jpeg')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>JPG</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-900 dark:text-white text-xs font-bold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>प्रिंट</span>
            </button>
            <button
              type="button"
              onClick={handleCopyShareText}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs font-bold cursor-pointer"
            >
              {copiedMsg ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedMsg ? 'कॉपी झाले!' : 'WhatsApp मजकूर'}</span>
            </button>
          </div>
        </div>

        <div className="bg-slate-100 dark:bg-slate-950 rounded-xl p-3 flex items-center justify-center overflow-hidden">
          <canvas
            ref={canvasRef}
            className="max-h-[72vh] w-auto max-w-full rounded-lg shadow-xl border border-slate-300/60"
          />
        </div>
      </div>
    </div>
  );
};
