import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { User } from 'firebase/auth';
import {
  X,
  Crown,
  CheckCircle2,
  ShieldCheck,
  Mail,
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
  MessageCircle
} from 'lucide-react';
import { AdminSettings } from '../types/admin';
import { forceCloseMixpayOverlay } from '../utils/closeMixpayOverlay';
import {
  CustomerAccountRecord,
  SubscriptionPlanId,
  signInCustomerWithGoogle,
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
  focusPlans?: boolean;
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

function mapGoogleAuthError(err: any): string {
  const code = String(err?.code || '');
  if (code === 'auth/too-many-requests') {
    return 'खूप वेळा प्रयत्न झाले आहेत. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा.';
  }
  if (code === 'auth/network-request-failed') {
    return 'इंटरनेट कनेक्शन तपासा आणि पुन्हा प्रयत्न करा.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'हे डोमेन Firebase मध्ये अधिकृत केलेले नाही. कृपया मुख्य ॲडमीनशी संपर्क करा.';
  }
  if (code === 'auth/popup-blocked') {
    return 'ब्राउझरने Google लॉगिन पॉपअप ब्लॉक केले आहे. कृपया पॉपअप allow करून पुन्हा प्रयत्न करा.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google लॉगिन पॉपअप बंद केले गेले. कृपया पुन्हा प्रयत्न करा.';
  }
  const baseMsg = err?.message || 'Google लॉगिन करताना अडचण आली. कृपया पुन्हा प्रयत्न करा.';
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
  onClearPendingOrder,
  focusPlans = false
}) => {
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  // Center & Operator profile fields (required before payment, auto-saved to Admin Panel)
  const [centerName, setCenterName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [village, setVillage] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState('');
  const [missingCenterError, setMissingCenterError] = useState(false);
  const [missingOwnerError, setMissingOwnerError] = useState(false);

  const centerInputRef = useRef<HTMLInputElement | null>(null);
  const ownerInputRef = useRef<HTMLInputElement | null>(null);
  const plansSectionRef = useRef<HTMLDivElement | null>(null);
  const [highlightPlans, setHighlightPlans] = useState(false);
  const handledPaidRef = useRef<string | null>(null);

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

  // Payment receipt/success auto-closes after 5s, back to workspace
  useEffect(() => {
    if (!activationSuccess) return;
    const t = window.setTimeout(() => onClose(), 5000);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { window.clearTimeout(t); window.removeEventListener('keydown', onKey); };
  }, [activationSuccess, onClose]);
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
    const parts = resolvedDisplayName
      .replace(/[^a-zA-Z\u0900-\u097F\s]/g, '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return (resolvedDisplayName[0] || 'M').toUpperCase();
  })();

  useEffect(() => {
    if (!isOpen) {
      handledPaidRef.current = null;
      return;
    }
    setCenterName(account?.centerName || '');
    setOwnerName(account?.ownerName || authUser?.displayName || '');
    setMobile(account?.mobile || '');
    setVillage(account?.village || '');
    setAuthError('');
    setPayError('');
    setProfileSavedMsg('');
    setMissingCenterError(false);
    setMissingOwnerError(false);
    if (focusPlans) {
      setHighlightPlans(true);
      const scrollTimer = window.setTimeout(() => {
        plansSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 160);
      const clearTimer = window.setTimeout(() => {
        setHighlightPlans(false);
      }, 2200);
      return () => {
        window.clearTimeout(scrollTimer);
        window.clearTimeout(clearTimer);
      };
    }
    setHighlightPlans(false);
  }, [isOpen, account, authUser, focusPlans]);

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
      if (handledPaidRef.current === order.reference) return;
      try {
        setIsCheckingStatus(true);
        const qs = new URLSearchParams();
        if (order.transactionId) qs.set('id', order.transactionId);
        if (forceLive) qs.set('force', '1');
        const res = await fetch(
          `/api/payment/status/${encodeURIComponent(order.reference)}?${qs.toString()}`,
          { cache: 'no-store' }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (data.status === 'paid') {
          if (handledPaidRef.current === order.reference) return;
          handledPaidRef.current = order.reference;
          try {
            forceCloseMixpayOverlay();
          } catch {
            // ignore
          }
          const paidAmount =
            typeof data.amountPaise === 'number' && data.amountPaise > 0
              ? data.amountPaise / 100
              : order.amount;
          try {
            const updated = await activateCustomerSubscription(authUser, {
              plan: order.plan,
              amountPaid: paidAmount,
              paymentReference: order.reference,
              transactionId: String(data.transactionId || order.transactionId || ''),
              ownerName: ownerName.trim() || account?.ownerName || authUser.displayName || '',
              centerName: centerName.trim() || account?.centerName || '',
              mobile: mobile.trim() || account?.mobile || '',
              village: village.trim() || account?.village || ''
            });
            clearSavedSubMixpayStorage();
            setPendingOrder(null);
            onClearPendingOrder?.();
            setActivationSuccess(
              'पेमेंट यशस्वी झाले! तुमचे सबस्क्रिप्शन आता सक्रिय झाले असून तुमची माहिती ॲडमीन पॅनेलमध्ये सेव्ह झाली आहे.'
            );
            onAccountUpdated(updated, true);
          } catch (saveErr: any) {
            handledPaidRef.current = null;
            setPayError(saveErr?.message || 'सबस्क्रिप्शन सेव्ह करताना अडचण आली. कृपया "स्थिती तपासा" दाबा.');
          }
        } else if (
          data.status === 'failed' ||
          data.status === 'cancelled' ||
          data.status === 'expired'
        ) {
          try {
            forceCloseMixpayOverlay();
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
      } catch {
        // Ignore transient network errors while polling
      } finally {
        setIsCheckingStatus(false);
      }
    },
    [
      account?.centerName,
      account?.mobile,
      account?.ownerName,
      account?.village,
      authUser,
      centerName,
      mobile,
      onAccountUpdated,
      onClearPendingOrder,
      ownerName,
      village
    ]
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
    let tick = 0;
    const timer = window.setInterval(() => {
      tick += 1;
      void checkAndActivateOrder(pendingOrder, tick % 3 === 0);
    }, 1500);
    const onFocus = () => {
      if (document.visibilityState === 'visible') {
        void checkAndActivateOrder(pendingOrder, true);
      }
    };
    const onPageShow = () => {
      void checkAndActivateOrder(pendingOrder, true);
    };
    window.addEventListener('focus', onFocus);
    window.addEventListener('pageshow', onPageShow);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('pageshow', onPageShow);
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
    try {
      await signInCustomerWithGoogle();
    } catch (err) {
      setAuthError(mapGoogleAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser) return;
    const cleanCenter = centerName.trim();
    const cleanOwner = ownerName.trim();
    if (!cleanCenter || !cleanOwner) {
      setMissingCenterError(!cleanCenter);
      setMissingOwnerError(!cleanOwner);
      setPayError('कृपया केंद्राचे नाव आणि संचालकाचे नाव दोन्ही भरा.');
      if (!cleanCenter) centerInputRef.current?.focus();
      else ownerInputRef.current?.focus();
      return;
    }
    setProfileSaving(true);
    setProfileSavedMsg('');
    setPayError('');
    setMissingCenterError(false);
    setMissingOwnerError(false);
    try {
      const updated = await saveCustomerProfile(authUser, {
        ownerName: cleanOwner,
        centerName: cleanCenter,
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
      forceCloseMixpayOverlay();
    } catch {
      // ignore
    }
    handledPaidRef.current = null;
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

    const cleanCenter = centerName.trim();
    const cleanOwner = ownerName.trim();
    if (!cleanCenter || !cleanOwner) {
      setMissingCenterError(!cleanCenter);
      setMissingOwnerError(!cleanOwner);
      setPayError('कृपया पेमेंट करण्यापूर्वी केंद्राचे नाव आणि संचालकाचे नाव भरा.');
      if (!cleanCenter) centerInputRef.current?.focus();
      else ownerInputRef.current?.focus();
      return;
    }

    setMissingCenterError(false);
    setMissingOwnerError(false);
    handledPaidRef.current = null;
    setIsCreatingOrder(true);
    setPayError('');
    setActivationSuccess('');
    setRedirectWarningOrigin('');

    try {
      // Save center & operator info to Admin Panel (Firestore) FIRST so it's preserved even across redirects
      const savedAcct = await saveCustomerProfile(authUser, {
        ownerName: cleanOwner,
        centerName: cleanCenter,
        mobile,
        village
      });
      onAccountUpdated(savedAcct, isSubscriptionVerified);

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
            name: cleanOwner || authUser.displayName || undefined,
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
              const evType = String(event?.type || '').toLowerCase();
              const st = String(event?.status || '').toLowerCase();
              if (evType === 'paid' || st === 'paid' || st === 'succeeded' || st === 'completed') {
                try {
                  forceCloseMixpayOverlay();
                } catch {
                  // ignore
                }
                void checkAndActivateOrder(newOrder, true);
              } else if (evType === 'closed' || st === 'failed' || st === 'cancelled' || st === 'expired') {
                if (st === 'failed' || st === 'cancelled' || st === 'expired') {
                  try {
                    forceCloseMixpayOverlay();
                  } catch {
                    // ignore
                  }
                }
                void checkAndActivateOrder(newOrder, true);
              }
            }
          });
        }
      }

      // 2) Fallback when embedded modal isn't available:
      let isTopWindow = false;
      try {
        isTopWindow = window.self === window.top;
      } catch {
        isTopWindow = false;
      }
      if (!openedEmbedded && newOrder.paymentUrl && data.redirectUrlAccepted && isTopWindow) {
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

  const supportMsg = [
    'नमस्कार ॲडमीन, मला MAULISERVICES.IN सबस्क्रिप्शन / पेमेंटबद्दल मदत हवी आहे.',
    centerName.trim() ? `केंद्राचे नाव: ${centerName.trim()}` : '',
    ownerName.trim() ? `संचालकाचे नाव: ${ownerName.trim()}` : '',
    resolvedUserEmail ? `Google ईमेल: ${resolvedUserEmail}` : '',
    mobile.trim() ? `मोबाईल: ${mobile.trim()}` : ''
  ]
    .filter(Boolean)
    .join('\n');

  const supportWaWebUrl = buildWhatsappWebUrl(ADMIN_WHATSAPP_NUMBER, supportMsg);
  const supportWaAppUrl = buildWhatsappAppUrl(ADMIN_WHATSAPP_NUMBER, supportMsg);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-xs p-3 sm:p-5 no-print">
      <div className="bg-white dark:bg-slate-950 rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-200 dark:border-slate-800 flex flex-col max-h-[92vh] studio-stage-enter">
        {/* Ultra Pro Studio Header */}
        <div className="brand-hero text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[10.5px] font-semibold text-amber-300/90 flex items-center gap-1.5">
                <span>mauliservices.in</span>
                <span aria-hidden="true">·</span>
                <span>मेंबरशिप व लॉगिन स्टुडिओ</span>
              </div>
              <h3 className="font-editorial font-bold text-base sm:text-xl tracking-tight truncate">
                {authUser ? 'केंद्र माहिती व सबस्क्रिप्शन प्लॅन' : 'Google लॉगिन (फक्त १ क्लिक)'}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="बंद करा"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 bg-white dark:bg-slate-950">
          {!authUser ? (
            /* Google-Only Sign-In View */
            <div className="space-y-6">
              <div className="p-6 sm:p-8 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 flex items-center justify-center mx-auto">
                  <svg className="w-7 h-7" viewBox="0 0 24 24">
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
                </div>

                <div className="space-y-1.5">
                  <h4 className="font-editorial text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                    फक्त Google खात्याने लॉगिन करा
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                    आता ईमेल किंवा पासवर्ड लक्षात ठेवण्याची / Forgot करण्याची गरज नाही. Google ने एक क्लिक लॉगिन करा, केंद्राचे व संचालकाचे नाव भरा आणि प्लॅन सुरू करा.
                  </p>
                </div>

                {authError && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 text-xs font-bold text-left">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{authError}</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void handleGoogleLogin()}
                  className="w-full max-w-sm mx-auto flex items-center justify-center gap-3 py-3.5 px-5 brand-btn rounded-xl text-sm font-black transition-all cursor-pointer disabled:opacity-60"
                >
                  <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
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
                  </span>
                  <span>{authBusy ? 'Google लॉगिन सुरू आहे...' : 'Google खात्याने लॉगिन / सुरू करा'}</span>
                </button>

                {/* Simple 3-step studio flow */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-left">
                  <div className="text-xs space-y-0.5">
                    <div className="font-mono text-[10px] font-bold text-amber-600 dark:text-amber-400">01</div>
                    <div className="font-bold text-slate-900 dark:text-white">Google लॉगिन</div>
                    <div className="text-slate-500 dark:text-slate-400 text-[11px]">एक क्लिक, पासवर्ड नाही</div>
                  </div>
                  <div className="text-xs space-y-0.5">
                    <div className="font-mono text-[10px] font-bold text-amber-600 dark:text-amber-400">02</div>
                    <div className="font-bold text-slate-900 dark:text-white">केंद्राची माहिती</div>
                    <div className="text-slate-500 dark:text-slate-400 text-[11px]">केंद्राचे व संचालकाचे नाव</div>
                  </div>
                  <div className="text-xs space-y-0.5">
                    <div className="font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400">03</div>
                    <div className="font-bold text-slate-900 dark:text-white">प्लॅन व पेमेंट</div>
                    <div className="text-slate-500 dark:text-slate-400 text-[11px]">लगेच सक्रिय व ऑटो-सेव्ह</div>
                  </div>
                </div>
              </div>

              {/* Preview Plans while logged out */}
              <div className="space-y-3">
                <p className="text-xs font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-500" />
                  <span>उपलब्ध सबस्क्रिप्शन प्लॅन्स (ऑटो-ॲक्टिव्हेशन)</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {PLAN_META.map((p) => (
                    <div
                      key={p.id}
                      className={`p-4 rounded-xl border text-center relative transition-colors ${
                        p.id === 'yearly'
                          ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-400 dark:border-amber-500'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {p.badge && (
                        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-amber-400 text-slate-950 text-[9.5px] font-black px-2.5 py-0.5 rounded-full">
                          {p.badge}
                        </span>
                      )}
                      <div className="text-xs font-bold text-slate-600 dark:text-slate-300">{p.label}</div>
                      <div className="text-2xl font-black text-slate-900 dark:text-white font-mono tabular-nums mt-1">
                        ₹{getPlanPrice(p.id)}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{p.duration}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Logged-in Customer Dashboard */
            <div className="space-y-4">
              {/* 1. Google Account Summary Header Card */}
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
                      <div className="text-[11px] text-slate-500">Google खाते सक्रिय आहे</div>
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

                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer transition-colors shrink-0 self-start sm:self-center"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>लॉगआउट</span>
                </button>
              </div>

              {activationSuccess && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-emerald-100 border border-emerald-300 text-emerald-950 text-xs font-bold" role="status">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <span className="flex-1">{activationSuccess} ही पावती ५ सेकंदांत आपोआप बंद होईल.</span>
                  <button type="button" onClick={onClose} className="px-3 py-2 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black cursor-pointer shrink-0">बंद करा</button>
                </div>
              )}

              {payError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{payError}</span>
                </div>
              )}

              {/* 2. Pending MixPay Payment Verification Card */}
              {pendingOrder && (
                <div className="p-4 rounded-2xl bg-amber-50/90 border border-amber-300 shadow-2xs space-y-3 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2.5">
                    <div className="space-y-0.5">
                      <div className="font-black text-amber-950 flex items-center gap-2 text-sm">
                        <RefreshCw
                          className={`w-4 h-4 text-amber-700 shrink-0 ${
                            isCheckingStatus ? 'animate-spin' : ''
                          }`}
                        />
                        <span>पेमेंट पडताळणी सुरू आहे — ₹{pendingOrder.amount}</span>
                      </div>
                      <p className="text-[11px] text-amber-900/90">
                        पेमेंट पूर्ण होताच तुमचे खाते <b>आपोआप सक्रिय</b> होऊन ॲडमीन पॅनेलमध्ये सेव्ह होईल.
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
                      <b>Setup → Checkout</b> मध्ये{' '}
                      <span className="font-mono font-bold text-emerald-300">
                        {redirectWarningOrigin || pendingOrder.redirectOriginWarning}
                      </span>{' '}
                      ही लिंक जोडा.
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

              {/* 3. Step 1: Center & Operator Details (Required before Payment) */}
              <form
                onSubmit={handleSaveProfile}
                className="space-y-3 p-4 sm:p-5 rounded-2xl border border-indigo-200 bg-indigo-50/40"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-black text-sm text-indigo-950">
                      १. केंद्राची माहिती भरा (पेमेंटपूर्वी आवश्यक)
                    </h4>
                    <p className="text-[11px] text-slate-600">
                      ही माहिती व तुमचा प्लॅन थेट ॲडमीन पॅनेलमध्ये सुरक्षित सेव्ह होतो.
                    </p>
                  </div>
                  {profileSavedMsg && (
                    <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {profileSavedMsg}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      केंद्राचे नाव <span className="text-rose-600">*</span>
                    </label>
                    <div className="relative">
                      <input
                        ref={centerInputRef}
                        type="text"
                        value={centerName}
                        onChange={(e) => {
                          setCenterName(e.target.value);
                          if (missingCenterError) setMissingCenterError(false);
                        }}
                        placeholder="उदा. समर्थ डिजिटल सेवा केंद्र"
                        className={`w-full bg-white border rounded-xl pl-8 pr-3 py-2.5 text-xs text-slate-900 focus:outline-hidden focus:ring-2 ${
                          missingCenterError
                            ? 'border-rose-500 ring-1 ring-rose-400 focus:ring-rose-500/30'
                            : 'border-slate-300 focus:ring-indigo-500/20 focus:border-indigo-500'
                        }`}
                      />
                      <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      संचालकाचे नाव <span className="text-rose-600">*</span>
                    </label>
                    <div className="relative">
                      <input
                        ref={ownerInputRef}
                        type="text"
                        value={ownerName}
                        onChange={(e) => {
                          setOwnerName(e.target.value);
                          if (missingOwnerError) setMissingOwnerError(false);
                        }}
                        placeholder="पूर्ण नाव"
                        className={`w-full bg-white border rounded-xl pl-8 pr-3 py-2.5 text-xs text-slate-900 focus:outline-hidden focus:ring-2 ${
                          missingOwnerError
                            ? 'border-rose-500 ring-1 ring-rose-400 focus:ring-rose-500/30'
                            : 'border-slate-300 focus:ring-indigo-500/20 focus:border-indigo-500'
                        }`}
                      />
                      <UserIcon className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      मोबाईल / WhatsApp नंबर
                    </label>
                    <div className="relative">
                      <input
                        type="tel"
                        maxLength={10}
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                        placeholder="१० अंकी नंबर"
                        className="w-full bg-white border border-slate-300 rounded-xl pl-8 pr-3 py-2.5 text-xs font-mono text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                      <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      गाव / शहर
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={village}
                        onChange={(e) => setVillage(e.target.value)}
                        placeholder="उदा. नाशिक"
                        className="w-full bg-white border border-slate-300 rounded-xl pl-8 pr-3 py-2.5 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                      <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-0.5">
                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black cursor-pointer disabled:opacity-60 transition-colors"
                  >
                    {profileSaving ? 'सेव्ह होत आहे...' : 'माहिती सेव्ह करा'}
                  </button>
                </div>
              </form>

              {/* 4. Step 2: Subscription Plan Picker & MixPay Auto Checkout */}
              <div
                ref={plansSectionRef}
                className={`space-y-3.5 p-4 sm:p-5 rounded-2xl border bg-white shadow-2xs transition-all duration-300 ${
                  highlightPlans
                    ? 'border-emerald-500 ring-4 ring-emerald-400/30'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-black text-sm sm:text-base text-slate-900 flex items-center gap-1.5">
                      <Crown className="w-4 h-4 text-amber-500" />
                      <span>
                        {isActive ? '२. प्लॅन वाढवा / रिन्यू करा' : '२. सबस्क्रिप्शन प्लॅन निवडा'}
                      </span>
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      सर्व प्लॅन्समध्ये वॉटरमार्कशिवाय अमर्याद प्रिंट/PDF व सर्व प्रो डिजिटल टूल्स समाविष्ट
                    </p>
                  </div>
                  <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    ⚡ पेमेंटनंतर आपोआप सुरू
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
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
                          <span
                            className={`text-xs font-black ${
                              selected ? 'text-emerald-950' : 'text-slate-700'
                            }`}
                          >
                            {p.label}
                          </span>
                          <span
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                              selected
                                ? 'border-emerald-600 bg-emerald-600'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </span>
                        </div>
                        <div className="mt-2.5 flex items-baseline gap-1">
                          <span className="text-2xl font-black text-slate-900 font-mono tracking-tight">
                            ₹{price}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500">
                            / {p.duration}
                          </span>
                        </div>
                        <div
                          className={`mt-1 text-[10px] font-bold ${
                            p.id === 'yearly' ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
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

              {/* 5. Compact WhatsApp Support Strip */}
              <div className="px-3.5 py-2.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 text-xs text-emerald-950 min-w-0">
                  <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="truncate">
                    <b>पेमेंट किंवा प्लॅन मदत हवी का?</b> ({ADMIN_WHATSAPP_DISPLAY})
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={supportWaWebUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] transition-colors"
                  >
                    <span>WhatsApp Web</span>
                  </a>
                  <a
                    href={supportWaAppUrl}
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
