import React, { useState, useEffect, useRef } from 'react';
import { STFormData, FormCategory, VillageProfile, UserProfile } from './types/form';
import { AdminSettings, DEFAULT_ADMIN_SETTINGS } from './types/admin';
import {
  DEMO_FORM_DATA,
  EMPTY_FORM_DATA,
  DEFAULT_VILLAGE_PROFILES
} from './constants/initialData';
import { Header } from './components/Header';
import { useLanguage } from './i18n/LanguageContext';
import { HomePage } from './components/HomePage';
import { SchemeFormsStudio } from './components/SchemeFormsStudio';
import { SubscriptionGate } from './components/SubscriptionGate';
import { setOperatorDataUid } from './components/DigitalTools/workTrackerData';

import { CenterTab } from './components/LeftFormTabs/CenterTab';
import { ApplicantTab } from './components/LeftFormTabs/ApplicantTab';
import { FamilyTribeTab } from './components/LeftFormTabs/FamilyTribeTab';
import { EducationEvidenceTab } from './components/LeftFormTabs/EducationEvidenceTab';
import { OtherAffidavitTab } from './components/LeftFormTabs/OtherAffidavitTab';
import { VanshavalTreeEditorTab } from './components/LeftFormTabs/VanshavalTreeEditorTab';
import { SignaturesPhotoTab } from './components/LeftFormTabs/SignaturesPhotoTab';
import { IncomeTab } from './components/LeftFormTabs/IncomeTab';
import { SelfDeclarationsTab } from './components/LeftFormTabs/SelfDeclarationsTab';
import { PanCardTab } from './components/LeftFormTabs/PanCardTab';
import { KrushiFormsTab } from './components/LeftFormTabs/KrushiFormsTab';
import { GharkulFormsTab } from './components/LeftFormTabs/GharkulFormsTab';
import { ShoksandeshTab } from './components/LeftFormTabs/ShoksandeshTab';
import { ResumeTab } from './components/LeftFormTabs/ResumeTab';

import { Page1 } from './components/FormPreview/Page1';
import { Page2 } from './components/FormPreview/Page2';
import { Page3 } from './components/FormPreview/Page3';
import { Page4 } from './components/FormPreview/Page4';
import { Page5 } from './components/FormPreview/Page5';
import { Page6 } from './components/FormPreview/Page6';
import { IncomeForm } from './components/FormPreview/IncomeForm';
import { OBCForm } from './components/FormPreview/OBCForm';
import { SelfDeclarationForm } from './components/FormPreview/SelfDeclarationForm';
import { PanCardForm } from './components/FormPreview/PanCardForm';
import { KrushiFormPreview } from './components/FormPreview/KrushiFormPreview';
import { GharkulFormPreview } from './components/FormPreview/GharkulFormPreview';
import { ShoksandeshPreview } from './components/FormPreview/ShoksandeshPreview';
import { ResumePreview } from './components/FormPreview/ResumePreview';
import {
  KrushiFormData,
  GharkulFormData,
  ShoksandeshData,
  ResumeData,
  INITIAL_KRUSHI_DATA,
  INITIAL_GHARKUL_DATA,
  INITIAL_SHOKSANDESH_DATA,
  INITIAL_RESUME_DATA,
  getKrushiPageCount,
  getGharkulPageCount,
  KRUSHI_FORM_LIST
} from './types/extraForms';
import { DigitalToolsHub, DigitalToolType } from './components/DigitalTools/DigitalToolsHub';

import { AdminPanelModal } from './components/AdminPanelModal';
import { AuthModal } from './components/AuthModal';
import { PaymentModal } from './components/PaymentModal';
import { SavedProfilesModal } from './components/SavedProfilesModal';
import { PrivacyPolicyModal } from './components/LegalModals/PrivacyPolicyModal';
import { TermsAndAboutModal } from './components/LegalModals/TermsAndAboutModal';
import { SchemeGuidesModal } from './components/LegalModals/SchemeGuidesModal';
import { FormPdfDownloadModal } from './components/FormPdfDownloadModal';
import { FormRequestModal } from './components/FormRequestModal';
import { CustomerPortalModal } from './components/CustomerPortalModal';
import { SevaDeskProModal, SevaDeskTab } from './components/SevaDeskProModal';
import { AdSenseBanner } from './components/AdSenseBanner';
import { Footer } from './components/Footer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { HowToUseDiagram, getFormDiagramConfig } from './components/HowToUseDiagram';
import { SubscribedCenter } from './types/admin';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  auth,
  isVerifiedAdminUser,
  fetchPublicPortalConfig,
  savePublicPortalConfig,
  fetchSubscribedCentersFromCloud,
  syncSubscribedCentersToCloud,
  fetchCustomerAccount,
  isActiveSubscriptionRecord,
  type CustomerAccountRecord,
  type SubscriptionPlanId
} from './firebase';
import {
  AccentTheme,
  ThemeMode,
  readStoredAccentTheme,
  readStoredThemeMode,
  applyAccentTheme,
  applyThemeMode,
  nextThemeMode
} from './utils/theme';

import {
  Building2,
  User,
  Users,
  GraduationCap,
  FileCheck2,
  GitBranch,
  PenTool,
  Coins,
  FileCheck,
  Printer,
  Download,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Bell,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Sprout,
  Home,
  ScrollText,
  ArrowLeft,
  HelpCircle,
  Minimize2,
  Columns2,
  Wrench,
  CheckCircle2,
  Briefcase
} from 'lucide-react';

const LOCAL_STORAGE_FORM_KEY = 'st_caste_form_data_draft_v4';
const LOCAL_STORAGE_PROFILES_KEY = 'village_saved_profiles_v4';
const LOCAL_STORAGE_ADMIN_KEY = 'assk_admin_settings_v5';
const LOCAL_STORAGE_USER_KEY = 'assk_user_profile_v4';
const LOCAL_STORAGE_SUBSCRIBED_CENTERS_KEY = 'assk_subscribed_centers_v4';
const LOCAL_STORAGE_KRUSHI_KEY = 'mauli_krushi_data_v1';
const LOCAL_STORAGE_GHARKUL_KEY = 'mauli_gharkul_data_v1';
const LOCAL_STORAGE_SHOKSANDESH_KEY = 'mauli_shoksandesh_data_v1';
const LOCAL_STORAGE_RESUME_KEY = 'mauli_resume_data_v1';

const DEFAULT_SUBSCRIBED_CENTERS: SubscribedCenter[] = [
  {
    id: 'MSK-1001',
    password: 'mauli@2024',
    centerName: 'mauliservices.in',
    ownerName: 'प्रशांत वाळू भोये',
    mobile: '',
    village: '',
    taluka: 'बागलाण',
    district: 'नाशिक',
    plan: 'lifetime',
    amountPaid: 2999,
    utrNumber: 'MASTER-ADMIN',
    registeredAt: '2024-01-01T00:00:00.000Z',
    expiresAt: '2099-12-31T23:59:59.000Z',
    status: 'active',
    lastLoginAt: '2024-01-01T00:00:00.000Z'
  }
];

const DEFAULT_USER: UserProfile = {
  id: 'MSK-1001',
  centerId: 'MSK-1001',
  name: 'प्रशांत वाळू भोये',
  centerName: 'mauliservices.in',
  email: 'prashantbhoye098@gmail.com',
  photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
  isLoggedIn: true,
  isSubscribed: true,
  plan: 'lifetime',
  walletBalance: 100
};

