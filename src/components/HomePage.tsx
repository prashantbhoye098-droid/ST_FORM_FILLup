import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  FileText,
  Layers,
  Lock,
  Palette,
  Search,
  ShieldCheck,
  Smartphone,
  Wrench
} from 'lucide-react';
import { AdminSettings } from '../types/admin';
import { FormCategory } from '../types/form';
import { AccentTheme, ACCENT_THEMES } from '../utils/theme';
import { ToolLogoIcon } from './DigitalTools/ToolLogoIcons';
import { DigitalToolType } from './DigitalTools/DigitalToolsHub';
import { HowToUseDiagram } from './HowToUseDiagram';
import heroStudioImg from '../assets/images/hero_digital_seva_1798123458484.jpg';
import toolsShowcaseImg from '../assets/images/card_tools_showcase_1798123460534.jpg';
import formsShowcaseImg from '../assets/images/card_forms_showcase_1798123459568.jpg';

type ToolFeeKey = keyof NonNullable<AdminSettings['payment']['toolFees']>;
type ToolTone = 'blue' | 'emerald' | 'purple' | 'orange' | 'sky' | 'amber';

interface FeaturedToolItem {
  id: DigitalToolType;
  name: string;
  sub: string;
  keywords: string;
  feeKey: ToolFeeKey;
  tone: ToolTone;
}

type FormDept = 'ALL' | 'REVENUE' | 'KRUSHI' | 'GHARKUL' | 'PAN' | 'SHOKSANDESH';

interface FormSuiteCard {
  category: FormCategory;
  dept: Exclude<FormDept, 'ALL'>;
  title: string;
  subtitle: string;
  pagesLabel: string;
  fee: number;
  keywords: string;
  enabled: boolean;
}

interface HomePageProps {
  adminSettings: AdminSettings;
  accentTheme: AccentTheme;
  onSelectAccentTheme: (accent: AccentTheme) => void;
  onOpenToolsHub: (section?: 'all' | 'seva' | 'photo' | 'creative' | 'pdf' | 'image' | 'utility', search?: string) => void;
  onOpenSpecificTool: (toolId: DigitalToolType) => void;
  onOpenForm: (category: FormCategory) => void;
  onOpenGuides: () => void;
  onOpenGuideById?: (guideId: string) => void;
}

const TOOL_TONE_STYLES: Record<ToolTone, { pedestal: string; hover: string; fee: string }> = {
  blue: {
    pedestal: 'bg-blue-50 dark:bg-blue-950/50',
    hover: 'hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50/35 dark:hover:bg-blue-950/20',
    fee: 'text-blue-700 dark:text-blue-300'
  },
  emerald: {
    pedestal: 'bg-emerald-50 dark:bg-emerald-950/50',
    hover: 'hover:border-emerald-400 dark:hover:border-emerald-500 hover:bg-emerald-50/35 dark:hover:bg-emerald-950/20',
    fee: 'text-emerald-700 dark:text-emerald-300'
  },
  purple: {
    pedestal: 'bg-purple-50 dark:bg-purple-950/50',
    hover: 'hover:border-purple-400 dark:hover:border-purple-500 hover:bg-purple-50/35 dark:hover:bg-purple-950/20',
    fee: 'text-purple-700 dark:text-purple-300'
  },
  orange: {
    pedestal: 'bg-orange-50 dark:bg-orange-950/50',
    hover: 'hover:border-orange-400 dark:hover:border-orange-500 hover:bg-orange-50/35 dark:hover:bg-orange-950/20',
    fee: 'text-orange-700 dark:text-orange-300'
  },
  sky: {
    pedestal: 'bg-sky-50 dark:bg-sky-950/50',
    hover: 'hover:border-sky-400 dark:hover:border-sky-500 hover:bg-sky-50/35 dark:hover:bg-sky-950/20',
    fee: 'text-sky-700 dark:text-sky-300'
  },
  amber: {
    pedestal: 'bg-amber-50 dark:bg-amber-950/50',
    hover: 'hover:border-amber-400 dark:hover:border-amber-500 hover:bg-amber-50/35 dark:hover:bg-amber-950/20',
    fee: 'text-amber-700 dark:text-amber-300'
  }
};

const DEPT_META: Record<
  Exclude<FormDept, 'ALL'>,
  { label: string; topBar: string; surface: string; action: string; activeTab: string }
