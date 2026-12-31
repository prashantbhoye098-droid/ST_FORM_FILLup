import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Calculator,
  ClipboardList,
  FileText,
  Lock,
  MessageSquareText,
  Receipt,
  Palette,
  Search,
  ShieldCheck,
  Smartphone,
  Wrench
} from 'lucide-react';
import { AdminSettings } from '../types/admin';
import { FormCategory } from '../types/form';
import { CustomerAccountRecord } from '../firebase';
import { AccentTheme, ACCENT_THEMES } from '../utils/theme';
import { ToolLogoIcon } from './DigitalTools/ToolLogoIcons';
import { DigitalToolType } from './DigitalTools/DigitalToolsHub';
import { useLanguage } from '../i18n/LanguageContext';
import { PersonalDeskStrip } from './PersonalDeskStrip';
import { OperatorDashboard } from './OperatorDashboard';
import { SubscriptionGate } from './SubscriptionGate';
import { KRUSHI_FORM_LIST } from '../types/extraForms';
import { HomeBeforeAfterSlider } from './HomeBeforeAfterSlider';
import heroStudioImg from '../assets/images/hero_seva_studio_1798293483540.jpg';
import scanAfterImg from '../assets/images/demo_scan_after_1798293481564.jpg';
import pvcShowcaseImg from '../assets/images/demo_pvc_showcase_1798293483326.jpg';

// Official-channel nonstop jukebox videos (single embeddable videos, not
// playlists) so playback starts here instead of showing "Watch on YouTube"
// for embed-restricted playlist items.
const MUSIC_CATEGORIES = [
  { id: 'marathi', label: 'मराठी', videoId: '9AfASgmj-fs' },
  { id: 'hindi', label: 'हिंदी', videoId: 'yszisrGQsmY' },
  { id: 'khandeshi', label: 'खानदेशी', videoId: 'RjcmfIHnqTw' },
  { id: 'old-songs', label: 'जुनी गाणी', videoId: 'wO_QetZROag' }
] as const;

type MusicCategoryId = (typeof MUSIC_CATEGORIES)[number]['id'];

type ToolFeeKey = keyof NonNullable<AdminSettings['payment']['toolFees']>;

interface FeaturedToolItem {
  id: DigitalToolType;
  name: string;
  sub: string;
  keywords: string;
  feeKey: ToolFeeKey;
}

type FormDept = 'ALL' | 'REVENUE' | 'KRUSHI' | 'GHARKUL' | 'PAN' | 'SHOKSANDESH' | 'RESUME' | 'SCHEME';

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
  customerAccount?: CustomerAccountRecord | null;
  hasActiveSubscription?: boolean;
  onOpenCustomerPortal?: () => void;
  onOpenToolsHub: (
    section?: 'all' | 'crop' | 'image' | 'pdf' | 'design' | 'smart',
    search?: string
  ) => void;
  onOpenSpecificTool: (toolId: DigitalToolType) => void;
  onOpenForm: (category: FormCategory) => void;
  onOpenSevaDesk?: (tab?: 'ledger' | 'ratecard' | 'checklist' | 'calculators') => void;
  onOpenGuides: () => void;
  onOpenGuideById?: (guideId: string) => void;
}

const DEPT_META: Record<
  Exclude<FormDept, 'ALL'>,
  { label: string; dotColor: string; action: string }
> = {
  REVENUE: {
    label: 'महसूल व दाखले',
    dotColor: 'text-blue-700 dark:text-blue-400',
    action: 'text-blue-700 dark:text-blue-300'
  },
  KRUSHI: {
    label: 'कृषी विभाग',
    dotColor: 'text-emerald-700 dark:text-emerald-400',
    action: 'text-emerald-700 dark:text-emerald-300'
  },
  GHARKUL: {
    label: 'घरकुल व ग्रामपंचायत',
    dotColor: 'text-amber-700 dark:text-amber-400',
    action: 'text-amber-700 dark:text-amber-300'
  },
  PAN: {
    label: 'पॅन कार्ड',
    dotColor: 'text-indigo-700 dark:text-indigo-400',
    action: 'text-indigo-700 dark:text-indigo-300'
  },
  SHOKSANDESH: {
    label: 'शोकसंदेश पत्रिका',
    dotColor: 'text-rose-700 dark:text-rose-400',
    action: 'text-rose-700 dark:text-rose-300'
  },
  RESUME: {
    label: 'रेझ्युमे / बायोडाटा',
    dotColor: 'text-slate-700 dark:text-slate-300',
    action: 'text-slate-900 dark:text-amber-300'
  },
  SCHEME: {
    label: 'योजना ऑफलाइन फॉर्म',
    dotColor: 'text-orange-700 dark:text-orange-400',
    action: 'text-orange-700 dark:text-orange-300'
  }
};

const DEPT_LABEL_HI: Record<string, string> = { REVENUE: 'राजस्व व प्रमाणपत्र', KRUSHI: 'कृषि विभाग', GHARKUL: 'आवास व ग्राम पंचायत', PAN: 'पैन कार्ड', SHOKSANDESH: 'शोक संदेश पत्रिका', RESUME: 'रिज्यूमे / बायोडाटा', SCHEME: 'योजना ऑफलाइन फॉर्म' };
const DEPT_LABEL_EN: Record<string, string> = { REVENUE: 'Revenue & Certificates', KRUSHI: 'Agriculture Dept', GHARKUL: 'Housing & Gram Panchayat', PAN: 'PAN Card', SHOKSANDESH: 'Condolence Card', RESUME: 'Resume / Biodata', SCHEME: 'Scheme Offline Forms' };
const POPULAR_TOOLS: FeaturedToolItem[] = [
  {
    id: 'doc-scanner',
    name: 'AI Document Scanner',
    sub: 'ऑटो सरळ, ID Front-Back व A4',
    keywords: 'scanner crop xerox document aadhaar id front back a4 straighten deskew',
    feeKey: 'docScannerFee'
  },
  {
    id: 'pvc-crop',
    name: 'PVC Auto Crop',
    sub: 'आधार / पॅन स्मार्ट कार्ड',
    keywords: 'pvc card aadhar pan voter',
    feeKey: 'pvcCropFee'
  },
  {
    id: 'pdf-compress',
    name: 'Compress PDF Pro+',
    sub: '20KB–10MB · Keeps Text',
    keywords:
      'compress pdf keeps text reduce resize kb mb 20kb 50kb 100kb 200kb 500kb 1mb 2mb 5mb 10mb mahadbt',
    feeKey: 'pdfCompressFee'
  },
  {
    id: 'passport',
    name: 'Passport Photo',
    sub: '4×6 व A4 फोटो शीट',
    keywords: 'passport photo sheet print',
    feeKey: 'passportFee'
  },
  {
    id: 'bg-remover',
    name: 'Remove BG',
    sub: 'फोटो बॅकग्राउंड काढा',
    keywords: 'remove bg background eraser',
    feeKey: 'bgRemoverFee'
  },
  {
    id: 'jpg-to-pdf',
    name: 'JPG To PDF',
    sub: 'फोटोंची एकत्र A4 PDF',
    keywords: 'jpg png image to pdf',
    feeKey: 'jpgToPdfFee'
  },
  {
    id: 'pdf-merge-split',
    name: 'Merge & Split PDF',
    sub: 'जोडा, वेगळे करा, फिरवा',
    keywords: 'merge split delete rotate pdf',
    feeKey: 'pdfMergeSplitFee'
  },
  {
    id: 'photo-resizer',
    name: 'Photo Crop & Resize',
    sub: 'Pixels व अचूक KB',
    keywords: 'photo crop resize kb',
    feeKey: 'photoResizerFee'
  },
  {
    id: 'photo-sig-joiner',
    name: 'Photo & Sign Join',
    sub: 'नाव-तारीख DOP व सही',
    keywords: 'photo signature dop name date',
    feeKey: 'photoSigJoinerFee'
  },
  {
    id: 'marriage-biodata',
    name: 'Marriage Biodata',
    sub: 'सुबक विवाह परिचय पत्र',
    keywords: 'marriage biodata vivah',
    feeKey: 'creativeStudioFee'
  },
  {
    id: 'resume-maker',
    name: 'Pro Resume Maker',
    sub: 'व्यावसायिक CV PDF',
    keywords: 'resume cv job biodata',
    feeKey: 'creativeStudioFee'
  },
  {
    id: 'payment-qr-maker',
    name: 'Payment Lock QR',
    sub: 'फिक्स रक्कम UPI QR',
    keywords: 'upi qr payment lock phonepe',
    feeKey: 'photoPrintFee'
  }
];

const SECONDARY_DIRECTORY_TOOLS = POPULAR_TOOLS.slice(3);