export default function App() {
  const { lang } = useLanguage();
  const L = (mr: string, hi: string, en: string) => (lang === 'en' ? en : lang === 'hi' ? hi : mr);
  // Master Admin Settings State
  const [adminSettings, setAdminSettings] = useState<AdminSettings>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_ADMIN_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const merged: AdminSettings = {
          ...DEFAULT_ADMIN_SETTINGS,
          ...parsed,
          watermark: {
            ...DEFAULT_ADMIN_SETTINGS.watermark,
            ...(parsed.watermark || {}),
            text: DEFAULT_ADMIN_SETTINGS.watermark.text,
            subText: DEFAULT_ADMIN_SETTINGS.watermark.subText
          },
          tabs: {
            ...DEFAULT_ADMIN_SETTINGS.tabs,
            ...(parsed.tabs || {}),
            panFormEnabled: parsed.tabs?.panFormEnabled ?? true,
            panFormLabel: parsed.tabs?.panFormLabel || DEFAULT_ADMIN_SETTINGS.tabs.panFormLabel,
            digitalToolsEnabled: parsed.tabs?.digitalToolsEnabled ?? true,
            digitalToolsLabel: parsed.tabs?.digitalToolsLabel || DEFAULT_ADMIN_SETTINGS.tabs.digitalToolsLabel
          },
          payment: {
            ...DEFAULT_ADMIN_SETTINGS.payment,
            ...(() => {
              const p = { ...(parsed.payment || {}) };
              delete p.razorpay;
              return p;
            })(),
            isPaymentSystemActive: Boolean(parsed.payment?.isPaymentSystemActive ?? DEFAULT_ADMIN_SETTINGS.payment.isPaymentSystemActive),
            docFees: {
              ...DEFAULT_ADMIN_SETTINGS.payment.docFees,
              ...(parsed.payment?.docFees || {})
            },
            enableShopQrPayment: parsed.payment?.enableShopQrPayment ?? DEFAULT_ADMIN_SETTINGS.payment.enableShopQrPayment,
            requireStrictUtrVerification: parsed.payment?.requireStrictUtrVerification ?? false,
            mixpay: {
              enabled: Boolean(parsed.payment?.mixpay?.enabled ?? DEFAULT_ADMIN_SETTINGS.payment.mixpay?.enabled ?? true)
            },
            toolFeesEnabled: parsed.payment?.toolFeesEnabled ?? DEFAULT_ADMIN_SETTINGS.payment.toolFeesEnabled ?? true,
            toolFees: {
              ...DEFAULT_ADMIN_SETTINGS.payment.toolFees!,
              ...(parsed.payment?.toolFees || {})
            }
          },
          adsense: {
            ...DEFAULT_ADMIN_SETTINGS.adsense,
            ...(parsed.adsense || {}),
            publisherId: parsed.adsense?.publisherId || DEFAULT_ADMIN_SETTINGS.adsense.publisherId
          },
          branding: {
            ...DEFAULT_ADMIN_SETTINGS.branding,
            ...(parsed.branding || {}),
            portalTitle:
              !parsed.branding?.portalTitle ||
              parsed.branding.portalTitle === 'आपले सरकार सेवा केंद्र' ||
              parsed.branding.portalTitle === 'mauliservices.in - आपले सरकार सेवा केंद्र'
                ? 'MAULISERVICES.IN'
                : parsed.branding.portalTitle,
            centerName:
              !parsed.branding?.centerName ||
              /माऊली डिजिटल|माउली डिजिटल|पठावे दिगर|पाथवे दिगर/i.test(parsed.branding.centerName)
                ? 'mauliservices.in'
                : parsed.branding.centerName,
            centerAddress:
              !parsed.branding?.centerAddress ||
              /मु\.?\s*पो\.?|पठावे दिगर|पाथवे दिगर/i.test(parsed.branding.centerAddress)
                ? 'mauliservices.in'
                : parsed.branding.centerAddress,
            centerContact:
              !parsed.branding?.centerContact ||
              /७०८३०३४६०७|7083034607/.test(parsed.branding.centerContact)
                ? ''
                : parsed.branding.centerContact
          }
        };
        return merged;
      }
      return DEFAULT_ADMIN_SETTINGS;
    } catch {
      return DEFAULT_ADMIN_SETTINGS;
    }
  });

  // User Profile State
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_USER_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_USER;
    } catch {
      return DEFAULT_USER;
    }
  });

  // Session state: has the operator paid ₹10 for the current session's document?
  const [hasPaidCurrentDoc, setHasPaidCurrentDoc] = useState<boolean>(false);

  // Form Data State
  const [formData, setFormData] = useState<STFormData>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_FORM_KEY);
      let base = saved ? JSON.parse(saved) : EMPTY_FORM_DATA;

      // Privacy protection: purge any dummy names or addresses from local storage cache
      if (
        !base ||
        base.applicantName?.includes('प्रशांत') ||
        base.applicantName?.includes('भोये') ||
        base.fatherName?.includes('भोये') ||
        base.village?.includes('अंबासन') ||
        base.vanshaval?.greatGreatGrandfather?.includes('भोये')
      ) {
        base = { ...EMPTY_FORM_DATA };
      }

      // Ensure OBC/SC/VJNT/SBC never loads leftover ST caste/tribe defaults from an older draft
      if (
        base.activeFormCategory === 'OBC_SC_CASTE' &&
        base.casteCategory === 'अनुसूचित जमाती (ST)'
      ) {
        const stDefaultTribes = ['कोकणा', 'कोकणी', 'भिल्ल', 'महादेव कोळी', 'वारली', 'कातकरी'];
        base = {
          ...base,
          casteCategory: 'इतर मागासवर्ग (OBC)',
          tribeName: stDefaultTribes.includes((base.tribeName || '').trim()) ? '' : base.tribeName,
          subTribe: (base.subTribe || '').trim() === 'कोकणी' ? '' : base.subTribe,
          spokenDialect: (base.spokenDialect || '').trim() === 'कोकणी' ? 'मराठी' : base.spokenDialect,
        };
      }

      // Merge permanent center profile if operator previously saved one
      const savedCenter = localStorage.getItem('permanent_center_profile_v4');
      if (savedCenter) {
        const centerObj = JSON.parse(savedCenter);
        base = {
          ...base,
          centerName: centerObj.centerName || base.centerName,
          centerAddress: centerObj.centerAddress || base.centerAddress,
          centerContact: centerObj.centerContact || base.centerContact,
          subDivisionalOffice: centerObj.subDivisionalOffice || base.subDivisionalOffice,
          subDivisionPlace: centerObj.subDivisionPlace || base.subDivisionPlace,
          centerLogoUrl: centerObj.centerLogoUrl !== undefined ? centerObj.centerLogoUrl : base.centerLogoUrl,
          asskLogoOption: centerObj.asskLogoOption || base.asskLogoOption,
          customAsskLogoUrl: centerObj.customAsskLogoUrl !== undefined ? centerObj.customAsskLogoUrl : base.customAsskLogoUrl
        };
      }
      return base;
    } catch (e) {
      console.error('Failed to load local storage draft', e);
      return EMPTY_FORM_DATA;
    }
  });

  const [krushiData, setKrushiData] = useState<KrushiFormData>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KRUSHI_KEY);
      return saved ? { ...INITIAL_KRUSHI_DATA, ...JSON.parse(saved) } : INITIAL_KRUSHI_DATA;
    } catch {
      return INITIAL_KRUSHI_DATA;
    }
  });

  const [gharkulData, setGharkulData] = useState<GharkulFormData>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_GHARKUL_KEY);
      return saved ? { ...INITIAL_GHARKUL_DATA, ...JSON.parse(saved) } : INITIAL_GHARKUL_DATA;
    } catch {
      return INITIAL_GHARKUL_DATA;
    }
  });

  const [shoksandeshData, setShoksandeshData] = useState<ShoksandeshData>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_SHOKSANDESH_KEY);
      return saved ? { ...INITIAL_SHOKSANDESH_DATA, ...JSON.parse(saved) } : INITIAL_SHOKSANDESH_DATA;
    } catch {
      return INITIAL_SHOKSANDESH_DATA;
    }
  });

  const [resumeData, setResumeData] = useState<ResumeData>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_RESUME_KEY);
      return saved ? { ...INITIAL_RESUME_DATA, ...JSON.parse(saved) } : INITIAL_RESUME_DATA;
    } catch {
      return INITIAL_RESUME_DATA;
    }
  });

  const [villageProfiles, setVillageProfiles] = useState<VillageProfile[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_PROFILES_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_VILLAGE_PROFILES;
    } catch {
      return DEFAULT_VILLAGE_PROFILES;
    }
  });

  // Subscribed Centers State
  const [subscribedCenters, setSubscribedCenters] = useState<SubscribedCenter[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_SUBSCRIBED_CENTERS_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_SUBSCRIBED_CENTERS;
    } catch {
      return DEFAULT_SUBSCRIBED_CENTERS;
    }
  });

  // Modals state
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isPdfDownloadModalOpen, setIsPdfDownloadModalOpen] = useState(false);
  const [pendingPostPaymentAction, setPendingPostPaymentAction] = useState<'print' | 'pdf_download'>('print');
  const [isProfilesModalOpen, setIsProfilesModalOpen] = useState(false);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [termsDefaultTab, setTermsDefaultTab] = useState<'terms' | 'disclaimer' | 'about'>('terms');
  const [isSchemeGuidesModalOpen, setIsSchemeGuidesModalOpen] = useState(false);
  const [isFormRequestModalOpen, setIsFormRequestModalOpen] = useState(false);
  const [isSevaDeskOpen, setIsSevaDeskOpen] = useState(false);
  const [sevaDeskInitialTab, setSevaDeskInitialTab] = useState<SevaDeskTab>('ledger');
  const [isCustomerPortalOpen, setIsCustomerPortalOpen] = useState(false);
  const [focusCustomerPlans, setFocusCustomerPlans] = useState(false);
  const [customerAccount, setCustomerAccount] = useState<CustomerAccountRecord | null>(null);
  const [isCustomerSubVerified, setIsCustomerSubVerified] = useState(false);
  const [pendingSubOrder, setPendingSubOrder] = useState<{
    reference: string;
    transactionId?: string;
    plan: SubscriptionPlanId;
    amount: number;
  } | null>(null);
  const [selectedGuideId, setSelectedGuideId] = useState<string | undefined>(undefined);
  const [pendingMixpayRef, setPendingMixpayRef] = useState<string | null>(null);
  const [paymentConfirmedNotice, setPaymentConfirmedNotice] = useState(false);
  const [pendingToolPayment, setPendingToolPayment] = useState<{
    toolId: DigitalToolType;
    toolName: string;
    amount: number;
    postAction?: 'print' | 'pdf' | 'dual' | 'front' | 'back';
  } | null>(null);
  const [activeToolToOpen, setActiveToolToOpen] = useState<DigitalToolType>('pvc-crop');
  const [toolsOpenDirectly, setToolsOpenDirectly] = useState<boolean>(false);
  const [toolsInitialSearch, setToolsInitialSearch] = useState<string>('');
  const [toolsInitialSection, setToolsInitialSection] = useState<'all' | 'crop' | 'image' | 'pdf' | 'design' | 'smart'>('all');
  const [activeView, setActiveView] = useState<'home' | 'workspace'>('home');
  const [mobileWorkspacePane, setMobileWorkspacePane] = useState<'edit' | 'preview'>('edit');
  // Two-step department flow: 1) pick department tab, 2) pick a form to open it.
  const [pendingDept, setPendingDept] = useState<FormCategory | null>(null);
  // Krushi (agriculture) only: first selection shows readable info; the fill
  // workspace opens only via the explicit button / double tap.
  const [krushiInfoOpen, setKrushiInfoOpen] = useState<boolean>(false);
  const [isFormPreviewFocus, setIsFormPreviewFocus] = useState<boolean>(false);
  const [showFormGuide, setShowFormGuide] = useState<boolean>(false);
  const [unlockedTools, setUnlockedTools] = useState<Record<string, boolean>>(() => {
    try {
      const saved = sessionStorage.getItem('unlocked_digital_tools_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminIdActive, setAdminIdActive] = useState<string>('admin');
  const [serverStorageMode, setServerStorageMode] = useState<'file' | 'ephemeral' | null>(null);
  const [cloudAdminUser, setCloudAdminUser] = useState<FirebaseUser | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [cloudSyncError, setCloudSyncError] = useState<string>('');
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => readStoredThemeMode());
  const [accentTheme, setAccentTheme] = useState<AccentTheme>(() => readStoredAccentTheme());

  useEffect(() => {
    applyThemeMode(themeMode);
    if (themeMode !== 'auto' || typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyThemeMode('auto');
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, [themeMode]);

  useEffect(() => {
    applyAccentTheme(accentTheme);
  }, [accentTheme]);

  const handleCycleTheme = () => {
    setThemeMode((prev) => nextThemeMode(prev));
  };

  const handleGoHome = () => {
    setActiveView('home');
    setToolsOpenDirectly(false);
    setToolsInitialSearch('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenToolsHub = (
    section: 'all' | 'crop' | 'image' | 'pdf' | 'design' | 'smart' = 'all',
    search: string = ''
  ) => {
    setToolsInitialSection(section);
    setToolsInitialSearch(search);
    setToolsOpenDirectly(false);
    updateFormData({ activeFormCategory: 'DIGITAL_TOOLS' });
    setActiveView('workspace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenSpecificTool = (toolId: DigitalToolType) => {
    setActiveToolToOpen(toolId);
    setToolsInitialSection('all');
    setToolsInitialSearch('');
    setToolsOpenDirectly(true);
    updateFormData({ activeFormCategory: 'DIGITAL_TOOLS' });
    setActiveView('workspace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const subscribedCentersRef = useRef<SubscribedCenter[]>(subscribedCenters);

  useEffect(() => {
    subscribedCentersRef.current = subscribedCenters;
  }, [subscribedCenters]);

  const mergeIncomingSettings = (current: AdminSettings, incoming: Record<string, any>): AdminSettings => {
    const p = incoming.payment && typeof incoming.payment === 'object' ? incoming.payment : {};
    const f = p.docFees && typeof p.docFees === 'object' ? p.docFees : {};
    const tf = p.toolFees && typeof p.toolFees === 'object' ? p.toolFees : {};
    const m = p.mixpay && typeof p.mixpay === 'object' ? p.mixpay : {};
    return {
      ...DEFAULT_ADMIN_SETTINGS,
      adminId: current.adminId || DEFAULT_ADMIN_SETTINGS.adminId,
      adminPassword: '',
      watermark: {
        ...DEFAULT_ADMIN_SETTINGS.watermark,
        ...(incoming.watermark || {}),
        text: DEFAULT_ADMIN_SETTINGS.watermark.text,
        subText: DEFAULT_ADMIN_SETTINGS.watermark.subText
      },
      payment: {
        ...DEFAULT_ADMIN_SETTINGS.payment,
        ...p,
        docFees: { ...DEFAULT_ADMIN_SETTINGS.payment.docFees, ...f },
        mixpay: { enabled: Boolean(m.enabled ?? DEFAULT_ADMIN_SETTINGS.payment.mixpay?.enabled ?? true) },
        toolFeesEnabled: p.toolFeesEnabled ?? DEFAULT_ADMIN_SETTINGS.payment.toolFeesEnabled ?? true,
        toolFees: { ...DEFAULT_ADMIN_SETTINGS.payment.toolFees!, ...tf }
      },
      antiCopy: { ...DEFAULT_ADMIN_SETTINGS.antiCopy, ...(incoming.antiCopy || {}) },
      branding: {
        ...DEFAULT_ADMIN_SETTINGS.branding,
        ...(incoming.branding || {}),
        portalTitle:
          !incoming.branding?.portalTitle ||
          incoming.branding.portalTitle === 'आपले सरकार सेवा केंद्र' ||
          incoming.branding.portalTitle === 'mauliservices.in - आपले सरकार सेवा केंद्र'
            ? 'MAULISERVICES.IN'
            : incoming.branding.portalTitle,
        centerName:
          !incoming.branding?.centerName ||
          /माऊली डिजिटल|माउली डिजिटल|पठावे दिगर|पाथवे दिगर/i.test(incoming.branding.centerName)
            ? 'mauliservices.in'
            : incoming.branding.centerName,
        centerAddress:
          !incoming.branding?.centerAddress ||
          /मु\.?\s*पो\.?|पठावे दिगर|पाथवे दिगर/i.test(incoming.branding.centerAddress)
            ? 'mauliservices.in'
            : incoming.branding.centerAddress,
        centerContact:
          !incoming.branding?.centerContact ||
          /७०८३०३४६०७|7083034607/.test(incoming.branding.centerContact)
            ? ''
            : incoming.branding.centerContact
      },
      headerButtons: { ...DEFAULT_ADMIN_SETTINGS.headerButtons, ...(incoming.headerButtons || {}) },
      announcement: { ...DEFAULT_ADMIN_SETTINGS.announcement, ...(incoming.announcement || {}) },
      tabs: { ...DEFAULT_ADMIN_SETTINGS.tabs, ...(incoming.tabs || {}) },
      adsense: { ...DEFAULT_ADMIN_SETTINGS.adsense, ...(incoming.adsense || {}) },
      textOverrides: { ...DEFAULT_ADMIN_SETTINGS.textOverrides, ...(incoming.textOverrides || {}) }
    };
  };

  // Track verified Firebase Auth session (Admin cloud sync + Customer subscription account)
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCloudAdminUser(user);
      // Per-login data separation: operator customers/data are scoped to uid.
      setOperatorDataUid(user ? user.uid : null);
      if (!user) {
        setCloudSyncStatus('idle');
        setCloudSyncError('');
        setCustomerAccount(null);
        setIsCustomerSubVerified(false);
        return;
      }

      fetchCustomerAccount(user.uid)
        .then(async (acct) => {
          if (!active) return;
          setCustomerAccount(acct);
          if (acct && isActiveSubscriptionRecord(acct)) {
            if (acct.grantedByAdmin) {
              setIsCustomerSubVerified(true);
              return;
            }
            if (acct.paymentReference) {
              try {
                const res = await fetch('/api/subscription/verify', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    paymentReference: acct.paymentReference,
                    transactionId: acct.transactionId || undefined
                  })
                });
                const v = res.ok ? await res.json() : null;
                if (active) setIsCustomerSubVerified(Boolean(v?.verified));
              } catch {
                if (active) setIsCustomerSubVerified(false);
              }
              return;
            }
          }
          setIsCustomerSubVerified(false);
        })
        .catch(() => {
          if (active) {
            setCustomerAccount(null);
            setIsCustomerSubVerified(false);
          }
        });
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Load shared public portal settings from Cloud Firestore first (scales to 100k+ reads via CDN/cache), then fallback to server API
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const cloudConfig = await fetchPublicPortalConfig();
      if (!cancelled && cloudConfig && typeof cloudConfig === 'object') {
        setAdminSettings((prev) => mergeIncomingSettings(prev, cloudConfig));
        setCloudSyncStatus('synced');
      }
      try {
        const res = await fetch('/api/settings');
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled || !data) return;
        if (data.storageMode === 'file' || data.storageMode === 'ephemeral') {
          setServerStorageMode(data.storageMode);
        }
        // Only apply server file config if Firestore doesn't already have a saved cloud config
        if (!cloudConfig && data.settings && typeof data.settings === 'object') {
          setAdminSettings((prev) => mergeIncomingSettings(prev, data.settings));
        }
      } catch {
        // Keep Firestore or local cache fallback quietly if offline
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load private subscribed centers from Cloud Firestore when verified Google admin signs in
  useEffect(() => {
    if (!cloudAdminUser || !isVerifiedAdminUser(cloudAdminUser)) return;
    let cancelled = false;
    setCloudSyncStatus('syncing');
    fetchSubscribedCentersFromCloud()
      .then((cloudCenters) => {
        if (cancelled) return;
        if (cloudCenters.length > 0) {
          setSubscribedCenters(cloudCenters);
        }
        setCloudSyncStatus('synced');
        setCloudSyncError('');
      })
      .catch((err) => {
        if (cancelled) return;
        setCloudSyncStatus('error');
        setCloudSyncError(err instanceof Error ? err.message : 'Firestore डेटा वाचताना त्रुटी आली.');
      });
    return () => {
      cancelled = true;
    };
  }, [cloudAdminUser]);

  // Load private subscribed centers once admin logs in via server Bearer token (legacy/local server fallback)
  useEffect(() => {
    if (!adminToken) return;
    if (cloudAdminUser && isVerifiedAdminUser(cloudAdminUser)) return;
    let cancelled = false;
    fetch('/api/centers', {
      headers: { Authorization: `Bearer ${adminToken}` }
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data || !Array.isArray(data.centers)) return;
        if (data.centers.length > 0) {
          setSubscribedCenters(data.centers);
        }
      })
      .catch(() => {
        // Ignore transient network errors
      });
    return () => {
      cancelled = true;
    };
  }, [adminToken, cloudAdminUser]);

  const handleSaveAdminSettings = async (newSettings: AdminSettings): Promise<'server' | 'local'> => {
    setAdminSettings(newSettings);
    let savedRemotely = false;
    let lastErr: Error | null = null;

    if (cloudAdminUser && isVerifiedAdminUser(cloudAdminUser)) {
      try {
        setCloudSyncStatus('syncing');
        await savePublicPortalConfig(newSettings);
        savedRemotely = true;
        setCloudSyncStatus('synced');
        setCloudSyncError('');
      } catch (err) {
        setCloudSyncStatus('error');
        const msg = err instanceof Error ? err.message : 'Firestore सेव्ह करताना त्रुटी आली.';
        setCloudSyncError(msg);
        lastErr = err instanceof Error ? err : new Error(msg);
      }
    }

    if (adminToken) {
      const { adminId: _id, adminPassword: _pw, ...publicSettings } = newSettings;
      try {
        const res = await fetch('/api/settings', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`
          },
          body: JSON.stringify({ settings: publicSettings })
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          if (!savedRemotely) {
            throw new Error(errData?.error || 'सेटिंग्ज सेव्ह करताना त्रुटी आली.');
          }
        } else {
          const data = await res.json().catch(() => null);
          if (data?.storageMode === 'file' || data?.storageMode === 'ephemeral') {
            setServerStorageMode(data.storageMode);
          }
          if (data?.settings && !savedRemotely) {
            setAdminSettings((prev) => mergeIncomingSettings(prev, data.settings));
          }
          savedRemotely = true;
        }
      } catch (err) {
        if (!savedRemotely) {
          lastErr = err instanceof Error ? err : new Error('सेटिंग्ज सेव्ह करताना त्रुटी आली.');
        }
      }
    }

    if (savedRemotely) return 'server';
    if (lastErr) throw lastErr;
    return 'local';
  };

  const handleResetAdminSettings = async (): Promise<'server' | 'local'> => {
    return handleSaveAdminSettings(DEFAULT_ADMIN_SETTINGS);
  };

  const handleUpdateSubscribedCenters = (centers: SubscribedCenter[]) => {
    const prevCenters = subscribedCentersRef.current;
    setSubscribedCenters(centers);
    if (cloudAdminUser && isVerifiedAdminUser(cloudAdminUser)) {
      setCloudSyncStatus('syncing');
      void syncSubscribedCentersToCloud(prevCenters, centers)
        .then(() => {
          setCloudSyncStatus('synced');
          setCloudSyncError('');
        })
        .catch((err) => {
          setCloudSyncStatus('error');
          setCloudSyncError(err instanceof Error ? err.message : 'केंद्र डेटा सिंक करताना त्रुटी आली.');
        });
    }
    if (adminToken) {
      void fetch('/api/centers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({ centers })
      }).catch(() => {
        // Ignore transient errors
      });
    }
  };

  const handleSyncNowToCloud = async (draftToPush?: AdminSettings): Promise<void> => {
    if (!cloudAdminUser || !isVerifiedAdminUser(cloudAdminUser)) {
      throw new Error('कृपया प्रथम अधिकृत Admin Google खात्याने लॉगिन करा.');
    }
    setCloudSyncStatus('syncing');
    setCloudSyncError('');
    try {
      await savePublicPortalConfig(draftToPush || adminSettings);
      const existingCloudCenters = await fetchSubscribedCentersFromCloud();
      // Preserve immutable registeredAt on already-existing cloud centers
      const cloudRegById = new Map(existingCloudCenters.map((c) => [c.id, c.registeredAt]));
      const mergedForPush = subscribedCentersRef.current.map((c) =>
        cloudRegById.has(c.id) ? { ...c, registeredAt: cloudRegById.get(c.id)! } : c
      );
      await syncSubscribedCentersToCloud(existingCloudCenters, mergedForPush);
      setCloudSyncStatus('synced');
    } catch (err) {
      setCloudSyncStatus('error');
      const msg = err instanceof Error ? err.message : 'Cloud सिंक अयशस्वी झाले.';
      setCloudSyncError(msg);
      throw err;
    }
  };

  // Detect return from AmPay / MixPay checkout (?payment_ref=...) or saved session/localStorage ref
  useEffect(() => {
    const readSavedRef = () => {
      try {
        const sRef = sessionStorage.getItem('last_mixpay_ref') || '';
        if (sRef) return sRef;
      } catch {
        // ignore
      }
      try {
        const raw = localStorage.getItem('last_mixpay_ref') || '';
        if (!raw) return '';
        const parsed = JSON.parse(raw);
        if (parsed?.ref && Date.now() - Number(parsed.ts || 0) < 30 * 60 * 1000) {
          return String(parsed.ref);
        }
        localStorage.removeItem('last_mixpay_ref');
      } catch {
        // ignore
      }
      return '';
    };

    const readSavedTool = () => {
      try {
        return (
          sessionStorage.getItem('last_mixpay_tool') ||
          localStorage.getItem('last_mixpay_tool') ||
          ''
        );
      } catch {
        return '';
      }
    };

    const readSavedTxId = () => {
      try {
        return (
          sessionStorage.getItem('last_mixpay_tx_id') ||
          localStorage.getItem('last_mixpay_tx_id') ||
          ''
        );
      } catch {
        return '';
      }
    };

    const clearSavedPayment = () => {
      try {
        sessionStorage.removeItem('last_mixpay_ref');
        sessionStorage.removeItem('last_mixpay_tx_id');
        sessionStorage.removeItem('last_mixpay_tool');
        localStorage.removeItem('last_mixpay_ref');
        localStorage.removeItem('last_mixpay_tx_id');
        localStorage.removeItem('last_mixpay_tool');
      } catch {
        // ignore
      }
    };

    const params = new URLSearchParams(window.location.search);
    const urlRef =
      params.get('payment_ref') ||
      params.get('reference') ||
      params.get('ref') ||
      params.get('order_id') ||
      params.get('orderId') ||
      params.get('paymentId') ||
      params.get('payment_id') ||
      '';
    const refToCheck = (urlRef || readSavedRef()).trim();
    if (!refToCheck || !/^[a-zA-Z0-9_-]{4,80}$/.test(refToCheck)) return;

    const readSavedSubPlan = (): SubscriptionPlanId | null => {
      try {
        const raw =
          sessionStorage.getItem('last_mixpay_sub_plan') ||
          localStorage.getItem('last_mixpay_sub_plan') ||
          '';
        return ['monthly', 'quarterly', 'yearly', 'lifetime'].includes(raw)
          ? (raw as SubscriptionPlanId)
          : null;
      } catch {
        return null;
      }
    };

    const readSavedSubAmount = (): number => {
      try {
        const raw =
          sessionStorage.getItem('last_mixpay_sub_amount') ||
          localStorage.getItem('last_mixpay_sub_amount') ||
          '0';
        return Number(raw) || 0;
      } catch {
        return 0;
      }
    };

    const savedSubPlan = readSavedSubPlan();
    if (savedSubPlan) {
      setPendingSubOrder({
        reference: refToCheck,
        transactionId: readSavedTxId() || undefined,
        plan: savedSubPlan,
        amount: readSavedSubAmount()
      });
      setIsCustomerPortalOpen(true);
      if (urlRef) {
        const cleanUrl = `${window.location.pathname}${window.location.hash}`;
        window.history.replaceState({}, '', cleanUrl);
      }
      return;
    }

    let cancelled = false;
    const verifyReturnStatus = () => {
      const savedTxId = readSavedTxId();
      const qs = new URLSearchParams();
      if (savedTxId) qs.set('id', savedTxId);
      qs.set('force', '1');
      fetch(`/api/payment/status/${encodeURIComponent(refToCheck)}?${qs.toString()}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (cancelled || !data) return;
          if (data.status === 'paid') {
            try {
              window.MixPayCheckout?.close?.();
            } catch {
              // ignore
            }
            const paidToolId = readSavedTool();
            clearSavedPayment();
            setIsPaymentModalOpen(false);
            setPendingMixpayRef(null);
            setPendingToolPayment(null);
            if (paidToolId) {
              setUnlockedTools((prev) => {
                const next = { ...prev, [paidToolId]: true };
                try {
                  sessionStorage.setItem('unlocked_digital_tools_v1', JSON.stringify(next));
                } catch {
                  // ignore
                }
                return next;
              });
              setActiveToolToOpen(paidToolId as DigitalToolType);
              setToolsOpenDirectly(true);
              setFormData((prev) => ({ ...prev, activeFormCategory: 'DIGITAL_TOOLS' }));
              setActiveView('workspace');
              setPaymentConfirmedNotice(true);
            } else {
              setHasPaidCurrentDoc(true);
              setActiveView('workspace');
              setPaymentConfirmedNotice(true);
            }
            if (urlRef) {
              const cleanUrl = `${window.location.pathname}${window.location.hash}`;
              window.history.replaceState({}, '', cleanUrl);
            }
          } else if (
            data.status === 'failed' ||
            data.status === 'cancelled' ||
            data.status === 'expired'
          ) {
            try {
              window.MixPayCheckout?.close?.();
            } catch {
              // ignore
            }
            clearSavedPayment();
            if (urlRef) {
              const cleanUrl = `${window.location.pathname}${window.location.hash}`;
              window.history.replaceState({}, '', cleanUrl);
            }
          } else if (urlRef && data.status === 'pending') {
            const pendingToolId = readSavedTool();
            if (pendingToolId) {
              setActiveToolToOpen(pendingToolId as DigitalToolType);
              setToolsOpenDirectly(true);
              setFormData((prev) => ({ ...prev, activeFormCategory: 'DIGITAL_TOOLS' }));
            }
            setActiveView('workspace');
            setPendingMixpayRef(refToCheck);
            setIsPaymentModalOpen(true);
          }
        })
        .catch(() => {
          // Ignore transient network errors on initial return check
        });
    };

    verifyReturnStatus();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        verifyReturnStatus();
      }
    };
    const handlePageShow = () => {
      verifyReturnStatus();
    };
    window.addEventListener('focus', handleVisibility);
    window.addEventListener('pageshow', handlePageShow);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      window.removeEventListener('focus', handleVisibility);
      window.removeEventListener('pageshow', handlePageShow);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Anti-Theft & Copy Protection Listeners
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      if (adminSettings.antiCopy?.disableRightClick) {
        e.preventDefault();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (adminSettings.antiCopy?.disableInspectShortcuts) {
        if (
          e.key === 'F12' ||
          (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'J' || e.key === 'j' || e.key === 'C' || e.key === 'c')) ||
          (e.ctrlKey && (e.key === 'u' || e.key === 'U' || e.key === 's' || e.key === 'S'))
        ) {
          e.preventDefault();
          return false;
        }
      }
    };

    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [adminSettings.antiCopy]);

  // Auto-save Subscribed Centers
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_SUBSCRIBED_CENTERS_KEY, JSON.stringify(subscribedCenters));
    } catch (e) {
      console.error('Failed to save subscribed centers', e);
    }
  }, [subscribedCenters]);

  const [activeTab, setActiveTab] = useState<string>('applicant');
  const [activePagePreview, setActivePagePreview] = useState<number>(0); // 0 = all pages, 1..N = specific
  const [zoomLevel, setZoomLevel] = useState<number>(90);
  const [printTarget, setPrintTarget] = useState<'all' | 'single'>('all');

  // Active customer subscription unlocks unlimited watermark-free print/PDF & all tools
  const hasActiveSubscription =
    isActiveSubscriptionRecord(customerAccount) && isCustomerSubVerified;
  // New operator features: active subscribers only (verified owner/admin keeps access).
  const hasOperatorAccess = hasActiveSubscription || isVerifiedAdminUser(cloudAdminUser);

  // Watermark is removed if payment system is off, watermark is off, doc is paid, or customer has active subscription
  const isWatermarkRemoved =
    !adminSettings.payment.isPaymentSystemActive ||
    !adminSettings.watermark.enabled ||
    hasPaidCurrentDoc ||
    hasActiveSubscription;

  // Sync Form Data with Admin Settings & Watermark dynamically
  useEffect(() => {
    setFormData((prev) => {
      let permanentCenter: any = null;
      try {
        const saved = localStorage.getItem('permanent_center_profile_v4');
        if (saved) permanentCenter = JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }

      return {
        ...prev,
        // Operator's entered center info or permanent profile takes top priority, admin branding is only default fallback
        centerName: prev.centerName || permanentCenter?.centerName || adminSettings.branding.centerName,
        centerAddress: prev.centerAddress || permanentCenter?.centerAddress || adminSettings.branding.centerAddress,
        centerContact: prev.centerContact || permanentCenter?.centerContact || adminSettings.branding.centerContact,
        centerLogoUrl: prev.centerLogoUrl !== undefined ? prev.centerLogoUrl : (permanentCenter?.centerLogoUrl || adminSettings.branding.centerLogoUrl),
        watermarkText: adminSettings.watermark.text,
        watermarkSubText: adminSettings.watermark.subText,
        watermarkColor: adminSettings.watermark.color,
        watermarkOpacity: adminSettings.watermark.opacity,
        watermarkFontSize: adminSettings.watermark.fontSize,
        watermarkRotation: adminSettings.watermark.rotation,
        watermarkEnabled: adminSettings.watermark.enabled,
        isWatermarkRemoved: isWatermarkRemoved
      };
    });
  }, [adminSettings, isWatermarkRemoved]);

  // Total pages based on category
  const getTotalPages = (category: FormCategory): number => {
    if (category === 'DIGITAL_TOOLS') return 0;
    if (category === 'ST_CASTE') return 6;
    if (category === 'OBC_SC_CASTE') return 7;
    if (category === 'PAN_CARD_49A') return 2;
    if (category === 'KRUSHI_FORMS') return getKrushiPageCount(krushiData.formType, krushiData);
    if (category === 'GHARKUL_FORMS') return getGharkulPageCount(gharkulData.formType);
    if (category === 'SHOKSANDESH') return 1;
    if (category === 'RESUME') return 1;
    return 1;
  };

  const totalPages = getTotalPages(formData.activeFormCategory);

  // Auto-save form data
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_FORM_KEY, JSON.stringify(formData));
    } catch (e) {
      console.error('Failed to save to localStorage', e);
    }
  }, [formData]);

  // Auto-save Admin settings
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_ADMIN_KEY, JSON.stringify(adminSettings));
    } catch (e) {
      console.error('Failed to save admin settings', e);
    }
  }, [adminSettings]);

  // Auto-save User profile
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(userProfile));
    } catch (e) {
      console.error('Failed to save user profile', e);
    }
  }, [userProfile]);

  // Auto-save village profiles
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_PROFILES_KEY, JSON.stringify(villageProfiles));
    } catch (e) {
      console.error('Failed to save profiles', e);
    }
  }, [villageProfiles]);

  // Auto-save Krushi, Gharkul, Shoksandesh drafts
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KRUSHI_KEY, JSON.stringify(krushiData));
    } catch {
      // ignore quota errors
    }
  }, [krushiData]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_GHARKUL_KEY, JSON.stringify(gharkulData));
    } catch {
      // ignore quota errors
    }
  }, [gharkulData]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_SHOKSANDESH_KEY, JSON.stringify(shoksandeshData));
    } catch {
      // ignore quota errors
    }
  }, [shoksandeshData]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_RESUME_KEY, JSON.stringify(resumeData));
    } catch {
      // ignore quota errors
    }
  }, [resumeData]);

  const updateFormData = (updates: Partial<STFormData>) => {
    setFormData((prev) => ({
      ...prev,
      ...updates
    }));
  };

  // Direct Browser Print execution
  const executePrint = (all: boolean = true) => {
    setPrintTarget(all ? 'all' : 'single');
    setTimeout(() => {
      window.print();
    }, 120);
  };

  // Smart Print Handler with Watermark & Pay Check
  const handlePrintRequest = (all: boolean = true) => {
    setPrintTarget(all ? 'all' : 'single');
    if (isWatermarkRemoved) {
      executePrint(all);
    } else {
      // Payment required or option to preview
      if (adminSettings.payment.isPaymentSystemActive) {
        setPendingPostPaymentAction('print');
        setIsPaymentModalOpen(true);
      } else {
        executePrint(all);
      }
    }
  };

  // Payment-Gated Compressed PDF Download Handler
  const handlePdfDownloadRequest = () => {
    if (isWatermarkRemoved || !adminSettings.payment.isPaymentSystemActive) {
      setIsPdfDownloadModalOpen(true);
    } else {
      setPendingPostPaymentAction('pdf_download');
      setIsPaymentModalOpen(true);
    }
  };

  const handleCategoryChange = (category: FormCategory) => {
    const stDefaultTribes = ['कोकणा', 'कोकणी', 'भिल्ल', 'महादेव कोळी', 'वारली', 'कातकरी'];
    setFormData((prev) => {
      if (category === 'OBC_SC_CASTE') {
        const wasST = !prev.casteCategory || prev.casteCategory === 'अनुसूचित जमाती (ST)';
        return {
          ...prev,
          activeFormCategory: category,
          casteCategory: wasST ? 'इतर मागासवर्ग (OBC)' : prev.casteCategory,
          tribeName:
            wasST && stDefaultTribes.includes((prev.tribeName || '').trim())
              ? ''
              : prev.tribeName,
          subTribe: wasST && (prev.subTribe || '').trim() === 'कोकणी' ? '' : prev.subTribe,
          spokenDialect:
            wasST && (prev.spokenDialect || '').trim() === 'कोकणी'
              ? 'मराठी'
              : prev.spokenDialect,
        };
      }
      if (category === 'ST_CASTE' && prev.casteCategory !== 'अनुसूचित जमाती (ST)') {
        return {
          ...prev,
          activeFormCategory: category,
          casteCategory: 'अनुसूचित जमाती (ST)',
        };
      }
      return { ...prev, activeFormCategory: category };
    });
    setActivePagePreview(0);
    setHasPaidCurrentDoc(false); // New form requires payment before watermark is removed!
    setActiveView('workspace');
    setMobileWorkspacePane('edit');
    if (category === 'DIGITAL_TOOLS') {
      setToolsOpenDirectly(false);
    } else if (category === 'INCOME_DECLARATION') {
      setActiveTab('income');
    } else if (category === 'SELF_DECLARATIONS_16') {
      setActiveTab('self_decl');
    } else if (category === 'PAN_CARD_49A') {
      setActiveTab('pan_card');
    } else if (category === 'KRUSHI_FORMS') {
      setActiveTab('krushi');
    } else if (category === 'GHARKUL_FORMS') {
      setActiveTab('gharkul');
    } else if (category === 'SHOKSANDESH') {
      setActiveTab('shoksandesh');
    } else if (category === 'RESUME') {
      setActiveTab('resume');
    } else {
      setActiveTab('applicant');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Entry-point gate: header dropdown / department switcher selecting Krushi
  // first shows the info panel (stays until closed or explicitly opened).
  // Other categories keep single-click opening. Deep links stay direct.
  const handleCategorySelectRequest = (category: FormCategory) => {
    if (category === 'KRUSHI_FORMS' && formData.activeFormCategory !== 'KRUSHI_FORMS') {
      setKrushiInfoOpen(true);
      return;
    }
    handleCategoryChange(category);
  };

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const toolParam = params.get('tool')?.trim();
      const formParam = params.get('form')?.trim();
      if (toolParam) {
        setActiveToolToOpen(toolParam as DigitalToolType);
        setFormData((prev) => ({ ...prev, activeFormCategory: 'DIGITAL_TOOLS' }));
        setActiveView('workspace');
        setToolsOpenDirectly(true);
      } else if (
        formParam &&
        [
          'ST_CASTE',
          'OBC_SC_CASTE',
          'INCOME_DECLARATION',
          'SELF_DECLARATIONS_16',
          'PAN_CARD_49A',
          'KRUSHI_FORMS',
          'GHARKUL_FORMS',
          'SHOKSANDESH',
          'RESUME',
          'SCHEME_FORMS',
          'DIGITAL_TOOLS'
        ].includes(formParam)
      ) {
        handleCategoryChange(formParam as FormCategory);
      }
    } catch {
      // Ignore malformed query strings
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleApplyVillageProfile = (p: VillageProfile) => {
    updateFormData({
      village: p.village,
      taluka: p.taluka,
      district: p.district,
      postOffice: p.postOffice,
      residence1950Place: p.residence1950Place,
      primarySchoolName: p.primarySchoolName,
      primarySchoolVillageTalukaDist: p.primarySchoolVillageTalukaDist,
      secondarySchoolName: p.secondarySchoolName,
      secondarySchoolVillageTalukaDist: p.secondarySchoolVillageTalukaDist,
      relativeVillages: p.relativeVillages,
      deityNames: p.deityNames,
      tribeName: p.tribeName,
      subTribe: p.subTribe
    });
  };

  const handleSaveVillageProfile = (p: VillageProfile) => {
    setVillageProfiles((prev) => [p, ...prev]);
  };

  const handleDeleteVillageProfile = (id: string) => {
    if (window.confirm('हे गाव प्रोफाईल काढून टाकायचे का?')) {
      setVillageProfiles((prev) => prev.filter((p) => p.id !== id));
    }
  };

  const handleLoadDemo = () => {
    if (window.confirm('नमुना माहिती (Demo Data) लोड करायची आहे का? सध्याचा अर्ज डेटा बदलेल, मात्र तुमच्या केंद्राची माहिती व लोगो सुरक्षित राहील.')) {
      let permanentCenter: any = null;
      try {
        const saved = localStorage.getItem('permanent_center_profile_v4');
        if (saved) permanentCenter = JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }

      setFormData({
        ...DEMO_FORM_DATA,
        centerName: permanentCenter?.centerName || formData.centerName || adminSettings.branding.centerName || DEMO_FORM_DATA.centerName,
        centerAddress: permanentCenter?.centerAddress || formData.centerAddress || adminSettings.branding.centerAddress || DEMO_FORM_DATA.centerAddress,
        centerContact: permanentCenter?.centerContact || formData.centerContact || adminSettings.branding.centerContact,
        centerLogoUrl: permanentCenter?.centerLogoUrl !== undefined ? permanentCenter.centerLogoUrl : (formData.centerLogoUrl || adminSettings.branding.centerLogoUrl),
        asskLogoOption: permanentCenter?.asskLogoOption || formData.asskLogoOption,
        customAsskLogoUrl: permanentCenter?.customAsskLogoUrl !== undefined ? permanentCenter.customAsskLogoUrl : formData.customAsskLogoUrl,
        subDivisionalOffice: permanentCenter?.subDivisionalOffice || formData.subDivisionalOffice,
        subDivisionPlace: permanentCenter?.subDivisionPlace || formData.subDivisionPlace,
        watermarkText: adminSettings.watermark.text,
        watermarkSubText: adminSettings.watermark.subText,
        isWatermarkRemoved: isWatermarkRemoved
      });
    }
  };

  const handleReset = () => {
    if (window.confirm('नवीन अर्ज भरण्यासाठी अर्जदाराची माहिती रिकामी करायची का? (तुमच्या केंद्राची माहिती, पत्ता व लोगो कायमस्वरूपी सुरक्षित राहील)')) {
      if (formData.activeFormCategory === 'KRUSHI_FORMS') {
        const base = Date.now();
        setKrushiData({
          ...INITIAL_KRUSHI_DATA,
          formType: krushiData.formType,
          coOwners: INITIAL_KRUSHI_DATA.coOwners.map((c, idx) => ({
            ...c,
            id: `co-${base}-${idx + 1}`,
          })),
          birsaFarmers: INITIAL_KRUSHI_DATA.birsaFarmers.map((b, idx) => ({
            ...b,
            id: `bf-${base}-${idx + 1}`,
          })),
          pikVimaMembers: [...INITIAL_KRUSHI_DATA.pikVimaMembers],
        });
        setActivePagePreview(0);
        setHasPaidCurrentDoc(false);
        return;
      }

      if (formData.activeFormCategory === 'RESUME') {
        const ts = Date.now();
        setResumeData({
          ...INITIAL_RESUME_DATA,
          educationRows: INITIAL_RESUME_DATA.educationRows.map((r, i) => ({
            ...r,
            id: `edu-${ts}-${i + 1}`,
          })),
        });
        setActivePagePreview(0);
        setHasPaidCurrentDoc(false);
        return;
      }

      let permanentCenter: any = null;
      try {
        const saved = localStorage.getItem('permanent_center_profile_v4');
        if (saved) permanentCenter = JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }

      const isObcReset = formData.activeFormCategory === 'OBC_SC_CASTE';
      setFormData({
        ...EMPTY_FORM_DATA,
        ...(isObcReset
          ? {
              casteCategory: 'इतर मागासवर्ग (OBC)' as const,
              tribeName: '',
              subTribe: '',
              spokenDialect: 'मराठी',
            }
          : {}),
        centerName: permanentCenter?.centerName || formData.centerName || adminSettings.branding.centerName,
        centerAddress: permanentCenter?.centerAddress || formData.centerAddress || adminSettings.branding.centerAddress,
        centerLogoUrl: permanentCenter?.centerLogoUrl !== undefined ? permanentCenter.centerLogoUrl : (formData.centerLogoUrl || adminSettings.branding.centerLogoUrl),
        centerContact: permanentCenter?.centerContact || formData.centerContact || adminSettings.branding.centerContact,
        asskLogoOption: permanentCenter?.asskLogoOption || formData.asskLogoOption,
        customAsskLogoUrl: permanentCenter?.customAsskLogoUrl !== undefined ? permanentCenter.customAsskLogoUrl : formData.customAsskLogoUrl,
        subDivisionalOffice: permanentCenter?.subDivisionalOffice || formData.subDivisionalOffice,
        subDivisionPlace: permanentCenter?.subDivisionPlace || formData.subDivisionPlace,
        activeFormCategory: formData.activeFormCategory,
        watermarkText: adminSettings.watermark.text,
        watermarkSubText: adminSettings.watermark.subText,
        isWatermarkRemoved: isWatermarkRemoved
      });
      setHasPaidCurrentDoc(false);
    }
  };

  // Build tabs dynamically based on form category and Admin configuration
  const getTabsForCategory = () => {
    const commonStart = [
      { key: 'center', label: adminSettings.tabs.tabCenter || 'केंद्र व लोगो', icon: Building2 },
      { key: 'applicant', label: adminSettings.tabs.tabApplicant || '१. अर्जदार', icon: User }
    ];

    if (formData.activeFormCategory === 'PAN_CARD_49A') {
      // PAN workspace: no centre/logo option here (removed per owner request)
      return [
        { key: 'pan_card', label: adminSettings.tabs.tabPanCard || 'PAN फोटो व सही', icon: FileCheck }
      ];
    }

    if (formData.activeFormCategory === 'INCOME_DECLARATION') {
      return [
        ...commonStart,
        { key: 'income', label: adminSettings.tabs.tabIncome || '२. ३ वर्षे उत्पन्न तक्ता', icon: Coins },
        { key: 'signatures', label: adminSettings.tabs.tabSignatures || '३. स्वाक्षरी व फोटो', icon: PenTool }
      ];
    }

    if (formData.activeFormCategory === 'SELF_DECLARATIONS_16') {
      return [
        { key: 'self_decl', label: adminSettings.tabs.tabSelfDecl || 'दाखला निवडा व माहिती', icon: FileCheck }
      ];
    }

    if (formData.activeFormCategory === 'KRUSHI_FORMS') {
      return [
        { key: 'krushi', label: 'कृषी फॉर्म व माहिती', icon: Sprout }
      ];
    }

    if (formData.activeFormCategory === 'GHARKUL_FORMS') {
      return [
        { key: 'gharkul', label: 'घरकुल संच व फोटो', icon: Home }
      ];
    }

    if (formData.activeFormCategory === 'SHOKSANDESH') {
      return [
        { key: 'shoksandesh', label: 'शोकसंदेश डिझायनर', icon: ScrollText }
      ];
    }

    if (formData.activeFormCategory === 'RESUME') {
      return [
        { key: 'resume', label: 'रेझ्युमे / बायोडाटा', icon: FileCheck }
      ];
    }

    // Caste Certificate Forms (ST or OBC/SC/VJNT/SBC)
    const isObcCategory = formData.activeFormCategory === 'OBC_SC_CASTE';
    return [
      ...commonStart,
      { key: 'family', label: adminSettings.tabs.tabFamily || '२. कुटुंब व जात', icon: Users },
      { key: 'education', label: adminSettings.tabs.tabEducation || '३. शिक्षण व पुरावे', icon: GraduationCap },
      {
        key: 'other',
        label: isObcCategory
          ? '४. इतर माहिती (पृष्ठ ४ व ५)'
          : adminSettings.tabs.tabOther || '४. इतर व पृष्ठ ३',
        icon: FileCheck2
      },
      { key: 'vanshaval', label: adminSettings.tabs.tabVanshaval || '५. वंशावळ व नाव बदल', icon: GitBranch },
      { key: 'signatures', label: adminSettings.tabs.tabSignatures || '६. स्वाक्षरी व फोटो', icon: PenTool }
    ];
  };

  const currentTabs = getTabsForCategory();

  return (
    <>
      {/* SCREEN INTERACTION WORKSPACE (Hidden on Print) */}
      <div
        className="screen-layout print:hidden min-h-screen flex flex-col bg-slate-100 dark:bg-slate-950 font-devanagari text-slate-900 dark:text-slate-100 select-text transition-colors"
        onContextMenu={(e) => {
          if (adminSettings.watermark.antiScreenshotEnabled && !isWatermarkRemoved) {
            e.preventDefault();
          }
        }}
      >
        
        {/* Top Header with Home, Navigation, Theme & Admin Panel */}
        <Header
          isHomeView={activeView === 'home'}
          onGoHome={handleGoHome}
          onOpenToolsHub={() => handleOpenToolsHub('all')}
          onOpenForms={() => {
            if (activeView === 'home') {
              const el = document.getElementById('home-forms-section');
              if (el) {
                el.scrollIntoView({ behavior: 'smooth' });
                return;
              }
            }
            handleCategoryChange('ST_CASTE');
          }}
          onOpenSevaDesk={() => {
            setSevaDeskInitialTab('ledger');
            setIsSevaDeskOpen(true);
          }}
          onPrintAll={() => handlePrintRequest(true)}
          onLoadDemo={handleLoadDemo}
          onReset={handleReset}
          onOpenProfiles={() => setIsProfilesModalOpen(true)}
          onOpenAdmin={() => setIsAdminModalOpen(true)}
          onOpenAuth={() => setIsAuthModalOpen(true)}
          onOpenPayment={() => setIsPaymentModalOpen(true)}
          onOpenGuides={() => setIsSchemeGuidesModalOpen(true)}
          onOpenCustomerPortal={() => {
            setFocusCustomerPlans(false);
            setIsCustomerPortalOpen(true);
          }}
          onRenewPlan={() => {
            setFocusCustomerPlans(true);
            setIsCustomerPortalOpen(true);
          }}
          customerAccount={customerAccount}
          isProSubscriber={hasActiveSubscription}
          currentCategory={formData.activeFormCategory}
          onSelectCategory={handleCategorySelectRequest}
          currentPage={activePagePreview}
          onSelectPage={(p) => setActivePagePreview(p)}
          totalPages={totalPages}
          user={userProfile}
          adminSettings={adminSettings}
          themeMode={themeMode}
          onCycleTheme={handleCycleTheme}
          accentTheme={accentTheme}
          onSelectAccentTheme={setAccentTheme}
        />

        {/* Dynamic Top Announcement Banner (Controlled via Admin Panel) */}
        {adminSettings.announcement.enabled && adminSettings.announcement.message && (
          <div
            className={`no-print py-1.5 px-4 text-xs font-bold flex items-center justify-between border-b shadow-2xs ${
              adminSettings.announcement.type === 'warning'
                ? 'bg-amber-400 text-slate-950 border-amber-500'
                : adminSettings.announcement.type === 'success'
                ? 'bg-emerald-600 text-white border-emerald-700'
                : 'bg-indigo-900 text-indigo-100 border-indigo-800'
            }`}
          >
            <div className="flex items-center gap-2 max-w-7xl mx-auto w-full">
              <Bell className="w-3.5 h-3.5 shrink-0 animate-pulse" />
              <span className="flex-1 truncate">{adminSettings.announcement.message}</span>
              <span className="text-[10px] opacity-80 hidden md:inline">
                mauliservices.in
              </span>
            </div>
          </div>
        )}

        {/* Payment Return Confirmation Banner */}
        {paymentConfirmedNotice && (
          <div className="no-print bg-emerald-600 text-white py-2 px-4 text-xs sm:text-sm font-bold flex items-center justify-between border-b border-emerald-700 shadow-sm">
            <div className="flex items-center gap-2 max-w-7xl mx-auto w-full">
              <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-100" />
              <span className="flex-1">
                पेमेंट यशस्वी झाले! वॉटरमार्क काढून टाकला आहे — आता तुम्ही स्वच्छ PDF डाउनलोड / प्रिंट करू शकता.
              </span>
              <button
                type="button"
                onClick={() => setPaymentConfirmedNotice(false)}
                className="text-xs bg-white/20 hover:bg-white/30 px-2.5 py-0.5 rounded font-bold cursor-pointer"
              >
                बंद करा
              </button>
            </div>
          </div>
        )}

        {/* Top Google AdSense Leaderboard Banner (Admin Controllable) */}
        <div className="max-w-[1750px] w-full mx-auto px-2 sm:px-4">
          <AdSenseBanner adminSettings={adminSettings} position="top" />
        </div>

        {/* Home Landing Page OR Digital Tools Hub OR Form Builder & Live Preview */}
        {activeView === 'home' ? (
          <main className="flex-1 w-full flex flex-col">
            <HomePage
              adminSettings={adminSettings}
              accentTheme={accentTheme}
              onSelectAccentTheme={setAccentTheme}
              customerAccount={customerAccount}
              hasActiveSubscription={hasOperatorAccess}
              onOpenCustomerPortal={() => setIsCustomerPortalOpen(true)}
              onOpenToolsHub={(section, search) => handleOpenToolsHub(section || 'all', search || '')}
              onOpenSpecificTool={handleOpenSpecificTool}
              onOpenForm={handleCategoryChange}
              onOpenSevaDesk={(tab) => {
                setSevaDeskInitialTab(tab || 'ledger');
                setIsSevaDeskOpen(true);
              }}
              onOpenGuides={() => {
                setSelectedGuideId(undefined);
                setIsSchemeGuidesModalOpen(true);
              }}
              onOpenGuideById={(guideId) => {
                setSelectedGuideId(guideId);
                setIsSchemeGuidesModalOpen(true);
              }}
            />
          </main>
        ) : formData.activeFormCategory === 'DIGITAL_TOOLS' ? (
          <main className="flex-1 w-full overflow-y-auto bg-slate-100 dark:bg-slate-950 transition-colors">
            <DigitalToolsHub
              initialTool={activeToolToOpen}
              openDirectly={toolsOpenDirectly}
              initialSearch={toolsInitialSearch}
              initialSection={toolsInitialSection}
              adminSettings={adminSettings}
              unlockedTools={unlockedTools}
              allToolsUnlocked={hasOperatorAccess}
              operatorUid={cloudAdminUser ? cloudAdminUser.uid : null}
              onOpenSubscription={() => setIsCustomerPortalOpen(true)}
              onRequestToolPayment={(toolId, toolName, amount, postAction) => {
                setActiveToolToOpen(toolId);
                setToolsOpenDirectly(true);
                setPendingToolPayment({
                  toolId,
                  toolName,
                  amount,
                  postAction: postAction as 'print' | 'pdf' | 'dual' | 'front' | 'back' | undefined
                });
                try {
                  sessionStorage.setItem('last_mixpay_tool', toolId);
                  localStorage.setItem('last_mixpay_tool', toolId);
                } catch {
                  // ignore
                }
                setIsPaymentModalOpen(true);
              }}
              onResetToolUnlock={(toolId) => {
                setUnlockedTools((prev) => {
                  if (!prev[toolId]) return prev;
                  const next = { ...prev };
                  delete next[toolId];
                  try {
                    sessionStorage.setItem('unlocked_digital_tools_v1', JSON.stringify(next));
                  } catch {
                    // ignore
                  }
                  return next;
                });
              }}
              onBackToHome={handleGoHome}
              onBackToForms={() => handleCategoryChange('ST_CASTE')}
            />
          </main>
        ) : formData.activeFormCategory === 'SCHEME_FORMS' ? (
          hasOperatorAccess ? (
            <SchemeFormsStudio onBackHome={handleGoHome} />
          ) : (
            <main className="flex-1 w-full max-w-[900px] mx-auto px-4 py-8">
              <SubscriptionGate
                title={L('महाराष्ट्र ऑफलाइन योजना फॉर्म', 'महाराष्ट्र ऑफलाइन योजना फॉर्म', 'Maharashtra Offline Scheme Forms')}
                isLoggedIn={Boolean(cloudAdminUser)}
                onOpenSubscription={() => setIsCustomerPortalOpen(true)}
              />
              <button type="button" onClick={handleGoHome} className="mt-4 mx-auto flex min-h-[44px] items-center px-5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
                {L('होमवर परत जा', 'होम पर वापस जाएं', 'Back to home')}
              </button>
            </main>
          )
        ) : (
        <main className="flex-1 flex flex-col w-full max-w-[1750px] mx-auto px-2 sm:px-4 pt-3 sm:pt-4 pb-4 gap-3.5">

          {/* Sahyadri Navy Certificate Forms Studio Bar */}
          <div className="brand-hero relative overflow-hidden rounded-2xl border border-slate-800/70 px-3.5 sm:px-5 py-3 text-white shrink-0">
            <div className="hero-architectural-grid absolute inset-0 pointer-events-none" aria-hidden="true" />
            <div className="relative flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              {/* Left: Back + Form Editorial Title */}
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <button
                  type="button"
                  onClick={handleGoHome}
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  title={L('मुख्य पानावर जा','मुख्य पेज पर जाएं','Go to home page')}
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-amber-300" />
                  <span className="hidden sm:inline">{L('होम','होम','Home')}</span>
                </button>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-amber-300/90 font-medium">
                    <span>mauliservices.in</span>
                    <span aria-hidden="true">·</span>
                    <span>{L('सर्टिफिकेट फॉर्म स्टुडिओ','सर्टिफिकेट फॉर्म स्टूडियो','Certificate Form Studio')}</span>
                  </div>
                  <h1 className="font-editorial text-base sm:text-lg font-bold text-white truncate leading-tight">
                    {formData.activeFormCategory === 'ST_CASTE' && L('अनुसूचित जमाती (ST) दाखला संच · ६ पृष्ठे','अनुसूचित जनजाति (ST) प्रमाणपत्र सेट · ६ पेज','Scheduled Tribe (ST) Certificate Set · 6 pages')}
                    {formData.activeFormCategory === 'OBC_SC_CASTE' && L('OBC / SC / VJNT / SBC संच · ७ पृष्ठे','OBC / SC / VJNT / SBC सेट · ७ पेज','OBC / SC / VJNT / SBC Set · 7 pages')}
                    {formData.activeFormCategory === 'INCOME_DECLARATION' && L('उत्पन्नाचा दाखला (प्रपत्र-अ)','आय प्रमाणपत्र (प्रपत्र-अ)','Income Certificate (Form-A)')}
                    {formData.activeFormCategory === 'SELF_DECLARATIONS_16' && formData.activeSelfDeclarationType}
                    {formData.activeFormCategory === 'PAN_CARD_49A' && L('पॅन कार्ड (PAN) २-पानी फॉर्म','पैन कार्ड (PAN) २-पेज फॉर्म','PAN Card 2-Page Form')}
                    {formData.activeFormCategory === 'KRUSHI_FORMS' && `${L('कृषी विभाग संच','कृषि विभाग सेट','Agriculture Dept Set')} · ${totalPages} ${L(totalPages === 1 ? 'पृष्ठ' : 'पृष्ठे', 'पेज', totalPages === 1 ? 'page' : 'pages')}`}
                    {formData.activeFormCategory === 'GHARKUL_FORMS' && `${L('घरकुल व ग्रामपंचायत संच','आवास व ग्राम पंचायत सेट','Housing & Gram Panchayat Set')} · ${totalPages} ${L('पृष्ठे','पेज','pages')}`}
                    {formData.activeFormCategory === 'SHOKSANDESH' && `${L('शोकसंदेश पत्रिका','शोक संदेश पत्रिका','Condolence Card')} · A4 ${shoksandeshData.orientation === 'landscape' ? L('आडवे','आड़ा','Landscape') : L('उभे','खड़ा','Portrait')} (${shoksandeshData.layout})`}
                    {formData.activeFormCategory === 'RESUME' && L('रेझ्युमे / बायोडाटा मेकर · A4 (+ फोटो)','रिज्यूमे / बायोडाटा मेकर · A4 (+ फोटो)','Resume / Biodata Maker · A4 (+ Photo)')}
                  </h1>
                </div>
              </div>

              {/* Center: Clean Segmented Department Switcher */}
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5 xl:pb-0">
                {(
                  [
                    { id: 'ST_CASTE' as FormCategory, label: L('महसूल / जात','राजस्व / जाति','Revenue / Caste') },
                    { id: 'KRUSHI_FORMS' as FormCategory, label: L('कृषी विभाग','कृषि विभाग','Agriculture') },
                    { id: 'GHARKUL_FORMS' as FormCategory, label: L('घरकुल संच','आवास सेट','Housing Set') },
                    { id: 'PAN_CARD_49A' as FormCategory, label: L('पॅन कार्ड','पैन कार्ड','PAN Card') },
                    { id: 'SHOKSANDESH' as FormCategory, label: L('शोकसंदेश','शोक संदेश','Condolence') },
                    { id: 'RESUME' as FormCategory, label: L('रेझ्युमे','रिज्यूमे','Resume') }
                  ]
                ).map((dept) => {
                  const isDeptActive =
                    dept.id === 'ST_CASTE'
                      ? ['ST_CASTE', 'OBC_SC_CASTE', 'INCOME_DECLARATION', 'SELF_DECLARATIONS_16'].includes(formData.activeFormCategory)
                      : formData.activeFormCategory === dept.id;
                  return (
                    <button
                      key={dept.id}
                      type="button"
                      onClick={() => (dept.id === 'KRUSHI_FORMS' ? setPendingDept((cur) => (cur === dept.id ? null : dept.id)) : (setPendingDept(null), handleCategoryChange(dept.id)))}
                      aria-pressed={pendingDept === dept.id}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                        pendingDept === dept.id
                          ? 'bg-orange-500 text-white ring-2 ring-amber-300'
                          : isDeptActive
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-200 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {dept.label}
                    </button>
                  );
                })}
              </div>

              {/* Right: Studio Mode Controls */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={() => setShowFormGuide((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    showFormGuide
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-white/10 hover:bg-white/20 text-white'
                  }`}
                  title={L('वापरण्याची सोपी माहिती','उपयोग की आसान जानकारी','How to use')}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{L('मार्गदर्शक','गाइड','Guide')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsFormPreviewFocus((v) => !v)}
                  className="hidden lg:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  title={isFormPreviewFocus ? 'एडिटर पुन्हा दाखवा' : 'फक्त A4 प्रिव्ह्यू मोठा करा'}
                >
                  {isFormPreviewFocus ? (
                    <>
                      <Columns2 className="w-3.5 h-3.5 text-amber-300" />
                      <span>{L('स्प्लिट व्ह्यू','स्प्लिट व्यू','Split view')}</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-3.5 h-3.5 text-amber-300" />
                      <span>{L('फुल प्रिव्ह्यू','फुल प्रिव्यू','Full preview')}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSevaDeskInitialTab('ledger');
                    setIsSevaDeskOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap"
                  title="काम रजिस्टर, पावती, दरपत्रक, चेकलिस्ट व कॅल्क्युलेटर"
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{L('सेवा डेस्क प्रो','सेवा डेस्क प्रो','Seva Desk Pro')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenToolsHub('all', '')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  title="डिजिटल टूल्स स्टुडिओ उघडा"
                >
                  <Wrench className="w-3.5 h-3.5 text-amber-300" />
                  <span className="hidden sm:inline">Digital Tools</span>
                </button>
              </div>
            </div>
          </div>

          {/* Step 2 of department flow: choose the exact form to open */}
          {pendingDept && (
            <div className="studio-stage-enter shrink-0 rounded-[22px] border border-orange-200 dark:border-orange-500/30 bg-white dark:bg-slate-900 shadow-[0_22px_50px_-34px_rgba(249,115,22,0.65)] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {L('२ · आता फॉर्म निवडा','२ · अब फॉर्म चुनें','2 · Now choose a form')}
                  <span className="ml-2 text-xs font-semibold text-slate-500 dark:text-slate-400">{L('विभाग निवडला आहे — फॉर्मवर क्लिक केल्यावरच तो उघडेल','विभाग चुना है — फॉर्म पर क्लिक करने पर ही खुलेगा','Department selected — form opens only when clicked')}</span>
                </div>
                <button type="button" onClick={() => setPendingDept(null)} className="px-3 py-2 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">बंद करा</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {(pendingDept === 'ST_CASTE'
                  ? [
                      { id: 'ST_CASTE' as FormCategory, label: L('ST जात प्रमाणपत्र संच','ST जाति प्रमाणपत्र सेट','ST Caste Certificate Set') },
                      { id: 'OBC_SC_CASTE' as FormCategory, label: L('OBC / SC जात प्रमाणपत्र संच','OBC / SC जाति प्रमाणपत्र सेट','OBC / SC Caste Certificate Set') },
                      { id: 'INCOME_DECLARATION' as FormCategory, label: L('उत्पन्नाचा दाखला (प्रपत्र-अ)','आय प्रमाणपत्र (प्रपत्र-अ)','Income Certificate (Form-A)') },
                      { id: 'SELF_DECLARATIONS_16' as FormCategory, label: L('स्वयं घोषणापत्रे','स्वयं घोषणापत्र','Self-Declarations') }
                    ]
                  : [
                      {
                        id: pendingDept,
                        label:
                          pendingDept === 'KRUSHI_FORMS' ? L('कृषी विभाग — हमीपत्र व संमतीपत्र संच','कृषि विभाग — हमीपत्र व सहमति पत्र सेट','Agriculture Dept — Undertaking & Consent Set') :
                          pendingDept === 'GHARKUL_FORMS' ? L('घरकुल व ग्रामपंचायत संच','आवास व ग्राम पंचायत सेट','Housing & Gram Panchayat Set') :
                          pendingDept === 'PAN_CARD_49A' ? L('पॅन कार्ड फॉर्म','पैन कार्ड फॉर्म','PAN Card Form') :
                          pendingDept === 'SHOKSANDESH' ? L('शोकसंदेश पत्रिका','शोक संदेश पत्रिका','Condolence Card') : L('रेझ्युमे / बायोडाटा','रिज्यूमे / बायोडाटा','Resume / Biodata')
                      }
                    ]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => { if (f.id === 'KRUSHI_FORMS' && formData.activeFormCategory !== 'KRUSHI_FORMS') { setKrushiInfoOpen(true); } else { setPendingDept(null); handleCategoryChange(f.id); } }}
                    onDoubleClick={() => { if (f.id === 'KRUSHI_FORMS') { setPendingDept(null); setKrushiInfoOpen(false); handleCategoryChange(f.id); } }}
                    className={`min-h-[52px] px-4 py-3 rounded-2xl border text-left text-[13px] font-extrabold transition-all cursor-pointer ${
                      formData.activeFormCategory === f.id
                        ? 'border-orange-400 bg-orange-50 dark:bg-orange-500/10 text-orange-800 dark:text-amber-300'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-100 hover:border-orange-300 hover:bg-orange-50/70 dark:hover:bg-slate-800'
                    }`}
                  >
                    {f.label}
                    <span className="block text-[11px] font-bold text-orange-600 dark:text-amber-400 mt-0.5">{formData.activeFormCategory === f.id ? 'सध्या उघडलेला आहे' : f.id === 'KRUSHI_FORMS' ? 'माहितीसाठी एकदा टॅप · उघडण्यासाठी डबल टॅप करा' : 'फॉर्म उघडा →'}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Collapsible Guide (Clean & out of the way by default) */}
          {showFormGuide && (
            <div className="studio-stage-enter shrink-0">
              <HowToUseDiagram
                {...getFormDiagramConfig(formData.activeFormCategory)}
                compact
                defaultOpen={true}
              />
            </div>
          )}

          {/* Mobile Edit / Live Preview Switcher */}
          <div className="lg:hidden sticky top-14 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur border border-slate-200/80 dark:border-slate-800 rounded-2xl p-1.5 flex items-center gap-1.5 shrink-0 shadow-[0_18px_40px_-28px_rgba(8,20,38,0.65)]">
            <button
              type="button"
              onClick={() => setMobileWorkspacePane('edit')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                mobileWorkspacePane === 'edit'
                  ? 'studio-form-tab-active text-white dark:text-slate-950'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {L('माहिती भरा (Edit)','जानकारी भरें (Edit)','Fill details (Edit)')}
            </button>
            <button
              type="button"
              onClick={() => setMobileWorkspacePane('preview')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                mobileWorkspacePane === 'preview'
                  ? 'studio-form-tab-active text-white dark:text-slate-950'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {L('थेट प्रिव्ह्यू','लाइव प्रिव्यू','Live preview')} ({totalPages > 1 ? `${totalPages} ${L('पाने','पेज','pages')}` : 'A4'})
            </button>
          </div>

          {/* Main Pro Studio Split Container */}
          <div className="flex-1 flex flex-col lg:flex-row gap-4 min-h-0">

          {/* LEFT COLUMN: Step-Indexed Form Workbench */}
          <div
            className={`${
              mobileWorkspacePane === 'edit' ? 'flex' : 'hidden'
            } ${
              isFormPreviewFocus ? 'lg:hidden' : 'lg:flex'
            } w-full lg:w-[480px] xl:w-[530px] shrink-0 rounded-[26px] border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_28px_65px_-42px_rgba(8,20,38,0.7)] flex-col lg:h-[calc(100vh-148px)] overflow-hidden transition-colors`}
          >
            {/* Step-Numbered Tabs Bar (Hidden when category has a single unified editor) */}
            {currentTabs.length > 1 && (
              <div className="flex overflow-x-auto px-2.5 py-2.5 gap-1.5 shrink-0 bg-gradient-to-br from-[#081426] via-[#0b1e3a] to-[#13294d] border-b border-orange-400/30">
                {currentTabs.map((tab, idx) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.key;
                  return (
                    <button
                      type="button"
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key)}
                      className={`flex items-center gap-2 px-3 py-2 min-h-[44px] rounded-xl text-xs font-extrabold whitespace-nowrap transition-all shrink-0 cursor-pointer border ${
                        isActive
                          ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white border-orange-300 shadow-md ring-2 ring-orange-400/50'
                          : 'text-slate-200 border-white/15 bg-white/5 hover:text-white hover:bg-white/15'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full text-[11px] font-black tabular-nums flex items-center justify-center shrink-0 ${
                          isActive ? 'bg-white text-orange-600' : 'bg-orange-500 text-white'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Tab Content Workbench */}
            <div className="mauli-form-studio flex-1 overflow-y-auto p-4 sm:p-6 bg-gradient-to-b from-white to-orange-50/30 text-slate-900 space-y-5">
              {/* PAN-style navy step header for every form workspace */}
              <div className="bg-gradient-to-br from-[#081426] via-[#0b1e3a] to-[#13294d] p-3.5 rounded-2xl border border-orange-400/30 shadow-[0_18px_40px_-24px_rgba(8,20,38,0.9)] text-white">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-[12px] text-amber-300 uppercase tracking-wide">
                    {currentTabs.find((tab) => tab.key === activeTab)?.label || L('फॉर्म माहिती','फॉर्म जानकारी','Form details')}
                  </span>
                  <span className="text-[10px] font-bold text-slate-300 whitespace-nowrap">
                    {L('पायरी','चरण','Step')} {Math.max(1, currentTabs.findIndex((tab) => tab.key === activeTab) + 1)} / {currentTabs.length}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 mt-2.5" aria-hidden="true">
                  {currentTabs.map((tab, idx) => (
                    <span key={tab.key} className={`h-1.5 flex-1 rounded-full ${idx <= currentTabs.findIndex((t) => t.key === activeTab) ? 'bg-gradient-to-r from-orange-500 to-amber-400' : 'bg-white/20'}`} />
                  ))}
                </div>
                <p className="text-[11px] font-semibold text-slate-300 mt-2">
                  {L('१ माहिती भरा → २ थेट A4 प्रिव्ह्यू पहा → ३ डाउनलोड / प्रिंट','१ जानकारी भरें → २ लाइव A4 प्रिव्यू देखें → ३ डाउनलोड / प्रिंट','1 Fill details → 2 Check live A4 preview → 3 Download / Print')}
                </p>
              </div>
              {activeTab === 'center' && formData.activeFormCategory !== 'PAN_CARD_49A' && (
                <CenterTab data={formData} onChange={updateFormData} />
              )}
              {activeTab === 'applicant' && (
                <ApplicantTab data={formData} onChange={updateFormData} />
              )}
              {activeTab === 'family' && (
                <FamilyTribeTab data={formData} onChange={updateFormData} />
              )}
              {activeTab === 'education' && (
                <EducationEvidenceTab data={formData} onChange={updateFormData} />
              )}
              {activeTab === 'other' && (
                <OtherAffidavitTab data={formData} onChange={updateFormData} />
              )}
              {activeTab === 'vanshaval' && (
                <VanshavalTreeEditorTab data={formData} onChange={updateFormData} />
              )}
              {activeTab === 'signatures' && (
                <SignaturesPhotoTab data={formData} onChange={updateFormData} />
              )}
              {activeTab === 'income' && (
                <IncomeTab data={formData} onChange={updateFormData} />
              )}
              {activeTab === 'self_decl' && (
                <SelfDeclarationsTab data={formData} onChange={updateFormData} />
              )}
              {activeTab === 'pan_card' && (
                <PanCardTab
                  data={formData}
                  onChange={updateFormData}
                  onRequestPrint={() => handlePrintRequest(true)}
                  isPaymentActive={adminSettings.payment.isPaymentSystemActive}
                  isPaid={hasPaidCurrentDoc || hasActiveSubscription || !adminSettings.payment.isPaymentSystemActive}
                  onRequirePayment={() => setIsPaymentModalOpen(true)}
                />
              )}
              {activeTab === 'krushi' && (
                <KrushiFormsTab
                  data={krushiData}
                  onChange={(updates) => setKrushiData((prev) => ({ ...prev, ...updates }))}
                  onJumpToPage={(page) => setActivePagePreview(page === 1 ? 0 : page)}
                />
              )}
              {activeTab === 'gharkul' && (
                <GharkulFormsTab
                  data={gharkulData}
                  onChange={(updates) => setGharkulData((prev) => ({ ...prev, ...updates }))}
                  onJumpToPage={(page) => setActivePagePreview(page === 1 ? 0 : page)}
                />
              )}
              {activeTab === 'shoksandesh' && (
                <ShoksandeshTab
                  data={shoksandeshData}
                  onChange={(updates) => setShoksandeshData((prev) => ({ ...prev, ...updates }))}
                />
              )}
              {activeTab === 'resume' && (
                <ResumeTab
                  data={resumeData}
                  onChange={(updates) => setResumeData((prev) => ({ ...prev, ...updates }))}
                />
              )}
            </div>

            {/* Sidebar Google AdSense Banner (Admin Controllable) */}
            <div className="px-3 shrink-0 bg-white dark:bg-slate-900">
              <AdSenseBanner adminSettings={adminSettings} position="sidebar" />
            </div>

            {/* Clean Bottom Actions Dock */}
            <div className="px-4 py-3.5 bg-white/90 dark:bg-slate-950/80 backdrop-blur border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 text-xs shrink-0 shadow-[0_-14px_34px_-28px_rgba(8,20,38,0.65)]">
              <div className="hidden sm:flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="text-[11px] font-medium">आपोआप सेव्ह</span>
              </div>
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={handlePdfDownloadRequest}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] bg-[#081426] hover:bg-[#12325c] text-white font-bold text-xs rounded-xl shadow-[0_14px_30px_-16px_rgba(8,20,38,0.8)] transition-all cursor-pointer whitespace-nowrap"
                  title={
                    formData.activeFormCategory === 'PAN_CARD_49A'
                      ? 'पेमेंट केल्यानंतर PAN PDF डाउनलोड (500–1024 KB)'
                      : 'पेमेंट केल्यानंतर PDF डाउनलोड (100–400 KB)'
                  }
                >
                  {adminSettings.payment.isPaymentSystemActive && !isWatermarkRemoved ? (
                    <Lock className="w-3.5 h-3.5 text-amber-300" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>{L('PDF डाउनलोड','PDF डाउनलोड','Download PDF')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePrintRequest(true)}
                  className="studio-cta inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white font-extrabold text-xs rounded-xl shadow-[0_16px_34px_-14px_rgba(249,115,22,0.95)] transition-all cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{adminSettings.textOverrides.printButtonText || L('प्रिंट करा','प्रिंट करें','Print')}</span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Framed Architectural A4 Live Preview Studio */}
          <div
            className={`${
              mobileWorkspacePane === 'preview' ? 'flex' : 'hidden lg:flex'
            } flex-1 min-w-0 rounded-[26px] border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_28px_65px_-42px_rgba(8,20,38,0.7)] flex-col lg:h-[calc(100vh-148px)] overflow-hidden relative transition-colors`}
          >

            {/* Studio Preview Control Bar */}
            <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shrink-0 z-10">
              {/* Left: Page Chips & Watermark Status */}
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                {totalPages > 1 ? (
                  <div className="flex items-center gap-1 overflow-x-auto">
                    <button
                      type="button"
                      onClick={() => setActivePagePreview(0)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        activePagePreview === 0
                          ? 'studio-form-tab-active text-white dark:text-slate-950'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      सर्व ({totalPages})
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setActivePagePreview(p)}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold tabular-nums cursor-pointer transition-colors ${
                          activePagePreview === p
                            ? 'studio-form-tab-active text-white dark:text-slate-950'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {L('थेट A4 प्रिव्ह्यू','लाइव A4 प्रिव्यू','Live A4 preview')}
                  </span>
                )}

                <span className="text-slate-300 dark:text-slate-700 hidden sm:inline" aria-hidden="true">·</span>

                {/* Unboxed Clean Watermark Status */}
                {isWatermarkRemoved ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>वॉटरमार्कमुक्त</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsPaymentModalOpen(true)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 hover:underline cursor-pointer"
                    title="वॉटरमार्क काढण्यासाठी क्लिक करा"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span className="tabular-nums">वॉटरमार्क काढा ₹{adminSettings.payment.perPageFee}</span>
                  </button>
                )}
              </div>

              {/* Right: Zoom & Primary Export Controls */}
              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.max(45, z - 10))}
                    className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-md text-slate-700 dark:text-slate-200 cursor-pointer"
                    title="झूम कमी करा"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 px-1.5 font-mono tabular-nums">
                    {zoomLevel}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.min(130, z + 10))}
                    className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-md text-slate-700 dark:text-slate-200 cursor-pointer"
                    title="झूम वाढवा"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomLevel(100)}
                    className="hidden sm:inline-flex p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-md text-slate-700 dark:text-slate-200 cursor-pointer"
                    title="मूळ आकार (१००%)"
                  >
                    <Minimize2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Single Page Print button if a specific page is selected */}
                {totalPages > 1 && activePagePreview !== 0 && (
                  <button
                    type="button"
                    onClick={() => handlePrintRequest(false)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    title={`फक्त पृष्ठ ${activePagePreview} प्रिंट करा`}
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>पृष्ठ {activePagePreview}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handlePdfDownloadRequest}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-semibold text-xs rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  title={
                    formData.activeFormCategory === 'PAN_CARD_49A'
                      ? 'पॅन कार्ड PDF डाउनलोड (500–1024 KB) • पेमेंट आवश्यक'
                      : 'पाने निवडून PDF डाउनलोड (100–400 KB) • पेमेंट आवश्यक'
                  }
                >
                  {adminSettings.payment.isPaymentSystemActive && !isWatermarkRemoved ? (
                    <Lock className="w-3.5 h-3.5 text-amber-300" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePrintRequest(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{totalPages > 1 ? `प्रिंट (${totalPages})` : 'प्रिंट'}</span>
                  <span className="sm:hidden">प्रिंट</span>
                </button>
              </div>
            </div>

            {/* Architectural Dot-Grid Drafting Canvas */}
            <div
              className="preview-scroll-area studio-dot-grid flex-1 overflow-y-auto overflow-x-auto p-4 sm:p-8 flex flex-col items-center gap-8 relative select-text"
              onContextMenu={(e) => {
                if (adminSettings.watermark.antiScreenshotEnabled && !isWatermarkRemoved) {
                  e.preventDefault();
                }
              }}
            >
              <div
                className="print-pages-wrapper flex flex-col items-center gap-8 transition-transform origin-top"
                style={{ transform: `scale(${zoomLevel / 100})` }}
              >
                {/* 1. अनुसूचित जमाती (ST) जात प्रमाणपत्र फॉर्म (६ पृष्ठे) */}
                {formData.activeFormCategory === 'ST_CASTE' && (
                  <>
                    {(activePagePreview === 0 || activePagePreview === 1) && (
                      <div className="a4-container studio-a4-frame">
                        <Page1 data={formData} onUpdate={updateFormData} />
                      </div>
                    )}
                    {(activePagePreview === 0 || activePagePreview === 2) && (
                      <div className="a4-container studio-a4-frame">
                        <Page2 data={formData} onUpdate={updateFormData} />
                      </div>
                    )}
                    {(activePagePreview === 0 || activePagePreview === 3) && (
                      <div className="a4-container studio-a4-frame">
                        <Page3 data={formData} onUpdate={updateFormData} />
                      </div>
                    )}
                    {(activePagePreview === 0 || activePagePreview === 4) && (
                      <div className="a4-container studio-a4-frame">
                        <Page4 data={formData} onUpdate={updateFormData} />
                      </div>
                    )}
                    {(activePagePreview === 0 || activePagePreview === 5) && (
                      <div className="a4-container studio-a4-frame">
                        <Page5 data={formData} onUpdate={updateFormData} />
                      </div>
                    )}
                    {(activePagePreview === 0 || activePagePreview === 6) && (
                      <div className="a4-container studio-a4-frame">
                        <Page6 data={formData} onUpdate={updateFormData} />
                      </div>
                    )}
                  </>
                )}

                {/* 2. OBC / SC / VJNT / SBC जात प्रमाणपत्र फॉर्म (७ पृष्ठे) */}
                {formData.activeFormCategory === 'OBC_SC_CASTE' && (
                  <>
                    {(activePagePreview === 0 || activePagePreview === 1) && (
                      <div className="a4-container studio-a4-frame">
                        <OBCForm data={formData} pageNumber={1} onUpdate={updateFormData} />
                      </div>
                    )}
                    {(activePagePreview === 0 || activePagePreview === 2) && (
                      <div className="a4-container studio-a4-frame">
                        <OBCForm data={formData} pageNumber={2} onUpdate={updateFormData} />
                      </div>
                    )}
                    {(activePagePreview === 0 || activePagePreview === 3) && (
                      <div className="a4-container studio-a4-frame">
                        <OBCForm data={formData} pageNumber={3} onUpdate={updateFormData} />
                      </div>
                    )}
                    {(activePagePreview === 0 || activePagePreview === 4) && (
                      <div className="a4-container studio-a4-frame">
                        <OBCForm data={formData} pageNumber={4} onUpdate={updateFormData} />
                      </div>
                    )}
                    {(activePagePreview === 0 || activePagePreview === 5) && (
                      <div className="a4-container studio-a4-frame">
                        <OBCForm data={formData} pageNumber={5} onUpdate={updateFormData} />
                      </div>
                    )}
                    {(activePagePreview === 0 || activePagePreview === 6) && (
                      <div className="a4-container studio-a4-frame">
                        <OBCForm data={formData} pageNumber={6} onUpdate={updateFormData} />
                      </div>
                    )}
                    {(activePagePreview === 0 || activePagePreview === 7) && (
                      <div className="a4-container studio-a4-frame">
                        <OBCForm data={formData} pageNumber={7} onUpdate={updateFormData} />
                      </div>
                    )}
                  </>
                )}

                {/* 3. उत्पन्नाचा दाखला - प्रपत्र-अ (१ पृष्ठ) */}
                {formData.activeFormCategory === 'INCOME_DECLARATION' && (
                  <div className="a4-container studio-a4-frame">
                    <IncomeForm data={formData} onUpdate={updateFormData} />
                  </div>
                )}

                {/* 4. १६ शासकीय स्वयं घोषणापत्रे (१ पृष्ठ) */}
                {formData.activeFormCategory === 'SELF_DECLARATIONS_16' && (
                  <div className="a4-container studio-a4-frame">
                    <SelfDeclarationForm data={formData} onUpdate={updateFormData} />
                  </div>
                )}

                {/* 5. पॅन कार्ड (PAN Form 49A) २-पानी फोटो व सही */}
                {formData.activeFormCategory === 'PAN_CARD_49A' && (
                  <>
                    {(activePagePreview === 0 || activePagePreview === 1) && (
                      <div className="a4-container studio-a4-frame">
                        <PanCardForm data={formData} pageNumber={1} />
                      </div>
                    )}
                    {(activePagePreview === 0 || activePagePreview === 2) && (
                      <div className="a4-container studio-a4-frame">
                        <PanCardForm data={formData} pageNumber={2} />
                      </div>
                    )}
                  </>
                )}

                {/* 6. कृषी विभाग हमीपत्र व संमतीपत्र संच */}
                {formData.activeFormCategory === 'KRUSHI_FORMS' && (
                  <>
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter((p) => activePagePreview === 0 || activePagePreview === p)
                      .map((pageNum) => (
                        <div key={pageNum} className="a4-container studio-a4-frame">
                          <KrushiFormPreview
                            data={krushiData}
                            pageNumber={pageNum}
                            watermarkText={adminSettings.watermark.text}
                            watermarkSubText={adminSettings.watermark.subText}
                            watermarkColor={adminSettings.watermark.color}
                            watermarkOpacity={adminSettings.watermark.opacity}
                            watermarkFontSize={adminSettings.watermark.fontSize}
                            watermarkRotation={adminSettings.watermark.rotation}
                            watermarkEnabled={adminSettings.watermark.enabled}
                            isWatermarkRemoved={isWatermarkRemoved}
                          />
                        </div>
                      ))}
                  </>
                )}

                {/* 7. घरकुल व ग्रामपंचायत योजना संच */}
                {formData.activeFormCategory === 'GHARKUL_FORMS' && (
                  <>
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter((p) => activePagePreview === 0 || activePagePreview === p)
                      .map((pageNum) => (
                        <div key={pageNum} className="a4-container studio-a4-frame">
                          <GharkulFormPreview
                            data={gharkulData}
                            pageNumber={pageNum}
                            watermarkText={adminSettings.watermark.text}
                            watermarkSubText={adminSettings.watermark.subText}
                            watermarkColor={adminSettings.watermark.color}
                            watermarkOpacity={adminSettings.watermark.opacity}
                            watermarkFontSize={adminSettings.watermark.fontSize}
                            watermarkRotation={adminSettings.watermark.rotation}
                            watermarkEnabled={adminSettings.watermark.enabled}
                            isWatermarkRemoved={isWatermarkRemoved}
                          />
                        </div>
                      ))}
                  </>
                )}

                {/* 8. शोकसंदेश पत्रिका मेकर (B&W A4) */}
                {formData.activeFormCategory === 'SHOKSANDESH' && (
                  <div className="a4-container studio-a4-frame">
                    <ShoksandeshPreview
                      data={shoksandeshData}
                      watermarkText={adminSettings.watermark.text}
                      watermarkSubText={adminSettings.watermark.subText}
                      watermarkColor={adminSettings.watermark.color}
                      watermarkOpacity={adminSettings.watermark.opacity}
                      watermarkFontSize={adminSettings.watermark.fontSize}
                      watermarkRotation={adminSettings.watermark.rotation}
                      watermarkEnabled={adminSettings.watermark.enabled}
                      isWatermarkRemoved={isWatermarkRemoved}
                    />
                  </div>
                )}

                {/* 9. रेझ्युमे / बायोडाटा मेकर (A4 + फोटो) */}
                {formData.activeFormCategory === 'RESUME' && (
                  <div className="a4-container studio-a4-frame">
                    <ResumePreview
                      data={resumeData}
                      watermarkText={adminSettings.watermark.text}
                      watermarkSubText={adminSettings.watermark.subText}
                      watermarkColor={adminSettings.watermark.color}
                      watermarkOpacity={adminSettings.watermark.opacity}
                      watermarkFontSize={adminSettings.watermark.fontSize}
                      watermarkRotation={adminSettings.watermark.rotation}
                      watermarkEnabled={adminSettings.watermark.enabled}
                      isWatermarkRemoved={isWatermarkRemoved}
                    />
                  </div>
                )}
              </div>

              {/* Bottom Notice */}
              <div className="text-center text-xs text-slate-500 dark:text-slate-400 py-4 max-w-lg">
                'PDF डाउनलोड / प्रिंट' वर क्लिक केल्यावर उघडणाऱ्या विंडोमध्ये Destination / Printer मध्ये <b>"Save as PDF"</b> निवडून स्वच्छ A4 PDF डाऊनलोड करा.
              </div>
            </div>
          </div>
          </div>
        </main>
        )}

        {/* Bottom Google AdSense Leaderboard Banner */}
        <div className="max-w-[1750px] w-full mx-auto px-2 sm:px-4 py-1">
          <AdSenseBanner adminSettings={adminSettings} position="bottom" />
        </div>

        {/* Google AdSense Compliance Footer */}
                {krushiInfoOpen && (
          <div className="fixed inset-0 z-[90] bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="कृषी विभाग फॉर्मची माहिती">
            <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-[24px] bg-white dark:bg-slate-900 border border-orange-200 dark:border-orange-500/30 shadow-2xl p-5 sm:p-6">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">कृषी विभाग · ७ नमुने</div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-1">कृषी विभाग — हमीपत्र व संमतीपत्र संच</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-1.5">ट्रॅक्टर/औजारे हमीपत्र, घटक बदल, कांदाचाळ (३ पाने), सामाईक संमतीपत्र व पीक विमा. माहिती निवांत वाचा — फॉर्म भरण्यासाठी खालील बटण दाबल्यावरच तो उघडेल.</p>
              <ul className="mt-4 space-y-2.5">
                {KRUSHI_FORM_LIST.map((item) => (
                  <li key={item.id} className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 px-4 py-3">
                    <div className="text-sm font-extrabold text-slate-900 dark:text-white">{item.title} <span className="text-xs font-bold text-slate-500 dark:text-slate-400">· {item.pages} {item.pages === 1 ? 'पान' : 'पाने'}</span></div>
                    <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">{item.subtitle}</p>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2 mt-5">
                <button type="button" onClick={() => setKrushiInfoOpen(false)} className="px-4 min-h-[48px] rounded-2xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-700 dark:text-slate-200 cursor-pointer">बंद करा</button>
                <button type="button" onClick={() => { setKrushiInfoOpen(false); setPendingDept(null); handleCategoryChange('KRUSHI_FORMS'); }} className="px-6 min-h-[48px] rounded-2xl bg-gradient-to-r from-orange-600 to-amber-500 text-white text-sm font-extrabold cursor-pointer">फॉर्म भरा →</button>
              </div>
            </div>
          </div>
        )}

<Footer
          adminSettings={adminSettings}
          onOpenPrivacy={() => setIsPrivacyModalOpen(true)}
          onOpenTerms={() => {
            setTermsDefaultTab('terms');
            setIsTermsModalOpen(true);
          }}
          onOpenDisclaimer={() => {
            setTermsDefaultTab('disclaimer');
            setIsTermsModalOpen(true);
          }}
          onOpenAbout={() => {
            setTermsDefaultTab('about');
            setIsTermsModalOpen(true);
          }}
          onOpenGuides={() => setIsSchemeGuidesModalOpen(true)}
          onOpenFormRequest={() => setIsFormRequestModalOpen(true)}
        />
      </div>

      {/* DEDICATED PURE PRINT PORTAL (Active ONLY during browser print) */}
      <div className="hidden print:block print-document-root">
        {formData.activeFormCategory === 'ST_CASTE' && (
          (printTarget === 'single' && activePagePreview !== 0
            ? [activePagePreview]
            : [1, 2, 3, 4, 5, 6]
          ).map((pageNum) => (
            <div key={pageNum} className="print-sheet">
              {pageNum === 1 && <Page1 data={formData} onUpdate={updateFormData} />}
              {pageNum === 2 && <Page2 data={formData} onUpdate={updateFormData} />}
              {pageNum === 3 && <Page3 data={formData} onUpdate={updateFormData} />}
              {pageNum === 4 && <Page4 data={formData} onUpdate={updateFormData} />}
              {pageNum === 5 && <Page5 data={formData} onUpdate={updateFormData} />}
              {pageNum === 6 && <Page6 data={formData} onUpdate={updateFormData} />}
            </div>
          ))
        )}

        {formData.activeFormCategory === 'OBC_SC_CASTE' && (
          (printTarget === 'single' && activePagePreview !== 0
            ? [activePagePreview]
            : [1, 2, 3, 4, 5, 6, 7]
          ).map((pageNum) => (
            <div key={pageNum} className="print-sheet">
              <OBCForm data={formData} pageNumber={pageNum} onUpdate={updateFormData} />
            </div>
          ))
        )}

        {formData.activeFormCategory === 'INCOME_DECLARATION' && (
          <div className="print-sheet">
            <IncomeForm data={formData} onUpdate={updateFormData} />
          </div>
        )}

        {formData.activeFormCategory === 'SELF_DECLARATIONS_16' && (
          <div className="print-sheet">
            <SelfDeclarationForm data={formData} onUpdate={updateFormData} />
          </div>
        )}

        {formData.activeFormCategory === 'PAN_CARD_49A' && (
          (printTarget === 'single' && activePagePreview !== 0
            ? [activePagePreview]
            : [1, 2]
          ).map((pageNum) => (
            <div key={pageNum} className="print-sheet">
              <PanCardForm data={formData} pageNumber={pageNum as 1 | 2} />
            </div>
          ))
        )}

        {formData.activeFormCategory === 'KRUSHI_FORMS' && (
          (printTarget === 'single' && activePagePreview !== 0
            ? [activePagePreview]
            : Array.from({ length: totalPages }, (_, i) => i + 1)
          ).map((pageNum) => (
            <div key={pageNum} className="print-sheet">
              <KrushiFormPreview
                data={krushiData}
                pageNumber={pageNum}
                watermarkText={adminSettings.watermark.text}
                watermarkSubText={adminSettings.watermark.subText}
                watermarkColor={adminSettings.watermark.color}
                watermarkOpacity={adminSettings.watermark.opacity}
                watermarkFontSize={adminSettings.watermark.fontSize}
                watermarkRotation={adminSettings.watermark.rotation}
                watermarkEnabled={adminSettings.watermark.enabled}
                isWatermarkRemoved={isWatermarkRemoved}
              />
            </div>
          ))
        )}

        {formData.activeFormCategory === 'GHARKUL_FORMS' && (
          (printTarget === 'single' && activePagePreview !== 0
            ? [activePagePreview]
            : Array.from({ length: totalPages }, (_, i) => i + 1)
          ).map((pageNum) => (
            <div key={pageNum} className="print-sheet">
              <GharkulFormPreview
                data={gharkulData}
                pageNumber={pageNum}
                watermarkText={adminSettings.watermark.text}
                watermarkSubText={adminSettings.watermark.subText}
                watermarkColor={adminSettings.watermark.color}
                watermarkOpacity={adminSettings.watermark.opacity}
                watermarkFontSize={adminSettings.watermark.fontSize}
                watermarkRotation={adminSettings.watermark.rotation}
                watermarkEnabled={adminSettings.watermark.enabled}
                isWatermarkRemoved={isWatermarkRemoved}
              />
            </div>
          ))
        )}

        {formData.activeFormCategory === 'SHOKSANDESH' && (
          <div className={`print-sheet ${shoksandeshData.orientation === 'landscape' ? 'print-landscape' : ''}`}>
            <ShoksandeshPreview
              data={shoksandeshData}
              watermarkText={adminSettings.watermark.text}
              watermarkSubText={adminSettings.watermark.subText}
              watermarkColor={adminSettings.watermark.color}
              watermarkOpacity={adminSettings.watermark.opacity}
              watermarkFontSize={adminSettings.watermark.fontSize}
              watermarkRotation={adminSettings.watermark.rotation}
              watermarkEnabled={adminSettings.watermark.enabled}
              isWatermarkRemoved={isWatermarkRemoved}
            />
          </div>
        )}

        {formData.activeFormCategory === 'RESUME' && (
          <div className="print-sheet">
            <ResumePreview
              data={resumeData}
              watermarkText={adminSettings.watermark.text}
              watermarkSubText={adminSettings.watermark.subText}
              watermarkColor={adminSettings.watermark.color}
              watermarkOpacity={adminSettings.watermark.opacity}
              watermarkFontSize={adminSettings.watermark.fontSize}
              watermarkRotation={adminSettings.watermark.rotation}
              watermarkEnabled={adminSettings.watermark.enabled}
              isWatermarkRemoved={isWatermarkRemoved}
            />
          </div>
        )}
      </div>

      {/* Master Admin Panel Modal */}
      <AdminPanelModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        settings={adminSettings}
        onSaveSettings={handleSaveAdminSettings}
        onResetDefault={handleResetAdminSettings}
        subscribedCenters={subscribedCenters}
        onUpdateSubscribedCenters={handleUpdateSubscribedCenters}
        adminToken={adminToken}
        activeAdminId={adminIdActive}
        storageMode={serverStorageMode}
        onAdminAuthenticated={(token, adminId) => {
          setAdminToken(token);
          setAdminIdActive(adminId);
        }}
        onAdminLogout={() => setAdminToken(null)}
        cloudAdminEmail={cloudAdminUser?.email || null}
        isCloudAdminVerified={isVerifiedAdminUser(cloudAdminUser)}
        cloudSyncStatus={cloudSyncStatus}
        cloudSyncError={cloudSyncError}
        onSyncNowToCloud={handleSyncNowToCloud}
      />

      {/* Google User Profile & Login Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        user={userProfile}
        onUpdateUser={(updated) => setUserProfile((prev) => ({ ...prev, ...updated }))}
        onOpenPayment={() => setIsPaymentModalOpen(true)}
      />

      {/* Payment & Watermark Unlock Modal (Per-Document Specific Pricing) */}
      <PaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => {
          setIsPaymentModalOpen(false);
          setPendingToolPayment(null);
        }}
        user={userProfile}
        adminSettings={adminSettings}
        currentCategory={pendingToolPayment ? 'DIGITAL_TOOLS' : formData.activeFormCategory}
        customDocTitle={pendingToolPayment?.toolName}
        customAmount={pendingToolPayment?.amount}
        toolId={pendingToolPayment?.toolId}
        pageCount={printTarget === 'single' ? 1 : totalPages}
        initialPaymentReference={pendingMixpayRef}
        onClearInitialReference={() => setPendingMixpayRef(null)}
        onUnlockWatermarkForPrint={() => {
          let resolvedToolId: string = pendingToolPayment?.toolId || '';
          if (!resolvedToolId && formData.activeFormCategory === 'DIGITAL_TOOLS') {
            try {
              resolvedToolId =
                sessionStorage.getItem('last_mixpay_tool') ||
                localStorage.getItem('last_mixpay_tool') ||
                '';
            } catch {
              resolvedToolId = '';
            }
          }
          if (resolvedToolId) {
            setUnlockedTools((prev) => {
              const next = { ...prev, [resolvedToolId]: true };
              try {
                sessionStorage.setItem('unlocked_digital_tools_v1', JSON.stringify(next));
                sessionStorage.removeItem('last_mixpay_tool');
                sessionStorage.removeItem('last_mixpay_ref');
                sessionStorage.removeItem('last_mixpay_tx_id');
                localStorage.removeItem('last_mixpay_tool');
                localStorage.removeItem('last_mixpay_ref');
                localStorage.removeItem('last_mixpay_tx_id');
              } catch {
                // ignore
              }
              return next;
            });
            setActiveToolToOpen(resolvedToolId as DigitalToolType);
            setToolsOpenDirectly(true);
            setPendingToolPayment(null);
            setPendingMixpayRef(null);
            setIsPaymentModalOpen(false);
            setPaymentConfirmedNotice(true);
            return;
          }
          try {
            sessionStorage.removeItem('last_mixpay_tool');
            sessionStorage.removeItem('last_mixpay_ref');
            sessionStorage.removeItem('last_mixpay_tx_id');
            localStorage.removeItem('last_mixpay_tool');
            localStorage.removeItem('last_mixpay_ref');
            localStorage.removeItem('last_mixpay_tx_id');
          } catch {
            // ignore
          }
          setHasPaidCurrentDoc(true);
          setPendingMixpayRef(null);
          setIsPaymentModalOpen(false);
          setPaymentConfirmedNotice(true);
          const nextAction = pendingPostPaymentAction;
          setTimeout(() => {
            if (nextAction === 'pdf_download') {
              setIsPdfDownloadModalOpen(true);
            } else {
              executePrint(printTarget === 'all');
            }
          }, 300);
        }}
      />

      {/* Payment-Gated Compressed PDF Download Modal (Page Range + KB Limit) */}
      <FormPdfDownloadModal
        isOpen={isPdfDownloadModalOpen}
        onClose={() => setIsPdfDownloadModalOpen(false)}
        formData={{
          ...formData,
          isWatermarkRemoved: isWatermarkRemoved || !adminSettings.payment.isPaymentSystemActive
        }}
        krushiData={krushiData}
        gharkulData={gharkulData}
        shoksandeshData={shoksandeshData}
        resumeData={resumeData}
        totalPages={totalPages}
        activePagePreview={activePagePreview}
        onFallbackPrint={(all) => executePrint(all)}
      />

      {/* Saved Profiles / Village Templates Modal */}
      <SavedProfilesModal
        isOpen={isProfilesModalOpen}
        onClose={() => setIsProfilesModalOpen(false)}
        profiles={villageProfiles}
        currentFormData={formData}
        onSaveProfile={handleSaveVillageProfile}
        onDeleteProfile={handleDeleteVillageProfile}
        onApplyProfile={handleApplyVillageProfile}
      />

      {/* Google AdSense Compliance & Legal Modals */}
      <PrivacyPolicyModal
        isOpen={isPrivacyModalOpen}
        onClose={() => setIsPrivacyModalOpen(false)}
        adminSettings={adminSettings}
      />

      <TermsAndAboutModal
        isOpen={isTermsModalOpen}
        onClose={() => setIsTermsModalOpen(false)}
        adminSettings={adminSettings}
        defaultTab={termsDefaultTab}
      />

      <SchemeGuidesModal
        isOpen={isSchemeGuidesModalOpen}
        onClose={() => setIsSchemeGuidesModalOpen(false)}
        initialGuideId={selectedGuideId}
        onSelectFormCategory={(cat) => {
          handleCategoryChange(cat as any);
          setIsSchemeGuidesModalOpen(false);
        }}
      />

      <FormRequestModal
        isOpen={isFormRequestModalOpen}
        onClose={() => setIsFormRequestModalOpen(false)}
      />

      <SevaDeskProModal
        isOpen={isSevaDeskOpen}
        onClose={() => setIsSevaDeskOpen(false)}
        initialTab={sevaDeskInitialTab}
      />

      <CustomerPortalModal
        isOpen={isCustomerPortalOpen}
        onClose={() => {
          setIsCustomerPortalOpen(false);
          setFocusCustomerPlans(false);
        }}
        adminSettings={adminSettings}
        authUser={cloudAdminUser}
        account={customerAccount}
        isSubscriptionVerified={isCustomerSubVerified}
        focusPlans={focusCustomerPlans}
        onAccountUpdated={(updated, verifiedActive) => {
          setCustomerAccount(updated);
          if (typeof verifiedActive === 'boolean') {
            setIsCustomerSubVerified(verifiedActive);
          }
        }}
        initialPendingOrder={pendingSubOrder}
        onClearPendingOrder={() => setPendingSubOrder(null)}
      />

      <OfflineIndicator />
    </>
  );
}