> = {
  REVENUE: {
    label: 'महसूल व दाखले',
    topBar: 'bg-blue-600',
    surface: 'hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50/30 dark:hover:bg-blue-950/20',
    action: 'text-blue-700 dark:text-blue-300',
    activeTab: 'bg-blue-600 text-white border-blue-700'
  },
  KRUSHI: {
    label: 'कृषी विभाग',
    topBar: 'bg-emerald-600',
    surface: 'hover:border-emerald-400 dark:hover:border-emerald-500 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/20',
    action: 'text-emerald-700 dark:text-emerald-300',
    activeTab: 'bg-emerald-600 text-white border-emerald-700'
  },
  GHARKUL: {
    label: 'घरकुल व ग्रामपंचायत',
    topBar: 'bg-amber-500',
    surface: 'hover:border-amber-400 dark:hover:border-amber-500 hover:bg-amber-50/30 dark:hover:bg-amber-950/20',
    action: 'text-amber-700 dark:text-amber-300',
    activeTab: 'bg-amber-500 text-slate-950 border-amber-600'
  },
  PAN: {
    label: 'पॅन कार्ड',
    topBar: 'bg-indigo-600',
    surface: 'hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/20',
    action: 'text-indigo-700 dark:text-indigo-300',
    activeTab: 'bg-indigo-600 text-white border-indigo-700'
  },
  SHOKSANDESH: {
    label: 'शोकसंदेश पत्रिका',
    topBar: 'bg-rose-600',
    surface: 'hover:border-rose-400 dark:hover:border-rose-500 hover:bg-rose-50/30 dark:hover:bg-rose-950/20',
    action: 'text-rose-700 dark:text-rose-300',
    activeTab: 'bg-rose-600 text-white border-rose-700'
  }
};

const POPULAR_TOOLS: FeaturedToolItem[] = [
  { id: 'doc-scanner', name: 'AI Document Scanner', sub: 'स्कॅन, झेरॉक्स व PDF', keywords: 'scanner crop xerox document', feeKey: 'docScannerFee', tone: 'blue' },
  { id: 'pvc-crop', name: 'PVC Auto Crop', sub: 'आधार / पॅन स्मार्ट कार्ड', keywords: 'pvc card aadhar pan voter', feeKey: 'pvcCropFee', tone: 'blue' },
  { id: 'passport', name: 'Passport Photo', sub: '4×6 व A4 फोटो शीट', keywords: 'passport photo sheet print', feeKey: 'passportFee', tone: 'emerald' },
  { id: 'bg-remover', name: 'Remove BG', sub: 'फोटो बॅकग्राउंड काढा', keywords: 'remove bg background eraser', feeKey: 'bgRemoverFee', tone: 'emerald' },
  { id: 'pdf-compress', name: 'Compress PDF (Pro+)', sub: '20KB–10MB · Keeps Text', keywords: 'compress pdf keeps text reduce resize kb mb 20kb 50kb 100kb 200kb 500kb 1mb 2mb 5mb 10mb mahadbt', feeKey: 'pdfCompressFee', tone: 'orange' },
  { id: 'jpg-to-pdf', name: 'JPG To PDF', sub: 'फोटोंची एकत्र A4 PDF', keywords: 'jpg png image to pdf', feeKey: 'jpgToPdfFee', tone: 'orange' },
  { id: 'pdf-merge-split', name: 'Merge & Split PDF', sub: 'जोडा, वेगळे करा, फिरवा', keywords: 'merge split delete rotate pdf', feeKey: 'pdfMergeSplitFee', tone: 'orange' },
  { id: 'photo-resizer', name: 'Photo Crop & Resize', sub: 'Pixels व अचूक KB', keywords: 'photo crop resize kb', feeKey: 'photoResizerFee', tone: 'sky' },
  { id: 'photo-sig-joiner', name: 'Photo & Sign Join', sub: 'नाव-तारीख DOP व सही', keywords: 'photo signature dop name date', feeKey: 'photoSigJoinerFee', tone: 'emerald' },
  { id: 'marriage-biodata', name: 'Marriage Biodata', sub: 'सुबक विवाह परिचय पत्र', keywords: 'marriage biodata vivah', feeKey: 'creativeStudioFee', tone: 'purple' },
  { id: 'resume-maker', name: 'Pro Resume Maker', sub: 'व्यावसायिक CV PDF', keywords: 'resume cv job biodata', feeKey: 'creativeStudioFee', tone: 'purple' },
  { id: 'payment-qr-maker', name: 'Payment Lock QR', sub: 'फिक्स रक्कम UPI QR', keywords: 'upi qr payment lock phonepe', feeKey: 'photoPrintFee', tone: 'amber' }
];

