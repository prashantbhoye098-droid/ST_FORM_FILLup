import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Building2,
  Check,
  Copy,
  MessageCircle,
  SlidersHorizontal,
  UserCheck,
  X
} from 'lucide-react';
import { AdminSettings } from '../types/admin';
import { CustomerAccountRecord, isActiveSubscriptionRecord } from '../firebase';
import { DigitalToolType } from './DigitalTools/DigitalToolsHub';
import { ToolLogoIcon } from './DigitalTools/ToolLogoIcons';

const FAVORITES_STORAGE_KEY = 'mauli_favorite_tools_v1';

interface DeskToolOption {
  id: DigitalToolType;
  label: string;
  feeKey: keyof NonNullable<AdminSettings['payment']['toolFees']>;
}

const DESK_TOOL_OPTIONS: DeskToolOption[] = [
  { id: 'doc-scanner', label: 'AI Document Scanner', feeKey: 'docScannerFee' },
  { id: 'pvc-crop', label: 'PVC Auto Crop', feeKey: 'pvcCropFee' },
  { id: 'pdf-compress', label: 'Compress PDF Pro+', feeKey: 'pdfCompressFee' },
  { id: 'passport', label: 'Passport Photo', feeKey: 'passportFee' },
  { id: 'bg-remover', label: 'Remove BG', feeKey: 'bgRemoverFee' },
  { id: 'jpg-to-pdf', label: 'JPG To PDF', feeKey: 'jpgToPdfFee' },
  { id: 'pdf-merge-split', label: 'Merge & Split PDF', feeKey: 'pdfMergeSplitFee' },
  { id: 'photo-resizer', label: 'Photo Crop & Resize', feeKey: 'photoResizerFee' },
  { id: 'photo-sig-joiner', label: 'Photo & Sign Join', feeKey: 'photoSigJoinerFee' },
  { id: 'marriage-biodata', label: 'Marriage Biodata', feeKey: 'creativeStudioFee' },
  { id: 'resume-maker', label: 'Pro Resume Maker', feeKey: 'creativeStudioFee' },
  { id: 'payment-qr-maker', label: 'Payment Lock QR', feeKey: 'photoPrintFee' }
];

const DEFAULT_FAVORITES: DigitalToolType[] = [
  'doc-scanner',
  'pvc-crop',
  'pdf-compress',
  'passport'
];

function loadSavedFavorites(): DigitalToolType[] {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return DEFAULT_FAVORITES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_FAVORITES;
    const validIds = new Set(DESK_TOOL_OPTIONS.map((t) => t.id));
    const cleaned = parsed.filter((id): id is DigitalToolType => validIds.has(id)).slice(0, 4);
    return cleaned.length > 0 ? cleaned : DEFAULT_FAVORITES;
  } catch {
    return DEFAULT_FAVORITES;
  }
}

interface PersonalDeskStripProps {
  adminSettings: AdminSettings;
  customerAccount: CustomerAccountRecord | null;
  hasActiveSubscription: boolean;
  onOpenTool: (toolId: DigitalToolType) => void;
  onOpenCustomerPortal: () => void;
}

