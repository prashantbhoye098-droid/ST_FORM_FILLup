import React, { useState, useEffect, useCallback } from 'react';
import type { User } from 'firebase/auth';
import {
  X,
  Crown,
  CheckCircle2,
  ShieldCheck,
  Mail,
  Lock,
  User as UserIcon,
  Building2,
  Phone,
  MapPin,
  LogOut,
  Zap,
  ExternalLink,
  RefreshCw,
  AlertCircle,
  Clock,
  Eye,
  EyeOff,
  ArrowLeft,
  MessageCircle,
  Copy,
  KeyRound
} from 'lucide-react';
import { AdminSettings } from '../types/admin';
import {
  CustomerAccountRecord,
  SubscriptionPlanId,
  signInCustomerWithGoogle,
  registerCustomerWithEmail,
  signInCustomerWithEmail,
  resetCustomerPassword,
  signOutCustomer,
  saveCustomerProfile,
  activateCustomerSubscription,
  isActiveSubscriptionRecord
} from '../firebase';

interface CustomerPortalModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminSettings: AdminSettings;
  authUser: User | null;
  account: CustomerAccountRecord | null;
  isSubscriptionVerified: boolean;
  onAccountUpdated: (account: CustomerAccountRecord | null, verifiedActive?: boolean) => void;
  initialPendingOrder?: {
    reference: string;
    transactionId?: string;
    plan: SubscriptionPlanId;
    amount: number;
  } | null;
  onClearPendingOrder?: () => void;
}

const PLAN_META: {
  id: SubscriptionPlanId;
  label: string;
  duration: string;
  badge?: string;
}[] = [
  { id: 'monthly', label: 'मासिक', duration: '३० दिवस' },
  { id: 'quarterly', label: 'त्रैमासिक', duration: '९० दिवस' },
  { id: 'yearly', label: 'वार्षिक', duration: '३६५ दिवस', badge: 'लोकप्रिय' }
];

function mapAuthError(err: any): string {
  const code = String(err?.code || '');
  if (code === 'auth/email-already-in-use') {
    return 'हा ईमेल आधीच नोंदणीकृत आहे. कृपया "लॉगिन" टॅब वापरून लॉगिन करा.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'ईमेल किंवा पासवर्ड चुकीचा आहे. कृपया पुन्हा तपासा.';
  }
  if (code === 'auth/weak-password') {
    return 'पासवर्ड किमान ६ अक्षरांचा असणे आवश्यक आहे.';
  }
  if (code === 'auth/invalid-email') {
    return 'कृपया योग्य ईमेल पत्ता टाका.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'ईमेल-पासवर्ड लॉगिन सध्या सुरू नाही. कृपया सध्या "Google ने पुढे जा" वापरा.';
  }
  if (code === 'auth/too-many-requests') {
    return 'खूप वेळा प्रयत्न झाले आहेत. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा.';
  }
  if (code === 'auth/missing-email') {
    return 'कृपया तुमचा नोंदणीकृत ईमेल पत्ता टाका.';
  }
  if (code === 'auth/network-request-failed') {
    return 'इंटरनेट कनेक्शन तपासा आणि पुन्हा प्रयत्न करा.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'हे डोमेन Firebase मध्ये अधिकृत केलेले नाही. कृपया मुख्य ॲडमीनशी संपर्क करा.';
  }
  if (code === 'auth/popup-blocked') {
    return 'ब्राउझरने लॉगिन पॉपअप ब्लॉक केले आहे. कृपया पॉपअप allow करून पुन्हा प्रयत्न करा.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'लॉगिन पॉपअप बंद केले गेले. कृपया पुन्हा प्रयत्न करा.';
  }
  const baseMsg = err?.message || 'काहीतरी चूक झाली. कृपया पुन्हा प्रयत्न करा.';
  return code ? `${baseMsg} (${code})` : baseMsg;
}

const ADMIN_WHATSAPP_NUMBER = '919284464660';
const ADMIN_WHATSAPP_DISPLAY = '9284464660';

function toAsciiDigits(raw: string): string {
  const devanagariMap: Record<string, string> = {
    '०': '0',
    '१': '1',
    '२': '2',
    '३': '3',
    '४': '4',
    '५': '5',
    '६': '6',
    '७': '7',
    '८': '8',
    '९': '9'
  };
  return String(raw || '')
    .replace(/[०-९]/g, (ch) => devanagariMap[ch] || ch)
    .replace(/\D/g, '');
}

function buildWhatsappWebUrl(phone: string, message: string): string {
  const digits = toAsciiDigits(phone);
  const full = digits.length === 10 ? `91${digits}` : digits.length >= 11 ? digits : ADMIN_WHATSAPP_NUMBER;
  return `https://web.whatsapp.com/send?phone=${full}&text=${encodeURIComponent(message)}`;
}

function buildWhatsappAppUrl(phone: string, message: string): string {
  const digits = toAsciiDigits(phone);
  const full = digits.length === 10 ? `91${digits}` : digits.length >= 11 ? digits : ADMIN_WHATSAPP_NUMBER;
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}

const RECENT_EMAILS_STORAGE_KEY = 'mauli_recent_customer_emails';

function loadRecentEmails(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_EMAILS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === 'string' && x.includes('@')).slice(0, 3);
  } catch {
    return [];
  }
}

function saveRecentEmail(email: string): string[] {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !normalized.includes('@')) return loadRecentEmails();
  const next = [normalized, ...loadRecentEmails().filter((e) => e !== normalized)].slice(0, 3);
  try {
    localStorage.setItem(RECENT_EMAILS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage limits
  }
  return next;
}

function getDaysRemaining(account: CustomerAccountRecord | null): number | null {
  if (!account || account.plan === 'lifetime' || !account.expiresAt) return null;
  const exp = new Date(account.expiresAt);
  if (Number.isNaN(exp.getTime())) return null;
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const expStart = new Date(exp.getFullYear(), exp.getMonth(), exp.getDate()).getTime();
  return Math.round((expStart - todayStart) / (1000 * 60 * 60 * 24));
}

function clearSavedSubMixpayStorage() {
  try {
    sessionStorage.removeItem('last_mixpay_ref');
    sessionStorage.removeItem('last_mixpay_tx_id');
    sessionStorage.removeItem('last_mixpay_sub_plan');
    sessionStorage.removeItem('last_mixpay_sub_amount');
    sessionStorage.removeItem('last_mixpay_sub_url');
    localStorage.removeItem('last_mixpay_ref');
    localStorage.removeItem('last_mixpay_tx_id');
    localStorage.removeItem('last_mixpay_sub_plan');
    localStorage.removeItem('last_mixpay_sub_amount');
    localStorage.removeItem('last_mixpay_sub_url');
  } catch {
    // ignore
  }
}