const EXTRA_SEARCH_TOOLS: FeaturedToolItem[] = [
  { id: 'pdf-to-jpg', name: 'PDF To JPG', sub: 'पाने हाय-क्वालिटी इमेज', keywords: 'pdf to jpg image', feeKey: 'pdfToJpgFee', tone: 'orange' },
  { id: 'pdf-increase', name: 'PDF Size Increaser', sub: 'किमान KB वाढवा', keywords: 'increase pdf size kb', feeKey: 'pdfIncreaseFee', tone: 'orange' },
  { id: 'notary-photo', name: 'Notary Photo Maker', sub: 'नोटरी स्टॅम्प व तारीख', keywords: 'notary stamp photo', feeKey: 'photoPrintFee', tone: 'emerald' },
  { id: 'joint-photo', name: 'Joint Photo Maker', sub: 'कुटुंब २-फोटो जॉईन', keywords: 'joint couple photo', feeKey: 'photoPrintFee', tone: 'emerald' },
  { id: 'photo-print-sheet', name: '4×6 व A4 Photo Print', sub: 'कट-लाईन्ससह फोटो शीट', keywords: '4x6 a4 photo print', feeKey: 'photoPrintFee', tone: 'emerald' },
  { id: 'document-album', name: 'Document Album', sub: 'एक PDF कागदपत्र संच', keywords: 'document album pdf', feeKey: 'photoPrintFee', tone: 'blue' },
  { id: 'id-card-maker', name: 'Pro ID Maker', sub: 'CR80 ओळखपत्र', keywords: 'id card maker school', feeKey: 'creativeStudioFee', tone: 'purple' },
  { id: 'application-maker', name: 'Application Maker', sub: 'मराठी अर्ज मसुदे', keywords: 'application arj letter', feeKey: 'creativeStudioFee', tone: 'purple' },
  { id: 'poster-maker', name: 'Shop Poster Maker', sub: 'प्रमोशन व बॅनर', keywords: 'poster banner shop', feeKey: 'creativeStudioFee', tone: 'purple' },
  { id: 'img-compress', name: 'Compress Image', sub: 'JPG/PNG/WEBP बॅच', keywords: 'compress image photo batch', feeKey: 'imageProFee', tone: 'sky' },
  { id: 'img-convert', name: 'Image Converter', sub: 'PNG ↔ JPG ↔ WEBP', keywords: 'convert image png jpg webp', feeKey: 'imageProFee', tone: 'sky' },
  { id: 'barcode-generator', name: 'Barcode Generator', sub: 'PNG व SVG बारकोड', keywords: 'barcode generator code128', feeKey: 'utilitiesFee', tone: 'amber' },
  { id: 'zip-maker', name: 'ZIP Maker / Extractor', sub: 'फाईल्स एकत्र करा किंवा उघडा', keywords: 'zip maker unzip extract', feeKey: 'utilitiesFee', tone: 'amber' },
  { id: 'password-generator', name: 'Password Generator', sub: 'सुरक्षित पासवर्ड', keywords: 'password generator', feeKey: 'utilitiesFee', tone: 'amber' },
  { id: 'pdf-unlock', name: 'Unlock PDF', sub: 'लॉक PDF उघडा', keywords: 'unlock pdf password aadhar', feeKey: 'pdfProFee', tone: 'orange' },
  { id: 'pdf-watermark', name: 'Add Watermark PDF', sub: 'मजकूर वॉटरमार्क', keywords: 'watermark pdf', feeKey: 'pdfProFee', tone: 'orange' },
  { id: 'ai-translator', name: 'AI मराठी↔इंग्रजी भाषांतर', sub: 'शासकीय भाषा व सुधारणा', keywords: 'ai translator marathi english polish', feeKey: 'utilitiesFee', tone: 'amber' },
  { id: 'gov-draft-suite', name: 'सरकारी मसुदे (Domicile/EWS)', sub: 'रहिवासी, NCL, भाडेकरार व ७/१२', keywords: 'domicile ews ncl rent agreement farmer satbara pikvima varas', feeKey: 'creativeStudioFee', tone: 'blue' },
  { id: 'bill-receipt-maker', name: 'Bill / पावती मेकर', sub: 'GST/Non-GST बिल PDF', keywords: 'bill receipt invoice gst paavti', feeKey: 'creativeStudioFee', tone: 'blue' },
  { id: 'rate-card-maker', name: 'सेवा दरपत्रक पोस्टर', sub: 'दुकानाचे A4 रेट कार्ड PNG', keywords: 'rate card poster darpatrak', feeKey: 'creativeStudioFee', tone: 'blue' },
  { id: 'smart-calculators', name: 'स्मार्ट कॅल्क्युलेटर्स', sub: 'वय, गुंठे-एकर व EMI', keywords: 'age dob land guntha acre hectare emi interest', feeKey: 'utilitiesFee', tone: 'amber' },
  { id: 'form-checklist-validator', name: 'चेकलिस्ट व Validator', sub: 'PAN/आधार/IFSC तपासणी', keywords: 'checklist validator pan aadhaar ifsc mobile', feeKey: 'utilitiesFee', tone: 'amber' },
  { id: 'marathi-typing-tool', name: 'मराठी टायपिंग पॅड', sub: 'इंग्रजी → मराठी युनिकोड', keywords: 'marathi typing phonetic unicode', feeKey: 'utilitiesFee', tone: 'amber' }
];

const ALL_HOME_TOOLS = [...POPULAR_TOOLS, ...EXTRA_SEARCH_TOOLS];