const EXTRA_SEARCH_TOOLS: FeaturedToolItem[] = [
  { id: 'pdf-to-jpg', name: 'PDF To JPG', sub: 'पाने हाय-क्वालिटी इमेज', keywords: 'pdf to jpg image', feeKey: 'pdfToJpgFee' },
  { id: 'pdf-increase', name: 'PDF Size Increaser', sub: 'किमान KB वाढवा', keywords: 'increase pdf size kb', feeKey: 'pdfIncreaseFee' },
  { id: 'notary-photo', name: 'Notary Photo Maker', sub: 'नोटरी स्टॅम्प व तारीख', keywords: 'notary stamp photo', feeKey: 'photoPrintFee' },
  { id: 'joint-photo', name: 'Joint Photo Maker', sub: 'कुटुंब २-फोटो जॉईन', keywords: 'joint couple photo', feeKey: 'photoPrintFee' },
  { id: 'photo-print-sheet', name: '4×6 व A4 Photo Print', sub: 'कट-लाईन्ससह फोटो शीट', keywords: '4x6 a4 photo print', feeKey: 'photoPrintFee' },
  { id: 'document-album', name: 'Document Album', sub: 'एक PDF कागदपत्र संच', keywords: 'document album pdf', feeKey: 'photoPrintFee' },
  { id: 'id-card-maker', name: 'Pro ID Maker', sub: 'CR80 ओळखपत्र', keywords: 'id card maker school', feeKey: 'creativeStudioFee' },
  { id: 'application-maker', name: 'Application Maker', sub: 'मराठी अर्ज मसुदे', keywords: 'application arj letter', feeKey: 'creativeStudioFee' },
  { id: 'poster-maker', name: 'Shop Poster Maker', sub: 'प्रमोशन व बॅनर', keywords: 'poster banner shop', feeKey: 'creativeStudioFee' },
  { id: 'img-compress', name: 'Compress Image', sub: 'JPG/PNG/WEBP बॅच', keywords: 'compress image photo batch', feeKey: 'imageProFee' },
  { id: 'img-convert', name: 'Image Converter', sub: 'PNG ↔ JPG ↔ WEBP', keywords: 'convert image png jpg webp', feeKey: 'imageProFee' },
  { id: 'barcode-generator', name: 'Barcode Generator', sub: 'PNG व SVG बारकोड', keywords: 'barcode generator code128', feeKey: 'utilitiesFee' },
  { id: 'zip-maker', name: 'ZIP Maker / Extractor', sub: 'फाईल्स एकत्र करा किंवा उघडा', keywords: 'zip maker unzip extract', feeKey: 'utilitiesFee' },
  { id: 'password-generator', name: 'Password Generator', sub: 'सुरक्षित पासवर्ड', keywords: 'password generator', feeKey: 'utilitiesFee' },
  { id: 'pdf-unlock', name: 'Unlock PDF', sub: 'लॉक PDF उघडा', keywords: 'unlock pdf password aadhar', feeKey: 'pdfProFee' },
  { id: 'pdf-watermark', name: 'Add Watermark PDF', sub: 'मजकूर वॉटरमार्क', keywords: 'watermark pdf', feeKey: 'pdfProFee' },
  { id: 'ai-translator', name: 'AI मराठी↔इंग्रजी भाषांतर', sub: 'शासकीय भाषा व सुधारणा', keywords: 'ai translator marathi english polish', feeKey: 'utilitiesFee' },
  { id: 'gov-draft-suite', name: 'सरकारी मसुदे (Domicile/EWS)', sub: 'रहिवासी, NCL, भाडेकरार व ७/१२', keywords: 'domicile ews ncl rent agreement farmer satbara pikvima varas', feeKey: 'creativeStudioFee' },
  { id: 'bill-receipt-maker', name: 'Bill / पावती मेकर', sub: 'GST/Non-GST बिल PDF', keywords: 'bill receipt invoice gst paavti', feeKey: 'creativeStudioFee' },
  { id: 'rate-card-maker', name: 'सेवा दरपत्रक पोस्टर', sub: 'दुकानाचे A4 रेट कार्ड PNG', keywords: 'rate card poster darpatrak', feeKey: 'creativeStudioFee' },
  { id: 'smart-calculators', name: 'स्मार्ट कॅल्क्युलेटर्स', sub: 'वय, गुंठे-एकर व EMI', keywords: 'age dob land guntha acre hectare emi interest', feeKey: 'utilitiesFee' },
  { id: 'form-checklist-validator', name: 'चेकलिस्ट व Validator', sub: 'PAN/आधार/IFSC तपासणी', keywords: 'checklist validator pan aadhaar ifsc mobile', feeKey: 'utilitiesFee' },
  { id: 'marathi-typing-tool', name: 'मराठी टायपिंग पॅड', sub: 'इंग्रजी → मराठी युनिकोड', keywords: 'marathi typing phonetic unicode', feeKey: 'utilitiesFee' },
  { id: 'font-converter', name: 'मराठी फॉन्ट कन्व्हर्टर', sub: 'KrutiDev / ShreeLipi ↔ Unicode', keywords: 'font converter krutidev shreelipi unicode marathi hindi', feeKey: 'utilitiesFee' },
  { id: 'festival-poster-maker', name: 'सण व ऑफर पोस्टर मेकर', sub: 'दिवाळी, गुढीपाडवा, जयंती व ऑफर', keywords: 'festival offer poster diwali gudhipadwa shivjayanti ambedkar whatsapp banner', feeKey: 'creativeStudioFee' },
  { id: 'whatsapp-rate-docs', name: 'WhatsApp दर व कागदपत्र यादी', sub: 'ग्राहकाला दर + कागदपत्रे एका क्लिकमध्ये', keywords: 'whatsapp rate dar documents checklist kagdatpatra message customer list', feeKey: 'utilitiesFee' },
  { id: 'customer-work-tracker', name: 'ग्राहक काम ट्रॅकर', sub: 'काम, बाकी रक्कम व स्थिती', keywords: 'customer work tracker register pending baki token whatsapp', feeKey: 'utilitiesFee' },
  { id: 'deadline-reminders', name: 'Deadline / आठवण', sub: 'योजना शेवटची तारीख आठवण', keywords: 'deadline reminder aathvan last date scheme', feeKey: 'utilitiesFee' },
  { id: 'portal-photo-presets', name: 'Portal फोटो / सही Presets', sub: 'MahaDBT, SSC, UPSC, PAN साईझ', keywords: 'portal photo signature preset mahadbt ssc upsc pan kb size', feeKey: 'photoResizerFee' },
  { id: 'quick-qr-generator', name: 'झटपट QR जनरेटर', sub: 'मजकूर, लिंक व UPI QR', keywords: 'quick qr generator text link upi', feeKey: 'utilitiesFee' }
];

const HOME_TOOL_I18N: Record<string, { en: [string, string]; hi: [string, string] }> = {
  'ai-translator': { en: ['AI Marathi↔English Translator', 'Official language & polish'], hi: ['AI मराठी↔अंग्रेज़ी अनुवादक', 'सरकारी भाषा व सुधार'] },
  'gov-draft-suite': { en: ['Government Drafts (Domicile/EWS)', 'Residence, NCL, rent agreement & 7/12'], hi: ['सरकारी ड्राफ्ट (Domicile/EWS)', 'निवास, NCL, किराया करार व ७/१२'] },
  'bill-receipt-maker': { en: ['Bill / Receipt Maker', 'GST/Non-GST bill PDF'], hi: ['बिल / रसीद मेकर', 'GST/Non-GST बिल PDF'] },
  'rate-card-maker': { en: ['Service Rate Card Poster', 'Shop A4 rate card PNG'], hi: ['सेवा रेट कार्ड पोस्टर', 'दुकान का A4 रेट कार्ड PNG'] },
  'smart-calculators': { en: ['Smart Calculators', 'Age, guntha-acre & EMI'], hi: ['स्मार्ट कैलकुलेटर', 'उम्र, गुंठा-एकड़ व EMI'] },
  'form-checklist-validator': { en: ['Checklist & Validator', 'PAN/Aadhaar/IFSC verification'], hi: ['चेकलिस्ट व Validator', 'PAN/आधार/IFSC जांच'] },
  'marathi-typing-tool': { en: ['Marathi Typing Pad', 'English → Marathi Unicode'], hi: ['मराठी टाइपिंग पैड', 'अंग्रेज़ी → मराठी यूनिकोड'] },
  'font-converter': { en: ['Marathi Font Converter', 'KrutiDev / ShreeLipi ↔ Unicode'], hi: ['मराठी फॉन्ट कन्वर्टर', 'KrutiDev / ShreeLipi ↔ Unicode'] },
  'festival-poster-maker': { en: ['Festival & Offer Poster Maker', 'Diwali, Gudhipadwa, Jayanti & offers'], hi: ['त्योहार व ऑफर पोस्टर मेकर', 'दिवाली, गुड़ीपाड़वा, जयंती व ऑफर'] },
  'whatsapp-rate-docs': { en: ['WhatsApp Rate & Document List', 'Send rate + documents in one click'], hi: ['WhatsApp दर व दस्तावेज़ सूची', 'ग्राहक को दर + दस्तावेज़ एक क्लिक में'] },
  'customer-work-tracker': { en: ['Customer Work Tracker', 'Works, pending amount & status'], hi: ['ग्राहक काम ट्रैकर', 'काम, बाकी रकम व स्थिति'] },
  'deadline-reminders': { en: ['Deadline / Reminders', 'Scheme last-date reminders'], hi: ['Deadline / रिमाइंडर', 'योजना अंतिम तिथि रिमाइंडर'] },
  'portal-photo-presets': { en: ['Portal Photo / Signature Presets', 'MahaDBT, SSC, UPSC, PAN sizes'], hi: ['Portal फोटो / हस्ताक्षर Presets', 'MahaDBT, SSC, UPSC, PAN साइज़'] },
  'quick-qr-generator': { en: ['Quick QR Generator', 'Text, link & UPI QR'], hi: ['झटपट QR जनरेटर', 'टेक्स्ट, लिंक व UPI QR'] },
  'photo-print-sheet': { en: ['4×6 & A4 Photo Print', 'Photo sheet with cut lines'], hi: ['4×6 व A4 फोटो प्रिंट', 'कट-लाइन सहित फोटो शीट'] }
};
const ALL_HOME_TOOLS = [...POPULAR_TOOLS, ...EXTRA_SEARCH_TOOLS];