export const CustomerPortalModal: React.FC<CustomerPortalModalProps> = ({
  isOpen,
  onClose,
  adminSettings,
  authUser,
  account,
  isSubscriptionVerified,
  onAccountUpdated,
  initialPendingOrder,
  onClearPendingOrder
}) => {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [authView, setAuthView] = useState<'auth' | 'forgot'>('auth');
  const [forgotTab, setForgotTab] = useState<'password' | 'email'>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [regName, setRegName] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');

  // Forgot Password / Email recovery state
  const [resetEmail, setResetEmail] = useState('');
  const [resetSentTo, setResetSentTo] = useState('');
  const [resetCooldown, setResetCooldown] = useState(0);
  const [recentEmails, setRecentEmails] = useState<string[]>([]);
  const [recoverName, setRecoverName] = useState('');
  const [recoverMobile, setRecoverMobile] = useState('');
  const [recoverCenter, setRecoverCenter] = useState('');
  const [copiedRecoverMsg, setCopiedRecoverMsg] = useState(false);
  const [dashResetBusy, setDashResetBusy] = useState(false);
  const [dashResetMsg, setDashResetMsg] = useState('');

  // Profile fields
  const [centerName, setCenterName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [village, setVillage] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState('');

  // Subscription & MixPay checkout state
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanId>('yearly');
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<{
    reference: string;
    paymentUrl: string;
    transactionId?: string;
    plan: SubscriptionPlanId;
    amount: number;
    redirectOriginWarning?: string;
  } | null>(null);
  const [payError, setPayError] = useState('');
  const [activationSuccess, setActivationSuccess] = useState('');
  const [redirectWarningOrigin, setRedirectWarningOrigin] = useState('');

  const resolvedUserEmail = (
    authUser?.email ||
    account?.email ||
    authUser?.providerData?.find((p) => p?.email)?.email ||
    ''
  ).trim();

  const resolvedDisplayName = (
    ownerName ||
    account?.ownerName ||
    authUser?.displayName ||
    resolvedUserEmail ||
    'केंद्र संचालक'
  ).trim();

  const avatarInitials = (() => {
    const parts = resolvedDisplayName.replace(/[^a-zA-Z\u0900-\u097F\s]/g, '').trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return (resolvedDisplayName[0] || 'M').toUpperCase();
  })();

  useEffect(() => {
    if (!isOpen) return;
    setCenterName(account?.centerName || '');
    setOwnerName(account?.ownerName || authUser?.displayName || '');
    setMobile(account?.mobile || '');
    setVillage(account?.village || '');
    setRecentEmails(loadRecentEmails());
    if (resolvedUserEmail) {
      setRecentEmails(saveRecentEmail(resolvedUserEmail));
    }
    setAuthError('');
    setAuthNotice('');
    setPayError('');
    setProfileSavedMsg('');
    setDashResetMsg('');
  }, [isOpen, account, authUser, resolvedUserEmail]);

  useEffect(() => {
    if (resetCooldown <= 0) return;
    const t = window.setTimeout(() => setResetCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [resetCooldown]);

  const getPlanPrice = (plan: SubscriptionPlanId): number => {
    const p = adminSettings.payment;
    if (plan === 'monthly') return Math.max(1, Number(p.monthlyPlanPrice || 199));
    if (plan === 'quarterly') return Math.max(1, Number(p.quarterlyPlanPrice || 499));
    return Math.max(1, Number(p.yearlyPlanPrice || 1199));
  };

  const ensureMixpayCheckoutLoaded = useCallback(async (timeoutMs = 2500): Promise<boolean> => {
    if (typeof window === 'undefined') return false;
    if (typeof window.MixPayCheckout?.open === 'function') return true;

    const existing = document.querySelector(
      'script[src="https://dashboard.ampay.in/pay-js/v1/checkout.js"]'
    );
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://dashboard.ampay.in/pay-js/v1/checkout.js';
      script.async = true;
      document.head.appendChild(script);
    }

    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (typeof window.MixPayCheckout?.open === 'function') return true;
      await new Promise((r) => window.setTimeout(r, 100));
    }
    return typeof window.MixPayCheckout?.open === 'function';
  }, []);

  const checkAndActivateOrder = useCallback(
    async (
      order: {
        reference: string;
        transactionId?: string;
        plan: SubscriptionPlanId;
        amount: number;
      },
      forceLive = false
    ) => {
      if (!authUser) return;
      try {
        setIsCheckingStatus(true);
        const qs = new URLSearchParams();
        if (order.transactionId) qs.set('id', order.transactionId);
        if (forceLive) qs.set('force', '1');
        const res = await fetch(
          `/api/payment/status/${encodeURIComponent(order.reference)}?${qs.toString()}`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (data.status === 'paid') {
          try {
            window.MixPayCheckout?.close?.();
          } catch {
            // ignore
          }
          const paidAmount =
            typeof data.amountPaise === 'number' && data.amountPaise > 0
              ? data.amountPaise / 100
              : order.amount;
          const updated = await activateCustomerSubscription(authUser, {
            plan: order.plan,
            amountPaid: paidAmount,
            paymentReference: order.reference,
            transactionId: String(data.transactionId || order.transactionId || ''),
            ownerName,
            centerName,
            mobile,
            village
          });
          clearSavedSubMixpayStorage();
          setPendingOrder(null);
          onClearPendingOrder?.();
          setActivationSuccess(
            'पेमेंट यशस्वी झाले! तुमचे सबस्क्रिप्शन आता सक्रिय झाले असून वॉटरमार्कशिवाय अमर्याद प्रिंट/PDF व सर्व डिजिटल टूल्स अनलॉक झाले आहेत.'
          );
          onAccountUpdated(updated, true);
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
          clearSavedSubMixpayStorage();
          setPendingOrder(null);
          onClearPendingOrder?.();
          setPayError(
            data.status === 'cancelled'
              ? 'तुम्ही पेमेंट रद्द केले आहे. कृपया पुन्हा प्रयत्न करा.'
              : data.status === 'expired'
              ? 'पेमेंट लिंकची मुदत संपली आहे. कृपया नवीन पेमेंट सुरू करा.'
              : 'पेमेंट अयशस्वी झाले. कृपया पुन्हा प्रयत्न करा.'
          );
        }
      } catch (err: any) {
        setPayError(err?.message || 'सबस्क्रिप्शन सक्रिय करताना अडचण आली.');
      } finally {
        setIsCheckingStatus(false);
      }
    },
    [authUser, centerName, mobile, onAccountUpdated, onClearPendingOrder, ownerName, village]
  );

  // Restore pending subscription payment after returning from redirect
  useEffect(() => {
    if (!isOpen || !authUser || !initialPendingOrder) return;
    let savedUrl = '';
    try {
      savedUrl =
        sessionStorage.getItem('last_mixpay_sub_url') ||
        localStorage.getItem('last_mixpay_sub_url') ||
        '';
    } catch {
      savedUrl = '';
    }
    setPendingOrder({
      ...initialPendingOrder,
      paymentUrl: savedUrl
    });
    void checkAndActivateOrder(initialPendingOrder, true);
  }, [isOpen, authUser, initialPendingOrder, checkAndActivateOrder]);

  // Auto-poll MixPay status while checkout is open
  useEffect(() => {
    if (!isOpen || !pendingOrder || !authUser) return;
    const timer = window.setInterval(() => {
      void checkAndActivateOrder(pendingOrder, false);
    }, 3000);
    const onFocus = () => {
      if (document.visibilityState === 'visible') {
        void checkAndActivateOrder(pendingOrder, true);
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [isOpen, pendingOrder, authUser, checkAndActivateOrder]);

  if (!isOpen) return null;

  const isActive = isActiveSubscriptionRecord(account) && isSubscriptionVerified;
  const isSuspended = account?.status === 'suspended';
  const daysLeft = getDaysRemaining(account);
  const planPrice = getPlanPrice(selectedPlan);
  const mixpayEnabled = adminSettings.payment.mixpay?.enabled ?? true;

  const handleGoogleLogin = async () => {
    setAuthBusy(true);
    setAuthError('');
    setAuthNotice('');
    try {
      const user = await signInCustomerWithGoogle();
      if (user.email) {
        setRecentEmails(saveRecentEmail(user.email));
      }
      setAuthView('auth');
    } catch (err) {
      setAuthError(mapAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    if (!email.trim() || !password) {
      setAuthError('कृपया ईमेल आणि पासवर्ड दोन्ही भरा.');
      return;
    }
    setAuthBusy(true);
    try {
      if (authTab === 'register') {
        await registerCustomerWithEmail(email, password, regName);
      } else {
        await signInCustomerWithEmail(email, password);
      }
      setRecentEmails(saveRecentEmail(email));
      setPassword('');
    } catch (err) {
      setAuthError(mapAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const openForgotView = (tab: 'password' | 'email') => {
    setAuthView('forgot');
    setForgotTab(tab);
    setAuthError('');
    setAuthNotice('');
    setResetSentTo('');
    if (email.trim()) {
      setResetEmail(email.trim());
    }
    if (regName.trim() && !recoverName.trim()) {
      setRecoverName(regName.trim());
    }
    setCopiedRecoverMsg(false);
  };

  const handlePasswordResetSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    const targetEmail = (resetEmail || email).trim();
    if (!targetEmail || !targetEmail.includes('@')) {
      setAuthError('कृपया तुमचा नोंदणीकृत ईमेल पत्ता योग्यरीत्या टाका.');
      return;
    }
    if (resetCooldown > 0) return;
    setAuthBusy(true);
    try {
      await resetCustomerPassword(targetEmail);
      setResetSentTo(targetEmail);
      setEmail(targetEmail);
      setResetEmail(targetEmail);
      setResetCooldown(60);
      setRecentEmails(saveRecentEmail(targetEmail));
      setAuthNotice(
        `पासवर्ड रीसेट लिंक ${targetEmail} वर पाठवली आहे. कृपया Inbox आणि Spam/Junk फोल्डर तपासा.`
      );
    } catch (err: any) {
      const code = String(err?.code || '');
      if (code === 'auth/user-not-found') {
        setAuthError('या ईमेल पत्त्यावर कोणतेही खाते सापडले नाही. कृपया ईमेल तपासा किंवा नवीन नोंदणी करा.');
      } else {
        setAuthError(mapAuthError(err));
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleDashboardPasswordReset = async () => {
    if (!resolvedUserEmail) return;
    setDashResetBusy(true);
    setPayError('');
    setDashResetMsg('');
    try {
      await resetCustomerPassword(resolvedUserEmail);
      setDashResetMsg(
        `पासवर्ड बदलण्याची लिंक ${resolvedUserEmail} वर पाठवली आहे. Inbox / Spam फोल्डर तपासा.`
      );
    } catch (err) {
      setPayError(mapAuthError(err));
    } finally {
      setDashResetBusy(false);
    }
  };

  // Always deliver Admin ID/Password & recovery requests to 9284464660 via WhatsApp Web
  const adminSupportPhone = ADMIN_WHATSAPP_NUMBER;

  const effectiveRecoverName = (
    recoverName ||
    ownerName ||
    account?.ownerName ||
    authUser?.displayName ||
    regName ||
    ''
  ).trim();
  const effectiveRecoverEmail = (
    resolvedUserEmail ||
    resetEmail ||
    email ||
    ''
  ).trim();
  const effectiveRecoverMobile = (recoverMobile || mobile || '').trim();
  const effectiveRecoverCenter = (recoverCenter || centerName || '').trim();

  const buildAdminWhatsappMessage = (topic: 'forgot_password' | 'forgot_email' | 'need_credentials') => {
    const header =
      topic === 'forgot_password'
        ? 'नमस्कार ॲडमीन, मला पासवर्ड रीसेट / नवीन लॉगिन पासवर्ड हवा आहे.'
        : topic === 'forgot_email'
        ? 'नमस्कार ॲडमीन, मला माझा MAULISERVICES.IN खात्याचा नोंदणीकृत ईमेल आयडी व लॉगिन माहिती हवी आहे.'
        : 'नमस्कार ॲडमीन, मला MAULISERVICES.IN पोर्टलसाठी नोंदणी ID व पासवर्ड हवा आहे.';

    return [
      header,
      effectiveRecoverName ? `नाव: ${effectiveRecoverName}` : '',
      effectiveRecoverEmail ? `ईमेल आयडी: ${effectiveRecoverEmail}` : '',
      effectiveRecoverMobile ? `मोबाईल नंबर: ${effectiveRecoverMobile}` : '',
      effectiveRecoverCenter ? `केंद्राचे नाव: ${effectiveRecoverCenter}` : '',
      'कृपया माझे खाते तपासून लॉगिन ID व पासवर्ड पाठवा.'
    ]
      .filter(Boolean)
      .join('\n');
  };

  const forgotPasswordWhatsappMsg = buildAdminWhatsappMessage('forgot_password');
  const forgotEmailWhatsappMsg = buildAdminWhatsappMessage('forgot_email');
  const dashboardCredsWhatsappMsg = buildAdminWhatsappMessage('need_credentials');

  const forgotPasswordWaWebUrl = buildWhatsappWebUrl(adminSupportPhone, forgotPasswordWhatsappMsg);
  const forgotPasswordWaAppUrl = buildWhatsappAppUrl(adminSupportPhone, forgotPasswordWhatsappMsg);
  const forgotEmailWaWebUrl = buildWhatsappWebUrl(adminSupportPhone, forgotEmailWhatsappMsg);
  const forgotEmailWaAppUrl = buildWhatsappAppUrl(adminSupportPhone, forgotEmailWhatsappMsg);
  const dashboardCredsWaWebUrl = buildWhatsappWebUrl(adminSupportPhone, dashboardCredsWhatsappMsg);
  const dashboardCredsWaAppUrl = buildWhatsappAppUrl(adminSupportPhone, dashboardCredsWhatsappMsg);

  const handleCopyMessage = async (msg: string) => {
    try {
      await navigator.clipboard.writeText(msg);
      setCopiedRecoverMsg(true);
      window.setTimeout(() => setCopiedRecoverMsg(false), 2500);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser) return;
    setProfileSaving(true);
    setProfileSavedMsg('');
    setPayError('');
    try {
      const updated = await saveCustomerProfile(authUser, {
        ownerName,
        centerName,
        mobile,
        village
      });
      onAccountUpdated(updated, isSubscriptionVerified);
      setProfileSavedMsg('तुमची केंद्र माहिती सेव्ह झाली.');
    } catch (err: any) {
      setPayError(err?.message || 'माहिती सेव्ह करता आली नाही.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleCancelPendingOrder = () => {
    try {
      window.MixPayCheckout?.close?.();
    } catch {
      // ignore
    }
    clearSavedSubMixpayStorage();
    setPendingOrder(null);
    setRedirectWarningOrigin('');
    onClearPendingOrder?.();
  };

  const handleStartMixpaySubscription = async () => {
    if (!authUser) return;
    if (isSuspended) {
      setPayError('तुमचे खाते सध्या स्थगित (Suspended) केले आहे. कृपया ॲडमीनशी संपर्क करा.');
      return;
    }
    setIsCreatingOrder(true);
    setPayError('');
    setActivationSuccess('');
    setRedirectWarningOrigin('');

    try {
      // Save profile first so it's stored even if user redirects away
      await saveCustomerProfile(authUser, {
        ownerName,
        centerName,
        mobile,
        village
      });

      const planObj = PLAN_META.find((p) => p.id === selectedPlan);
      const description = `MAULISERVICES.IN Subscription - ${planObj?.label || selectedPlan}`;
      const res = await fetch('/api/payment/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: planPrice,
          description,
          subscriptionPlan: selectedPlan,
          embedCheckout: true,
          origin: window.location.origin,
          returnUrl: `${window.location.origin}${window.location.pathname}`,
          customer: {
            name: ownerName || authUser.displayName || undefined,
            email: resolvedUserEmail || undefined,
            phone: mobile || undefined
          }
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setPayError(data?.error || 'पेमेंट सुरू करता आले नाही. कृपया पुन्हा प्रयत्न करा.');
        return;
      }

      const redirectNotAllowed = data.redirectWarning === 'REDIRECT_NOT_ALLOWED';
      const warnOrigin = redirectNotAllowed
        ? String(data.redirectOrigin || window.location.origin)
        : '';
      if (warnOrigin) {
        setRedirectWarningOrigin(warnOrigin);
      }

      const newOrder = {
        reference: String(data.reference),
        paymentUrl: String(data.paymentUrl || ''),
        transactionId: data.transactionId ? String(data.transactionId) : undefined,
        plan: selectedPlan,
        amount: planPrice,
        redirectOriginWarning: warnOrigin || undefined
      };
      setPendingOrder(newOrder);

      try {
        sessionStorage.setItem('last_mixpay_ref', newOrder.reference);
        sessionStorage.setItem('last_mixpay_sub_plan', selectedPlan);
        sessionStorage.setItem('last_mixpay_sub_amount', String(planPrice));
        if (newOrder.paymentUrl) {
          sessionStorage.setItem('last_mixpay_sub_url', newOrder.paymentUrl);
        }
        if (newOrder.transactionId) {
          sessionStorage.setItem('last_mixpay_tx_id', newOrder.transactionId);
        }
        localStorage.setItem(
          'last_mixpay_ref',
          JSON.stringify({ ref: newOrder.reference, ts: Date.now() })
        );
        localStorage.setItem('last_mixpay_sub_plan', selectedPlan);
        localStorage.setItem('last_mixpay_sub_amount', String(planPrice));
        if (newOrder.paymentUrl) {
          localStorage.setItem('last_mixpay_sub_url', newOrder.paymentUrl);
        }
        if (newOrder.transactionId) {
          localStorage.setItem('last_mixpay_tx_id', newOrder.transactionId);
        }
      } catch {
        // ignore storage restrictions
      }

      // 1) Preferred: Embedded MixPay Checkout modal (user never leaves mauliservices.in!)
      let openedEmbedded = false;
      if (data.checkoutSession?.id && data.checkoutSession?.token && data.checkoutSession?.frameUrl) {
        const sdkReady = await ensureMixpayCheckoutLoaded(3000);
        if (sdkReady && typeof window.MixPayCheckout?.open === 'function') {
          openedEmbedded = true;
          window.MixPayCheckout.open({
            session: data.checkoutSession,
            fallbackUrl: newOrder.paymentUrl || undefined,
            fallback: 'auto',
            title: `${planObj?.label || ''} सबस्क्रिप्शन (₹${planPrice})`,
            closeOnBackdrop: false,
            onEvent: (event) => {
              const st = String(event?.status || '').toLowerCase();
              if (event?.type === 'paid' || st === 'paid' || st === 'succeeded' || st === 'completed') {
                void checkAndActivateOrder(newOrder, true);
              }
            }
          });
        }
      }

      // 2) Fallback when embedded modal isn't available:
      // If AmPay accepted returnUrl, auto-redirect in the SAME tab so it returns right back to this website!
      if (!openedEmbedded && newOrder.paymentUrl && data.redirectUrlAccepted) {
        window.location.assign(newOrder.paymentUrl);
      }
    } catch {
      setPayError('सर्व्हरशी संपर्क होऊ शकला नाही. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा.');
    } finally {
      setIsCreatingOrder(false);
    }
  };

  const handleLogout = async () => {
    await signOutCustomer();
    onAccountUpdated(null, false);
    setPendingOrder(null);
    setActivationSuccess('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-3 sm:p-5 no-print">
      <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white p-4 sm:p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black shadow-sm shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg tracking-tight">
                {authUser ? 'माझे खाते व सबस्क्रिप्शन प्लॅन' : 'ग्राहक लॉगिन व नवीन नोंदणी'}
              </h3>
              <p className="text-xs text-slate-300">
                सबस्क्रिप्शन घेतल्यावर वॉटरमार्कशिवाय अमर्याद प्रिंट/PDF व सर्व डिजिटल टूल्स सुरू होतात
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="बंद करा"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {!authUser ? (
            authView === 'forgot' ? (
              /* Dedicated Forgot Password & Forgot Email ID View */
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => {
                    setAuthView('auth');
                    setAuthError('');
                    setAuthNotice('');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-700 hover:text-indigo-700 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>लॉगिन पेजवर परत जा</span>
                </button>

                <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotTab('password');
                      setAuthError('');
                      setAuthNotice('');
                    }}
                    className={`py-2 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      forgotTab === 'password'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>पासवर्ड विसरलात?</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotTab('email');
                      setAuthError('');
                      setAuthNotice('');
                    }}
                    className={`py-2 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      forgotTab === 'email'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>ईमेल आयडी विसरलात?</span>
                  </button>
                </div>

                {authError && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{authError}</span>
                  </div>
                )}

                {authNotice && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{authNotice}</span>
                  </div>
                )}

                {forgotTab === 'password' ? (
                  <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-4">
                    <div>
                      <h4 className="font-black text-sm text-slate-900">
                        ईमेलवर पासवर्ड रीसेट लिंक मिळवा
                      </h4>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        तुमचा नोंदणीकृत ईमेल पत्ता खाली टाका. आम्ही त्यावर सुरक्षित पासवर्ड रीसेट लिंक पाठवू.
                        लिंक उघडून तुम्ही तुमचा नवीन पासवर्ड सेट करू शकता.
                      </p>
                    </div>

                    <form onSubmit={handlePasswordResetSubmit} className="space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          नोंदणीकृत ईमेल पत्ता:
                        </label>
                        <div className="relative">
                          <input
                            type="email"
                            value={resetEmail}
                            onChange={(e) => setResetEmail(e.target.value)}
                            placeholder="name@example.com"
                            className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                            autoFocus
                            required
                          />
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        </div>
                      </div>

                      {recentEmails.length > 0 && (
                        <div className="space-y-1">
                          <span className="text-[11px] font-bold text-slate-500">
                            या डिव्हाइसवर याआधी वापरलेले ईमेल:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {recentEmails.map((em) => (
                              <button
                                key={em}
                                type="button"
                                onClick={() => setResetEmail(em)}
                                className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-800 hover:bg-indigo-50 cursor-pointer"
                              >
                                {em}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={authBusy || resetCooldown > 0}
                        className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm shadow-sm transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {authBusy
                          ? 'लिंक पाठवत आहे...'
                          : resetCooldown > 0
                          ? `पुन्हा लिंक पाठवा (${resetCooldown} सेकंद)`
                          : resetSentTo
                          ? 'रीसेट लिंक पुन्हा पाठवा'
                          : 'पासवर्ड रीसेट लिंक पाठवा'}
                      </button>
                    </form>

                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950 space-y-1 leading-relaxed">
                      <p className="font-bold">महत्त्वाची टीप:</p>
                      <p>
                        १. ईमेल इनबॉक्समध्ये न दिसल्यास Gmail मधील <b>Spam / Junk</b> फोल्डर नक्की तपासा.
                      </p>
                      <p>
                        २. जर तुम्ही <b>Google बटनाने</b> खाते उघडले असेल तर पासवर्डची गरज नाही; थेट{' '}
                        <button
                          type="button"
                          onClick={() => void handleGoogleLogin()}
                          className="font-black text-indigo-700 underline cursor-pointer"
                        >
                          Google खात्याने लॉगिन करा
                        </button>
                        .
                      </p>
                    </div>

                    {/* Direct WhatsApp Web Admin Support (9284464660) */}
                    <div className="p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/60 space-y-2.5">
                      <div>
                        <h5 className="font-black text-xs text-emerald-950">
                          लिंक येत नाही का? ॲडमीनकडून थेट ID / पासवर्ड मागा
                        </h5>
                        <p className="text-[11px] text-slate-700 mt-0.5">
                          तुमचे नाव व ईमेल आयडी टाका आणि थेट <b>WhatsApp Web ({ADMIN_WHATSAPP_DISPLAY})</b> वर मेसेज पाठवा.
                        </p>
                      </div>
                      <input
                        type="text"
                        value={recoverName}
                        onChange={(e) => setRecoverName(e.target.value)}
                        placeholder="तुमचे पूर्ण नाव"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
                      />
                      <div className="flex flex-wrap gap-2">
                        <a
                          href={forgotPasswordWaWebUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-xs"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>WhatsApp Web वरून पाठवा ({ADMIN_WHATSAPP_DISPLAY})</span>
                        </a>
                        <a
                          href={forgotPasswordWaAppUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-300 text-emerald-800 font-bold text-xs"
                        >
                          <span>WhatsApp App</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => void handleCopyMessage(forgotPasswordWhatsappMsg)}
                          className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-bold text-xs cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>{copiedRecoverMsg ? 'कॉपी झाले!' : 'कॉपी'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Option 1: Google quick login */}
                    <div className="p-4 rounded-2xl border border-indigo-200 bg-indigo-50/50 space-y-2.5">
                      <h4 className="font-black text-sm text-indigo-950">
                        १. Google खात्याने खाते उघडले होते का?
                      </h4>
                      <p className="text-xs text-slate-700">
                        खाते Gmail आयडीने सुरू केले असल्यास थेट Google ने लॉगिन करा — पासवर्ड किंवा ईमेल आठवायची गरज नाही.
                      </p>
                      <button
                        type="button"
                        disabled={authBusy}
                        onClick={() => void handleGoogleLogin()}
                        className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-extrabold text-xs cursor-pointer disabled:opacity-60"
                      >
                        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                        </svg>
                        <span>Google खात्याने थेट लॉगिन करा</span>
                      </button>
                    </div>

                    {/* Option 2: Saved emails on this device */}
                    <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2.5">
                      <h4 className="font-black text-sm text-slate-900">
                        २. या डिव्हाइसवर याआधी लॉगिन केलेले ईमेल
                      </h4>
                      {recentEmails.length > 0 ? (
                        <div className="space-y-1.5">
                          {recentEmails.map((em) => (
                            <div
                              key={em}
                              className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                            >
                              <span className="font-mono font-bold text-slate-900 break-all">{em}</span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEmail(em);
                                    setAuthView('auth');
                                    setAuthTab('login');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold cursor-pointer"
                                >
                                  लॉगिन करा
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setResetEmail(em);
                                    setForgotTab('password');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold cursor-pointer"
                                >
                                  पासवर्ड रीसेट
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">
                          या ब्राउझरवर सध्या कोणताही जुना ईमेल सेव्ह आढळला नाही.
                        </p>
                      )}
                    </div>

                    {/* Option 3: Ask Admin via WhatsApp Web (9284464660) */}
                    <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 space-y-3">
                      <div>
                        <h4 className="font-black text-sm text-emerald-950">
                          ३. ॲडमीनकडून नोंदणीकृत ईमेल / ID व पासवर्ड मागा (WhatsApp Web)
                        </h4>
                        <p className="text-xs text-slate-700 mt-0.5">
                          तुमचे नाव, ईमेल (आठवत असल्यास) व मोबाईल नंबर भरून थेट <b>{ADMIN_WHATSAPP_DISPLAY}</b> वर WhatsApp Web मधून मेसेज पाठवा.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          value={recoverName}
                          onChange={(e) => setRecoverName(e.target.value)}
                          placeholder="तुमचे पूर्ण नाव"
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
                        />
                        <input
                          type="tel"
                          maxLength={10}
                          value={recoverMobile}
                          onChange={(e) => setRecoverMobile(e.target.value.replace(/\D/g, ''))}
                          placeholder="नोंदणीकृत १० अंकी मोबाईल नंबर"
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono text-slate-900"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="email"
                          value={resetEmail}
                          onChange={(e) => setResetEmail(e.target.value)}
                          placeholder="ईमेल आयडी (आठवत असल्यास)"
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
                        />
                        <input
                          type="text"
                          value={recoverCenter}
                          onChange={(e) => setRecoverCenter(e.target.value)}
                          placeholder="केंद्राचे नाव (ऐच्छिक)"
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
                        />
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <a
                          href={forgotEmailWaWebUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-xs"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>WhatsApp Web वरून पाठवा ({ADMIN_WHATSAPP_DISPLAY})</span>
                        </a>
                        <a
                          href={forgotEmailWaAppUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1 px-3 py-2.5 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-300 text-emerald-800 font-bold text-xs"
                        >
                          <span>WhatsApp App</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => void handleCopyMessage(forgotEmailWhatsappMsg)}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-bold text-xs cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>{copiedRecoverMsg ? 'मेसेज कॉपी झाला!' : 'मेसेज कॉपी करा'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
            /* Auth View */
            <div className="space-y-4">
              {/* Google Sign-In */}
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void handleGoogleLogin()}
                className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-white hover:bg-slate-50 border-2 border-slate-300 hover:border-slate-400 rounded-xl shadow-xs text-slate-900 font-extrabold text-sm transition-all cursor-pointer disabled:opacity-60"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Google खात्याने लगेच लॉगिन / नोंदणी करा</span>
              </button>

              <div className="flex items-center gap-3 text-[11px] text-slate-400 font-bold">
                <div className="flex-1 h-px bg-slate-200" />
                <span>किंवा ईमेल-पासवर्ड वापरा</span>
                <div className="flex-1 h-px bg-slate-200" />
              </div>

              {/* Tabs */}
              <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login');
                    setAuthError('');
                    setAuthNotice('');
                  }}
                  className={`py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${
                    authTab === 'login'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  लॉगिन (Login)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('register');
                    setAuthError('');
                    setAuthNotice('');
                  }}
                  className={`py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${
                    authTab === 'register'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  नवीन नोंदणी (Register)
                </button>
              </div>

              {authError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              {authNotice && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authNotice}</span>
                </div>
              )}

              <form onSubmit={handleEmailAuth} className="space-y-3">
                {authTab === 'register' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      तुमचे पूर्ण नाव:
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="उदा. राहुल सुरेश पाटील"
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                        required
                      />
                      <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    </div>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      ईमेल पत्ता:
                    </label>
                    {authTab === 'login' && (
                      <button
                        type="button"
                        onClick={() => openForgotView('email')}
                        className="text-[11px] font-bold text-indigo-700 hover:underline cursor-pointer"
                      >
                        ईमेल विसरलात?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      पासवर्ड:
                    </label>
                    {authTab === 'login' && (
                      <button
                        type="button"
                        onClick={() => openForgotView('password')}
                        className="text-[11px] font-bold text-indigo-700 hover:underline cursor-pointer"
                      >
                        पासवर्ड विसरलात?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={authTab === 'register' ? 'किमान ६ अक्षरांचा पासवर्ड' : 'आपला पासवर्ड टाका'}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-10 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                      required
                      minLength={6}
                    />
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
                      aria-label={showPassword ? 'पासवर्ड लपवा' : 'पासवर्ड पहा'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-sm shadow-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  {authBusy
                    ? 'प्रक्रिया सुरू आहे...'
                    : authTab === 'register'
                    ? 'खाते तयार करा व प्लॅन निवडा'
                    : 'लॉगिन करा'}
                </button>

                {authTab === 'login' && (
                  <div className="flex items-center justify-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => openForgotView('password')}
                      className="text-xs font-bold text-indigo-700 hover:underline cursor-pointer"
                    >
                      पासवर्ड विसरलात?
                    </button>
                    <span className="text-slate-300">•</span>
                    <button
                      type="button"
                      onClick={() => openForgotView('email')}
                      className="text-xs font-bold text-indigo-700 hover:underline cursor-pointer"
                    >
                      ईमेल आयडी विसरलात?
                    </button>
                  </div>
                )}
              </form>

              {/* Preview Plans while logged out */}
              <div className="pt-3 border-t border-slate-200 space-y-2.5">
                <p className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-500" />
                  <span>उपलब्ध सबस्क्रिप्शन प्लॅन्स (MixPay ऑटो-ॲक्टिव्हेशन):</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {PLAN_META.map((p) => (
                    <div
                      key={p.id}
                      className={`p-2.5 rounded-xl border text-center relative ${
                        p.id === 'yearly'
                          ? 'bg-amber-50 border-amber-400'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      {p.badge && (
                        <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-amber-500 text-slate-950 text-[9px] font-black px-1.5 py-0.5 rounded-full">
                          {p.badge}
                        </span>
                      )}
                      <div className="text-[11px] font-bold text-slate-600">{p.label}</div>
                      <div className="text-base font-black text-slate-900 font-mono">
                        ₹{getPlanPrice(p.id)}
                      </div>
                      <div className="text-[10px] text-slate-500">{p.duration}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            )
          ) : (
            /* Logged-in Customer Dashboard — Clean Pro SaaS Layout */
            <div className="space-y-4">
              {/* 1. Account Summary Header Card */}
              <div
                className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 ${
                  isSuspended
                    ? 'bg-rose-50/70 border-rose-200'
                    : isActive
                    ? 'bg-gradient-to-r from-emerald-50 to-teal-50/60 border-emerald-200'
                    : 'bg-slate-50/90 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {authUser.photoURL ? (
                    <img
                      src={authUser.photoURL}
                      alt={resolvedDisplayName}
                      className="w-11 h-11 rounded-full object-cover border-2 border-white shadow-xs shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-slate-900 to-indigo-800 text-white font-black text-sm flex items-center justify-center shadow-xs shrink-0">
                      {avatarInitials}
                    </div>
                  )}
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-black text-sm sm:text-base text-slate-900 truncate max-w-[220px]">
                        {resolvedDisplayName}
                      </span>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full border whitespace-nowrap ${
                          isSuspended
                            ? 'bg-rose-100 text-rose-800 border-rose-300'
                            : isActive
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        {isSuspended
                          ? 'स्थगित (Suspended)'
                          : isActive
                          ? '★ प्रो प्लॅन सक्रिय'
                          : 'मोफत खाते'}
                      </span>
                    </div>
                    {resolvedUserEmail ? (
                      <div className="text-xs text-slate-600 flex items-center gap-1.5 truncate">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{resolvedUserEmail}</span>
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-500">
                        लॉगिन खाते सक्रिय आहे
                      </div>
                    )}
                    {isActive && account && (
                      <div className="text-[11px] font-bold text-emerald-800 flex flex-wrap items-center gap-2 pt-0.5">
                        <span>
                          वैधता:{' '}
                          {account.plan === 'lifetime'
                            ? 'कायमस्वरूपी'
                            : new Date(account.expiresAt).toLocaleDateString('mr-IN')}
                        </span>
                        {daysLeft !== null && (
                          <span className="inline-flex items-center gap-1 bg-white/90 px-2 py-0.5 rounded-full border border-emerald-200">
                            <Clock className="w-3 h-3" />
                            {daysLeft <= 0 ? 'आज संपणार' : `${daysLeft} दिवस बाकी`}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {resolvedUserEmail && (
                    <button
                      type="button"
                      disabled={dashResetBusy}
                      onClick={() => void handleDashboardPasswordReset()}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold cursor-pointer transition-colors disabled:opacity-60"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>{dashResetBusy ? 'पाठवत आहे...' : 'पासवर्ड बदला'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>लॉगआउट</span>
                  </button>
                </div>
              </div>

              {dashResetMsg && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-bold">
                  <CheckCircle2 className="w-4 h-4 text-indigo-700 shrink-0 mt-0.5" />
                  <span>{dashResetMsg}</span>
                </div>
              )}

              {activationSuccess && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-emerald-100 border border-emerald-300 text-emerald-950 text-xs font-bold">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{activationSuccess}</span>
                </div>
              )}

              {payError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{payError}</span>
                </div>
              )}

              {/* 2. Pending MixPay Payment Verification Card (with Cancel / Dismiss + AmPay redirect note) */}
              {pendingOrder && (
                <div className="p-4 rounded-2xl bg-amber-50/90 border border-amber-300 shadow-2xs space-y-3 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2.5">
                    <div className="space-y-0.5">
                      <div className="font-black text-amber-950 flex items-center gap-2 text-sm">
                        <RefreshCw className={`w-4 h-4 text-amber-700 shrink-0 ${isCheckingStatus ? 'animate-spin' : ''}`} />
                        <span>पेमेंट पडताळणी सुरू आहे — ₹{pendingOrder.amount}</span>
                      </div>
                      <p className="text-[11px] text-amber-900/90">
                        पेमेंट पूर्ण होताच तुमचे खाते <b>आपोआप सक्रिय</b> होईल. हे पेज उघडे ठेवा.
                        <span className="ml-1.5 font-mono text-[10px] text-amber-800/80">
                          Ref: {pendingOrder.reference}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCancelPendingOrder}
                      className="text-[11px] font-bold text-slate-600 hover:text-rose-700 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-rose-200 cursor-pointer transition-colors"
                    >
                      रद्द करा
                    </button>
                  </div>

                  {(redirectWarningOrigin || pendingOrder.redirectOriginWarning) && (
                    <div className="p-2.5 rounded-xl bg-slate-900 text-slate-100 text-[11px] leading-relaxed">
                      <span className="font-black text-amber-300">सूचना (ऑटो-रिटर्न सेटअप): </span>
                      पेमेंटनंतर थेट या साईटवर परत येण्यासाठी AmPay डॅशबोर्डमध्ये{' '}
                      <b>Setup → Redirect URLs</b> आणि <b>Embedded checkout</b> मध्ये{' '}
                      <span className="font-mono font-bold text-emerald-300">
                        {redirectWarningOrigin || pendingOrder.redirectOriginWarning}
                      </span>{' '}
                      ही लिंक जोडा. (तोपर्यंत ही टॅब उघडी ठेवा — पेमेंट होताच प्लॅन आपोआप सुरू होईल!)
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    {pendingOrder.paymentUrl && (
                      <a
                        href={pendingOrder.paymentUrl}
                        target={redirectWarningOrigin || pendingOrder.redirectOriginWarning ? '_blank' : '_self'}
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs shadow-2xs transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>पेमेंट पेज उघडा (₹{pendingOrder.amount})</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => void checkAndActivateOrder(pendingOrder, true)}
                      disabled={isCheckingStatus}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-amber-100 border border-amber-300 text-amber-950 font-black text-xs cursor-pointer disabled:opacity-60 transition-colors"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isCheckingStatus ? 'animate-spin' : ''}`} />
                      <span>स्थिती तपासा</span>
                    </button>
                  </div>
                </div>
              )}

              {/* 3. Subscription Plan Picker & MixPay Auto Checkout */}
              <div className="space-y-3.5 p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-black text-sm sm:text-base text-slate-900 flex items-center gap-1.5">
                      <Crown className="w-4 h-4 text-amber-500" />
                      <span>{isActive ? 'प्लॅन वाढवा / रिन्यू करा' : 'सबस्क्रिप्शन प्लॅन निवडा'}</span>
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      सर्व प्लॅन्समध्ये वॉटरमार्कशिवाय अमर्याद प्रिंट/PDF व सर्व प्रो डिजिटल टूल्स समाविष्ट
                    </p>
                  </div>
                  <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    ⚡ पेमेंटनंतर आपोआप सुरू
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  {PLAN_META.map((p) => {
                    const selected = selectedPlan === p.id;
                    const price = getPlanPrice(p.id);
                    const monthlyEq =
                      p.id === 'quarterly'
                        ? Math.round(price / 3)
                        : p.id === 'yearly'
                        ? Math.round(price / 12)
                        : price;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedPlan(p.id)}
                        className={`p-3.5 rounded-2xl border-2 text-left relative transition-all cursor-pointer flex flex-col justify-between ${
                          selected
                            ? 'border-emerald-600 bg-emerald-50/50 shadow-sm ring-2 ring-emerald-500/15'
                            : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white'
                        }`}
                      >
                        {p.badge && (
                          <span className="absolute -top-2.5 right-3 bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 text-[9px] font-black px-2 py-0.5 rounded-full shadow-2xs">
                            {p.badge}
                          </span>
                        )}
                        <div className="flex items-center justify-between">
                          <span className={`text-xs font-black ${selected ? 'text-emerald-950' : 'text-slate-700'}`}>
                            {p.label}
                          </span>
                          <span
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                              selected ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300 bg-white'
                            }`}
                          >
                            {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </span>
                        </div>
                        <div className="mt-2.5 flex items-baseline gap-1">
                          <span className="text-2xl font-black text-slate-900 font-mono tracking-tight">
                            ₹{price}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500">/ {p.duration}</span>
                        </div>
                        <div className={`mt-1 text-[10px] font-bold ${p.id === 'yearly' ? 'text-emerald-700' : 'text-slate-500'}`}>
                          {p.id === 'monthly' ? 'महिन्याचा प्लॅन' : `फक्त ~₹${monthlyEq} / महिना`}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={isCreatingOrder || isSuspended || !mixpayEnabled}
                  onClick={() => void handleStartMixpaySubscription()}
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-sm shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Zap className="w-4 h-4" />
                  <span>
                    {isCreatingOrder
                      ? 'सुरक्षित पेमेंट तयार होत आहे...'
                      : !mixpayEnabled
                      ? 'ऑटो पेमेंट (MixPay) सध्या बंद आहे'
                      : `₹${planPrice} भरा व लगेच सुरू करा (MixPay UPI)`}
                  </span>
                </button>

                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] text-slate-600 font-semibold">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    सुरक्षित UPI / QR पेमेंट
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    वॉटरमार्कशिवाय अमर्याद PDF
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    सर्व डिजिटल टूल्स अनलॉक
                  </span>
                </div>
              </div>

              {/* 4. Editable Center Profile */}
              <form onSubmit={handleSaveProfile} className="space-y-3 p-4 rounded-2xl border border-slate-200 bg-slate-50/70">
                <div className="flex items-center justify-between">
                  <h4 className="font-black text-xs text-slate-800 tracking-wide">
                    केंद्राची माहिती (प्रोफाईल)
                  </h4>
                  {profileSavedMsg && (
                    <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {profileSavedMsg}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      केंद्राचे नाव
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={centerName}
                        onChange={(e) => setCenterName(e.target.value)}
                        placeholder="उदा. समर्थ डिजिटल सेवा केंद्र"
                        className="w-full bg-white border border-slate-300 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
                      />
                      <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      चालकाचे नाव
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        placeholder="पूर्ण नाव"
                        className="w-full bg-white border border-slate-300 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
                      />
                      <UserIcon className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      मोबाईल / WhatsApp नंबर
                    </label>
                    <div className="relative">
                      <input
                        type="tel"
                        maxLength={10}
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                        placeholder="१० अंकी नंबर"
                        className="w-full bg-white border border-slate-300 rounded-xl pl-8 pr-3 py-2 text-xs font-mono text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
                      />
                      <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      गाव / शहर
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={village}
                        onChange={(e) => setVillage(e.target.value)}
                        placeholder="उदा. नाशिक"
                        className="w-full bg-white border border-slate-300 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-slate-900/10 focus:border-slate-500"
                      />
                      <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black cursor-pointer disabled:opacity-60 transition-colors"
                  >
                    {profileSaving ? 'सेव्ह होत आहे...' : 'माहिती सेव्ह करा'}
                  </button>
                </div>
              </form>

              {/* 5. Clean Compact WhatsApp Web Support Strip */}
              <div className="px-3.5 py-2.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 text-xs text-emerald-950 min-w-0">
                  <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="truncate">
                    <b>नोंदणी ID / पासवर्ड मदत हवी का?</b> ({ADMIN_WHATSAPP_DISPLAY})
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={dashboardCredsWaWebUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] transition-colors"
                  >
                    <span>WhatsApp Web</span>
                  </a>
                  <a
                    href={dashboardCredsWaAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 border border-emerald-300 text-emerald-800 font-bold text-[11px] transition-colors"
                  >
                    App
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