export const PersonalDeskStrip: React.FC<PersonalDeskStripProps> = ({
  adminSettings,
  customerAccount,
  hasActiveSubscription,
  onOpenTool,
  onOpenCustomerPortal
}) => {
  const [favoriteIds, setFavoriteIds] = useState<DigitalToolType[]>(() => loadSavedFavorites());
  const [isEditingPins, setIsEditingPins] = useState(false);
  const [isRateCardOpen, setIsRateCardOpen] = useState(false);
  const [copiedRate, setCopiedRate] = useState(false);

  const isLoggedIn = Boolean(customerAccount);
  const rawBrandingCenter = (adminSettings.branding.centerName || '').trim();
  const cleanBrandingCenter = /माऊली डिजिटल|माउली डिजिटल|पठावे दिगर|पाथवे दिगर/i.test(rawBrandingCenter)
    ? ''
    : rawBrandingCenter;
  const displayCenterName =
    customerAccount?.centerName?.trim() ||
    cleanBrandingCenter ||
    'mauliservices.in';
  const displayOwnerName = customerAccount?.ownerName?.trim() || '';

  const paymentActive = adminSettings.payment.isPaymentSystemActive;
  const toolFeesEnabled = adminSettings.payment.toolFeesEnabled ?? true;
  const getToolFee = (key: DeskToolOption['feeKey']) => {
    if (!paymentActive || !toolFeesEnabled) return 0;
    return Number(adminSettings.payment.toolFees?.[key] ?? 0);
  };

  const pinnedTools = useMemo(
    () =>
      favoriteIds
        .map((id) => DESK_TOOL_OPTIONS.find((t) => t.id === id))
        .filter((item): item is DeskToolOption => Boolean(item)),
    [favoriteIds]
  );

  const toggleFavorite = (id: DigitalToolType) => {
    setFavoriteIds((prev) => {
      let next: DigitalToolType[];
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev;
        next = prev.filter((item) => item !== id);
      } else {
        if (prev.length >= 4) {
          next = [...prev.slice(1), id];
        } else {
          next = [...prev, id];
        }
      }
      try {
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  };

  const rateCardText = useMemo(() => {
    const docFees = adminSettings.payment.docFees || {
      stCasteFee: 20,
      obcScFee: 20,
      incomeFee: 10,
      selfDeclFee: 10,
      panCardFee: 15,
      krushiFee: 10,
      gharkulFee: 20,
      shoksandeshFee: 10,
      resumeFee: 10
    };
    const lines = [
      `*${displayCenterName}*`,
      displayOwnerName ? `संचालक: ${displayOwnerName}` : '',
      customerAccount?.mobile ? `संपर्क: ${customerAccount.mobile}` : '',
      '',
      'उपलब्ध ऑनलाइन सेवा व शासकीय फॉर्म मसुदे:',
      `• ST जात प्रमाणपत्र संच (६ पाने): ₹${docFees.stCasteFee ?? 20}`,
      `• OBC / SC / VJNT संच (७ पाने): ₹${docFees.obcScFee ?? 20}`,
      `• उत्पन्नाचा दाखला (प्रपत्र-अ): ₹${docFees.incomeFee ?? 10}`,
      `• स्वघोषणापत्र दाखला (१८ नमुने): ₹${docFees.selfDeclFee ?? 10}`,
      `• कृषी हमीपत्र / संमतीपत्र: ₹${docFees.krushiFee ?? 10}`,
      `• घरकुल / ग्रामपंचायत संच: ₹${docFees.gharkulFee ?? 20}`,
      `• पॅन कार्ड अर्ज (Form 49A / CR-01): ₹${docFees.panCardFee ?? 15}`,
      `• शोकसंदेश पत्रिका (A4): ₹${docFees.shoksandeshFee ?? 10}`,
      `• रेझ्युमे / बायोडाटा मेकर (A4 + फोटो): ₹${docFees.resumeFee ?? 10}`,
      '',
      'डिजिटल टूल्स: AI Document Scanner, PVC Card Print, Passport Photo, Remove BG, PDF Compress Pro+',
      'त्वरित सेवेसाठी आजच संपर्क साधा!'
    ];
    return lines.filter((line, idx) => line !== '' || idx > 2).join('\n');
  }, [adminSettings.payment.docFees, customerAccount?.mobile, displayCenterName, displayOwnerName]);

  const handleCopyRateCard = async () => {
    try {
      await navigator.clipboard.writeText(rateCardText);
      setCopiedRate(true);
      window.setTimeout(() => setCopiedRate(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const planLabel = hasActiveSubscription || isActiveSubscriptionRecord(customerAccount)
    ? `सक्रिय प्लॅन · ${
        customerAccount?.plan === 'yearly'
          ? 'वार्षिक'
          : customerAccount?.plan === 'quarterly'
          ? 'त्रैमासिक'
          : customerAccount?.plan === 'monthly'
          ? 'मासिक'
          : customerAccount?.plan === 'lifetime'
          ? 'लाइफटाईम'
          : 'प्रो'
      }`
    : isLoggedIn
    ? 'मोफत खाते'
    : 'Google खात्याने जोडा';

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
        {/* Top Row: Center Identity + Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
              <span>माझे सेवा केंद्र डेस्क</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  hasActiveSubscription
                    ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                    : ''
                }
              >
                {planLabel}
              </span>
              {customerAccount?.village && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{customerAccount.village}</span>
                </>
              )}
            </div>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="font-editorial text-xl sm:text-2xl font-bold text-slate-900 dark:text-white truncate">
                {displayCenterName}
              </h2>
              {displayOwnerName && (
                <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  संचालक: {displayOwnerName}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsEditingPins((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{isEditingPins ? 'पूर्ण झाले' : '४ टूल्स बदला'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsRateCardOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp दरपत्रक</span>
            </button>
            <button
              type="button"
              onClick={onOpenCustomerPortal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-amber-400 hover:bg-slate-800 dark:hover:bg-amber-300 text-white dark:text-slate-950 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              {isLoggedIn ? (
                <UserCheck className="w-3.5 h-3.5" />
              ) : (
                <Building2 className="w-3.5 h-3.5" />
              )}
              <span>{isLoggedIn ? 'केंद्र प्रोफाईल व प्लॅन' : 'Google ने केंद्र जोडा'}</span>
            </button>
          </div>
        </div>

        {/* Pinned 4 Favorite Quick-Launch Tools */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {pinnedTools.map((tool) => {
            const fee = getToolFee(tool.feeKey);
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onOpenTool(tool.id)}
                className="group flex items-center gap-3 p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer"
              >
                <ToolLogoIcon toolId={tool.id} className="w-9 h-9 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-bold text-slate-900 dark:text-slate-100 truncate">
                    {tool.label}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {fee > 0 ? `₹${fee}` : 'मोफत सुरू करा'}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>
            );
          })}
        </div>

        {/* Inline Favorite Picker */}
        {isEditingPins && (
          <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-2.5">
            <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <Bookmark className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>रोज लागणारी जास्तीत जास्त ४ टूल्स निवडा — हे तुमच्या ब्राउझरवर आपोआप सेव्ह राहतात:</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {DESK_TOOL_OPTIONS.map((opt) => {
                const selected = favoriteIds.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleFavorite(opt.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 border-slate-900 dark:border-amber-400'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {selected && <Check className="w-3 h-3" />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Branded WhatsApp Rate Card Modal */}
      {isRateCardOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="WhatsApp दरपत्रक शेअर करा"
        >
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
                  ग्राहकासाठी WhatsApp दरपत्रक
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {displayCenterName} साठी तयार मेसेज
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRateCardOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="बंद करा"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <pre className="whitespace-pre-wrap font-sans text-xs sm:text-[13px] leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-4 text-slate-800 dark:text-slate-200 max-h-72 overflow-y-auto">
                {rateCardText}
              </pre>
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={`https://web.whatsapp.com/send?text=${encodeURIComponent(rateCardText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp Web वर पाठवा</span>
                </a>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(rateCardText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold transition-colors whitespace-nowrap"
                >
                  <span>WhatsApp App</span>
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyRateCard()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                >
                  {copiedRate ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedRate ? 'कॉपी झाले' : 'कॉपी करा'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