interface QuickCombo {
  index: string;
  title: string;
  subtitle: string;
  steps: { label: string; toolId?: DigitalToolType; formCategory?: FormCategory }[];
}

const QUICK_COMBOS: QuickCombo[] = [
  {
    index: '01',
    title: 'आधार व ओळखपत्र डेस्क',
    subtitle: 'वाकडा फोटो सरळ करा, PVC Front/Back सेट करा व पोर्टलसाठी PDF लहान करा.',
    steps: [
      { label: 'AI Scanner', toolId: 'doc-scanner' },
      { label: 'PVC Front/Back', toolId: 'pvc-crop' },
      { label: 'PDF 200KB', toolId: 'pdf-compress' }
    ]
  },
  {
    index: '02',
    title: 'ऑनलाईन अर्ज फोटो संच',
    subtitle: 'बॅकग्राउंड स्वच्छ करून नाव-तारीखसह पासपोर्ट फोटो व सही एकत्र जोडा.',
    steps: [
      { label: 'Remove BG', toolId: 'bg-remover' },
      { label: 'Passport Photo', toolId: 'passport' },
      { label: 'Photo + Sign', toolId: 'photo-sig-joiner' }
    ]
  },
  {
    index: '03',
    title: 'महसूल दाखला अर्ज संच',
    subtitle: 'जात, उत्पन्न व स्वघोषणापत्र मसुदे तयार करून स्वच्छ A4 प्रिंट काढा.',
    steps: [
      { label: 'उत्पन्न प्रपत्र-अ', formCategory: 'INCOME_DECLARATION' },
      { label: 'ST जात संच', formCategory: 'ST_CASTE' },
      { label: 'स्वघोषणापत्रे', formCategory: 'SELF_DECLARATIONS_16' }
    ]
  }
];

