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

type ToolFeeKey = keyof NonNullable<AdminSettings['payment']['toolFees']>;

interface FeaturedToolItem {
  id: DigitalToolType;
  name: string;
  sub: string;
  keywords: string;
  feeKey: ToolFeeKey;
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

const POPULAR_TOOLS: FeaturedToolItem[] = [
  { id: 'doc-scanner', name: 'AI Document Scanner', sub: 'स्कॅन, झेरॉक्स व PDF', keywords: 'scanner crop xerox document', feeKey: 'docScannerFee' },
  { id: 'pvc-crop', name: 'PVC Auto Crop', sub: 'आधार / पॅन स्मार्ट कार्ड', keywords: 'pvc card aadhar pan voter', feeKey: 'pvcCropFee' },
  { id: 'passport', name: 'Passport Photo', sub: '4×6 व A4 फोटो शीट', keywords: 'passport photo sheet print', feeKey: 'passportFee' },
  { id: 'bg-remover', name: 'Remove BG', sub: 'फोटो बॅकग्राउंड काढा', keywords: 'remove bg background eraser', feeKey: 'bgRemoverFee' },
  { id: 'pdf-compress', name: 'Compress PDF', sub: '50–100 KB साईझ कमी', keywords: 'compress pdf reduce kb mahadbt', feeKey: 'pdfCompressFee' },
  { id: 'jpg-to-pdf', name: 'JPG To PDF', sub: 'फोटोंची एकत्र A4 PDF', keywords: 'jpg png image to pdf', feeKey: 'jpgToPdfFee' },
  { id: 'pdf-merge-split', name: 'Merge & Split PDF', sub: 'जोडा, वेगळे करा, फिरवा', keywords: 'merge split delete rotate pdf', feeKey: 'pdfMergeSplitFee' },
  { id: 'photo-resizer', name: 'Photo Crop & Resize', sub: 'Pixels व अचूक KB', keywords: 'photo crop resize kb', feeKey: 'photoResizerFee' },
  { id: 'photo-sig-joiner', name: 'Photo & Sign Join', sub: 'नाव-तारीख DOP व सही', keywords: 'photo signature dop name date', feeKey: 'photoSigJoinerFee' },
  { id: 'marriage-biodata', name: 'Marriage Biodata', sub: 'सुबक विवाह परिचय पत्र', keywords: 'marriage biodata vivah', feeKey: 'creativeStudioFee' },
  { id: 'resume-maker', name: 'Pro Resume Maker', sub: 'व्यावसायिक CV PDF', keywords: 'resume cv job biodata', feeKey: 'creativeStudioFee' },
  { id: 'payment-qr-maker', name: 'Payment Lock QR', sub: 'फिक्स रक्कम UPI QR', keywords: 'upi qr payment lock phonepe', feeKey: 'photoPrintFee' }
];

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
  { id: 'marathi-typing-tool', name: 'मराठी टायपिंग पॅड', sub: 'इंग्रजी → मराठी युनिकोड', keywords: 'marathi typing phonetic unicode', feeKey: 'utilitiesFee' }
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
        subtitle: 'प्रपत्र-१ ते ५, नमुना ३ वंशावळ वृक्ष व शपथपत्रासह संपूर्ण संच.',
        pagesLabel: '६ पाने',
        fee: paymentActive ? docFees.stCasteFee : 0,
        keywords: 'st caste tribe vanshaval jat pramanpatra mahsul revenue',
        enabled: adminSettings.tabs.stFormEnabled ?? true
      },
      {
        category: 'OBC_SC_CASTE' as FormCategory,
        dept: 'REVENUE' as const,
        title: 'OBC / SC / VJNT / SBC जात प्रमाणपत्र',
        subtitle: 'अर्ज, परिशिष्ट, नमुना २ व ३ आणि संपूर्ण ७ पानी तयार मसुदा.',
        pagesLabel: '७ पाने',
        fee: paymentActive ? docFees.obcScFee : 0,
        keywords: 'obc sc vjnt sbc non creamy layer caste mahsul',
        enabled: adminSettings.tabs.obcFormEnabled ?? true
      },
      {
        category: 'INCOME_DECLARATION' as FormCategory,
        dept: 'REVENUE' as const,
        title: 'उत्पन्नाचा दाखला — प्रपत्र-अ',
        subtitle: 'मागील ३ वर्षांच्या उत्पन्नाचा अचूक तक्ता व स्वघोषणापत्र.',
        pagesLabel: '१ पान',
        fee: paymentActive ? docFees.incomeFee : 0,
        keywords: 'income certificate utpann prapatra mahsul',
        enabled: adminSettings.tabs.incomeFormEnabled ?? true
      },
      {
        category: 'SELF_DECLARATIONS_16' as FormCategory,
        dept: 'REVENUE' as const,
        title: 'स्वयं घोषणापत्रे (१८ विविध नमुने)',
        subtitle: 'रहिवास, विधवा, आरटीएस-२०१९ लाभ न घेतल्याचे, प्रपत्र-ब स्वयं-साक्षांकन व इतर अर्ज.',
        pagesLabel: '१८ नमुने',
        fee: paymentActive ? docFees.selfDeclFee : 0,
        keywords: 'self declaration rahivas vidhva vibhakt shauchalay prapatra b rts 2019',
        enabled: adminSettings.tabs.selfDeclFormEnabled ?? true
      },
      {
        category: 'KRUSHI_FORMS' as FormCategory,
        dept: 'KRUSHI' as const,
        title: 'कृषी विभाग — हमीपत्र व संमतीपत्र संच',
        subtitle: 'ट्रॅक्टर/औजारे हमीपत्र, घटक बदल, कांदाचाळ (३ पाने), सामाईक संमतीपत्र, बिरसा मुंडा व पीक विमा.',
        pagesLabel: '७ नमुने',
        fee: paymentActive ? (docFees.krushiFee ?? 10) : 0,
        keywords: 'krushi agriculture tractor mahadbt kandachal onion birsa munda pik vima sammatipatr hamipatr',
        enabled: adminSettings.tabs.krushiFormEnabled ?? true
      },
      {
        category: 'GHARKUL_FORMS' as FormCategory,
        dept: 'GHARKUL' as const,
        title: 'घरकुल व ग्रामपंचायत योजना संच',
        subtitle: 'रमाई/शबरी घरकुल अंतिम हप्ता व पूर्णत्व (५ पाने) आणि शबरी संपूर्ण प्रस्ताव (१२ पाने).',
        pagesLabel: '५ / १२ पाने',
        fee: paymentActive ? (docFees.gharkulFee ?? 20) : 0,
        keywords: 'gharkul ramai shabari awas grampanchayat prastav purnatva',
        enabled: adminSettings.tabs.gharkulFormEnabled ?? true
      },
      {
        category: 'PAN_CARD_49A' as FormCategory,
        dept: 'PAN' as const,
        title: 'पॅन कार्ड (PAN Form 49A / CR-01)',
        subtitle: '२-पानी अर्जावर फोटो व स्वाक्षरी आपोआप अचूक जागी पेस्ट करा.',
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
    <div className="w-full flex-1 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* 1. HERO SECTION */}
      <section className="brand-hero text-white relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 18% 20%, rgba(255,255,255,0.45) 0%, transparent 45%), radial-gradient(circle at 82% 80%, rgba(251,191,36,0.35) 0%, transparent 45%)'
          }}
        />
        <div className="relative max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="max-w-3xl mx-auto text-center space-y-5">
            <p className="text-xs sm:text-sm font-medium text-white/80 tracking-wide">
              MAULISERVICES.IN · ५०+ डिजिटल टूल्स · ८ मराठी फॉर्म संच · मोफत मार्गदर्शक
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight tracking-tight text-white [text-wrap:balance]">
              सर्व डिजिटल टूल्स आणि मराठी फॉर्म्स एकाच ठिकाणी
            </h1>
            <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-2xl mx-auto">
              तुम्हाला PVC कार्ड, पासपोर्ट फोटो, PDF एडिट करायचे आहे की जात प्रमाणपत्र, उत्पन्न व पॅन कार्डचे अचूक फॉर्म्स तयार करायचे आहेत? खालील विभागातून हवे ते काम थेट निवडा.
            </p>

            {/* Primary Search Bar */}
            <form onSubmit={handleSearchSubmit} className="relative max-w-xl mx-auto pt-1">
              <Search className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 mt-0.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="कोणते काम हवे आहे? उदा. PDF, PVC, Biodata, ST जात, पॅन..."
                className="w-full pl-11 pr-24 sm:pr-28 py-3.5 rounded-xl bg-white text-slate-900 placeholder:text-slate-500 text-xs sm:text-sm font-medium shadow-lg focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 mt-0.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-black text-white text-xs font-bold transition-colors cursor-pointer"
              >
                शोधा
              </button>

              {/* Live Instant Results */}
              {searchResults && (
                <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 text-left overflow-hidden z-20 max-h-80 overflow-y-auto">
                  {searchResults.tools.length === 0 && searchResults.forms.length === 0 ? (
                    <div className="p-4 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
                      <span>थेट जुळणारे निकाल नाहीत.</span>
                      {toolsEnabled && (
                        <button
                          type="button"
                          onClick={() => onOpenToolsHub('all', searchQuery)}
                          className="text-sky-700 dark:text-sky-400 font-bold underline cursor-pointer"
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
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">फॉर्म · {f.pagesLabel}</div>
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
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">टूल · {t.sub}</div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </form>

            {/* Primary Dual Gateway CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
              {toolsEnabled && (
                <button
                  type="button"
                  onClick={() => onOpenToolsHub('all')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm shadow-md transition-colors cursor-pointer"
                >
                  <Wrench className="w-4 h-4" />
                  <span>डिजिटल सेवा टूल्स उघडा (५०+)</span>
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
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white/12 hover:bg-white/20 text-white border border-white/25 font-bold text-sm transition-colors cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span>मराठी डिजिटल फॉर्म्स पहा</span>
                </button>
              )}
            </div>

            {/* Clean Color Theme Selector */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-3 text-xs text-white/80">
              <span className="inline-flex items-center gap-1.5 mr-1">
                <Palette className="w-3.5 h-3.5" />
                <span>रंग थीम:</span>
              </span>
              {ACCENT_THEMES.map((t) => {
                const isSelected = accentTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectAccentTheme(t.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-white text-slate-950 shadow-sm'
                        : 'bg-white/10 text-white hover:bg-white/20'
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
        </div>
      </section>

      {/* 2. TWO CLEAR WORKSPACE GATEWAYS */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6 sm:mb-8">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">विभाग निवडा</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-0.5">
              तुम्हाला आज कोणते काम करायचे आहे?
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            योग्य विभाग निवडताच थेट काम सुरू होईल
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {/* Gateway A: Digital Tools */}
          {toolsEnabled && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors hover:border-slate-300 dark:hover:border-slate-700">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-xl brand-soft-surface flex items-center justify-center">
                  <Wrench className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    विभाग ०१ · ५०+ ऑनलाइन व AI टूल्स
                  </p>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                    डिजिटल सेवा व क्रिएटिव्ह टूल्स
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    PDF कॉम्प्रेस, मर्ज, स्प्लिट, कन्व्हर्ट, PVC कार्ड क्रॉप, पासपोर्ट फोटो शीट, बॅकग्राउंड रिमूव्हर, AI डॉक्युमेंट स्कॅनर, बायोडेटा, रेझ्युमे, नोटरी फोटो आणि UPI QR स्टँडी.
                  </p>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pt-1">
                  <span>PDF टूल्स</span>
                  <span aria-hidden="true">·</span>
                  <span>फोटो प्रिंट</span>
                  <span aria-hidden="true">·</span>
                  <span>डिझाइन स्टुडिओ</span>
                  <span aria-hidden="true">·</span>
                  <span>GIF व ZIP</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onOpenToolsHub('all')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl brand-btn font-bold text-xs sm:text-sm transition-colors cursor-pointer"
                >
                  <span>सर्व टूल्स उघडा</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenToolsHub('pdf')}
                  className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 hover:underline cursor-pointer"
                >
                  Smart PDF टूल्स
                </button>
                <button
                  type="button"
                  onClick={() => onOpenToolsHub('creative')}
                  className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 hover:underline cursor-pointer"
                >
                  डिझाइन स्टुडिओ
                </button>
              </div>
            </div>
          )}

          {/* Gateway B: Forms */}
          {formCards.length > 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors hover:border-slate-300 dark:hover:border-slate-700">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 flex items-center justify-center">
                  <FileText className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    विभाग ०२ · {formCards.length} तयार अर्ज संच
                  </p>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                    मराठी डिजिटल फॉर्म्स व दाखले मसुदे
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    माहिती भरा आणि थेट A4 प्रिंटयोग्य मसुदा मिळवा — ST जात प्रमाणपत्र व वंशावळ, OBC/SC/VJNT संच, ३ वर्षांचा उत्पन्न प्रपत्र-अ, १६ स्वयं घोषणापत्रे आणि PAN फोटो-सही पेस्ट.
                  </p>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pt-1">
                  <span>वंशावळ वृक्ष</span>
                  <span aria-hidden="true">·</span>
                  <span>थेट A4 प्रिव्ह्यू</span>
                  <span aria-hidden="true">·</span>
                  <span>स्वच्छ PDF प्रिंट</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onOpenForm(formCards[0].category)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 hover:bg-black dark:hover:bg-amber-400 text-white dark:text-slate-950 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
                >
                  <span>फॉर्म भरायला सुरुवात करा</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenGuides}
                  className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 hover:underline cursor-pointer"
                >
                  आवश्यक कागदपत्रे पहा
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 3. POPULAR DIGITAL TOOLS GRID */}
      {toolsEnabled && (
        <section className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pb-10 sm:pb-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">सर्वाधिक वापरली जाणारी साधने</p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
                लोकप्रिय डिजिटल सेवा टूल्स
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenToolsHub('all')}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-sky-700 dark:text-amber-400 hover:underline cursor-pointer self-start sm:self-auto"
            >
              <span>सर्व ५०+ टूल्स गॅलरी पहा</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {POPULAR_TOOLS.map((tool) => {
              const fee = getToolFee(tool.feeKey);
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onOpenSpecificTool(tool.id)}
                  className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600 px-3 py-5 flex flex-col items-center text-center gap-3 transition-all hover:shadow-md cursor-pointer"
                >
                  <div className="h-12 flex items-center justify-center transition-transform group-hover:scale-105">
                    <ToolLogoIcon toolId={tool.id} className="w-12 h-12" />
                  </div>
                  <div className="space-y-0.5 w-full min-w-0">
                    <div className="text-[13px] font-bold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">
                      {tool.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                      {tool.sub}
                    </div>
                    {fee > 0 && (
                      <div className="text-[11px] font-semibold tabular-nums text-sky-700 dark:text-amber-400 pt-0.5">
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

      {/* 4. ALL FORMS DIRECTORY */}
      {formCards.length > 0 && (
        <section
          id="home-forms-section"
          className="bg-white dark:bg-slate-900/60 border-y border-slate-200 dark:border-slate-800 py-10 sm:py-14"
        >
          <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6 sm:mb-8">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">तयार A4 प्रिंटयोग्य नमुने</p>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
                  मराठी डिजिटल फॉर्म्स व दाखले मसुदे
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenGuides}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-sky-700 dark:text-amber-400 hover:underline cursor-pointer self-start sm:self-auto"
              >
                <BookOpen className="w-4 h-4" />
                <span>कागदपत्रे मार्गदर्शक व FAQ</span>
              </button>
            </div>

            {/* Department Filter Tabs */}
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
              ).map(([deptId, label]) => (
                <button
                  key={deptId}
                  type="button"
                  onClick={() => setActiveDept(deptId)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                    activeDept === deptId
                      ? 'bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 border-slate-900 dark:border-amber-400 shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {filteredFormCards.map((form) => (
                <button
                  key={form.category}
                  type="button"
                  onClick={() => onOpenForm(form.category)}
                  className="group bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 p-5 text-left flex flex-col justify-between gap-4 transition-all hover:shadow-md cursor-pointer"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>{form.pagesLabel}</span>
                      {form.fee > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-slate-700 dark:text-amber-400">
                            सेवा शुल्क ₹{form.fee}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {form.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed">
                      {form.subtitle}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 dark:text-amber-400 group-hover:translate-x-0.5 transition-transform">
                    <span>फॉर्म उघडा</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. TRUST & WORKFLOW OVERVIEW (Unboxed editorial 3-column layout) */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl brand-soft-surface flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              १००% ब्राउझरमध्ये सुरक्षित प्रक्रिया
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              तुमचे फोटो, PDF आणि कागदपत्रे कोणत्याही सर्व्हरवर अपलोड होत नाहीत. सर्व काम थेट तुमच्या मोबाईल किंवा कॉम्प्युटरच्या ब्राउझरमध्ये होते.
            </p>
          </div>

          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl brand-soft-surface flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              मोबाईल व कॉम्प्युटरवर सोपे काम
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              मोबाईलसाठी स्वतंत्र फॉर्म एडिट आणि प्रिव्ह्यू टॅब, तसेच दिवसा व रात्रीच्या वापरासाठी Auto / Day / Night आणि ४ आकर्षक रंग थीम्स उपलब्ध आहेत.
            </p>
          </div>

          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl brand-soft-surface flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              जलद व प्रिंटसाठी अचूक PDF
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              मजकूर भरा किंवा फाईल निवडा, थेट प्रिव्ह्यू तपासा आणि A4 / 4×6 / CR80 आकारात तयार झालेली स्पष्ट प्रत लगेच डाउनलोड किंवा प्रिंट करा.
            </p>
          </div>
        </div>

        {/* Popular Guides & Schemes Showcase (SEO + AdSense Knowledge Hub) */}
        <div className="mt-10 pt-8 border-t border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
                <Layers className="w-4 h-4 text-sky-700 dark:text-amber-400" />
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
              { id: 'ayushman', title: 'आयुष्मान भारत कार्ड', desc: 'पात्रता व PVC प्रिंट माहिती' },
            ].map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => (onOpenGuideById ? onOpenGuideById(g.id) : onOpenGuides())}
                className="text-left p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-amber-400 transition-colors cursor-pointer space-y-1"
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
