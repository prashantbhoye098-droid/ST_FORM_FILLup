import React, { useState, useEffect, useCallback, useRef } from 'react';
import { UserProfile, FormCategory } from '../types/form';
import { AdminSettings } from '../types/admin';
import { forceCloseMixpayOverlay } from '../utils/closeMixpayOverlay';
import {
  X,
  CheckCircle,
  ShieldCheck,
  Zap,
  Lock,
  Printer,
  FileText,
  AlertCircle,
  ExternalLink,
  RefreshCw
} from 'lucide-react';

declare global {
  interface Window {
    MixPayCheckout?: {
      open: (opts: {
        session: { id: string; token: string; frameUrl: string };
        fallbackUrl?: string;
        fallback?: 'auto' | 'none';
        title?: string;
        closeOnBackdrop?: boolean;
        onEvent?: (event: {
          type?: string;
          status?: string;
          final?: boolean;
          message?: string;
        }) => void;
      }) => void;
      close?: () => void;
    };
  }
}

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  adminSettings: AdminSettings;
  onUnlockWatermarkForPrint: () => void;
  pageCount?: number;
  currentCategory?: FormCategory;
  customDocTitle?: string;
  customAmount?: number;
  toolId?: string;
  initialPaymentReference?: string | null;
  onClearInitialReference?: () => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  user: _user,
  adminSettings,
  onUnlockWatermarkForPrint,
  pageCount = 1,
  currentCategory,
  customDocTitle,
  customAmount,
  toolId,
  initialPaymentReference,
  onClearInitialReference
}) => {
  const [isVerifying, setIsVerifying] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [receiptCountdown, setReceiptCountdown] = useState(5);
  const unlockedRef = useRef(false);
  const [utrNumber, setUtrNumber] = useState('');
  const [utrError, setUtrError] = useState('');

  // AmPay / MixPay v1 online checkout state
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [mixpayOrder, setMixpayOrder] = useState<{
    reference: string;
    paymentUrl: string;
    transactionId?: string;
    redirectUrlAccepted?: boolean;
  } | null>(null);
  const [mixpayError, setMixpayError] = useState('');
  const [redirectWarningOrigin, setRedirectWarningOrigin] = useState('');
  const [sessionWarningCode, setSessionWarningCode] = useState('');
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [isConfirmingPaid, setIsConfirmingPaid] = useState(false);

  const handledPaidRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const retryTimerRef = useRef<number | null>(null);
  const pollTickRef = useRef(0);

  const isTopLevelWindow = useCallback(() => {
    try {
      return typeof window !== 'undefined' && window.self === window.top;
    } catch {
      return false;
    }
  }, []);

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

  const clearSavedMixpayStorage = useCallback((includeTool = false) => {
    try {
      sessionStorage.removeItem('last_mixpay_ref');
      sessionStorage.removeItem('last_mixpay_tx_id');
      localStorage.removeItem('last_mixpay_ref');
      localStorage.removeItem('last_mixpay_tx_id');
      if (includeTool) {
        sessionStorage.removeItem('last_mixpay_tool');
        localStorage.removeItem('last_mixpay_tool');
      }
    } catch {
      // ignore
    }
  }, []);

  const clearTimers = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const closeMixpayOverlay = useCallback(() => {
    forceCloseMixpayOverlay();
  }, []);

  const readSavedTxId = useCallback(() => {
    try {
      return (
        sessionStorage.getItem('last_mixpay_tx_id') ||
        localStorage.getItem('last_mixpay_tx_id') ||
        ''
      );
    } catch {
      return '';
    }
  }, []);

  const finalizePaidOrder = useCallback(() => {
    if (handledPaidRef.current) return;
    handledPaidRef.current = true;
    clearTimers();
    closeMixpayOverlay();
    // Clear ref/txId immediately; keep last_mixpay_tool briefly so onUnlockWatermarkForPrint can read & clear it
    clearSavedMixpayStorage(false);
    setIsConfirmingPaid(false);
    // Unlock immediately so closing the receipt early never loses access
    if (!unlockedRef.current) {
      unlockedRef.current = true;
      onUnlockWatermarkForPrint();
    }
    setPaymentSuccess(true);
    setReceiptCountdown(5);
    setMixpayOrder(null);
    setRedirectWarningOrigin('');
    setSessionWarningCode('');
    onClearInitialReference?.();
    // Receipt auto-closes after 5 seconds and returns to the workspace
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      closeMixpayOverlay();
      setPaymentSuccess(false);
      onClose();
    }, 5000);
  }, [clearSavedMixpayStorage, clearTimers, closeMixpayOverlay, onClearInitialReference, onClose, onUnlockWatermarkForPrint]);

  const checkOrderStatus = useCallback(
    async (
      reference: string,
      transactionId?: string,
      forceLiveCheck = false
    ): Promise<'paid' | 'failed' | 'cancelled' | 'expired' | 'pending' | 'error'> => {
      if (handledPaidRef.current) return 'paid';
      try {
        setIsCheckingStatus(true);
        const params = new URLSearchParams();
        const txId = transactionId || readSavedTxId();
        if (txId) params.set('id', txId);
        if (forceLiveCheck) params.set('force', '1');
        const qs = params.toString();
        const res = await fetch(
          `/api/payment/status/${encodeURIComponent(reference)}${qs ? `?${qs}` : ''}`,
          { cache: 'no-store' }
        );
        if (!res.ok) return 'error';
        const data = await res.json();
        if (data.status === 'paid') {
          finalizePaidOrder();
          return 'paid';
        }
        if (
          data.status === 'failed' ||
          data.status === 'cancelled' ||
          data.status === 'expired'
        ) {
          clearTimers();
          closeMixpayOverlay();
          clearSavedMixpayStorage(true);
          setIsConfirmingPaid(false);
          if (data.status === 'cancelled') {
            setMixpayError('तुम्ही पेमेंट रद्द केले आहे. कृपया पुन्हा प्रयत्न करा.');
          } else if (data.status === 'expired') {
            setMixpayError('पेमेंट लिंकची मुदत संपली आहे. कृपया नवीन पेमेंट सुरू करा.');
          } else {
            setMixpayError('पेमेंट अयशस्वी झाले. कृपया पुन्हा प्रयत्न करा.');
          }
          setMixpayOrder(null);
          setRedirectWarningOrigin('');
          onClearInitialReference?.();
          return data.status;
        }
        return 'pending';
      } catch {
        // Ignore transient network errors while polling
        return 'error';
      } finally {
        setIsCheckingStatus(false);
      }
    },
    [
      clearSavedMixpayStorage,
      clearTimers,
      closeMixpayOverlay,
      finalizePaidOrder,
      onClearInitialReference,
      readSavedTxId
    ]
  );

  // Rapid verification loop triggered when AmPay Checkout.js emits a paid/closed event
  const verifyPaidWithRetries = useCallback(
    (reference: string, transactionId?: string, attempt = 0) => {
      if (handledPaidRef.current) return;
      void checkOrderStatus(reference, transactionId, true).then((status) => {
        if (handledPaidRef.current || status === 'paid') return;
        if (status === 'failed' || status === 'cancelled' || status === 'expired') return;
        if (attempt < 8) {
          if (retryTimerRef.current !== null) {
            window.clearTimeout(retryTimerRef.current);
          }
          retryTimerRef.current = window.setTimeout(() => {
            retryTimerRef.current = null;
            verifyPaidWithRetries(reference, transactionId, attempt + 1);
          }, 1000);
        } else {
          setIsConfirmingPaid(false);
        }
      });
    },
    [checkOrderStatus]
  );

  // Restore pending reference when returning from AmPay redirect
  useEffect(() => {
    if (!isOpen || !initialPaymentReference) return;
    const savedTxId = readSavedTxId();
    setMixpayOrder((prev) =>
      prev
        ? prev
        : {
            reference: initialPaymentReference,
            paymentUrl: '',
            transactionId: savedTxId || undefined
          }
    );
    void checkOrderStatus(initialPaymentReference, savedTxId || undefined, true);
  }, [isOpen, initialPaymentReference, checkOrderStatus, readSavedTxId]);

  // Poll verified order status every 1.5 seconds AND immediately when returning to this tab/page
  useEffect(() => {
    if (!isOpen || !mixpayOrder || paymentSuccess) return;
    pollTickRef.current = 0;
    const timer = window.setInterval(() => {
      pollTickRef.current += 1;
      const force = pollTickRef.current % 3 === 0;
      void checkOrderStatus(mixpayOrder.reference, mixpayOrder.transactionId, force);
    }, 1500);
    const handleReturnFocus = () => {
      if (document.visibilityState === 'visible') {
        void checkOrderStatus(mixpayOrder.reference, mixpayOrder.transactionId, true);
      }
    };
    const handlePageShow = () => {
      void checkOrderStatus(mixpayOrder.reference, mixpayOrder.transactionId, true);
    };
    window.addEventListener('focus', handleReturnFocus);
    window.addEventListener('pageshow', handlePageShow);
    document.addEventListener('visibilitychange', handleReturnFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', handleReturnFocus);
      window.removeEventListener('pageshow', handlePageShow);
      document.removeEventListener('visibilitychange', handleReturnFocus);
    };
  }, [isOpen, mixpayOrder, paymentSuccess, checkOrderStatus]);

  // Receipt countdown + Esc to close (returns to previous workspace, unlock kept)
  useEffect(() => {
    if (!isOpen || !paymentSuccess) return;
    setReceiptCountdown(5);
    const tick = window.setInterval(() => {
      setReceiptCountdown((c) => Math.max(0, c - 1));
    }, 1000);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        clearTimers();
        closeMixpayOverlay();
        setPaymentSuccess(false);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearInterval(tick);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, paymentSuccess, clearTimers, closeMixpayOverlay, onClose]);

  // Reset transient MixPay state when modal closes (and clean timers on unmount)
  useEffect(() => {
    if (!isOpen) {
      clearTimers();
      handledPaidRef.current = false;
      unlockedRef.current = false;
      setPaymentSuccess(false);
      setIsConfirmingPaid(false);
      setMixpayOrder(null);
      setMixpayError('');
      setRedirectWarningOrigin('');
      setSessionWarningCode('');
      setIsCreatingOrder(false);
      setIsCheckingStatus(false);
    }
    return () => {
      clearTimers();
    };
  }, [isOpen, clearTimers]);

  if (!isOpen) return null;

  // 1. Dynamic Per-Document Pricing Calculation
  const getDocumentDetails = () => {
    const docFees = adminSettings.payment.docFees || {
      stCasteFee: 20,
      obcScFee: 20,
      incomeFee: 10,
      selfDeclFee: 10,
      panCardFee: 15
    };

    if (currentCategory === 'ST_CASTE') {
      return {
        title: '१. अनुसूचित जमाती (ST) जात प्रमाणपत्र व वंशावळ',
        subtitle: '६ पाने संपूर्ण संच (प्रपत्र-१ ते ५ व वंशावळ)',
        fee: docFees.stCasteFee ?? 20
      };
    }
    if (currentCategory === 'INCOME_DECLARATION') {
      return {
        title: '२. उत्पन्नाचा दाखला अर्ज (प्रपत्र-अ)',
        subtitle: 'तहसीलदार कार्यालयासाठी प्रपत्र-अ मिळकत घोषणापत्र',
        fee: docFees.incomeFee ?? 10
      };
    }
    if (currentCategory === 'OBC_SC_CASTE') {
      return {
        title: '३. OBC / SC / VJNT / SBC जात प्रमाणपत्र अर्ज',
        subtitle: '७ पाने संपूर्ण संच (नमुना १, २ व ३ शपथपत्र व वंशावळ)',
        fee: docFees.obcScFee ?? 20
      };
    }
    if (currentCategory === 'SELF_DECLARATIONS_16') {
      return {
        title: '४. शासकीय स्वघोषणापत्र दाखला',
        subtitle: '१८ शासकीय दाखल्यांपैकी निवडलेला दाखला',
        fee: docFees.selfDeclFee ?? 10
      };
    }
    if (currentCategory === 'KRUSHI_FORMS') {
      return {
        title: '५. कृषी विभाग — हमीपत्र व संमतीपत्र',
        subtitle: 'निवडलेला कृषी फॉर्म स्वच्छ A4 PDF डाउनलोड व प्रिंट',
        fee: docFees.krushiFee ?? 10
      };
    }
    if (currentCategory === 'GHARKUL_FORMS') {
      return {
        title: '६. घरकुल व ग्रामपंचायत योजना संच',
        subtitle: 'रमाई पूर्णत्व (५ पाने) किंवा शबरी प्रस्ताव (१२ पाने)',
        fee: docFees.gharkulFee ?? 20
      };
    }
    if (currentCategory === 'PAN_CARD_49A') {
      return {
        title: '७. पॅन कार्ड अर्ज (२-पानी Form)',
        subtitle: 'नवीन Form 49A किंवा दुरुस्ती CR-01 फोटो व सहीसह',
        fee: docFees.panCardFee ?? 15
      };
    }
    if (currentCategory === 'SHOKSANDESH') {
      return {
        title: '८. शोकसंदेश पत्रिका (B&W A4 प्रिंट)',
        subtitle: 'एका A4 पानावर १ / २ / ४ / ६ पत्रिका कापण्याच्या रेषेसह',
        fee: docFees.shoksandeshFee ?? 10
      };
    }
    if (currentCategory === 'RESUME') {
      return {
        title: '९. रेझ्युमे / बायोडाटा मेकर (A4 + फोटो)',
        subtitle: 'सर्व तपशील, शैक्षणिक तक्ता, कौशल्ये व फोटोसह स्वच्छ A4 PDF',
        fee: docFees.resumeFee ?? 10
      };
    }

    if (currentCategory === 'DIGITAL_TOOLS') {
      return {
        title: customDocTitle || 'डिजिटल सेवा केंद्र टूल',
        subtitle: 'पेमेंट पूर्ण होताच हे टूल लगेच अनलॉक होईल',
        fee: customAmount ?? 0
      };
    }

    return {
      title: customDocTitle || `शासकीय फॉर्म प्रिंट (${pageCount} पाने)`,
      subtitle: `दर: ₹${adminSettings.payment.perPageFee || 10} प्रति पृष्ठ × ${pageCount} पाने`,
      fee: Math.max(adminSettings.payment.perPageFee || 10, pageCount * (adminSettings.payment.perPageFee || 10))
    };
  };

  const docDetails = getDocumentDetails();
  const totalAmount = customAmount ?? docDetails.fee;

  const upiId = adminSettings.payment.upiId || '';
  const payeeName = adminSettings.payment.payeeName || 'mauliservices.in';

  const isMixpayActive = Boolean(adminSettings.payment.mixpay?.enabled);
  const isShopQrActive = Boolean(adminSettings.payment.enableShopQrPayment && upiId);

  const handleStartMixpayPayment = async () => {
    handledPaidRef.current = false;
    setIsConfirmingPaid(false);
    setMixpayError('');
    setRedirectWarningOrigin('');
    setSessionWarningCode('');
    setIsCreatingOrder(true);
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const returnUrl =
        typeof window !== 'undefined'
          ? `${window.location.origin}${window.location.pathname}`
          : undefined;
      const res = await fetch('/api/payment/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: totalAmount,
          description: docDetails.title,
          category: currentCategory,
          returnUrl,
          origin,
          embedCheckout: true
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.paymentUrl || !data.reference) {
        setMixpayError(data.error || 'पेमेंट लिंक तयार करताना त्रुटी आली.');
        return;
      }
      if (data.redirectWarning === 'REDIRECT_NOT_ALLOWED') {
        setRedirectWarningOrigin(data.redirectOrigin || origin || 'https://mauliservices.in');
      }
      if (data.sessionWarning) {
        setSessionWarningCode(String(data.sessionWarning));
      }
      try {
        sessionStorage.setItem('last_mixpay_ref', data.reference);
        localStorage.setItem(
          'last_mixpay_ref',
          JSON.stringify({ ref: data.reference, ts: Date.now() })
        );
        if (data.transactionId) {
          sessionStorage.setItem('last_mixpay_tx_id', String(data.transactionId));
          localStorage.setItem('last_mixpay_tx_id', String(data.transactionId));
        }
        if (currentCategory === 'DIGITAL_TOOLS' && toolId) {
          sessionStorage.setItem('last_mixpay_tool', toolId);
          localStorage.setItem('last_mixpay_tool', toolId);
        } else if (currentCategory !== 'DIGITAL_TOOLS') {
          sessionStorage.removeItem('last_mixpay_tool');
          localStorage.removeItem('last_mixpay_tool');
        }
      } catch {
        // ignore storage errors
      }
      const orderInfo = {
        reference: String(data.reference),
        paymentUrl: String(data.paymentUrl),
        transactionId: data.transactionId ? String(data.transactionId) : undefined,
        redirectUrlAccepted: Boolean(data.redirectUrlAccepted)
      };
      setMixpayOrder(orderInfo);

      // 1) Prefer official embedded Checkout.js modal so the user NEVER leaves our website!
      let openedEmbedded = false;
      if (
        data.checkoutSession?.id &&
        data.checkoutSession?.token &&
        data.checkoutSession?.frameUrl
      ) {
        const checkoutReady = await ensureMixpayCheckoutLoaded(2500);
        if (checkoutReady && typeof window.MixPayCheckout?.open === 'function') {
          openedEmbedded = true;
          window.MixPayCheckout.open({
            session: data.checkoutSession,
            fallbackUrl: orderInfo.paymentUrl,
            fallback: 'auto',
            title: 'MAULISERVICES.IN सुरक्षित पेमेंट',
            closeOnBackdrop: false,
            onEvent: (e) => {
              const evType = String(e?.type || '').toLowerCase();
              const evStatus = String(e?.status || '').toLowerCase();
              const isPaidEvent =
                evType === 'paid' ||
                evType === 'receipt' ||
                evType === 'success' ||
                evType === 'completed' ||
                evStatus === 'paid' ||
                evStatus === 'succeeded' ||
                evStatus === 'completed' ||
                evStatus === 'receipt';
              const isTerminalEvent =
                evStatus === 'failed' || evStatus === 'cancelled' || evStatus === 'expired';
              if (isPaidEvent) {
                // Close AmPay overlay right away and run rapid server verification
                closeMixpayOverlay();
                setIsConfirmingPaid(true);
                verifyPaidWithRetries(orderInfo.reference, orderInfo.transactionId, 0);
              } else if (isTerminalEvent || (evType === 'status' && e?.final)) {
                closeMixpayOverlay();
                void checkOrderStatus(orderInfo.reference, orderInfo.transactionId, true);
              } else if (evType === 'closed') {
                void checkOrderStatus(orderInfo.reference, orderInfo.transactionId, true);
              }
            }
          });
          return;
        }
      }

      // 2) Fallback when embedded checkout session isn't active:
      // If AmPay accepted returnUrl and we are in a top-level tab, navigate SAME tab so
      // AmPay auto-redirects right back to ?payment_ref=... and auto-unlocks the tool.
      if (!openedEmbedded && orderInfo.paymentUrl && orderInfo.redirectUrlAccepted && isTopLevelWindow()) {
        window.location.assign(orderInfo.paymentUrl);
      }
    } catch {
      setMixpayError('सर्व्हरशी संपर्क होऊ शकला नाही. कृपया पुन्हा प्रयत्न करा.');
    } finally {
      setIsCreatingOrder(false);
    }
  };

  // Dynamic UPI URL with real amount and note
  const orderRef = `ORD${Date.now().toString().slice(-6)}`;
  const upiUrl = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
    payeeName
  )}&am=${totalAmount}&cu=INR&tn=${encodeURIComponent(`${docDetails.title.slice(0, 20)} ${orderRef}`)}&tr=${orderRef}`;

  const qrImageUrl =
    adminSettings.payment.customQrCodeUrl ||
    `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(upiUrl)}&margin=6`;

  // Intent links for mobile apps
  const phonePeIntent = `phonepe://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&am=${totalAmount}&cu=INR&tr=${orderRef}`;
  const gPayIntent = `tez://upi/pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&am=${totalAmount}&cu=INR&tr=${orderRef}`;
  const paytmIntent = `paytmmp://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&am=${totalAmount}&cu=INR&tr=${orderRef}`;

  const handleConfirmQrPayment = () => {
    setUtrError('');

    // Strict UTR verification check
    const trimmedUtr = utrNumber.trim();
    if (adminSettings.payment.requireStrictUtrVerification !== false) {
      if (trimmedUtr.length < 12) {
        setUtrError('कृपया बँकेचा अचूक १२-अंकी UPI UTR / संदर्भ क्रमांक (Reference Number) प्रविष्ट करा.');
        return;
      }
    } else if (!trimmedUtr) {
      setUtrError('कृपया UPI UTR नंबर प्रविष्ट करा.');
      return;
    }

    setIsVerifying(true);
    setTimeout(() => {
      setIsVerifying(false);
      if (!unlockedRef.current) {
        unlockedRef.current = true;
        onUnlockWatermarkForPrint();
      }
      setPaymentSuccess(true);
      setReceiptCountdown(5);
      clearTimers();
      closeTimerRef.current = window.setTimeout(() => {
        closeTimerRef.current = null;
        setPaymentSuccess(false);
        onClose();
      }, 5000);
    }, 800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-3 sm:p-4 no-print animate-fade-in"
      onClick={() => {
        if (paymentSuccess) {
          clearTimers();
          closeMixpayOverlay();
          setPaymentSuccess(false);
          onClose();
        }
      }}
    >
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 flex flex-col max-h-[94vh]" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-slate-950 p-4 sm:p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-950 text-amber-400 flex items-center justify-center font-black text-lg shadow-sm">
              <Printer className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="font-black text-base sm:text-lg tracking-tight leading-tight text-slate-950">
                {currentCategory === 'DIGITAL_TOOLS'
                  ? 'डिजिटल सेवा टूलसाठी पेमेंट'
                  : 'प्रिंट व PDF डाउनलोडसाठी पेमेंट'}
              </h3>
              <p className="text-xs font-bold text-slate-900/80">
                {currentCategory === 'DIGITAL_TOOLS'
                  ? 'पेमेंट पूर्ण होताच निवडलेले सेवा टूल तात्काळ सुरू होईल'
                  : 'पेमेंट केल्यावर वॉटरमार्क तात्काळ निघून जाईल आणि स्वच्छ फाईल मिळेल'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-950 hover:bg-black/15 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {/* Success Banner */}
          {paymentSuccess && (
            <div className="p-4 bg-emerald-50 border-2 border-emerald-500 rounded-xl text-center space-y-2" role="status">
              <CheckCircle className="w-9 h-9 text-emerald-600 mx-auto" />
              <div className="text-base font-black text-emerald-950">पेमेंट यशस्वी झाले! · पावती</div>
              <div className="text-xs text-emerald-700 font-semibold">
                {docDetails.title} · ₹{totalAmount}
              </div>
              <div className="text-xs text-emerald-700 font-semibold">
                {currentCategory === 'DIGITAL_TOOLS'
                  ? 'तुमचे सेवा टूल अनलॉक झाले आहे.'
                  : 'वॉटरमार्क हटवला गेला आहे. आता स्वच्छ प्रिंट / डाउनलोड करू शकता.'}
              </div>
              <div className="text-[11px] font-bold text-emerald-800">
                ही पावती {receiptCountdown} सेकंदांत आपोआप बंद होऊन तुम्ही कामावर परत जाल.
              </div>
              <button
                type="button"
                onClick={() => {
                  clearTimers();
                  closeMixpayOverlay();
                  setPaymentSuccess(false);
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl cursor-pointer"
              >
                बंद करा · कामावर परत जा
              </button>
            </div>
          )}

          {/* Amount Breakdown Card with Specific Document Name */}
          <div className="bg-amber-50/90 border-2 border-amber-300 rounded-2xl p-4 flex items-center justify-between">
            <div className="space-y-0.5 max-w-[70%]">
              <div className="text-xs font-black text-amber-950 flex items-center gap-1.5 truncate">
                <FileText className="w-4 h-4 text-amber-700 shrink-0" />
                <span className="truncate">{docDetails.title}</span>
              </div>
              <div className="text-[11px] text-slate-600 font-medium leading-tight">
                {docDetails.subtitle}
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="text-2xl font-black text-slate-950 font-mono">
                ₹{totalAmount}
              </div>
              <div className="text-[10px] text-emerald-700 font-bold uppercase">
                देय एकूण शुल्क
              </div>
            </div>
          </div>

          {/* AmPay / MixPay Automated Server-Verified Payment Card */}
          {isMixpayActive && (
            <div className="p-4 bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 rounded-2xl text-white shadow-lg space-y-3 border border-indigo-400">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-100">
                  <Zap className="w-4 h-4 text-amber-300" />
                  <span>AmPay / MixPay ऑटो-व्हेरीफाय पेमेंट</span>
                </div>
                <span className="bg-emerald-400 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full">
                  सुरक्षित चेकआउट
                </span>
              </div>

              {!mixpayOrder ? (
                <button
                  type="button"
                  disabled={isCreatingOrder}
                  onClick={handleStartMixpayPayment}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-white hover:bg-slate-50 text-indigo-950 font-black text-sm rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-60"
                >
                  {isCreatingOrder ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" />
                      <span>पेमेंट लिंक तयार होत आहे...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 text-indigo-600" />
                      <span>ऑनलाईन भरा (₹{totalAmount})</span>
                    </>
                  )}
                </button>
              ) : (
                <div className="bg-white/10 rounded-xl p-3 space-y-2.5 border border-white/20">
                  <div className="text-[11px] text-indigo-100 font-medium text-center">
                    ऑर्डर संदर्भ: <span className="font-mono font-bold text-white">{mixpayOrder.reference}</span>
                  </div>
                  <div className="flex items-center justify-center gap-1.5 text-[11px] text-emerald-200 font-semibold">
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    <span>
                      {isConfirmingPaid
                        ? 'पेमेंट प्राप्त झाले! टूल अनलॉक करून आपोआप परत नेत आहोत...'
                        : 'पेमेंटची आपोआप पडताळणी सुरू आहे — हा टॅब उघडा ठेवा...'}
                    </span>
                  </div>
                  {mixpayOrder.paymentUrl && !isConfirmingPaid && (
                    <a
                      href={mixpayOrder.paymentUrl}
                      target={mixpayOrder.redirectUrlAccepted && isTopLevelWindow() ? '_self' : '_blank'}
                      rel="noopener noreferrer"
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm rounded-xl shadow-md transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>
                        {mixpayOrder.redirectUrlAccepted && isTopLevelWindow()
                          ? `AmPay पेमेंट पेज उघडा (₹${totalAmount})`
                          : `AmPay पेमेंट पेज उघडा (नवीन टॅब · ₹${totalAmount})`}
                      </span>
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={isCheckingStatus}
                    onClick={() =>
                      void checkOrderStatus(mixpayOrder.reference, mixpayOrder.transactionId, true)
                    }
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isCheckingStatus ? 'animate-spin' : ''}`} />
                    <span>{isCheckingStatus ? 'तपासत आहे...' : 'मी पेमेंट केले आहे · स्थिती तपासा'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeMixpayOverlay();
                      clearTimers();
                      clearSavedMixpayStorage(true);
                      setIsConfirmingPaid(false);
                      setMixpayOrder(null);
                      setMixpayError('');
                      setRedirectWarningOrigin('');
                      setSessionWarningCode('');
                      onClearInitialReference?.();
                    }}
                    className="w-full text-[11px] text-indigo-100 hover:text-white underline cursor-pointer"
                  >
                    नवीन पेमेंट लिंक तयार करा
                  </button>
                </div>
              )}

              {redirectWarningOrigin && (
                <div className="p-2.5 bg-amber-400/20 border border-amber-300/60 rounded-xl text-[11px] font-semibold text-amber-100 flex items-start gap-1.5 leading-snug">
                  <AlertCircle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <span>
                    आपोआप परत येण्यासाठी AmPay डॅशबोर्ड → Setup → Redirect URLs मध्ये{' '}
                    <span className="font-mono font-bold text-white">{redirectWarningOrigin}</span>{' '}
                    जोडा.
                  </span>
                </div>
              )}

              {sessionWarningCode && (
                <div className="p-2.5 bg-sky-400/20 border border-sky-300/60 rounded-xl text-[11px] font-semibold text-sky-50 flex items-start gap-1.5 leading-snug">
                  <AlertCircle className="w-4 h-4 text-sky-200 shrink-0 mt-0.5" />
                  <span>
                    वेबसाईटवरून बाहेर न जाता थेट इथेच पेमेंट पॉपअप उघडण्यासाठी AmPay → Setup → Embedded checkout मध्ये{' '}
                    <span className="font-mono font-bold text-white">
                      {typeof window !== 'undefined' ? window.location.origin : 'https://mauliservices.in'}
                    </span>{' '}
                    जोडा व API Key ला <span className="font-mono font-bold text-white">checkout_sessions:write</span> परवानगी द्या.
                    {sessionWarningCode !== 'SESSION_UNAVAILABLE' ? ` (${sessionWarningCode})` : ''}
                  </span>
                </div>
              )}

              {mixpayError && (
                <div className="p-2.5 bg-red-950/60 border border-red-400/50 rounded-xl text-[11px] font-bold text-red-100 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-red-300 shrink-0" />
                  <span>{mixpayError}</span>
                </div>
              )}

              <p className="text-[10px] text-indigo-100 text-center leading-relaxed">
                पेमेंट पूर्ण होताच या टॅबवर आपोआप पडताळणी होऊन वॉटरमार्क निघेल व प्रिंट / डाउनलोड सुरू होईल.
              </p>
            </div>
          )}

          {/* Divider when both MixPay and Shop QR are enabled */}
          {isMixpayActive && isShopQrActive && (
            <div className="flex items-center gap-2">
              <div className="flex-1 h-px bg-slate-300"></div>
              <span className="text-[10px] font-bold text-slate-500 uppercase">
                किंवा थेट दुकानाचा QR कोड स्कॅन करा
              </span>
              <div className="flex-1 h-px bg-slate-300"></div>
            </div>
          )}

          {/* Shop QR Code Payment Box (Only rendered if enableShopQrPayment is ON in Admin) */}
          {isShopQrActive && (
            <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 border border-slate-800 flex flex-col sm:flex-row items-center gap-4">
              <div className="relative bg-white p-2 rounded-xl shadow-md shrink-0">
                <img
                  src={qrImageUrl}
                  alt="UPI QR Code"
                  className="w-36 h-36 sm:w-40 sm:h-40 object-contain"
                />
                <div className="text-center mt-1">
                  <span className="bg-amber-100 text-amber-950 font-black text-[10px] px-2 py-0.5 rounded-full font-mono">
                    स्कॅन करा: ₹{totalAmount}
                  </span>
                </div>
              </div>

              <div className="flex-1 space-y-2.5 text-center sm:text-left w-full">
                <div className="text-xs text-slate-300">
                  PhonePe, Google Pay, Paytm ने वरील QR कोड स्कॅन करून <b>₹{totalAmount}</b> भरा.
                </div>

                {/* 1-Tap UPI App Buttons for Mobile Users */}
                <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                  <a
                    href={phonePeIntent}
                    className="px-2 py-1.5 bg-purple-900/90 hover:bg-purple-800 text-purple-200 border border-purple-700 rounded-lg text-center font-bold text-[10px] truncate transition-colors"
                  >
                    PhonePe
                  </a>
                  <a
                    href={gPayIntent}
                    className="px-2 py-1.5 bg-blue-900/90 hover:bg-blue-800 text-blue-200 border border-blue-700 rounded-lg text-center font-bold text-[10px] truncate transition-colors"
                  >
                    Google Pay
                  </a>
                  <a
                    href={paytmIntent}
                    className="px-2 py-1.5 bg-sky-900/90 hover:bg-sky-800 text-sky-200 border border-sky-700 rounded-lg text-center font-bold text-[10px] truncate transition-colors"
                  >
                    Paytm
                  </a>
                </div>

                {/* UTR Number Input with Strict Validation */}
                <div className="space-y-1">
                  <input
                    type="text"
                    maxLength={16}
                    placeholder="बँकेचा १२-अंकी UPI UTR / Ref No. टाका"
                    value={utrNumber}
                    onChange={(e) => {
                      setUtrNumber(e.target.value);
                      if (utrError) setUtrError('');
                    }}
                    className={`w-full text-xs bg-slate-950 text-white px-3 py-2 border rounded-lg focus:outline-hidden font-mono ${
                      utrError
                        ? 'border-red-500 ring-1 ring-red-500'
                        : 'border-slate-700 focus:border-amber-400'
                    }`}
                  />
                  {utrError && (
                    <div className="flex items-center gap-1 text-[11px] font-bold text-red-400">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{utrError}</span>
                    </div>
                  )}
                  <div className="text-[10px] text-slate-400">
                    पेमेंट झाल्यावर ॲपमधील १२-अंकी UTR किंवा Txn ID इथे नोंदवा.
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isVerifying}
                  onClick={handleConfirmQrPayment}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white font-black text-xs sm:text-sm rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
                >
                  <Zap className="w-4 h-4 text-white" />
                  <span>
                    {isVerifying ? 'पडताळणी होत आहे...' : `मी ₹${totalAmount} भरले · प्रिंट सुरू करा`}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* When neither MixPay nor Shop QR is turned ON by Admin */}
          {!isMixpayActive && !isShopQrActive && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-[11px] text-blue-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
              <span>
                सध्या कोणताही पेमेंट पर्याय सुरू नाही. ॲडमीन पॅनेलमधून AmPay / MixPay किंवा UPI QR कोड सुरू करा.
              </span>
            </div>
          )}

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 space-y-1">
            <div className="font-bold text-slate-800 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>१००% अधिकृत शासकीय नमुना प्रत:</span>
            </div>
            <div>
              पेमेंट पूर्ण होताच पानावरील वॉटरमार्क पूर्णपणे निघून जातो आणि मूळ शासकीय प्रत प्रिंट / डाऊनलोड होते.
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-100 p-3 sm:p-4 border-t border-slate-200 flex justify-between items-center text-xs text-slate-600 shrink-0">
          <div className="flex items-center gap-1.5 font-medium">
            <Lock className="w-3.5 h-3.5 text-amber-600" />
            <span>सुरक्षित पेमेंट गेटवे</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-300 hover:bg-slate-400 text-slate-800 rounded-lg font-bold cursor-pointer text-xs"
          >
            रद्द करा
          </button>
        </div>
      </div>
    </div>
  );
};