export const HomePage: React.FC<HomePageProps> = ({
  adminSettings,
  accentTheme,
  onSelectAccentTheme,
  customerAccount = null,
  hasActiveSubscription = false,
  onOpenCustomerPortal,
  onOpenToolsHub,
  onOpenSpecificTool,
  onOpenForm,
  onOpenSevaDesk,
  onOpenGuides,
  onOpenGuideById
}) => {
  const { t, lang } = useLanguage();
  const L = (mr: string, hi: string, en: string) => (lang === 'en' ? en : lang === 'hi' ? hi : mr);
  const homeToolName = (tool: FeaturedToolItem) => (lang !== 'mr' && HOME_TOOL_I18N[tool.id]?.[lang]?.[0]) || tool.name;
  const homeToolSub = (tool: FeaturedToolItem) => (lang !== 'mr' && HOME_TOOL_I18N[tool.id]?.[lang]?.[1]) || tool.sub;
  const [searchQuery, setSearchQuery] = useState('');
  const [activeDept, setActiveDept] = useState<FormDept>('ALL');
  const [selectedForm, setSelectedForm] = useState<FormCategory | null>(null);
  const [activeMusicCategory, setActiveMusicCategory] = useState<MusicCategoryId>('marathi');
  const activeMusic =
    MUSIC_CATEGORIES.find((category) => category.id === activeMusicCategory) ?? MUSIC_CATEGORIES[0];
  const krushiInfoRef = useRef<HTMLDivElement | null>(null);

  // Krushi (agriculture) forms ONLY: a single click/tap must stay on the
  // information panel so the operator can read it. The fill workspace opens
  // only on double click/tap or the explicit "फॉर्म भरा →" button.
  const showKrushiInfo = () => {
    setActiveDept('KRUSHI');
    setSelectedForm('KRUSHI_FORMS');
    setSearchQuery('');
  };
  const selectOrOpenForm = (form: FormSuiteCard) => {
    if (form.dept === 'KRUSHI') showKrushiInfo();
    else onOpenForm(form.category);
  };

  // Keep the info panel in view and readable until the user acts; no
  // auto-navigation or timeout ever closes it.
  useEffect(() => {
    if (selectedForm === 'KRUSHI_FORMS') {
      krushiInfoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [selectedForm]);

  const paymentActive = Boolean(adminSettings.payment.isPaymentSystemActive);
  const toolPaymentsActive = paymentActive && adminSettings.payment.toolFeesEnabled !== false;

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
        title: L('अनुसूचित जमाती (ST) जात प्रमाणपत्र व वंशावळ', 'अनुसूचित जनजाति (ST) जाति प्रमाणपत्र व वंशावली', 'Scheduled Tribe (ST) Caste Certificate & Genealogy'),
        subtitle: L('प्रपत्र-१ ते ५, नमुना ३ स्मार्ट वंशावळ वृक्ष, बहु-व्यक्ती नाव तफावत व शपथपत्र.', 'प्रपत्र-१ से ५, नमूना ३ स्मार्ट वंशावली वृक्ष, नाम अंतर व शपथपत्र।', 'Forms 1–5, Sample 3 smart family tree, name-variation & affidavit.'),
        pagesLabel: L('६ पाने', '६ पेज', '6 pages'),
        fee: paymentActive ? docFees.stCasteFee : 0,
        keywords: 'st caste tribe vanshaval jat pramanpatra mahsul revenue',
        enabled: adminSettings.tabs.stFormEnabled ?? true
      },
      {
        category: 'OBC_SC_CASTE' as FormCategory,
        dept: 'REVENUE' as const,
        title: L('OBC / SC / VJNT / SBC जात प्रमाणपत्र', 'OBC / SC / VJNT / SBC जाति प्रमाणपत्र', 'OBC / SC / VJNT / SBC Caste Certificate'),
        subtitle: L('अर्ज, परिशिष्ट, नमुना २ व ३ आणि स्मार्ट वंशावळीसह संपूर्ण ७ पानी मसुदा.', 'आवेदन, परिशिष्ट, नमूना २ व ३ और स्मार्ट वंशावली सहित पूरा ७ पेज ड्राफ्ट।', 'Application, annexures, Samples 2 & 3 and smart genealogy — full 7-page draft.'),
        pagesLabel: L('७ पाने', '७ पेज', '7 pages'),
        fee: paymentActive ? docFees.obcScFee : 0,
        keywords: 'obc sc vjnt sbc non creamy layer caste mahsul',
        enabled: adminSettings.tabs.obcFormEnabled ?? true
      },
      {
        category: 'INCOME_DECLARATION' as FormCategory,
        dept: 'REVENUE' as const,
        title: L('उत्पन्नाचा दाखला — प्रपत्र-अ', 'आय प्रमाणपत्र — प्रपत्र-अ', 'Income Certificate — Form-A'),
        subtitle: L('मागील ३ वर्षांच्या उत्पन्नाचा अचूक ऑटो-बेरीज तक्ता व स्वघोषणापत्र.', 'पिछले ३ वर्षों की आय की सटीक ऑटो-योग तालिका व स्वघोषणा।', 'Exact auto-total table of last 3 years income & self-declaration.'),
        pagesLabel: L('१ पान', '१ पेज', '1 page'),
        fee: paymentActive ? docFees.incomeFee : 0,
        keywords: 'income certificate utpann prapatra mahsul',
        enabled: adminSettings.tabs.incomeFormEnabled ?? true
      },
      {
        category: 'SELF_DECLARATIONS_16' as FormCategory,
        dept: 'REVENUE' as const,
        title: L('स्वयं घोषणापत्रे (१८ विविध नमुने)', 'स्वयं घोषणापत्र (१८ विभिन्न नमूने)', 'Self-Declarations (18 formats)'),
        subtitle: L('रहिवास, विधवा, आरटीएस-२०१९ लाभ न घेतल्याचे, प्रपत्र-ब स्वयं-साक्षांकन व इतर.', 'निवास, विधवा, RTS-2019 लाभ न लेने, प्रपत्र-ब स्व-सत्यापन व अन्य।', 'Residence, widow, RTS-2019 no-benefit, Form-B self-attestation & more.'),
        pagesLabel: L('१८ नमुने', '१८ नमूने', '18 formats'),
        fee: paymentActive ? docFees.selfDeclFee : 0,
        keywords: 'self declaration rahivas vidhva vibhakt shauchalay prapatra b rts 2019',
        enabled: adminSettings.tabs.selfDeclFormEnabled ?? true
      },
      {
        category: 'KRUSHI_FORMS' as FormCategory,
        dept: 'KRUSHI' as const,
        title: L('कृषी विभाग — हमीपत्र व संमतीपत्र संच', 'कृषि विभाग — हमीपत्र व सहमति पत्र सेट', 'Agriculture Dept — Undertaking & Consent Set'),
        subtitle: L('ट्रॅक्टर/औजारे हमीपत्र, घटक बदल, कांदाचाळ (३ पाने), सामाईक संमतीपत्र व पीक विमा.', 'ट्रैक्टर/औजार हमीपत्र, घटक बदलाव, प्याज भंडारण (३ पेज), सामूहिक सहमति व फसल बीमा।', 'Tractor/implement undertaking, component change, onion storage (3 pages), joint consent & crop insurance.'),
        pagesLabel: L('७ नमुने', '७ नमूने', '7 formats'),
        fee: paymentActive ? (docFees.krushiFee ?? 10) : 0,
        keywords: 'krushi agriculture tractor mahadbt kandachal onion birsa munda pik vima sammatipatr hamipatr',
        enabled: adminSettings.tabs.krushiFormEnabled ?? true
      },
      {
        category: 'GHARKUL_FORMS' as FormCategory,
        dept: 'GHARKUL' as const,
        title: L('घरकुल व ग्रामपंचायत योजना संच', 'आवास व ग्राम पंचायत योजना सेट', 'Housing & Gram Panchayat Scheme Set'),
        subtitle: L('रमाई/शबरी घरकुल अंतिम हप्ता व पूर्णत्व (५ पाने) आणि शबरी प्रस्ताव (१२ पाने).', 'रमाई/शबरी आवास अंतिम किस्त व पूर्णता (५ पेज) और शबरी प्रस्ताव (१२ पेज)।', 'Ramai/Shabari housing final instalment & completion (5 pages) and Shabari proposal (12 pages).'),
        pagesLabel: L('५ / १२ पाने', '५ / १२ पेज', '5 / 12 pages'),
        fee: paymentActive ? (docFees.gharkulFee ?? 20) : 0,
        keywords: 'gharkul ramai shabari awas grampanchayat prastav purnatva',
        enabled: adminSettings.tabs.gharkulFormEnabled ?? true
      },
      {
        category: 'PAN_CARD_49A' as FormCategory,
        dept: 'PAN' as const,
        title: L('पॅन कार्ड (PAN Form 49A / CR-01)', 'पैन कार्ड (PAN Form 49A / CR-01)', 'PAN Card (PAN Form 49A / CR-01)'),
        subtitle: L('२-पानी अर्जावर ड्रॅग-अँड-ड्रॉपद्वारे फोटो व स्वाक्षरी अचूक जागी पेस्ट करा.', '२-पेज आवेदन पर ड्रैग-एंड-ड्रॉप से फोटो व हस्ताक्षर सही जगह चिपकाएं।', 'Paste photo & signature at exact spots on the 2-page form via drag-and-drop.'),
        pagesLabel: L('२ पाने', '२ पेज', '2 pages'),
        fee: paymentActive ? docFees.panCardFee : 0,
        keywords: 'pan card 49a correction photo sign',
        enabled: adminSettings.tabs.panFormEnabled ?? true
      },
      {
        category: 'SHOKSANDESH' as FormCategory,
        dept: 'SHOKSANDESH' as const,
        title: L('शोकसंदेश पत्रिका मेकर (B&W A4)', 'शोक संदेश पत्रिका मेकर (B&W A4)', 'Condolence Card Maker (B&W A4)'),
        subtitle: L('स्टायलिश मराठी फॉन्ट, फोटो व एका A4 पानावर १/२/४/६ पत्रिका कापण्याच्या रेषेसह.', 'स्टाइलिश मराठी फॉन्ट, फोटो व एक A4 पेज पर १/२/४/६ पत्रिका कट-लाइन सहित।', 'Stylish Marathi fonts, photo and 1/2/4/6 cards on one A4 page with cut lines.'),
        pagesLabel: L('A4 ४/६ पत्रिका', 'A4 ४/६ पत्रिका', 'A4 4/6 cards'),
        fee: paymentActive ? (docFees.shoksandeshFee ?? 10) : 0,
        keywords: 'shoksandesh patrika dashkriya mourning black white a4 print',
        enabled: adminSettings.tabs.shoksandeshEnabled ?? true
      },
      {
        category: 'RESUME' as FormCategory,
        dept: 'RESUME' as const,
        title: L('रेझ्युमे / बायोडाटा मेकर (A4 + फोटो)', 'रिज्यूमे / बायोडाटा मेकर (A4 + फोटो)', 'Resume / Biodata Maker (A4 + Photo)'),
        subtitle: L('लाभार्थ्याची संपूर्ण माहिती, शैक्षणिक तक्ता, कौशल्ये व पासपोर्ट फोटोसह स्वच्छ A4 PDF.', 'पूरी जानकारी, शिक्षा तालिका, कौशल व पासपोर्ट फोटो सहित साफ A4 PDF।', 'Clean A4 PDF with full details, education table, skills & passport photo.'),
        pagesLabel: L('१ पान A4', '१ पेज A4', '1 page A4'),
        fee: paymentActive ? (docFees.resumeFee ?? 10) : 0,
        keywords: 'resume biodata cv job application photo academic qualification a4',
        enabled: adminSettings.tabs.resumeEnabled ?? true
      },
      {
        category: 'SCHEME_FORMS' as FormCategory,
        dept: 'SCHEME' as const,
        title: L('महाराष्ट्र ऑफलाइन योजना फॉर्म', 'महाराष्ट्र ऑफलाइन योजना फॉर्म', 'Maharashtra Offline Scheme Forms'),
        subtitle: L('शिक्षण/MahaDBT, महिला, कृषी, महसूल, पेन्शन, घरकुल, रेशन व मतदान — वेगळ्या विभागांत टाईप करून A4 प्रिंट अर्ज/मसुदे.', 'शिक्षा/MahaDBT, महिला, कृषि, राजस्व, पेंशन, आवास, राशन व मतदान — अलग विभागों में टाइप करके A4 प्रिंट आवेदन/मसुदे.', 'Education/MahaDBT, women, agriculture, revenue, pension, housing, ration & voter — type-and-print A4 drafts in separate departments.'),
        pagesLabel: L('३४ नमुने', '३४ नमूने', '34 formats'),
        fee: 0,
        keywords: 'mahadbt scholarship ladki bahin pm kisan gharkul ration voter pension scheme offline form yojana',
        enabled: true
      }
    ].filter((c) => c.enabled);
  }, [adminSettings, paymentActive, lang]);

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
          (item) =>
            item.name.toLowerCase().includes(q) ||
            item.sub.toLowerCase().includes(q) ||
            item.keywords.includes(q)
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
      selectOrOpenForm(searchResults.forms[0]);
      return;
    }
    if (toolsEnabled) {
      onOpenToolsHub('all', q);
    }
  };

  const scannerFee = getToolFee('docScannerFee');
  const pvcFee = getToolFee('pvcCropFee');
  const compressFee = getToolFee('pdfCompressFee');

  return (
    <div className="mauli-home studio-page w-full flex-1 bg-[#f4f6fb] dark:bg-[#070d1a] text-slate-900 dark:text-slate-100 transition-colors">
      {/* 1. EDITORIAL SAHYADRI NAVY & BRASS HERO */}
      <section className="brand-hero studio-hero text-white relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 hero-architectural-grid pointer-events-none opacity-80"
        />
        <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Copy, Search & Single Focal CTA */}
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6 text-left">
              <p className="studio-kicker inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs sm:text-[13px] font-bold text-amber-200 backdrop-blur-md">
                {t.home.heroKicker}
              </p>

              <h1 className="font-editorial text-[clamp(2.15rem,4.6vw,3.9rem)] font-black leading-[1.18] tracking-normal text-white [text-wrap:balance]">
                {t.home.heroTitle}
              </h1>

              <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl">
                {t.home.heroDesc}
              </p>

              {/* Instant Live Search Bar */}
              <form onSubmit={handleSearchSubmit} className="studio-search relative max-w-2xl">
                <Search className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.home.searchPlaceholder}
                  className="w-full pl-12 pr-24 sm:pr-32 py-4 min-h-[58px] rounded-2xl bg-white/95 backdrop-blur text-slate-900 placeholder:text-slate-500 text-sm sm:text-base font-semibold shadow-[0_24px_50px_-20px_rgba(0,0,0,0.65)] border border-white/60 focus:outline-none focus:ring-4 focus:ring-orange-500/40"
                />
                <button
                  type="submit"
                  className="studio-cta absolute right-2 top-1/2 -translate-y-1/2 px-5 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  {t.home.searchBtn}
                </button>

                {searchResults && (
                  <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 text-left overflow-hidden z-30 max-h-80 overflow-y-auto">
                    {searchResults.tools.length === 0 && searchResults.forms.length === 0 ? (
                      <div className="p-4 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
                        <span>{t.home.noDirectMatch}</span>
                        {toolsEnabled && (
                          <button
                            type="button"
                            onClick={() => onOpenToolsHub('all', searchQuery)}
                            className="text-blue-700 dark:text-sky-400 font-bold underline cursor-pointer"
                          >
                            {t.home.searchAllTools}
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {searchResults.forms.map((f) => (
                          <button
                            key={f.category}
                            type="button"
                            onClick={() => selectOrOpenForm(f)}
                            onDoubleClick={() => { if (f.dept === 'KRUSHI') onOpenForm(f.category); }}
                            className="w-full px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between gap-3 text-left cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate">{f.title}</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {t.home.formLabel} · {f.pagesLabel}{f.dept === 'KRUSHI' ? ` · ${L('माहितीसाठी एकदा टॅप, उघडण्यासाठी डबल टॅप','जानकारी के लिए एक टैप, खोलने के लिए डबल टैप','Single tap for info, double tap to open')}` : ''}
                              </div>
                            </div>
                            <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                          </button>
                        ))}
                        {searchResults.tools.map((toolItem) => (
                          <button
                            key={toolItem.id}
                            type="button"
                            onClick={() => onOpenSpecificTool(toolItem.id)}
                            className="w-full px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-3 text-left cursor-pointer"
                          >
                            <ToolLogoIcon toolId={toolItem.id} className="w-8 h-8 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold truncate">{homeToolName(toolItem)}</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {t.home.toolLabel} · {homeToolSub(toolItem)}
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

              {/* Primary CTA + Quiet Secondary Link */}
              <div className="flex flex-wrap items-center gap-5 pt-1">
                {toolsEnabled && (
                  <button
                    type="button"
                    onClick={() => onOpenToolsHub('all')}
                    className="studio-cta inline-flex items-center justify-center gap-2 px-7 py-3.5 min-h-[52px] rounded-2xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white font-black text-sm shadow-[0_18px_36px_-12px_rgba(249,115,22,0.95)] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Wrench className="w-4 h-4" />
                    <span>{t.home.openToolsCta}</span>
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
                    className="inline-flex items-center gap-1.5 px-5 py-3 min-h-[52px] rounded-2xl bg-white/95 backdrop-blur hover:bg-orange-50 text-slate-950 text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap shadow-md"
                  >
                    <FileText className="w-4 h-4" />
                    <span>{t.home.viewFormsCta}</span>
                  </button>
                )}
                {onOpenSevaDesk && (
                  <button
                    type="button"
                    onClick={() => onOpenSevaDesk('ledger')}
                    className="inline-flex items-center gap-1.5 px-5 py-3 min-h-[52px] rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur-md text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Briefcase className="w-4 h-4 text-amber-300" />
                    <span>{L('सेवा डेस्क प्रो','सेवा डेस्क प्रो','Seva Desk Pro')}</span>
                  </button>
                )}
              </div>

              {/* Compact website colour picker (home page) — one slim row on mobile */}
              <div className="rounded-2xl border border-white/20 bg-white/10 backdrop-blur-md px-2.5 py-2 sm:p-3 shadow-[0_18px_40px_-24px_rgba(0,0,0,0.9)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black text-white min-w-0">
                    <span className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center shrink-0">
                      <Palette className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 text-white" />
                    </span>
                    <span className="truncate">{L('वेबसाइटचा रंग बदला','वेबसाइट का रंग बदलें','Change website colour')}</span>
                    <span className="hidden min-[420px]:inline text-[11px] font-bold text-amber-300 truncate">
                      · {ACCENT_THEMES.find((item) => item.id === accentTheme)?.label}
                    </span>
                  </span>
                  <span className="hidden sm:inline text-[11px] font-bold text-amber-300 shrink-0">
                    {L('निवड आपोआप सेव्ह होते','चयन अपने आप सेव होता है','Choice is saved automatically')}
                  </span>
                </div>
                <div className="flex flex-nowrap sm:flex-wrap gap-1.5 sm:gap-2 mt-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label={L('वेबसाइटचा रंग निवडा','वेबसाइट का रंग चुनें','Choose website colour')}>
                  {ACCENT_THEMES.map((themeItem) => {
                    const isSelected = accentTheme === themeItem.id;
                    return (
                      <button
                        key={themeItem.id}
                        type="button"
                        onClick={() => onSelectAccentTheme(themeItem.id)}
                        className={`relative inline-flex items-center justify-center sm:justify-start gap-1.5 min-h-[40px] min-w-[40px] sm:min-h-[38px] px-0 sm:px-2.5 py-1.5 rounded-full sm:rounded-xl text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap border shrink-0 ${
                          isSelected
                            ? 'bg-white text-slate-950 border-amber-300 ring-2 ring-amber-400 shadow-md'
                            : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                        }`}
                        aria-pressed={isSelected}
                        aria-label={themeItem.label}
                        title={themeItem.label}
                      >
                        <span
                          className="w-7 h-7 sm:w-5 sm:h-5 rounded-full shrink-0 border-2 border-white/70 shadow flex items-center justify-center text-[11px] text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.8)]"
                          style={{ background: themeItem.heroPreview }}
                          aria-hidden="true"
                        >
                          {isSelected ? '✓' : ''}
                        </span>
                        <span className="hidden sm:inline">{themeItem.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Bespoke Leica-Grade Studio Visual */}
            <div className="lg:col-span-5 flex">
              <div className="studio-hero-frame relative w-full rounded-[28px] overflow-hidden border border-white/25 shadow-[0_36px_80px_-28px_rgba(0,0,0,0.85)] bg-slate-900 min-h-[260px] lg:min-h-[400px] ring-1 ring-white/10">
                <img
                  src={heroStudioImg}
                  alt={t.home.heroImgAlt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent flex flex-col justify-end p-6">
                  <p className="text-xs font-semibold text-amber-300">{t.home.heroImgKicker}</p>
                  <p className="font-editorial text-lg sm:text-xl font-bold text-white leading-snug mt-0.5">
                    {t.home.heroImgTitle}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PERSONALIZED 'माझे सेवा केंद्र' COUNTER DESK */}
      {toolsEnabled && (
        <PersonalDeskStrip
          adminSettings={adminSettings}
          customerAccount={customerAccount}
          hasActiveSubscription={hasActiveSubscription}
          onOpenTool={onOpenSpecificTool}
          onOpenCustomerPortal={() => onOpenCustomerPortal?.()}
        />
      )}

      {/* 2B. OPERATOR DASHBOARD — date, favorites, recent, most-used, quick actions */}
      {toolsEnabled && (hasActiveSubscription ? (
        <OperatorDashboard
          onOpenTool={onOpenSpecificTool}
          onOpenToolsHub={onOpenToolsHub}
          onOpenSevaDesk={onOpenSevaDesk ? () => onOpenSevaDesk('ledger') : undefined}
        />
      ) : (
        <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-12">
          <SubscriptionGate
            compact
            title={L('ऑपरेटर डॅशबोर्ड', 'ऑपरेटर डैशबोर्ड', 'Operator Dashboard')}
            isLoggedIn={Boolean(customerAccount)}
            onOpenSubscription={() => onOpenCustomerPortal?.()}
          />
        </section>
      ))}

      {/* 3. TOP 3 SIGNATURE HERO TOOLS — ASYMMETRIC BENTO */}
      {toolsEnabled && (
        <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
            <div>
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                {L('सर्वाधिक वापरली जाणारी प्रमुख टूल्स','सबसे अधिक उपयोग होने वाले प्रमुख टूल्स','Most-used key tools')}
              </p>
              <h2 className="font-editorial text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight mt-0.5">
                {L('कामाची गती वाढवणारी तीन खास टूल्स','काम की गति बढ़ाने वाले तीन खास टूल्स','Three special tools that speed up work')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenToolsHub('all')}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-800 dark:text-amber-300 hover:underline cursor-pointer self-start sm:self-auto whitespace-nowrap"
            >
              <span>{t.home.popViewAll}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Marquee Card 01: AI Document Scanner (7 cols) */}
            <button
              type="button"
              onClick={() => onOpenSpecificTool('doc-scanner')}
              className="studio-feature-card group lg:col-span-7 bg-white dark:bg-slate-900 rounded-[26px] border border-slate-200/80 dark:border-slate-800 hover:border-orange-300 dark:hover:border-orange-500/60 shadow-[0_18px_45px_-28px_rgba(8,20,38,0.45)] hover:shadow-[0_28px_60px_-28px_rgba(249,115,22,0.45)] hover:-translate-y-0.5 transition-all overflow-hidden text-left grid grid-cols-1 sm:grid-cols-12 cursor-pointer"
            >
              <div className="sm:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    01 · {L('AI डॉक्युमेंट स्कॅन','AI डॉक्यूमेंट स्कैन','AI Document Scan')}{scannerFee > 0 ? ` · ₹${scannerFee}` : ''}
                  </div>
                  <h3 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-tight">
                    AI Document Scanner
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {L('वाकड्या आधार कार्ड किंवा खराब कागदाचे कडे आपोआप सरळ करून Front व Back बाजू एकाच स्वच्छ A4 पानावर प्रिंट-रेडी सेट करा.','टेढ़े आधार कार्ड या खराब कागज़ के किनारे अपने-आप सीधे करके Front व Back एक ही साफ A4 पेज पर प्रिंट-रेडी सेट करें।','Auto-straighten tilted Aadhaar or damaged paper edges and set Front & Back print-ready on one clean A4 page.')}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-amber-300 group-hover:translate-x-0.5 transition-transform">
                  <span>{L('आत्ताच स्कॅन करा','अभी स्कैन करें','Scan now')}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>
              <div className="sm:col-span-5 relative min-h-[200px] bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-800 dark:to-slate-900">
                <img
                  src={scanAfterImg}
                  alt="AI Document Scanner स्वच्छ A4 आउटपुट"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </button>

            {/* Right Stacked 02 & 03 (5 cols) */}
            <div className="lg:col-span-5 flex flex-col gap-5">
              <button
                type="button"
                onClick={() => onOpenSpecificTool('pvc-crop')}
                className="studio-feature-card group flex-1 bg-white dark:bg-slate-900 rounded-[26px] border border-slate-200/80 dark:border-slate-800 hover:border-orange-300 dark:hover:border-orange-500/60 shadow-[0_18px_45px_-28px_rgba(8,20,38,0.45)] hover:-translate-y-0.5 transition-all overflow-hidden text-left grid grid-cols-12 cursor-pointer"
              >
                <div className="col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      02 · {L('CR80 कार्ड','CR80 कार्ड','CR80 Card')}{pvcFee > 0 ? ` · ₹${pvcFee}` : ''}
                    </div>
                    <h3 className="font-editorial text-xl font-bold text-slate-900 dark:text-white leading-snug">
                      PVC Card Maker
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {L('मूळ गुणवत्ता राखून Front/Back वेगळे JPG, JPEG, PNG किंवा PDF डाउनलोड करा.','मूल गुणवत्ता बनाए रखकर Front/Back अलग JPG, JPEG, PNG या PDF डाउनलोड करें।','Download Front/Back separately as JPG, JPEG, PNG or PDF keeping original quality.')}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 dark:text-amber-300">
                    <span>{L('कार्ड तयार करा','कार्ड बनाएं','Create card')}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="col-span-4 relative bg-slate-800">
                  <img
                    src={pvcShowcaseImg}
                    alt="PVC कार्ड मेकर प्रिंट आउटपुट"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </button>

              <button
                type="button"
                onClick={() => onOpenSpecificTool('pdf-compress')}
                className="studio-feature-card group flex-1 bg-gradient-to-br from-[#0c1c38] via-[#081426] to-[#3b1d08] dark:from-slate-900 dark:to-slate-950 rounded-[26px] border border-orange-400/25 hover:border-amber-400/70 shadow-[0_24px_55px_-28px_rgba(249,115,22,0.65)] hover:-translate-y-0.5 transition-all p-5 sm:p-6 text-left flex flex-col justify-between gap-4 text-white cursor-pointer"
              >
                <div className="space-y-1.5">
                  <div className="text-xs text-amber-300 tabular-nums">
                    03 · Keeps Text{compressFee > 0 ? ` · ₹${compressFee}` : ''}
                  </div>
                  <h3 className="font-editorial text-xl font-bold leading-snug">
                    Compress PDF Pro+
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {L('20KB ते 10MB पर्यंत अचूक साईझ — मजकूर न धूसर होता MahaDBT व सरकारी पोर्टलसाठी तयार PDF.','20KB से 10MB तक सटीक साइज़ — टेक्स्ट धुंधला हुए बिना MahaDBT व सरकारी पोर्टल के लिए तैयार PDF।','Exact size from 20KB to 10MB — ready PDF for MahaDBT & government portals without blurring text.')}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 text-xs font-bold text-amber-300">
                  <span>{L('PDF कॉम्प्रेस करा','PDF कंप्रेस करें','Compress PDF')}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </div>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 4. QUICK DESK SMART COMBOS */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-18">
        <div className="border-t border-slate-200 dark:border-slate-800 pt-10">
          <div className="mb-8 space-y-1">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {L('ऑपरेटरसाठी जलद वर्कफ्लो','ऑपरेटर के लिए तेज़ वर्कफ़्लो','Fast workflow for operators')}
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {L('एकत्र कामे एकाच ओळीत','एक साथ काम एक ही पंक्ति में','Combined jobs in one line')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10">
            {QUICK_COMBOS.map((combo) => (
              <div key={combo.index} className="space-y-3">
                <div className="text-xs font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                  {combo.index}
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {combo.title}
                </h3>
                <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  {combo.subtitle}
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-x-2 gap-y-2 text-xs">
                  {combo.steps.map((step, sIdx) => (
                    <React.Fragment key={step.label}>
                      <button
                        type="button"
                        onClick={() => {
                          if (step.toolId) onOpenSpecificTool(step.toolId);
                          else if (step.formCategory) onOpenForm(step.formCategory);
                        }}
                        className="font-bold text-slate-900 dark:text-slate-100 underline decoration-slate-300 dark:decoration-slate-600 underline-offset-4 hover:decoration-amber-500 hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {step.label}
                      </button>
                      {sIdx < combo.steps.length - 1 && (
                        <span className="text-slate-400" aria-hidden="true">
                          →
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. LIVE INTERACTIVE BEFORE → AFTER SHOWCASE */}
      {toolsEnabled && (
        <div className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 mt-14 sm:mt-18">
          <HomeBeforeAfterSlider onOpenTool={onOpenSpecificTool} />
        </div>
      )}

      {/* 6. CLEAN HAIRLINE TOOLS DIRECTORY */}
      {toolsEnabled && (
        <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {L('इतर उपयुक्त साधने','अन्य उपयोगी साधन','Other useful tools')}
              </p>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">
                {L('सर्व फोटो, PDF व क्रिएटिव्ह टूल्स','सभी फोटो, PDF व क्रिएटिव टूल्स','All photo, PDF & creative tools')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenToolsHub('all')}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-amber-300 hover:underline cursor-pointer self-start sm:self-auto whitespace-nowrap"
            >
              <span>{L('संपूर्ण टूल्स यादी पहा','पूरी टूल्स सूची देखें','View full tools list')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-slate-200 dark:border-slate-800">
            {SECONDARY_DIRECTORY_TOOLS.map((tool) => {
              const fee = getToolFee(tool.feeKey);
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onOpenSpecificTool(tool.id)}
                  className="group flex items-center gap-4 py-4 px-2 sm:px-4 border-b border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-900/80 transition-colors text-left cursor-pointer"
                >
                  <ToolLogoIcon toolId={tool.id} className="w-14 h-14 shrink-0" />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-base font-extrabold text-slate-900 dark:text-slate-100 leading-snug">
                      {homeToolName(tool)}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                      {homeToolSub(tool)}
                      {fee > 0 ? ` · ₹${fee}` : ''}
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-amber-300 transition-colors shrink-0" />
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 6B. SEVA DESK PRO — DAILY CENTER UTILITIES */}
      {onOpenSevaDesk && (
        <section className="max-w-[1280px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                {L('नवीन केंद्र स्टुडिओ सुविधा','नई केंद्र स्टूडियो सुविधा','New centre studio features')}
              </p>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">
                {L('सेवा डेस्क प्रो — दैनंदिन कामासाठी मोफत टूल्स','सेवा डेस्क प्रो — दैनिक काम के लिए मुफ़्त टूल्स','Seva Desk Pro — free tools for daily work')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenSevaDesk('ledger')}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-amber-300 hover:underline cursor-pointer self-start sm:self-auto whitespace-nowrap"
            >
              <span>{L('संपूर्ण सेवा डेस्क उघडा','पूरा सेवा डेस्क खोलें','Open full Seva Desk')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                tab: 'ledger' as const,
                title: L('काम रजिस्टर व पावती', 'काम रजिस्टर व रसीद', 'Work Register & Receipt'),
                desc: L('दैनिक ग्राहकांची नोंद, बाकी हिशोब, Excel डाउनलोड आणि तात्काळ पावती प्रिंट.', 'दैनिक ग्राहक रिकॉर्ड, बकाया हिसाब, Excel डाउनलोड और तुरंत रसीद प्रिंट।', 'Daily customer records, pending balance, Excel download and instant receipt print.'),
                icon: Receipt
              },
              {
                tab: 'ratecard' as const,
                title: L('दरपत्रक पोस्टर प्रिंट', 'रेट कार्ड पोस्टर प्रिंट', 'Rate Card Poster Print'),
                desc: L('तुमच्या केंद्राच्या नावासह सेवा शुल्क यादी बनवून A4 लॅमिनेशन पोस्टर प्रिंट करा.', 'अपने केंद्र के नाम सहित सेवा शुल्क सूची बनाकर A4 लैमिनेशन पोस्टर प्रिंट करें।', 'Make a service price list with your centre name and print an A4 lamination poster.'),
                icon: ClipboardList
              },
              {
                tab: 'checklist' as const,
                title: L('कागदपत्र चेकलिस्ट', 'दस्तावेज़ चेकलिस्ट', 'Document Checklist'),
                desc: L('ST/OBC, उत्पन्न, पॅन, लाडकी बहीण कागदपत्रांची यादी एका क्लिकमध्ये WhatsApp वर पाठवा.', 'ST/OBC, आय, पैन, लाडकी बहीण दस्तावेज़ सूची एक क्लिक में WhatsApp पर भेजें।', 'Send ST/OBC, income, PAN, Ladki Bahin document lists on WhatsApp in one click.'),
                icon: MessageSquareText
              },
              {
                tab: 'calculators' as const,
                title: L('वय व ७/१२ क्षेत्रफळ', 'उम्र व ७/१२ क्षेत्रफल', 'Age & 7/12 Land Area'),
                desc: L('नोकरी अर्जासाठी अचूक वय आणि हेक्टर, एकर, गुंठा, चौ.फूट झटपट मोजमाप.', 'नौकरी आवेदन के लिए सटीक उम्र और हेक्टेयर, एकड़, गुंठा, वर्ग फुट त्वरित माप।', 'Exact age for job applications and instant hectare, acre, guntha, sq.ft measurement.'),
                icon: Calculator
              }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.tab}
                  type="button"
                  onClick={() => onOpenSevaDesk(item.tab)}
                  className="studio-feature-card group text-left p-6 rounded-[24px] bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-orange-300 dark:hover:border-orange-500/60 shadow-[0_16px_40px_-28px_rgba(8,20,38,0.45)] hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-amber-400 text-amber-400 dark:text-slate-950 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-sm sm:text-[15px] text-slate-900 dark:text-white leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 dark:text-amber-300 group-hover:translate-x-0.5 transition-transform">
                    <span>{L('फॉर्म उघडा','फॉर्म खोलें','Open form')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 7. DEPARTMENT-FILTERED OFFICIAL FORMS DIRECTORY */}
      {formCards.length > 0 && (
        <section
          id="home-forms-section"
          className="studio-forms-section bg-gradient-to-b from-white via-orange-50/40 to-white dark:from-slate-900/70 dark:via-slate-900/40 dark:to-slate-900/60 border-y border-orange-100 dark:border-slate-800 py-14 sm:py-20"
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.home.formsKicker}
                </p>
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight mt-0.5">
                  {t.home.formsTitle}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-4 self-start sm:self-auto">
                {onOpenSevaDesk && (
                  <button
                    type="button"
                    onClick={() => onOpenSevaDesk('checklist')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg brand-btn text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    <MessageSquareText className="w-3.5 h-3.5" />
                    <span>{L('कागदपत्र चेकलिस्ट (WhatsApp)','दस्तावेज़ चेकलिस्ट (WhatsApp)','Document Checklist (WhatsApp)')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenGuides}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-amber-300 hover:underline cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>{t.home.formsGuidesBtn}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 mb-3 text-xs sm:text-[13px] font-extrabold text-slate-700 dark:text-slate-200" aria-label={L('फॉर्म निवडण्याची पद्धत','फॉर्म चुनने की विधि','How to choose a form')}>
              <span className="inline-flex items-center gap-2"><span className="w-6 h-6 rounded-full bg-[#081426] text-amber-300 flex items-center justify-center text-[11px]">१</span> {L('आधी विभाग निवडा','पहले विभाग चुनें','First choose a department')}</span>
              <span className="text-orange-500" aria-hidden="true">→</span>
              <span className="inline-flex items-center gap-2"><span className="w-6 h-6 rounded-full bg-orange-500 text-white flex items-center justify-center text-[11px]">२</span> {L('फॉर्म कार्डवर क्लिक करून उघडा · कृषी विभाग: माहितीसाठी एकदा टॅप, उघडण्यासाठी डबल टॅप','फॉर्म कार्ड पर क्लिक करके खोलें · कृषि विभाग: जानकारी के लिए एक टैप, खोलने के लिए डबल टैप','Click a form card to open · Agriculture: single tap for info, double tap to open')}</span>
            </div>
            {/* Interactive Department Filter Tabs (step 1: only filters, never opens a form) */}
            <div className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 shadow-[0_14px_34px_-26px_rgba(8,20,38,0.55)] mb-8">
              {(
                [
                  ['ALL', t.home.deptAll],
                  ['REVENUE', t.home.deptRevenue],
                  ['KRUSHI', t.home.deptKrushi],
                  ['GHARKUL', t.home.deptGharkul],
                  ['PAN', t.home.deptPan],
                  ['SHOKSANDESH', t.home.deptShoksandesh],
                  ['RESUME', L('रेझ्युमे / बायोडाटा','रिज्यूमे / बायोडाटा','Resume / Biodata')]
                ] as Array<[FormDept, string]>
              ).map(([deptId, label]) => {
                const isSelected = activeDept === deptId;
                return (
                  <button
                    key={deptId}
                    type="button"
                    onClick={() => { setActiveDept(deptId); setSelectedForm(null); }}
                    aria-pressed={isSelected}
                    className={`px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-[13px] font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#081426] to-[#12325c] dark:from-orange-500 dark:to-amber-400 text-white shadow-[0_12px_26px_-14px_rgba(8,20,38,0.8)]'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {selectedForm && (() => {
              const form = formCards.find((f) => f.category === selectedForm);
              if (!form) return null;
              const dm = DEPT_META[form.dept];
              return (
                <div ref={krushiInfoRef} className="studio-stage-enter mb-5 rounded-[24px] border border-orange-200 dark:border-orange-500/30 bg-white dark:bg-slate-900 shadow-[0_24px_55px_-34px_rgba(249,115,22,0.65)] p-5 sm:p-6" role="region" aria-label="निवडलेल्या फॉर्मची माहिती">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 max-w-2xl">
                      <div className="text-xs font-bold text-slate-500 dark:text-slate-400"><span className={dm.dotColor}>{L(dm.label, DEPT_LABEL_HI[form.dept], DEPT_LABEL_EN[form.dept])}</span> · {form.pagesLabel}{form.fee > 0 ? ` · ₹${form.fee}` : ''}</div>
                      <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-1">{form.title}</h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-1.5">{form.subtitle}</p>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-2">{L('माहिती पाहिली — आता फॉर्म भरण्यासाठी खालील बटण दाबा किंवा कार्डवर डबल टॅप','जानकारी देख ली — अब फॉर्म भरने के लिए नीचे बटन दबाएं या कार्ड पर डबल टैप करें','You have seen the info — now press the button below or double-tap the card to fill the form')} करा.</p>
                      {form.dept === 'KRUSHI' && (
                        <ul className="mt-4 space-y-2.5 text-left">
                          {KRUSHI_FORM_LIST.map((item) => (
                            <li key={item.id} className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 px-4 py-3">
                              <div className="text-sm font-extrabold text-slate-900 dark:text-white">{item.title} <span className="text-xs font-bold text-slate-500 dark:text-slate-400">· {item.pages} {item.pages === 1 ? 'पान' : 'पाने'}</span></div>
                              <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">{item.subtitle}</p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button type="button" onClick={() => setSelectedForm(null)} className="px-4 min-h-[48px] rounded-2xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">बंद करा</button>
                      <button type="button" onClick={() => onOpenForm(form.category)} className="studio-cta px-6 min-h-[48px] rounded-2xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white text-sm font-extrabold shadow-[0_16px_34px_-14px_rgba(249,115,22,0.95)] cursor-pointer">फॉर्म भरा →</button>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Clean Hairline Editorial Form Rows */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredFormCards.map((form) => {
                const dm = DEPT_META[form.dept];
                return (
                  <div
                    key={form.category}
                    role="button"
                    tabIndex={0}
                    aria-pressed={selectedForm === form.category}
                    title={form.dept === 'KRUSHI' ? L('माहितीसाठी एकदा टॅप करा · उघडण्यासाठी डबल टॅप करा','जानकारी के लिए एक टैप · खोलने के लिए डबल टैप','Single tap for info · double tap to open') : undefined}
                    onClick={() => (form.dept === 'KRUSHI' ? setSelectedForm(form.category) : onOpenForm(form.category))}
                    onDoubleClick={() => { if (form.dept === 'KRUSHI') onOpenForm(form.category); }}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (form.dept === 'KRUSHI' && selectedForm !== form.category) setSelectedForm(form.category); else onOpenForm(form.category); } }}
                    className={`studio-form-card group w-full p-5 sm:p-6 rounded-[24px] bg-white dark:bg-slate-900 border shadow-[0_18px_44px_-32px_rgba(8,20,38,0.55)] hover:border-orange-300 dark:hover:border-orange-500/60 hover:shadow-[0_28px_58px_-32px_rgba(249,115,22,0.5)] hover:-translate-y-0.5 transition-all text-left flex flex-col gap-3 cursor-pointer min-h-[168px] select-none [touch-action:manipulation] ${selectedForm === form.category ? 'border-orange-400 ring-4 ring-orange-500/15' : 'border-slate-200/80 dark:border-slate-800'}`}
                  >
                    <div className="space-y-2">
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <span className={`font-semibold ${dm.dotColor}`}>{L(dm.label, DEPT_LABEL_HI[form.dept], DEPT_LABEL_EN[form.dept])}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{form.pagesLabel}</span>
                      </div>
                      <h3 className="text-lg font-black text-slate-900 dark:text-white leading-snug">
                        {form.title}
                      </h3>
                    </div>
                    <p className="flex-1 text-[13px] sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {form.subtitle}
                    </p>
                    <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs font-bold tabular-nums">
                      {form.fee > 0 && (
                        <span className="inline-flex items-center rounded-full bg-orange-50 dark:bg-orange-500/10 border border-orange-100 dark:border-orange-400/20 px-2.5 py-1 text-orange-700 dark:text-amber-300 font-extrabold">₹{form.fee}</span>
                      )}
                      {form.dept === 'KRUSHI' && <span className="text-[11px] font-semibold text-slate-400">{L('उघडण्यासाठी डबल टॅप करा','खोलने के लिए डबल टैप करें','Double tap to open')}</span>}
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); if (form.dept === 'KRUSHI' && selectedForm !== form.category) setSelectedForm(form.category); else onOpenForm(form.category); }}
                        className="studio-cta inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white whitespace-nowrap cursor-pointer"
                      >
                        <span>{form.dept === 'KRUSHI' && selectedForm !== form.category ? L('माहिती पहा','जानकारी देखें','View info') : L('फॉर्म भरा','फॉर्म भरें','Fill form')}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 8. QUIET GUIDES & TRUST FOOTER STRIP */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-12">
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-editorial text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                {t.home.guidesTitle}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                {t.home.guidesSub}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenGuides}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer shrink-0 self-start sm:self-auto"
            >
              <BookOpen className="w-4 h-4" />
              <span>{t.home.guidesAllBtn}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-slate-200 dark:border-slate-800">
            {[
              { id: 'domicile', title: L('रहिवासी दाखला (Domicile)', 'निवास प्रमाणपत्र (Domicile)', 'Domicile Certificate'), desc: L('१५ वर्षांचे पुरावे व अर्ज प्रक्रिया', '१५ वर्षों के प्रमाण व आवेदन प्रक्रिया', '15-year proofs & application process') },
              { id: 'ews', title: L('EWS प्रमाणपत्र (१०%)', 'EWS प्रमाणपत्र (१०%)', 'EWS Certificate (10%)'), desc: L('पात्रता, उत्पन्न व जमीन निकष', 'पात्रता, आय व भूमि मानदंड', 'Eligibility, income & land criteria') },
              { id: 'ladki_bahin', title: L('लाडकी बहीण योजना', 'लाडकी बहीण योजना', 'Ladki Bahin Scheme'), desc: L('आवश्यक कागदपत्रे व DBT माहिती', 'आवश्यक दस्तावेज़ व DBT जानकारी', 'Required documents & DBT info') },
              { id: 'pm_kisan', title: L('PM-Kisan सन्मान निधी', 'PM-Kisan सम्मान निधि', 'PM-Kisan Samman Nidhi'), desc: L('e-KYC, ७/१२ व नोंदणी गाईड', 'e-KYC, ७/१२ व पंजीकरण गाइड', 'e-KYC, 7/12 & registration guide') },
              { id: 'ncl', title: L('नॉन-क्रिमीलेअर (NCL)', 'नॉन-क्रीमी लेयर (NCL)', 'Non-Creamy Layer (NCL)'), desc: L('३ वर्षे उत्पन्न व वैधता नियम', '३ वर्ष आय व वैधता नियम', '3-year income & validity rules') },
              { id: 'mahadbt', title: L('MahaDBT शिष्यवृत्ती', 'MahaDBT छात्रवृत्ति', 'MahaDBT Scholarship'), desc: L('कागदपत्रे व PDF साईझ टिप्स', 'दस्तावेज़ व PDF साइज़ टिप्स', 'Documents & PDF size tips') },
              { id: 'rent_agreement', title: L('भाडेकरारनामा (Rent)', 'किराया करार (Rent)', 'Rent Agreement'), desc: L('११ महिने करार व नोंदणी माहिती', '११ माह करार व पंजीकरण जानकारी', '11-month agreement & registration info') },
              { id: 'ayushman', title: L('आयुष्मान भारत कार्ड', 'आयुष्मान भारत कार्ड', 'Ayushman Bharat Card'), desc: L('पात्रता व PVC प्रिंट माहिती', 'पात्रता व PVC प्रिंट जानकारी', 'Eligibility & PVC print info') }
            ].map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => (onOpenGuideById ? onOpenGuideById(g.id) : onOpenGuides())}
                className="text-left py-4 px-2 sm:px-3 border-b border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-900/80 transition-colors cursor-pointer space-y-0.5"
              >
                <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                  {g.title}
                </div>
                <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                  {g.desc}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-6 border-t border-slate-200 dark:border-slate-800">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
              <Lock className="w-4 h-4 text-slate-700 dark:text-amber-400" />
              <span>{t.home.trust1Title}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {t.home.trust1Desc}
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
              <Smartphone className="w-4 h-4 text-slate-700 dark:text-amber-400" />
              <span>{t.home.trust2Title}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {t.home.trust2Desc}
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
              <ShieldCheck className="w-4 h-4 text-slate-700 dark:text-amber-400" />
              <span>{t.home.trust3Title}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {t.home.trust3Desc}
            </p>
          </div>
        </div>
      </section>

      {/* YouTube music — full songs */}
      <section className="max-w-[760px] mx-auto w-full px-4 sm:px-6 pb-12 sm:pb-14 -mt-4">
        <div className="rounded-[24px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-[0_18px_44px_-32px_rgba(8,20,38,0.55)]">
          <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">🎵 {L('गाणी ऐका', 'गाने सुनें', 'Listen to music')}</h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 mb-3">
            {L('आवडीची category निवडा — YouTube वरून पूर्ण गाणी थेट इथेच ऐका, फक्त preview नाही.', 'पसंदीदा category चुनें — YouTube से पूरे गाने सीधे यहीं सुनें, सिर्फ preview नहीं।', 'Pick a category — play full songs right here via YouTube, not just previews.')}
          </p>
          <div className="flex flex-wrap gap-1.5 mb-3" role="tablist" aria-label={L('गाण्यांची category', 'गानों की category', 'Music category')}>
            {MUSIC_CATEGORIES.map((category) => (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={activeMusicCategory === category.id}
                onClick={() => setActiveMusicCategory(category.id)}
                className={`rounded-full px-3 py-1.5 text-xs sm:text-sm font-bold border transition-colors ${
                  activeMusicCategory === category.id
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                    : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-700'
                }`}
              >
                {category.label}
              </button>
            ))}
          </div>
          <div className="w-full aspect-video overflow-hidden rounded-2xl bg-black">
            <iframe
              key={activeMusic.id}
              title={`YouTube ${activeMusic.label} songs`}
              src={`https://www.youtube-nocookie.com/embed/${activeMusic.videoId}?rel=0`}
              width="100%"
              height="100%"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="w-full h-full border-0"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