export const HomePage: React.FC<HomePageProps> = ({
  adminSettings,
  accentTheme,
  onSelectAccentTheme,
  onOpenToolsHub,
  onOpenSpecificTool,
  onOpenForm,
  onOpenGuides,
  onOpenGuideById
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeDept, setActiveDept] = useState<FormDept>('ALL');

  const paymentActive = Boolean(adminSettings.payment.isPaymentSystemActive);
  const toolPaymentsActive =
    paymentActive && adminSettings.payment.toolFeesEnabled !== false;

  const getToolFee = (feeKey: ToolFeeKey): number => {
    if (!toolPaymentsActive) return 0;
    const raw = adminSettings.payment.toolFees?.[feeKey] ?? 0;
    return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
  };

  const formCards: FormSuiteCard[] = useMemo(() => {
    const docFees = adminSettings.payment.docFees;
    return [
      {
        category: 'ST_CASTE' as FormCategory,
        dept: 'REVENUE' as const,
        title: 'अनुसूचित जमाती (ST) जात प्रमाणपत्र व वंशावळ',
        subtitle: 'प्रपत्र-१ ते ५, नमुना ३ स्मार्ट वंशावळ वृक्ष, बहु-व्यक्ती नाव तफावत व शपथपत्र.',
        pagesLabel: '६ पाने',
        fee: paymentActive ? docFees.stCasteFee : 0,
        keywords: 'st caste tribe vanshaval jat pramanpatra mahsul revenue',
        enabled: adminSettings.tabs.stFormEnabled ?? true
      },
      {
        category: 'OBC_SC_CASTE' as FormCategory,
        dept: 'REVENUE' as const,
        title: 'OBC / SC / VJNT / SBC जात प्रमाणपत्र',
        subtitle: 'अर्ज, परिशिष्ट, नमुना २ व ३ आणि स्मार्ट वंशावळीसह संपूर्ण ७ पानी मसुदा.',
        pagesLabel: '७ पाने',
        fee: paymentActive ? docFees.obcScFee : 0,
        keywords: 'obc sc vjnt sbc non creamy layer caste mahsul',
        enabled: adminSettings.tabs.obcFormEnabled ?? true
      },
      {
        category: 'INCOME_DECLARATION' as FormCategory,
        dept: 'REVENUE' as const,
        title: 'उत्पन्नाचा दाखला — प्रपत्र-अ',
        subtitle: 'मागील ३ वर्षांच्या उत्पन्नाचा अचूक ऑटो-बेरीज तक्ता व स्वघोषणापत्र.',
        pagesLabel: '१ पान',
        fee: paymentActive ? docFees.incomeFee : 0,
        keywords: 'income certificate utpann prapatra mahsul',
        enabled: adminSettings.tabs.incomeFormEnabled ?? true
      },
      {
        category: 'SELF_DECLARATIONS_16' as FormCategory,
        dept: 'REVENUE' as const,
        title: 'स्वयं घोषणापत्रे (१८ विविध नमुने)',
        subtitle: 'रहिवास, विधवा, आरटीएस-२०१९ लाभ न घेतल्याचे, प्रपत्र-ब स्वयं-साक्षांकन व इतर.',
        pagesLabel: '१८ नमुने',
        fee: paymentActive ? docFees.selfDeclFee : 0,
        keywords: 'self declaration rahivas vidhva vibhakt shauchalay prapatra b rts 2019',
        enabled: adminSettings.tabs.selfDeclFormEnabled ?? true
      },
      {
        category: 'KRUSHI_FORMS' as FormCategory,
        dept: 'KRUSHI' as const,
        title: 'कृषी विभाग — हमीपत्र व संमतीपत्र संच',
        subtitle: 'ट्रॅक्टर/औजारे हमीपत्र, घटक बदल, कांदाचाळ (३ पाने), सामाईक संमतीपत्र व पीक विमा.',
        pagesLabel: '७ नमुने',
        fee: paymentActive ? (docFees.krushiFee ?? 10) : 0,
        keywords: 'krushi agriculture tractor mahadbt kandachal onion birsa munda pik vima sammatipatr hamipatr',
        enabled: adminSettings.tabs.krushiFormEnabled ?? true
      },
      {
        category: 'GHARKUL_FORMS' as FormCategory,
        dept: 'GHARKUL' as const,
        title: 'घरकुल व ग्रामपंचायत योजना संच',
        subtitle: 'रमाई/शबरी घरकुल अंतिम हप्ता व पूर्णत्व (५ पाने) आणि शबरी प्रस्ताव (१२ पाने).',
        pagesLabel: '५ / १२ पाने',
        fee: paymentActive ? (docFees.gharkulFee ?? 20) : 0,
        keywords: 'gharkul ramai shabari awas grampanchayat prastav purnatva',
        enabled: adminSettings.tabs.gharkulFormEnabled ?? true
      },
      {
        category: 'PAN_CARD_49A' as FormCategory,
        dept: 'PAN' as const,
        title: 'पॅन कार्ड (PAN Form 49A / CR-01)',
        subtitle: '२-पानी अर्जावर ड्रॅग-अँड-ड्रॉपद्वारे फोटो व स्वाक्षरी अचूक जागी पेस्ट करा.',
        pagesLabel: '२ पाने',
        fee: paymentActive ? docFees.panCardFee : 0,
        keywords: 'pan card 49a correction photo sign',
        enabled: adminSettings.tabs.panFormEnabled ?? true
      },
      {
        category: 'SHOKSANDESH' as FormCategory,
        dept: 'SHOKSANDESH' as const,
        title: 'शोकसंदेश पत्रिका मेकर (B&W A4)',
        subtitle: 'स्टायलिश मराठी फॉन्ट, फोटो व एका A4 पानावर १/२/४/६ पत्रिका कापण्याच्या रेषेसह.',
        pagesLabel: 'A4 ४/६ पत्रिका',
        fee: paymentActive ? (docFees.shoksandeshFee ?? 10) : 0,
        keywords: 'shoksandesh patrika dashkriya mourning black white a4 print',
        enabled: adminSettings.tabs.shoksandeshEnabled ?? true
      }
    ].filter((c) => c.enabled);
  }, [adminSettings, paymentActive]);

  const filteredFormCards = useMemo(() => {
    if (activeDept === 'ALL') return formCards;
    return formCards.filter((f) => f.dept === activeDept);
  }, [formCards, activeDept]);

  const toolsEnabled = adminSettings.tabs.digitalToolsEnabled ?? true;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    const matchedTools = toolsEnabled
      ? ALL_HOME_TOOLS.filter(
          (t) =>
            t.name.toLowerCase().includes(q) ||
            t.sub.toLowerCase().includes(q) ||
            t.keywords.includes(q)
        ).slice(0, 6)
      : [];
    const matchedForms = formCards.filter(
      (f) =>
        f.title.toLowerCase().includes(q) ||
        f.subtitle.toLowerCase().includes(q) ||
        f.keywords.includes(q)
    );
    return { tools: matchedTools, forms: matchedForms };
  }, [searchQuery, formCards, toolsEnabled]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    if (searchResults && searchResults.tools.length > 0) {
      onOpenSpecificTool(searchResults.tools[0].id);
      return;
    }
    if (searchResults && searchResults.forms.length > 0) {
      onOpenForm(searchResults.forms[0].category);
      return;
    }
    if (toolsEnabled) {
      onOpenToolsHub('all', q);
    }
  };

  return (
    <div className="w-full flex-1 bg-[#f4f6fb] dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* 1. LUXURY SPLIT-COLUMN HERO WITH EDITORIAL STUDIO PHOTOGRAPHY */}
      <section className="brand-hero text-white relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 12% 18%, rgba(255,255,255,0.4) 0%, transparent 42%), radial-gradient(circle at 86% 80%, rgba(251,191,36,0.45) 0%, transparent 48%)'
          }}
        />
        <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left Copy & Search */}
            <div className="lg:col-span-7 flex flex-col justify-center space-y-5 text-left">
              <p className="text-xs sm:text-sm font-medium text-amber-200 tracking-wide">
                MAULISERVICES.IN · ५०+ डिजिटल टूल्स · ८ मराठी फॉर्म संच · सुरक्षित ब्राउझर प्रक्रिया
              </p>

              <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-extrabold leading-[1.16] tracking-tight text-white [text-wrap:balance]">
                सर्व डिजिटल सेवा टूल्स आणि मराठी फॉर्म्स एकाच पोर्टलवर
              </h1>

              <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-2xl">
                PVC कार्ड क्रॉप, पासपोर्ट फोटो शीट, PDF कॉम्प्रेस, जात प्रमाणपत्र व स्मार्ट वंशावळ, कृषी हमीपत्र, घरकुल संच आणि पॅन कार्ड फोटो-सही पेस्ट — सर्व काही सोप्या ड्रॅग-अँड-ड्रॉप आणि अचूक मराठी मार्गदर्शनासह.
              </p>

              {/* Instant Search Bar */}
              <form onSubmit={handleSearchSubmit} className="relative max-w-xl pt-1">
                <Search className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 mt-0.5 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="कोणते काम हवे आहे? उदा. PVC, PDF, ST जात, कृषी, बायोडेटा..."
                  className="w-full pl-11 pr-24 sm:pr-28 py-3.5 rounded-xl bg-white text-slate-900 placeholder:text-slate-500 text-xs sm:text-sm font-medium shadow-xl focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 mt-0.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-black text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  शोधा
                </button>

                {/* Live Instant Search Dropdown */}
                {searchResults && (
                  <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 text-left overflow-hidden z-30 max-h-80 overflow-y-auto">
                    {searchResults.tools.length === 0 && searchResults.forms.length === 0 ? (
                      <div className="p-4 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
                        <span>थेट जुळणारे निकाल नाहीत.</span>
                        {toolsEnabled && (
                          <button
                            type="button"
                            onClick={() => onOpenToolsHub('all', searchQuery)}
                            className="text-blue-700 dark:text-sky-400 font-bold underline cursor-pointer"
                          >
                            सर्व टूल्समध्ये शोधा
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {searchResults.forms.map((f) => (
                          <button
                            key={f.category}
                            type="button"
                            onClick={() => onOpenForm(f.category)}
                            className="w-full px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between gap-3 text-left cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate">{f.title}</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                फॉर्म · {f.pagesLabel}
                              </div>
                            </div>
                            <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                          </button>
                        ))}
                        {searchResults.tools.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => onOpenSpecificTool(t.id)}
                            className="w-full px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-3 text-left cursor-pointer"
                          >
                            <ToolLogoIcon toolId={t.id} className="w-8 h-8 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold truncate">{t.name}</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                टूल · {t.sub}
                              </div>
                            </div>
                            <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </form>

              {/* Primary CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {toolsEnabled && (
                  <button
                    type="button"
                    onClick={() => onOpenToolsHub('all')}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm shadow-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Wrench className="w-4 h-4" />
                    <span>डिजिटल टूल्स उघडा (५०+)</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
                {formCards.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById('home-forms-section');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                      else onOpenForm(formCards[0].category);
                    }}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white/14 hover:bg-white/24 text-white border border-white/30 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <FileText className="w-4 h-4" />
                    <span>मराठी फॉर्म्स पहा</span>
                  </button>
                )}
              </div>

              {/* 6 Live Color Themes Selector */}
              <div className="flex flex-wrap items-center gap-2 pt-2 text-xs text-white/85">
                <span className="inline-flex items-center gap-1.5 mr-1 font-semibold">
                  <Palette className="w-3.5 h-3.5" />
                  <span>थीम रंग:</span>
                </span>
                {ACCENT_THEMES.map((t) => {
                  const isSelected = accentTheme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onSelectAccentTheme(t.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-white text-slate-950 shadow-sm'
                          : 'bg-white/12 text-white hover:bg-white/24'
                      }`}
                      aria-pressed={isSelected}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: t.swatch }}
                        aria-hidden="true"
                      />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Studio Visual Frame */}
            <div className="lg:col-span-5 flex">
              <div className="relative w-full rounded-2xl overflow-hidden border border-white/20 shadow-2xl bg-slate-900/50 min-h-[240px] lg:min-h-[340px]">
                <img
                  src={heroStudioImg}
                  alt="आधुनिक डिजिटल सेवा केंद्र डेस्क आणि कागदपत्रे"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent flex flex-col justify-end p-5">
                  <p className="text-xs font-semibold text-amber-300">
                    जलद · अचूक · प्रिंटसाठी तयार
                  </p>
                  <p className="text-sm sm:text-base font-bold text-white leading-snug mt-0.5">
                    प्रत्येक टूल व फॉर्मसाठी सोप्या मराठी आकृती मार्गदर्शकासह
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. VISUAL MARATHI HOW-TO-USE FLOWCHART RIGHT ON HOMEPAGE */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10">
        <HowToUseDiagram
          heading="ही वेबसाइट कशी वापरायची? (४ सोप्या पायऱ्यांची आकृती)"
          subtitle="नवीन ग्राहक व सेवा केंद्र चालकांसाठी एकदम सोपी कार्यपद्धती"
          accent="blue"
          tip="कोणताही पासपोर्ट फोटो, सही किंवा PDF फाईल थेट अपलोड बॉक्सवर ड्रॅग-अँड-ड्रॉप करू शकता."
          steps={[
            {
              title: 'टूल किंवा फॉर्म निवडा',
              desc: 'वरच्या शोधातून किंवा खालील विभागातून हवे ते काम निवडा.',
              icon: 'check',
              colorClass: 'bg-blue-600'
            },
            {
              title: 'माहिती / फाईल टाका',
              desc: 'नाव भरा किंवा फोटो / PDF थेट ड्रॅग-अँड-ड्रॉप करा.',
              icon: 'upload',
              colorClass: 'bg-emerald-600'
            },
            {
              title: 'थेट प्रिव्ह्यू तपासा',
              desc: 'A4 किंवा फोटो शीटवरील अंतिम मांडणी स्क्रीनवर पहा.',
              icon: 'preview',
              colorClass: 'bg-purple-600'
            },
            {
              title: 'PDF डाउनलोड / प्रिंट',
              desc: 'एका क्लिकमध्ये स्पष्ट प्रत सेव्ह किंवा प्रिंट करा.',
              icon: 'print',
              colorClass: 'bg-amber-500'
            }
          ]}
        />
      </section>

      {/* 3. TWO COLORFUL VISUAL WORKSPACE GATEWAYS */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">प्रमुख विभाग</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-0.5">
              तुम्हाला आज कोणते काम करायचे आहे?
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            रंगीत कार्डावरून थेट योग्य विभाग उघडा
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {toolsEnabled && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs hover:shadow-xl transition-all flex flex-col">
              <div className="relative h-52 sm:h-56 overflow-hidden bg-slate-200 dark:bg-slate-800">
                <img
                  src={toolsShowcaseImg}
                  alt="डिजिटल फोटो प्रिंट आणि PVC कार्ड साधने"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent flex items-end p-5">
                  <div>
                    <p className="text-xs font-semibold text-emerald-300">विभाग ०१ · ५०+ ऑनलाइन टूल्स</p>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-white">
                      डिजिटल सेवा व क्रिएटिव्ह टूल्स
                    </h3>
                  </div>
                </div>
              </div>
              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-2.5">
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    PDF कॉम्प्रेस, मर्ज, स्प्लिट, PVC कार्ड क्रॉप, पासपोर्ट फोटो शीट, बॅकग्राउंड रिमूव्हर, AI डॉक्युमेंट स्कॅनर, बायोडेटा, रेझ्युमे आणि UPI QR स्टँडी.
                  </p>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <span>Smart PDF</span>
                    <span aria-hidden="true">·</span>
                    <span>फोटो प्रिंट</span>
                    <span aria-hidden="true">·</span>
                    <span>डिझाइन स्टुडिओ</span>
                    <span aria-hidden="true">·</span>
                    <span>GIF व ZIP</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onOpenToolsHub('all')}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl brand-btn font-bold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>सर्व टूल्स उघडा</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenToolsHub('pdf')}
                    className="text-xs sm:text-sm font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
                  >
                    PDF टूल्स
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenToolsHub('photo')}
                    className="text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    फोटो स्टुडिओ
                  </button>
                </div>
              </div>
            </div>
          )}

          {formCards.length > 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs hover:shadow-xl transition-all flex flex-col">
              <div className="relative h-52 sm:h-56 overflow-hidden bg-slate-200 dark:bg-slate-800">
                <img
                  src={formsShowcaseImg}
                  alt="अधिकृत मराठी A4 फॉर्म्स आणि अर्ज संच"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent flex items-end p-5">
                  <div>
                    <p className="text-xs font-semibold text-amber-300">
                      विभाग ०२ · {formCards.length} तयार अर्ज संच
                    </p>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-white">
                      मराठी डिजिटल फॉर्म्स व दाखले मसुदे
                    </h3>
                  </div>
                </div>
              </div>
              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-2.5">
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    ST/OBC/SC जात प्रमाणपत्र व स्मार्ट वंशावळ वृक्ष, बहु-व्यक्ती नाव तफावत, कृषी हमीपत्र संच, घरकुल संच (रमाई ५ / शबरी १२), पॅन फोटो-सही व शोकसंदेश पत्रिका.
                  </p>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <span>स्मार्ट वंशावळ</span>
                    <span aria-hidden="true">·</span>
                    <span>ऑटो तारीख</span>
                    <span aria-hidden="true">·</span>
                    <span>स्वच्छ A4 PDF</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onOpenForm(formCards[0].category)}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>फॉर्म भरायला सुरुवात करा</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenGuides}
                    className="text-xs sm:text-sm font-semibold text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    आवश्यक कागदपत्रे
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. COLORFUL POPULAR DIGITAL TOOLS GRID */}
      {toolsEnabled && (
        <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pb-10 sm:pb-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">सर्वाधिक वापरली जाणारी साधने</p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
                लोकप्रिय डिजिटल सेवा टूल्स
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenToolsHub('all')}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-blue-700 dark:text-amber-400 hover:underline cursor-pointer self-start sm:self-auto whitespace-nowrap"
            >
              <span>सर्व ५०+ टूल्स गॅलरी पहा</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5 sm:gap-4">
            {POPULAR_TOOLS.map((tool) => {
              const fee = getToolFee(tool.feeKey);
              const tone = TOOL_TONE_STYLES[tool.tone];
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onOpenSpecificTool(tool.id)}
                  className={`group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-3 py-5 flex flex-col items-center text-center gap-3 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-lg cursor-pointer ${tone.hover}`}
                >
                  <div
                    className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-transform duration-150 group-hover:scale-105 ${tone.pedestal}`}
                  >
                    <ToolLogoIcon toolId={tool.id} className="w-11 h-11" />
                  </div>
                  <div className="space-y-0.5 w-full min-w-0">
                    <div className="text-[13px] font-bold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">
                      {tool.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                      {tool.sub}
                    </div>
                    {fee > 0 && (
                      <div className={`text-[11px] font-extrabold tabular-nums pt-0.5 ${tone.fee}`}>
                        ₹{fee}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. COLORFUL DEPARTMENT-CODED FORMS DIRECTORY */}
      {formCards.length > 0 && (
        <section
          id="home-forms-section"
          className="bg-white dark:bg-slate-900/70 border-y border-slate-200 dark:border-slate-800 py-10 sm:py-14"
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">तयार A4 प्रिंटयोग्य नमुने</p>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
                  मराठी डिजिटल फॉर्म्स व दाखले मसुदे
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenGuides}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-blue-700 dark:text-amber-400 hover:underline cursor-pointer self-start sm:self-auto whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" />
                <span>कागदपत्रे मार्गदर्शक व FAQ</span>
              </button>
            </div>

            {/* Colorful Interactive Department Filter Tabs */}
            <div className="flex flex-wrap gap-2 mb-6">
              {(
                [
                  ['ALL', 'सर्व विभाग'],
                  ['REVENUE', 'महसूल व दाखले'],
                  ['KRUSHI', 'कृषी विभाग'],
                  ['GHARKUL', 'घरकुल व ग्रामपंचायत'],
                  ['PAN', 'पॅन कार्ड'],
                  ['SHOKSANDESH', 'शोकसंदेश पत्रिका']
                ] as Array<[FormDept, string]>
              ).map(([deptId, label]) => {
                const isSelected = activeDept === deptId;
                const activeCls =
                  deptId === 'ALL'
                    ? 'bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 border-slate-900 dark:border-amber-400 shadow-xs'
                    : DEPT_META[deptId].activeTab;
                return (
                  <button
                    key={deptId}
                    type="button"
                    onClick={() => setActiveDept(deptId)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? activeCls
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {filteredFormCards.map((form) => {
                const dm = DEPT_META[form.dept];
                return (
                  <button
                    key={form.category}
                    type="button"
                    onClick={() => onOpenForm(form.category)}
                    className={`group bg-[#f8fafc] dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden text-left flex flex-col justify-between transition-all duration-150 hover:-translate-y-0.5 hover:shadow-lg cursor-pointer ${dm.surface}`}
                  >
                    <div className={`h-1.5 w-full ${dm.topBar}`} aria-hidden="true" />
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          <span className={`font-bold ${dm.action}`}>{dm.label}</span>
                          <span aria-hidden="true">·</span>
                          <span>{form.pagesLabel}</span>
                          {form.fee > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-bold text-slate-800 dark:text-amber-300">
                                ₹{form.fee}
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                          {form.title}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed">
                          {form.subtitle}
                        </p>
                      </div>
                      <div
                        className={`inline-flex items-center gap-1.5 text-xs font-extrabold group-hover:translate-x-0.5 transition-transform ${dm.action}`}
                      >
                        <span>फॉर्म उघडा</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 6. TRUST & GUIDES OVERVIEW */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              १००% ब्राउझरमध्ये सुरक्षित प्रक्रिया
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              तुमचे फोटो, PDF आणि कागदपत्रे कोणत्याही सर्व्हरवर अपलोड होत नाहीत. सर्व काम थेट तुमच्या मोबाईल किंवा कॉम्प्युटरवर सुरक्षित होते.
            </p>
          </div>

          <div className="space-y-2">
            <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              मोबाईल व कॉम्प्युटरवर सोपे काम
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              ड्रॅग-अँड-ड्रॉप अपलोड, Auto / Day / Night मोड आणि ६ आकर्षक रंग थीम्समुळे दिवस-रात्र काम करणे आरामदायी होते.
            </p>
          </div>

          <div className="space-y-2">
            <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              जलद व प्रिंटसाठी अचूक PDF
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              मजकूर भरा, थेट प्रिव्ह्यू तपासा आणि A4 / 4×6 / CR80 आकारात तयार झालेली स्पष्ट प्रत लगेच डाउनलोड किंवा प्रिंट करा.
            </p>
          </div>
        </div>

        {/* Popular Guides Showcase */}
        <div className="mt-10 pt-8 border-t border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
                <Layers className="w-4 h-4 text-blue-700 dark:text-amber-400" />
                <span>महत्त्वाच्या शासकीय योजना व दाखले मार्गदर्शक</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                लागणारी कागदपत्रे, पात्रता निकष व FAQ एकाच ठिकाणी वाचा.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenGuides}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer shrink-0"
            >
              <BookOpen className="w-4 h-4" />
              <span>सर्व १३ मार्गदर्शक वाचा</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              { id: 'domicile', title: 'रहिवासी दाखला (Domicile)', desc: '१५ वर्षांचे पुरावे व अर्ज प्रक्रिया' },
              { id: 'ews', title: 'EWS प्रमाणपत्र (१०%)', desc: 'पात्रता, उत्पन्न व जमीन निकष' },
              { id: 'ladki_bahin', title: 'लाडकी बहीण योजना', desc: 'आवश्यक कागदपत्रे व DBT माहिती' },
              { id: 'pm_kisan', title: 'PM-Kisan सन्मान निधी', desc: 'e-KYC, ७/१२ व नोंदणी गाईड' },
              { id: 'ncl', title: 'नॉन-क्रिमीलेअर (NCL)', desc: '३ वर्षे उत्पन्न व वैधता नियम' },
              { id: 'mahadbt', title: 'MahaDBT शिष्यवृत्ती', desc: 'कागदपत्रे व PDF साईझ टिप्स' },
              { id: 'rent_agreement', title: 'भाडेकरारनामा (Rent)', desc: '११ महिने करार व नोंदणी माहिती' },
              { id: 'ayushman', title: 'आयुष्मान भारत कार्ड', desc: 'पात्रता व PVC प्रिंट माहिती' }
            ].map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => (onOpenGuideById ? onOpenGuideById(g.id) : onOpenGuides())}
                className="text-left p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-amber-400 hover:shadow-sm transition-all cursor-pointer space-y-1"
              >
                <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">{g.title}</div>
                <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">{g.desc}</div>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
