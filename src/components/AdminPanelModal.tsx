import React, { useState, useEffect } from 'react';
import { AdminSettings, SubscribedCenter } from '../types/admin';
import { compressImageToDataUrl } from '../lib/imageUtils';
import {
  PRIMARY_ADMIN_EMAIL,
  signInAdminWithGoogle,
  signOutAdminGoogle,
  FormRequestItem,
  FormRequestStatus,
  fetchFormRequestsFromCloud,
  updateFormRequestStatusInCloud,
  deleteFormRequestFromCloud,
  CustomerAccountRecord,
  fetchAllCustomerAccountsForAdmin,
  adminUpdateCustomerAccount,
  adminDeleteCustomerAccount,
  computePlanExpiryIso,
  adjustExpiryDateIso,
  SubscriptionDurationUnit,
  isActiveSubscriptionRecord
} from '../firebase';
import {
  X,
  Lock,
  Unlock,
  ShieldCheck,
  Settings,
  CreditCard,
  Type,
  Layers,
  Palette,
  QrCode,
  Bell,
  Save,
  RotateCcw,
  Eye,
  EyeOff,
  KeyRound,
  CheckCircle,
  AlertTriangle,
  Upload,
  Sliders,
  DollarSign,
  Users,
  Smartphone,
  Copy,
  Check,
  Plus,
  Trash2,
  Crown,
  Calendar,
  Building2,
  ExternalLink,
  Zap,
  Globe,
  Download,
  Cloud,
  RefreshCw,
  MessageSquarePlus,
  Clock,
  Send,
  Minus
} from 'lucide-react';

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AdminSettings;
  onSaveSettings: (newSettings: AdminSettings) => Promise<'server' | 'local'> | void;
  onResetDefault: () => Promise<'server' | 'local'> | void;
  subscribedCenters: SubscribedCenter[];
  onUpdateSubscribedCenters: (centers: SubscribedCenter[]) => void;
  adminToken: string | null;
  activeAdminId?: string;
  storageMode?: 'file' | 'ephemeral' | null;
  onAdminAuthenticated: (token: string, adminId: string) => void;
  onAdminLogout: () => void;
  cloudAdminEmail?: string | null;
  isCloudAdminVerified?: boolean;
  cloudSyncStatus?: 'idle' | 'syncing' | 'synced' | 'error';
  cloudSyncError?: string;
  onSyncNowToCloud?: (draftToPush?: AdminSettings) => Promise<void>;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
  onResetDefault,
  subscribedCenters,
  onUpdateSubscribedCenters,
  adminToken,
  activeAdminId = 'admin',
  storageMode = null,
  onAdminAuthenticated,
  onAdminLogout,
  cloudAdminEmail = null,
  isCloudAdminVerified = false,
  cloudSyncStatus = 'idle',
  cloudSyncError = '',
  onSyncNowToCloud
}) => {
  const [cloudActionBusy, setCloudActionBusy] = useState(false);
  const [cloudActionMsg, setCloudActionMsg] = useState('');
  const [cloudActionErr, setCloudActionErr] = useState('');
  const isAuthenticated = Boolean(adminToken);
  const [adminIdInput, setAdminIdInput] = useState('admin');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmSetupPassword, setConfirmSetupPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authStatus, setAuthStatus] = useState<{
    loading: boolean;
    needsSetup: boolean;
    configuredViaEnv: boolean;
    storageMode: 'file' | 'ephemeral' | null;
  }>({
    loading: false,
    needsSetup: false,
    configuredViaEnv: false,
    storageMode
  });
  const [activeTab, setActiveTab] = useState<'centers' | 'payment' | 'watermark' | 'branding' | 'tabs' | 'banner' | 'text' | 'security' | 'requests'>('centers');

  // Local draft of settings being edited in modal
  const [draft, setDraft] = useState<AdminSettings>(settings);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveMode, setSaveMode] = useState<'server' | 'local' | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [credMessage, setCredMessage] = useState('');

  // Keep draft synced with latest server settings whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setDraft(settings);
      setChangeAdminId(activeAdminId || 'admin');
      setSaveError('');
      setPasswordError('');
      setCredMessage('');
    }
  }, [isOpen, settings, activeAdminId]);

  // Check server-side admin auth setup status (no Firebase Console required)
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setAuthStatus((prev) => ({ ...prev, loading: true }));
    fetch('/api/admin/auth/status')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('status failed'))))
      .then((data) => {
        if (cancelled) return;
        setAuthStatus({
          loading: false,
          needsSetup: Boolean(data.needsSetup),
          configuredViaEnv: Boolean(data.configuredViaEnv),
          storageMode: data.storageMode === 'ephemeral' ? 'ephemeral' : 'file'
        });
        if (typeof data.adminIdHint === 'string' && data.adminIdHint.trim()) {
          setAdminIdInput((prev) => prev || data.adminIdHint.trim());
        }
      })
      .catch(() => {
        if (cancelled) return;
        setAuthStatus((prev) => ({ ...prev, loading: false }));
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  // Server-side MixPay / AmPay env configuration status (booleans only, never keys)
  const [mixpayStatus, setMixpayStatus] = useState<{
    loading: boolean;
    apiConfigured: boolean;
    keyConfigured: boolean;
    webhookSecretConfigured: boolean;
    ready: boolean;
    error?: boolean;
  }>({
    loading: false,
    apiConfigured: false,
    keyConfigured: false,
    webhookSecretConfigured: false,
    ready: false
  });

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setMixpayStatus((prev) => ({ ...prev, loading: true, error: false }));
    fetch('/api/payment/config')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('bad status'))))
      .then((data) => {
        if (cancelled) return;
        setMixpayStatus({
          loading: false,
          apiConfigured: Boolean(data.apiConfigured),
          keyConfigured: Boolean(data.keyConfigured),
          webhookSecretConfigured: Boolean(data.webhookSecretConfigured),
          ready: Boolean(data.ready),
          error: false
        });
      })
      .catch(() => {
        if (cancelled) return;
        setMixpayStatus({
          loading: false,
          apiConfigured: false,
          keyConfigured: false,
          webhookSecretConfigured: false,
          ready: false,
          error: true
        });
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  // Admin credentials change state for security tab
  const [changeAdminId, setChangeAdminId] = useState(draft.adminId || 'admin');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Quick customer generator states
  const [justCreatedCenter, setJustCreatedCenter] = useState<SubscribedCenter | null>(null);
  const [showAddCenterModal, setShowAddCenterModal] = useState(false);
  const [newCenterName, setNewCenterName] = useState('');
  const [newOwnerName, setNewOwnerName] = useState('');
  const [newMobile, setNewMobile] = useState('');
  const [newVillage, setNewVillage] = useState('');
  const [newTaluka, setNewTaluka] = useState('बागलाण');
  const [newDistrict, setNewDistrict] = useState('नाशिक');
  const [newPlan, setNewPlan] = useState<'monthly' | 'quarterly' | 'yearly' | 'lifetime'>('yearly');
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Center expiry filter state
  const [centerFilter, setCenterFilter] = useState<'all' | 'expiring' | 'expired' | 'active'>('all');

  // Form requests inbox state (Cloud Firestore)
  const [formRequests, setFormRequests] = useState<FormRequestItem[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestsError, setRequestsError] = useState('');
  const [requestFilter, setRequestFilter] = useState<'all' | FormRequestStatus>('all');
  const [confirmDeleteRequestId, setConfirmDeleteRequestId] = useState<string | null>(null);
  const [updatingRequestId, setUpdatingRequestId] = useState<string | null>(null);

  const loadFormRequests = async () => {
    if (!isCloudAdminVerified) return;
    setRequestsLoading(true);
    setRequestsError('');
    try {
      const items = await fetchFormRequestsFromCloud();
      setFormRequests(items);
    } catch (err: any) {
      setRequestsError(err?.message || 'फॉर्म मागण्या लोड करता आल्या नाहीत.');
    } finally {
      setRequestsLoading(false);
    }
  };

  const [customerAccounts, setCustomerAccounts] = useState<CustomerAccountRecord[]>([]);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [customersError, setCustomersError] = useState('');
  const [busyCustomerUid, setBusyCustomerUid] = useState<string | null>(null);
  const [confirmDeleteCustomerUid, setConfirmDeleteCustomerUid] = useState<string | null>(null);

  // Inline Day / Month / Year subscription adjuster state (shared by both center & online customer lists)
  const [editingPlanKey, setEditingPlanKey] = useState<string | null>(null);
  const [planAdjustAmount, setPlanAdjustAmount] = useState<string>('1');
  const [planAdjustUnit, setPlanAdjustUnit] = useState<SubscriptionDurationUnit>('day');
  const [planExactDate, setPlanExactDate] = useState<string>('');
  const [planFeedback, setPlanFeedback] = useState<Record<string, { type: 'ok' | 'err'; text: string }>>({});

  const loadCustomerAccounts = async () => {
    if (!isCloudAdminVerified) return;
    setCustomersLoading(true);
    setCustomersError('');
    try {
      const items = await fetchAllCustomerAccountsForAdmin();
      setCustomerAccounts(items);
    } catch (err: any) {
      setCustomersError(err?.message || 'ऑनलाइन ग्राहक यादी लोड करता आली नाही.');
    } finally {
      setCustomersLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && isAuthenticated && isCloudAdminVerified) {
      void loadFormRequests();
      void loadCustomerAccounts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isAuthenticated, isCloudAdminVerified]);

  if (!isOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setPasswordError('');
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: adminIdInput.trim(), password: passwordInput })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.token) {
        if (data?.needsSetup) {
          setAuthStatus((prev) => ({ ...prev, needsSetup: true }));
        }
        if (data?.error) {
          setPasswordError(data.error);
        } else if (res.status >= 500) {
          setPasswordError(`सर्व्हर त्रुटी (HTTP ${res.status}). कृपया नवीन कोड GitHub वर पुश करून Vercel Redeploy करा.`);
        } else if (res.status === 404) {
          setPasswordError('Admin API सापडले नाही (HTTP 404). कृपया Vercel Redeploy तपासा.');
        } else {
          setPasswordError('चुकीचा ॲडमीन आयडी किंवा पासवर्ड!');
        }
        return;
      }
      onAdminAuthenticated(data.token, data.adminId || adminIdInput.trim() || 'admin');
      setPasswordInput('');
      setPasswordError('');
    } catch {
      setPasswordError('सर्व्हरशी संपर्क होऊ शकला नाही. कृपया पुन्हा प्रयत्न करा.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleFirstRunSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    if (passwordInput.length < 6) {
      setPasswordError('पासवर्ड किमान ६ अक्षरांचा असावा.');
      return;
    }
    if (passwordInput !== confirmSetupPassword) {
      setPasswordError('पासवर्ड आणि कन्फर्म पासवर्ड जुळत नाहीत!');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: adminIdInput.trim() || 'admin', password: passwordInput })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.token) {
        setPasswordError(
          data?.error ||
            (res.status >= 500
              ? `सर्व्हर त्रुटी (HTTP ${res.status}). कृपया नवीन कोड GitHub वर पुश करून Vercel Redeploy करा.`
              : 'ॲडमीन सेटअप पूर्ण होऊ शकला नाही.')
        );
        return;
      }
      setAuthStatus((prev) => ({ ...prev, needsSetup: false }));
      onAdminAuthenticated(data.token, data.adminId || adminIdInput.trim() || 'admin');
      setPasswordInput('');
      setConfirmSetupPassword('');
    } catch {
      setPasswordError('सर्व्हरशी संपर्क होऊ शकला नाही. कृपया पुन्हा प्रयत्न करा.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminSignOut = () => {
    onAdminLogout();
    setPasswordError('');
    setSaveError('');
    setCredMessage('');
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveError('');
    try {
      const result = await onSaveSettings(draft);
      setSaveMode(result === 'server' ? 'server' : 'local');
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
      }, 3500);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'सेटिंग्ज सेव्ह करताना त्रुटी आली.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCredentialsChange = async () => {
    setSaveError('');
    setCredMessage('');
    if (!changeAdminId.trim()) {
      setSaveError('ॲडमीन आयडी रिकामा असू शकत नाही.');
      return;
    }
    if (newPassword && newPassword.length < 6) {
      setSaveError('नवीन पासवर्ड किमान ६ अक्षरांचा असावा.');
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      setSaveError('नवीन पासवर्ड आणि कन्फर्म पासवर्ड जुळत नाहीत!');
      return;
    }
    if (!adminToken) {
      setSaveError('कृपया पुन्हा लॉगिन करा.');
      return;
    }
    try {
      const res = await fetch('/api/admin/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({ adminId: changeAdminId.trim(), newPassword })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.token) {
        setSaveError(data?.error || 'पासवर्ड बदलता आला नाही.');
        return;
      }
      onAdminAuthenticated(data.token, data.adminId || changeAdminId.trim());
      setNewPassword('');
      setConfirmPassword('');
      setCredMessage(`ॲडमीन आयडी व पासवर्ड सर्व्हरवर यशस्वीरित्या बदलला! (ID: ${data.adminId})`);
    } catch {
      setSaveError('सर्व्हरशी संपर्क होऊ शकला नाही.');
    }
  };

  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 640, 0.82, 320000);
      setDraft((prev) => ({
        ...prev,
        payment: {
          ...prev.payment,
          customQrCodeUrl: dataUrl
        }
      }));
    } catch {
      setSaveError('QR फोटो वाचताना त्रुटी आली. कृपया JPG/PNG फोटो वापरा.');
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 480, 0.82, 200000);
      setDraft((prev) => ({
        ...prev,
        branding: {
          ...prev.branding,
          centerLogoUrl: dataUrl
        }
      }));
    } catch {
      setSaveError('लोगो फोटो वाचताना त्रुटी आली. कृपया JPG/PNG फोटो वापरा.');
    }
  };

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleCreateCenterManually = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCenterName.trim() || !newOwnerName.trim() || !newMobile.trim()) {
      alert('कृपया केंद्राचे नाव, चालकाचे नाव आणि मोबाईल नंबर भरा.');
      return;
    }

    const random4 = Math.floor(1000 + Math.random() * 9000);
    const newId = `MSK-${random4}`;
    const random3 = Math.floor(100 + Math.random() * 900);
    const newPass = `M@uli${random3}`;

    const now = new Date();
    const expiry = new Date();
    if (newPlan === 'monthly') expiry.setDate(now.getDate() + 30);
    else if (newPlan === 'quarterly') expiry.setDate(now.getDate() + 90);
    else if (newPlan === 'yearly') expiry.setDate(now.getDate() + 365);
    else expiry.setFullYear(now.getFullYear() + 25);

    const created: SubscribedCenter = {
      id: newId,
      password: newPass,
      centerName: newCenterName.trim(),
      ownerName: newOwnerName.trim(),
      mobile: newMobile.trim(),
      village: newVillage.trim() || 'mauliservices.in',
      taluka: newTaluka.trim() || 'बागलाण',
      district: newDistrict.trim() || 'नाशिक',
      plan: newPlan,
      amountPaid:
        newPlan === 'monthly'
          ? draft.payment.monthlyPlanPrice
          : newPlan === 'quarterly'
          ? draft.payment.quarterlyPlanPrice
          : newPlan === 'yearly'
          ? draft.payment.yearlyPlanPrice
          : draft.payment.lifetimePlanPrice,
      utrNumber: 'ADMIN-MANUAL',
      registeredAt: now.toISOString(),
      expiresAt: expiry.toISOString(),
      status: 'active',
      lastLoginAt: now.toISOString()
    };

    onUpdateSubscribedCenters([created, ...subscribedCenters]);
    setJustCreatedCenter(created);
    setShowAddCenterModal(false);
    setNewCenterName('');
    setNewOwnerName('');
    setNewMobile('');
    setNewVillage('');
  };

  const handleToggleCenterStatus = (id: string) => {
    const updated = subscribedCenters.map((c) => {
      if (c.id === id) {
        const nextStatus: 'active' | 'suspended' = c.status === 'active' ? 'suspended' : 'active';
        return { ...c, status: nextStatus };
      }
      return c;
    });
    onUpdateSubscribedCenters(updated);
  };

  const toDateInputValue = (iso: string | undefined): string => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const formatExpiryMr = (iso: string | undefined, plan?: string): string => {
    if (plan === 'lifetime') return 'लाइफटाईम';
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('mr-IN');
  };

  const getUnitLabelMr = (unit: SubscriptionDurationUnit, absVal: number): string => {
    if (unit === 'day') return absVal === 1 ? 'दिवस' : 'दिवस';
    if (unit === 'month') return absVal === 1 ? 'महिना' : 'महिने';
    return absVal === 1 ? 'वर्ष' : 'वर्षे';
  };

  const getDaysUntilExpiryIso = (expiresAt: string | undefined, plan?: string): number | null => {
    if (plan === 'lifetime' || !expiresAt) return null;
    const exp = new Date(expiresAt);
    if (Number.isNaN(exp.getTime())) return null;
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const expStart = new Date(exp.getFullYear(), exp.getMonth(), exp.getDate()).getTime();
    return Math.round((expStart - todayStart) / (1000 * 60 * 60 * 24));
  };

  const toggleDurationAdjuster = (key: string, currentExpiresAt: string | undefined) => {
    if (editingPlanKey === key) {
      setEditingPlanKey(null);
      return;
    }
    setEditingPlanKey(key);
    setPlanAdjustAmount('1');
    setPlanAdjustUnit('day');
    setPlanExactDate(toDateInputValue(currentExpiresAt) || toDateInputValue(new Date().toISOString()));
    setPlanFeedback((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const parseEndOfLocalDateIso = (dateStr: string): string | null => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d, 23, 59, 59, 999);
    if (Number.isNaN(dt.getTime())) return null;
    return dt.toISOString();
  };

  const handleAdjustCenterDuration = (
    center: SubscribedCenter,
    delta: number,
    unit: SubscriptionDurationUnit
  ) => {
    const key = `center:${center.id}`;
    const safeDelta = Math.trunc(Number(delta) || 0);
    if (safeDelta === 0) return;
    const nextExpiresAt = adjustExpiryDateIso(center.expiresAt, safeDelta, unit);
    const nextPlan: SubscribedCenter['plan'] =
      center.plan === 'lifetime' ? (unit === 'year' ? 'yearly' : unit === 'month' ? 'monthly' : 'monthly') : center.plan;
    const updated = subscribedCenters.map((c) =>
      c.id === center.id
        ? { ...c, expiresAt: nextExpiresAt, plan: nextPlan, status: 'active' as const }
        : c
    );
    onUpdateSubscribedCenters(updated);
    setPlanExactDate(toDateInputValue(nextExpiresAt));
    const absVal = Math.abs(safeDelta);
    setPlanFeedback((prev) => ({
      ...prev,
      [key]: {
        type: 'ok',
        text: `${safeDelta > 0 ? '+' : '-'}${absVal} ${getUnitLabelMr(unit, absVal)} लागू केले → नवीन वैधता: ${formatExpiryMr(nextExpiresAt)}`
      }
    }));
  };

  const handleSetCenterExactDate = (center: SubscribedCenter, dateStr: string) => {
    const key = `center:${center.id}`;
    const iso = parseEndOfLocalDateIso(dateStr);
    if (!iso) {
      setPlanFeedback((prev) => ({
        ...prev,
        [key]: { type: 'err', text: 'कृपया वैध तारीख निवडा.' }
      }));
      return;
    }
    const updated = subscribedCenters.map((c) =>
      c.id === center.id
        ? {
            ...c,
            expiresAt: iso,
            plan: c.plan === 'lifetime' ? ('monthly' as const) : c.plan,
            status: 'active' as const
          }
        : c
    );
    onUpdateSubscribedCenters(updated);
    setPlanFeedback((prev) => ({
      ...prev,
      [key]: { type: 'ok', text: `नवीन वैधता तारीख सेव्ह झाली: ${formatExpiryMr(iso)}` }
    }));
  };

  const handleChangeCenterPlan = (center: SubscribedCenter, nextPlan: SubscribedCenter['plan']) => {
    const key = `center:${center.id}`;
    const nextExpiresAt =
      nextPlan === 'lifetime'
        ? '2099-12-31T23:59:59.000Z'
        : center.plan === 'lifetime'
        ? computePlanExpiryIso(nextPlan)
        : center.expiresAt;
    const updated = subscribedCenters.map((c) =>
      c.id === center.id
        ? { ...c, plan: nextPlan, expiresAt: nextExpiresAt, status: 'active' as const }
        : c
    );
    onUpdateSubscribedCenters(updated);
    if (nextPlan !== 'lifetime') {
      setPlanExactDate(toDateInputValue(nextExpiresAt));
    }
    setPlanFeedback((prev) => ({
      ...prev,
      [key]: {
        type: 'ok',
        text: `प्लॅन बदलला: ${getPlanLabelMr(nextPlan)} (${formatExpiryMr(nextExpiresAt, nextPlan)})`
      }
    }));
  };

  const handleExtendCenter = (id: string, type: 'month' | 'year') => {
    const target = subscribedCenters.find((c) => c.id === id);
    if (!target) return;
    handleAdjustCenterDuration(target, 1, type);
  };

  const handleDeleteCenter = (id: string) => {
    if (window.confirm('हे केंद्र आणि त्याचा आयडी-पासवर्ड कायमचा हटवायचा का?')) {
      onUpdateSubscribedCenters(subscribedCenters.filter((c) => c.id !== id));
    }
  };

  const handleSendWhatsAppCreds = (center: SubscribedCenter) => {
    const cleanMobile = center.mobile.replace(/\D/g, '');
    const fullMobile = cleanMobile.length === 10 ? `91${cleanMobile}` : cleanMobile;
    const expiryStr = new Date(center.expiresAt).toLocaleDateString('mr-IN');
    const text = `*mauliservices.in - अधिकृत पोर्टल प्रवेश माहिती*\n` +
      `----------------------------------------\n` +
      `🏢 *केंद्राचे नाव:* ${center.centerName}\n` +
      `👤 *चालकाचे नाव:* ${center.ownerName}\n` +
      `🔑 *आपला केंद्र आयडी (ID):* ${center.id}\n` +
      `🔒 *आपला पासवर्ड (Password):* ${center.password}\n` +
      `📅 *सबस्क्रिप्शन वैधता:* ${expiryStr}\n\n` +
      `🌐 *पोर्टल लिंक:* https://mauliservices.in\n` +
      `----------------------------------------\n` +
      `⚠️ हा आयडी व पासवर्ड सुरक्षित ठेवा.`;
    window.open(`https://wa.me/${fullMobile}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const getDaysUntilExpiry = (center: SubscribedCenter): number | null => {
    if (center.plan === 'lifetime') return null;
    const exp = new Date(center.expiresAt);
    if (Number.isNaN(exp.getTime())) return null;
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const expStart = new Date(exp.getFullYear(), exp.getMonth(), exp.getDate()).getTime();
    return Math.round((expStart - todayStart) / (1000 * 60 * 60 * 24));
  };

  const getPlanPriceForCenter = (plan: SubscribedCenter['plan']): number => {
    if (plan === 'monthly') return draft.payment.monthlyPlanPrice;
    if (plan === 'quarterly') return draft.payment.quarterlyPlanPrice || 499;
    if (plan === 'yearly') return draft.payment.yearlyPlanPrice;
    return draft.payment.lifetimePlanPrice || 2999;
  };

  const getPlanLabelMr = (plan: SubscribedCenter['plan']): string => {
    if (plan === 'monthly') return 'मासिक';
    if (plan === 'quarterly') return 'त्रैमासिक';
    if (plan === 'yearly') return 'वार्षिक';
    return 'लाइफटाईम';
  };

  const buildWaNumber = (rawMobile: string): string | null => {
    const clean = (rawMobile || '').replace(/\D/g, '');
    if (clean.length < 10) return null;
    if (clean.length === 10) return `91${clean}`;
    if (clean.length === 12 && clean.startsWith('91')) return clean;
    return clean.slice(-10).length === 10 ? `91${clean.slice(-10)}` : clean;
  };

  const buildRenewalWaUrl = (center: SubscribedCenter): string | null => {
    const waNum = buildWaNumber(center.mobile);
    if (!waNum) return null;
    const daysLeft = getDaysUntilExpiry(center);
    if (daysLeft === null) return null;
    const expiryStr = new Date(center.expiresAt).toLocaleDateString('mr-IN');
    const planLabel = getPlanLabelMr(center.plan);
    const planPrice = getPlanPriceForCenter(center.plan);
    const statusLine =
      daysLeft < 0
        ? `आपल्या केंद्राचे *${planLabel}* सबस्क्रिप्शन *${Math.abs(daysLeft)} दिवसांपूर्वी (${expiryStr})* संपले आहे.`
        : daysLeft === 0
        ? `आपल्या केंद्राचे *${planLabel}* सबस्क्रिप्शन *आज (${expiryStr})* संपत आहे.`
        : `आपल्या केंद्राचे *${planLabel}* सबस्क्रिप्शन येत्या *${daysLeft} दिवसांत (${expiryStr})* संपणार आहे.`;
    const text =
      `*mauliservices.in - सबस्क्रिप्शन नूतनीकरण स्मरणपत्र*\n` +
      `----------------------------------------\n` +
      `नमस्कार ${center.ownerName || center.centerName},\n\n` +
      `${statusLine}\n` +
      `🏢 *केंद्र:* ${center.centerName}\n` +
      `🔑 *केंद्र आयडी:* ${center.id}\n` +
      `💰 *नूतनीकरण शुल्क (${planLabel}):* ₹${planPrice}\n\n` +
      `सेवा अखंड सुरू ठेवण्यासाठी कृपया आजच नूतनीकरण करा.\n` +
      `🌐 *पोर्टल:* https://mauliservices.in\n` +
      `----------------------------------------\n` +
      `पेमेंट केल्यावर स्क्रीनशॉट या नंबरवर पाठवा. धन्यवाद!`;
    return `https://wa.me/${waNum}?text=${encodeURIComponent(text)}`;
  };

  const buildRequestReplyWaUrl = (req: FormRequestItem): string | null => {
    const waNum = buildWaNumber(req.requesterMobile);
    if (!waNum) return null;
    const statusText =
      req.status === 'done'
        ? 'आता पूर्ण झाली असून पोर्टलवर उपलब्ध आहे'
        : req.status === 'in_progress'
        ? 'त्यावर सध्या काम सुरू आहे'
        : 'आम्हाला मिळाली असून आम्ही लवकरच त्यावर काम करू';
    const text =
      `*mauliservices.in*\n` +
      `नमस्कार ${req.requesterName || 'मित्र'},\n\n` +
      `तुम्ही सुचवलेली मागणी:\n` +
      `📌 *${req.title}*\n` +
      `स्थिती: ${statusText}.\n\n` +
      `🌐 https://mauliservices.in\n` +
      `तुमच्या सूचनेबद्दल मनापासून धन्यवाद!`;
    return `https://wa.me/${waNum}?text=${encodeURIComponent(text)}`;
  };

  const handleUpdateRequestStatus = async (id: string, nextStatus: FormRequestStatus) => {
    setUpdatingRequestId(id);
    setRequestsError('');
    try {
      await updateFormRequestStatusInCloud(id, nextStatus);
      setFormRequests((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
      );
    } catch (err: any) {
      setRequestsError(err?.message || 'स्थिती अपडेट करता आली नाही.');
    } finally {
      setUpdatingRequestId(null);
    }
  };

  const handleDeleteFormRequest = async (id: string) => {
    setUpdatingRequestId(id);
    setRequestsError('');
    try {
      await deleteFormRequestFromCloud(id);
      setFormRequests((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteRequestId(null);
    } catch (err: any) {
      setRequestsError(err?.message || 'मागणी हटवता आली नाही.');
    } finally {
      setUpdatingRequestId(null);
    }
  };

  const newRequestsCount = formRequests.filter((r) => r.status === 'new').length;
  const expiringSoonCenters = subscribedCenters.filter((c) => {
    const d = getDaysUntilExpiry(c);
    return d !== null && d >= 0 && d <= 7;
  });
  const expiredCenters = subscribedCenters.filter((c) => {
    const d = getDaysUntilExpiry(c);
    return d !== null && d < 0;
  });
  const activeValidCenters = subscribedCenters.filter((c) => {
    const d = getDaysUntilExpiry(c);
    return c.status === 'active' && (d === null || d >= 0);
  });
  const filteredCenters = subscribedCenters.filter((c) => {
    const d = getDaysUntilExpiry(c);
    if (centerFilter === 'expiring') return d !== null && d >= 0 && d <= 7;
    if (centerFilter === 'expired') return d !== null && d < 0;
    if (centerFilter === 'active') return c.status === 'active' && (d === null || d >= 0);
    return true;
  });
  const filteredRequests = formRequests.filter((r) =>
    requestFilter === 'all' ? true : r.status === requestFilter
  );

  const getCustomerPlanLabelMr = (plan: CustomerAccountRecord['plan']): string => {
    if (plan === 'free') return 'मोफत (Free)';
    if (plan === 'monthly') return 'मासिक';
    if (plan === 'quarterly') return 'त्रैमासिक';
    if (plan === 'yearly') return 'वार्षिक';
    return 'लाइफटाईम';
  };

  const handleAdjustCustomerDuration = async (
    acct: CustomerAccountRecord,
    delta: number,
    unit: SubscriptionDurationUnit
  ) => {
    const key = `customer:${acct.uid}`;
    const safeDelta = Math.trunc(Number(delta) || 0);
    if (safeDelta === 0) return;
    setBusyCustomerUid(acct.uid);
    setCustomersError('');
    try {
      const nextExpiresAt = adjustExpiryDateIso(
        acct.plan === 'lifetime' ? undefined : acct.expiresAt,
        safeDelta,
        unit
      );
      const nextPlan: CustomerAccountRecord['plan'] =
        acct.plan === 'free' || acct.plan === 'lifetime'
          ? unit === 'year'
            ? 'yearly'
            : 'monthly'
          : acct.plan;
      await adminUpdateCustomerAccount(acct.uid, {
        status: 'active',
        plan: nextPlan,
        expiresAt: nextExpiresAt,
        grantedByAdmin: true
      });
      setCustomerAccounts((prev) =>
        prev.map((c) =>
          c.uid === acct.uid
            ? { ...c, status: 'active', plan: nextPlan, expiresAt: nextExpiresAt, grantedByAdmin: true }
            : c
        )
      );
      setPlanExactDate(toDateInputValue(nextExpiresAt));
      const absVal = Math.abs(safeDelta);
      setPlanFeedback((prev) => ({
        ...prev,
        [key]: {
          type: 'ok',
          text: `${safeDelta > 0 ? '+' : '-'}${absVal} ${getUnitLabelMr(unit, absVal)} लागू केले → नवीन वैधता: ${formatExpiryMr(nextExpiresAt)}`
        }
      }));
    } catch (err: any) {
      const msg = err?.message || 'मुदत अपडेट करता आली नाही.';
      setCustomersError(msg);
      setPlanFeedback((prev) => ({ ...prev, [key]: { type: 'err', text: msg } }));
    } finally {
      setBusyCustomerUid(null);
    }
  };

  const handleSetCustomerExactDate = async (acct: CustomerAccountRecord, dateStr: string) => {
    const key = `customer:${acct.uid}`;
    const iso = parseEndOfLocalDateIso(dateStr);
    if (!iso) {
      setPlanFeedback((prev) => ({
        ...prev,
        [key]: { type: 'err', text: 'कृपया वैध तारीख निवडा.' }
      }));
      return;
    }
    setBusyCustomerUid(acct.uid);
    setCustomersError('');
    try {
      const nextPlan: CustomerAccountRecord['plan'] =
        acct.plan === 'free' || acct.plan === 'lifetime' ? 'monthly' : acct.plan;
      await adminUpdateCustomerAccount(acct.uid, {
        status: 'active',
        plan: nextPlan,
        expiresAt: iso,
        grantedByAdmin: true
      });
      setCustomerAccounts((prev) =>
        prev.map((c) =>
          c.uid === acct.uid
            ? { ...c, status: 'active', plan: nextPlan, expiresAt: iso, grantedByAdmin: true }
            : c
        )
      );
      setPlanFeedback((prev) => ({
        ...prev,
        [key]: { type: 'ok', text: `नवीन वैधता तारीख सेव्ह झाली: ${formatExpiryMr(iso)}` }
      }));
    } catch (err: any) {
      const msg = err?.message || 'तारीख अपडेट करता आली नाही.';
      setCustomersError(msg);
      setPlanFeedback((prev) => ({ ...prev, [key]: { type: 'err', text: msg } }));
    } finally {
      setBusyCustomerUid(null);
    }
  };

  const handleChangeCustomerPlan = async (
    acct: CustomerAccountRecord,
    nextPlan: CustomerAccountRecord['plan']
  ) => {
    const key = `customer:${acct.uid}`;
    setBusyCustomerUid(acct.uid);
    setCustomersError('');
    try {
      const nextStatus: CustomerAccountRecord['status'] = nextPlan === 'free' ? 'free' : 'active';
      const nextExpiresAt =
        nextPlan === 'free'
          ? ''
          : nextPlan === 'lifetime'
          ? '2099-12-31T23:59:59.000Z'
          : acct.plan === 'free' || acct.plan === 'lifetime' || !acct.expiresAt
          ? computePlanExpiryIso(nextPlan)
          : acct.expiresAt;
      await adminUpdateCustomerAccount(acct.uid, {
        status: nextStatus,
        plan: nextPlan,
        expiresAt: nextExpiresAt,
        grantedByAdmin: true
      });
      setCustomerAccounts((prev) =>
        prev.map((c) =>
          c.uid === acct.uid
            ? { ...c, status: nextStatus, plan: nextPlan, expiresAt: nextExpiresAt, grantedByAdmin: true }
            : c
        )
      );
      if (nextPlan !== 'free' && nextPlan !== 'lifetime') {
        setPlanExactDate(toDateInputValue(nextExpiresAt));
      }
      setPlanFeedback((prev) => ({
        ...prev,
        [key]: {
          type: 'ok',
          text: `प्लॅन बदलला: ${getCustomerPlanLabelMr(nextPlan)} (${formatExpiryMr(nextExpiresAt, nextPlan)})`
        }
      }));
    } catch (err: any) {
      const msg = err?.message || 'प्लॅन बदलता आला नाही.';
      setCustomersError(msg);
      setPlanFeedback((prev) => ({ ...prev, [key]: { type: 'err', text: msg } }));
    } finally {
      setBusyCustomerUid(null);
    }
  };

  const handleExtendCustomer = async (acct: CustomerAccountRecord, unit: 'monthly' | 'yearly') => {
    await handleAdjustCustomerDuration(acct, 1, unit === 'yearly' ? 'year' : 'month');
  };

  const renderDurationAdjusterPanel = (opts: {
    panelKey: string;
    currentPlan: string;
    currentExpiresAt: string;
    planOptions: { value: string; label: string }[];
    busy?: boolean;
    onAdjust: (delta: number, unit: SubscriptionDurationUnit) => void;
    onSetDate: (dateStr: string) => void;
    onChangePlan: (planValue: string) => void;
  }) => {
    const fb = planFeedback[opts.panelKey];
    const parsedAmt = Math.max(1, Math.min(3650, Math.trunc(Number(planAdjustAmount) || 0)));
    const quickChips: { label: string; delta: number; unit: SubscriptionDurationUnit; tone: 'minus' | 'plus' }[] = [
      { label: '-१ वर्ष', delta: -1, unit: 'year', tone: 'minus' },
      { label: '-१ महिना', delta: -1, unit: 'month', tone: 'minus' },
      { label: '-७ दिवस', delta: -7, unit: 'day', tone: 'minus' },
      { label: '-१ दिवस', delta: -1, unit: 'day', tone: 'minus' },
      { label: '+१ दिवस', delta: 1, unit: 'day', tone: 'plus' },
      { label: '+७ दिवस', delta: 7, unit: 'day', tone: 'plus' },
      { label: '+१५ दिवस', delta: 15, unit: 'day', tone: 'plus' },
      { label: '+१ महिना', delta: 1, unit: 'month', tone: 'plus' },
      { label: '+३ महिने', delta: 3, unit: 'month', tone: 'plus' },
      { label: '+१ वर्ष', delta: 1, unit: 'year', tone: 'plus' }
    ];

    return (
      <div className="mt-2.5 p-3 rounded-xl bg-slate-50 border border-indigo-200 space-y-2.5 text-[11px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-extrabold text-indigo-950 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-indigo-600" />
            <span>सबस्क्रिप्शन मुदत वाढवा / कमी करा (दिवस / महिने / वर्षे)</span>
          </span>
          <button
            type="button"
            onClick={() => setEditingPlanKey(null)}
            className="text-slate-500 hover:text-slate-800 font-bold px-1.5 py-0.5 rounded hover:bg-slate-200 cursor-pointer"
          >
            बंद करा
          </button>
        </div>

        {/* Quick - / + presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          {quickChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              disabled={opts.busy}
              onClick={() => opts.onAdjust(chip.delta, chip.unit)}
              className={`px-2 py-1 rounded-lg font-bold border transition-colors cursor-pointer disabled:opacity-50 ${
                chip.tone === 'minus'
                  ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Custom exact Day / Month / Year adjuster */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
          <div className="flex flex-wrap items-center gap-1.5 bg-white p-2 rounded-lg border border-slate-200">
            <input
              type="number"
              min={1}
              max={3650}
              value={planAdjustAmount}
              onChange={(e) => setPlanAdjustAmount(e.target.value)}
              className="w-16 px-2 py-1 rounded-md border border-slate-300 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              placeholder="1"
            />
            <select
              value={planAdjustUnit}
              onChange={(e) => setPlanAdjustUnit(e.target.value as SubscriptionDurationUnit)}
              className="px-2 py-1 rounded-md border border-slate-300 font-bold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
            >
              <option value="day">दिवस (Day)</option>
              <option value="month">महिना (Month)</option>
              <option value="year">वर्ष (Year)</option>
            </select>
            <button
              type="button"
              disabled={opts.busy || !parsedAmt}
              onClick={() => opts.onAdjust(parsedAmt, planAdjustUnit)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-3 h-3" />
              <span>वाढवा</span>
            </button>
            <button
              type="button"
              disabled={opts.busy || !parsedAmt}
              onClick={() => opts.onAdjust(-parsedAmt, planAdjustUnit)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white font-extrabold cursor-pointer disabled:opacity-50"
            >
              <Minus className="w-3 h-3" />
              <span>कमी करा</span>
            </button>
          </div>

          {/* Exact expiry date + Plan selector */}
          <div className="flex flex-wrap items-center gap-1.5 bg-white p-2 rounded-lg border border-slate-200">
            <input
              type="date"
              value={planExactDate}
              onChange={(e) => setPlanExactDate(e.target.value)}
              className="px-2 py-1 rounded-md border border-slate-300 font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <button
              type="button"
              disabled={opts.busy || !planExactDate}
              onClick={() => opts.onSetDate(planExactDate)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3 h-3" />
              <span>तारीख सेव्ह</span>
            </button>
            <select
              value={opts.currentPlan}
              disabled={opts.busy}
              onChange={(e) => opts.onChangePlan(e.target.value)}
              className="px-2 py-1 rounded-md border border-slate-300 font-bold text-slate-800 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              title="प्लॅन प्रकार बदला"
            >
              {opts.planOptions.map((po) => (
                <option key={po.value} value={po.value}>
                  {po.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500">
          <span>
            सध्याची वैधता: <b className="text-slate-800">{formatExpiryMr(opts.currentExpiresAt, opts.currentPlan)}</b>
          </span>
          {fb && (
            <span
              className={`font-bold px-2 py-0.5 rounded-md border ${
                fb.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              {fb.text}
            </span>
          )}
        </div>
      </div>
    );
  };

  const handleToggleCustomerStatus = async (acct: CustomerAccountRecord) => {
    setBusyCustomerUid(acct.uid);
    setCustomersError('');
    try {
      const nextStatus: 'active' | 'suspended' = acct.status === 'suspended' ? 'active' : 'suspended';
      await adminUpdateCustomerAccount(acct.uid, { status: nextStatus });
      setCustomerAccounts((prev) =>
        prev.map((c) => (c.uid === acct.uid ? { ...c, status: nextStatus } : c))
      );
    } catch (err: any) {
      setCustomersError(err?.message || 'खात्याची स्थिती बदलता आली नाही.');
    } finally {
      setBusyCustomerUid(null);
    }
  };

  const handleDeleteCustomer = async (uid: string) => {
    setBusyCustomerUid(uid);
    setCustomersError('');
    try {
      await adminDeleteCustomerAccount(uid);
      setCustomerAccounts((prev) => prev.filter((c) => c.uid !== uid));
      setConfirmDeleteCustomerUid(null);
    } catch (err: any) {
      setCustomersError(err?.message || 'ग्राहक खाते हटवता आले नाही.');
    } finally {
      setBusyCustomerUid(null);
    }
  };

  const buildCustomerWaReminderUrl = (acct: CustomerAccountRecord): string | null => {
    const waNum = buildWaNumber(acct.mobile);
    if (!waNum) return null;
    const expStr =
      acct.plan === 'lifetime'
        ? 'लाइफटाईम'
        : acct.expiresAt
        ? new Date(acct.expiresAt).toLocaleDateString('mr-IN')
        : '—';
    const text =
      `*mauliservices.in*\n` +
      `नमस्कार ${acct.ownerName || acct.centerName || 'मित्र'},\n\n` +
      `तुमच्या ऑनलाइन खात्याचा सबस्क्रिप्शन प्लॅन: *${acct.plan}*\n` +
      `वैधता: *${expStr}*\n\n` +
      `सेवा अखंड सुरू ठेवण्यासाठी लॉगिन करून प्लॅन रिन्यू करा:\n` +
      `🌐 https://mauliservices.in`;
    return `https://wa.me/${waNum}?text=${encodeURIComponent(text)}`;
  };

  const renderPlanPriceEditorCard = () => (
    <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h5 className="font-extrabold text-xs sm:text-sm text-indigo-950 flex items-center gap-1.5">
            <Crown className="w-4 h-4 text-amber-500" />
            <span>सबस्क्रिप्शन प्लॅन किंमती बदला (Edit Plans)</span>
          </h5>
          <p className="text-[11px] text-indigo-800/80">
            ग्राहक लॉगिन व MixPay पेमेंटमध्ये दिसणाऱ्या मासिक, त्रैमासिक आणि वार्षिक प्लॅनच्या किंमती येथून बदला.
          </p>
        </div>
        <button
          type="button"
          disabled={isSaving}
          onClick={() => void handleSave()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-2xs cursor-pointer disabled:opacity-60"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{isSaving ? 'सेव्ह होत आहे...' : 'किंमती सेव्ह करा'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="bg-white p-3 rounded-xl border border-indigo-200/80 space-y-1">
          <label className="block font-bold text-slate-700">मासिक प्लॅन (३० दिवस) - ₹</label>
          <input
            type="number"
            min={1}
            max={100000}
            value={draft.payment.monthlyPlanPrice}
            onChange={(e) => {
              const val = Math.max(1, Number(e.target.value) || 0);
              setDraft((prev) => ({
                ...prev,
                payment: { ...prev.payment, monthlyPlanPrice: val }
              }));
            }}
            className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-mono font-black text-slate-900"
          />
        </div>

        <div className="bg-white p-3 rounded-xl border border-indigo-200/80 space-y-1">
          <label className="block font-bold text-slate-700">त्रैमासिक प्लॅन (९० दिवस) - ₹</label>
          <input
            type="number"
            min={1}
            max={100000}
            value={draft.payment.quarterlyPlanPrice || 499}
            onChange={(e) => {
              const val = Math.max(1, Number(e.target.value) || 0);
              setDraft((prev) => ({
                ...prev,
                payment: { ...prev.payment, quarterlyPlanPrice: val }
              }));
            }}
            className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-mono font-black text-slate-900"
          />
        </div>

        <div className="bg-amber-50 p-3 rounded-xl border border-amber-300 space-y-1">
          <label className="block font-bold text-amber-950">वार्षिक प्लॅन (३६५ दिवस) - ₹</label>
          <input
            type="number"
            min={1}
            max={200000}
            value={draft.payment.yearlyPlanPrice}
            onChange={(e) => {
              const val = Math.max(1, Number(e.target.value) || 0);
              setDraft((prev) => ({
                ...prev,
                payment: { ...prev.payment, yearlyPlanPrice: val }
              }));
            }}
            className="w-full bg-white border border-amber-300 rounded-lg px-3 py-1.5 text-sm font-mono font-black text-amber-900"
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-xs p-2.5 sm:p-5 no-print animate-fade-in">
      <div className="bg-white dark:bg-slate-950 rounded-2xl shadow-2xl max-w-5xl w-full overflow-hidden border border-slate-200 dark:border-slate-800 flex flex-col max-h-[92vh] studio-stage-enter">
        
        {/* Ultra Pro Studio Header */}
        <div className="brand-hero text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black shrink-0">
              <Settings className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10.5px] font-semibold text-amber-300/90">mauliservices.in · कंट्रोल स्टुडिओ</span>
                {isAuthenticated && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-emerald-500/20 text-emerald-200 border-emerald-400/40">
                    ॲडमीन सक्रिय
                  </span>
                )}
              </div>
              <h3 className="font-editorial font-bold text-base sm:text-xl tracking-tight truncate">
                मास्टर ॲडमीन कंट्रोल पॅनेल (A to Z Settings)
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

        {/* Content Area */}
        {!isAuthenticated ? (
          /* Dual Authentication Gate: Admin ID & Password */
          <div className="p-6 sm:p-10 flex flex-col items-center justify-center max-w-md mx-auto text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center">
              <KeyRound className="w-7 h-7" />
            </div>

            <div>
              <h4 className="font-editorial text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                {authStatus.needsSetup
                  ? 'प्रथम ॲडमीन पासवर्ड सेट करा'
                  : 'मास्टर ॲडमीन लॉगिन'}
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                {authStatus.needsSetup
                  ? 'Firebase किंवा कोणत्याही अतिरिक्त खात्याची गरज नाही! तुमचा स्वतःचा ॲडमीन आयडी व पासवर्ड खाली एकदा सेट करा.'
                  : 'पेमेंट सिस्टीम, UPI/QR, वॉटरमार्क आणि सर्व वेबसाइट सेटिंग्ज बदलण्यासाठी थेट लॉगिन करा.'}
              </p>
            </div>

            {authStatus.needsSetup ? (
              <form onSubmit={handleFirstRunSetup} className="w-full space-y-3 pt-2 text-left">
                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                    १. तुमचा ॲडमीन लॉगिन आयडी (Admin ID)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="उदा. admin"
                      value={adminIdInput}
                      onChange={(e) => {
                        setAdminIdInput(e.target.value);
                        setPasswordError('');
                      }}
                      className="w-full text-xs font-bold py-2.5 px-3 pl-9 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:border-amber-500 focus:bg-white dark:focus:bg-slate-950 transition-all text-slate-900 dark:text-white"
                      required
                    />
                    <Users className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                    २. नवीन पासवर्ड तयार करा (किमान ६ अक्षरे)
                  </label>
                  <div className="relative">
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      placeholder="मजबूत पासवर्ड टाका..."
                      value={passwordInput}
                      onChange={(e) => {
                        setPasswordInput(e.target.value);
                        setPasswordError('');
                      }}
                      className="w-full text-xs font-mono font-bold py-2.5 px-3 pl-9 pr-10 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:border-amber-500 focus:bg-white dark:focus:bg-slate-950 transition-all text-slate-900 dark:text-white"
                      required
                    />
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 cursor-pointer"
                    >
                      {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                    ३. पासवर्ड पुन्हा टाका (Confirm Password)
                  </label>
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    placeholder="तोच पासवर्ड पुन्हा टाका..."
                    value={confirmSetupPassword}
                    onChange={(e) => {
                      setConfirmSetupPassword(e.target.value);
                      setPasswordError('');
                    }}
                    className="w-full text-xs font-mono font-bold py-2.5 px-3 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:border-amber-500 focus:bg-white dark:focus:bg-slate-950 transition-all text-slate-900 dark:text-white"
                    required
                  />
                </div>
                {passwordError && (
                  <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                    <span>{passwordError}</span>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{authLoading ? 'सेट होत आहे...' : 'पासवर्ड सेट करून ॲडमीन पॅनेल उघडा'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="w-full space-y-3 pt-2 text-left">
                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                    १. ॲडमीन लॉगिन आयडी (Admin ID)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="उदा. admin किंवा तुमचा आयडी..."
                      value={adminIdInput}
                      onChange={(e) => {
                        setAdminIdInput(e.target.value);
                        setPasswordError('');
                      }}
                      className="w-full text-xs font-bold py-2.5 px-3 pl-9 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:border-amber-500 focus:bg-white dark:focus:bg-slate-950 transition-all text-slate-900 dark:text-white"
                      autoFocus
                    />
                    <Users className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                    २. ॲडमीन पासवर्ड (Admin Password)
                  </label>
                  <div className="relative">
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      placeholder="ॲडमीन पासवर्ड टाका..."
                      value={passwordInput}
                      onChange={(e) => {
                        setPasswordInput(e.target.value);
                        setPasswordError('');
                      }}
                      className="w-full text-xs font-mono font-bold py-2.5 px-3 pl-9 pr-10 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:border-amber-500 focus:bg-white dark:focus:bg-slate-950 transition-all text-slate-900 dark:text-white"
                    />
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 cursor-pointer"
                      title={showLoginPassword ? 'पासवर्ड लपवा' : 'पासवर्ड पहा'}
                    >
                      {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {passwordError && (
                  <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-bold flex items-center gap-1.5 animate-fade-in">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                    <span>{passwordError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <Unlock className="w-4 h-4" />
                  <span>{authLoading ? 'तपासत आहे...' : 'लॉगिन करा आणि ॲडमीन पॅनेल उघडा'}</span>
                </button>
              </form>
            )}
          </div>
        ) : (
          /* Authenticated Admin Dashboard */
          <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-white">
            
            {/* Left Studio Rail */}
            <div className="w-full md:w-64 bg-slate-950 text-slate-200 border-b md:border-b-0 md:border-r border-slate-800 p-2.5 space-y-1 shrink-0 overflow-y-auto">
              <div className="px-2.5 pt-1 pb-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider hidden md:block">
                कंट्रोल विभाग · {activeAdminId}
              </div>

              {/* Tab 1: Centers & ID-PW (Top Priority) */}
              <button
                type="button"
                onClick={() => setActiveTab('centers')}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-colors text-left cursor-pointer ${
                  activeTab === 'centers'
                    ? 'bg-amber-400 text-slate-950 font-black'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 shrink-0" />
                  <span>१. ग्राहक केंद्रे व ID-PW</span>
                </div>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold tabular-nums ${activeTab === 'centers' ? 'bg-slate-950 text-amber-300' : 'bg-white/10 text-slate-200'}`}>
                  {subscribedCenters.length}
                </span>
              </button>

              {/* Tab 2: Payment */}
              <button
                type="button"
                onClick={() => setActiveTab('payment')}
                className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors text-left cursor-pointer ${
                  activeTab === 'payment'
                    ? 'bg-amber-400 text-slate-950 font-black'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <CreditCard className="w-4 h-4 shrink-0" />
                <span>२. पेमेंट पद्धती व QR कोड</span>
              </button>

              {/* Tab 3: Watermark */}
              <button
                type="button"
                onClick={() => setActiveTab('watermark')}
                className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors text-left cursor-pointer ${
                  activeTab === 'watermark'
                    ? 'bg-amber-400 text-slate-950 font-black'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Palette className="w-4 h-4 shrink-0" />
                <span>३. वॉटरमार्क नियंत्रण</span>
              </button>

              {/* Tab 4: Branding */}
              <button
                type="button"
                onClick={() => setActiveTab('branding')}
                className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors text-left cursor-pointer ${
                  activeTab === 'branding'
                    ? 'bg-amber-400 text-slate-950 font-black'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Sliders className="w-4 h-4 shrink-0" />
                <span>४. ब्रँडिंग व हेडर बटने</span>
              </button>

              {/* Tab 5: Tabs & Forms */}
              <button
                type="button"
                onClick={() => setActiveTab('tabs')}
                className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors text-left cursor-pointer ${
                  activeTab === 'tabs'
                    ? 'bg-amber-400 text-slate-950 font-black'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Layers className="w-4 h-4 shrink-0" />
                <span>५. फॉर्म्स व टॅब नावे</span>
              </button>

              {/* Tab 6: Banner */}
              <button
                type="button"
                onClick={() => setActiveTab('banner')}
                className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors text-left cursor-pointer ${
                  activeTab === 'banner'
                    ? 'bg-amber-400 text-slate-950 font-black'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Bell className="w-4 h-4 shrink-0" />
                <span>६. सूचना बॅनर</span>
              </button>

              {/* Tab 7: Text Overrides */}
              <button
                type="button"
                onClick={() => setActiveTab('text')}
                className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors text-left cursor-pointer ${
                  activeTab === 'text'
                    ? 'bg-amber-400 text-slate-950 font-black'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Type className="w-4 h-4 shrink-0" />
                <span>७. मजकूर बदल (Overrides)</span>
              </button>

              {/* Tab 8: Security & Credentials */}
              <button
                type="button"
                onClick={() => setActiveTab('security')}
                className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors text-left cursor-pointer ${
                  activeTab === 'security'
                    ? 'bg-amber-400 text-slate-950 font-black'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <KeyRound className="w-4 h-4 shrink-0" />
                <span>८. ॲडमीन ID-पासवर्ड व सुरक्षा</span>
              </button>

              {/* Tab 9: Customer Form Requests */}
              <button
                type="button"
                onClick={() => setActiveTab('requests')}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-colors text-left cursor-pointer ${
                  activeTab === 'requests'
                    ? 'bg-amber-400 text-slate-950 font-black'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <MessageSquarePlus className="w-4 h-4 shrink-0" />
                  <span>९. फॉर्म मागण्या</span>
                </div>
                {newRequestsCount > 0 && (
                  <span className="text-[10px] bg-emerald-500 text-slate-950 px-1.5 py-0.5 rounded-full font-mono font-bold tabular-nums">
                    {newRequestsCount}
                  </span>
                )}
              </button>

              {/* Quick Logout from Admin */}
              <div className="pt-3 mt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={handleAdminSignOut}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-500/30 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>लॉगआउट करा</span>
                </button>
              </div>
            </div>


            {/* Right Tab Content Panel */}
            <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-6">
              {/* Cloud Firestore Database Sync Bar */}
              <div
                className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs ${
                  isCloudAdminVerified
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : 'bg-sky-50 border-sky-200 text-sky-950'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Cloud
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      isCloudAdminVerified ? 'text-emerald-600' : 'text-sky-600'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="font-extrabold flex items-center gap-1.5 flex-wrap">
                      <span>क्लाउड डेटाबेस सिंक (Firebase Firestore)</span>
                      {isCloudAdminVerified && cloudSyncStatus === 'synced' && (
                        <span className="px-1.5 py-0.5 bg-emerald-200/80 text-emerald-900 rounded text-[10px] font-bold">
                          सिंक चालू
                        </span>
                      )}
                      {isCloudAdminVerified && cloudSyncStatus === 'syncing' && (
                        <span className="px-1.5 py-0.5 bg-amber-200/80 text-amber-900 rounded text-[10px] font-bold">
                          सिंक होत आहे...
                        </span>
                      )}
                    </p>
                    {isCloudAdminVerified ? (
                      <p className="text-[11px] opacity-90 truncate">
                        जोडलेले: <strong>{cloudAdminEmail}</strong> — सर्व सेटिंग्ज व केंद्र यादी कायमस्वरूपी क्लाउडवर सेव्ह होतात.
                      </p>
                    ) : cloudAdminEmail ? (
                      <p className="text-[11px] text-rose-700 font-semibold">
                        {cloudAdminEmail} हे अधिकृत Admin खाते नाही. कृपया <strong>{PRIMARY_ADMIN_EMAIL}</strong> ने लॉगिन करा.
                      </p>
                    ) : (
                      <p className="text-[11px] opacity-85">
                        १०k–१००k+ युजर्ससाठी सर्व सेटिंग्ज व केंद्रे कायमस्वरूपी क्लाउडवर सिंक करण्यासाठी Google Admin खात्याने जोडा.
                      </p>
                    )}
                    {cloudActionMsg && (
                      <p className="text-[11px] text-emerald-800 font-bold mt-1 break-words">{cloudActionMsg}</p>
                    )}
                    {(cloudActionErr || (isCloudAdminVerified && cloudSyncError)) && (
                      <p className="text-[11px] text-rose-700 font-bold mt-1 break-all whitespace-pre-wrap">
                        {cloudActionErr || cloudSyncError}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isCloudAdminVerified ? (
                    <>
                      {onSyncNowToCloud && (
                        <button
                          type="button"
                          disabled={cloudActionBusy || cloudSyncStatus === 'syncing'}
                          onClick={async () => {
                            setCloudActionBusy(true);
                            setCloudActionErr('');
                            setCloudActionMsg('');
                            try {
                              await onSyncNowToCloud(draft);
                              setCloudActionMsg('सर्व सेटिंग्ज आणि केंद्रे Firestore वर यशस्वीरीत्या सिंक झाली.');
                            } catch (err) {
                              setCloudActionErr(
                                err instanceof Error ? err.message : 'सिंक करताना त्रुटी आली.'
                              );
                            } finally {
                              setCloudActionBusy(false);
                            }
                          }}
                          className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg font-bold text-[11px] transition-colors cursor-pointer"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${
                              cloudActionBusy || cloudSyncStatus === 'syncing' ? 'animate-spin' : ''
                            }`}
                          />
                          <span>आत्ता सिंक करा</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={cloudActionBusy}
                        onClick={async () => {
                          setCloudActionBusy(true);
                          setCloudActionErr('');
                          setCloudActionMsg('');
                          try {
                            await signOutAdminGoogle();
                            setCloudActionMsg('Google Cloud सिंक डिस्कनेक्ट झाले.');
                          } catch (err) {
                            setCloudActionErr(
                              err instanceof Error ? err.message : 'डिस्कनेक्ट करताना त्रुटी आली.'
                            );
                          } finally {
                            setCloudActionBusy(false);
                          }
                        }}
                        className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg font-bold text-[11px] transition-colors cursor-pointer"
                      >
                        डिस्कनेक्ट
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={cloudActionBusy}
                        onClick={async () => {
                          setCloudActionBusy(true);
                          setCloudActionErr('');
                          setCloudActionMsg('');
                          try {
                            const user = await signInAdminWithGoogle();
                            if (
                              user.email?.toLowerCase() !== PRIMARY_ADMIN_EMAIL.toLowerCase() ||
                              !user.emailVerified
                            ) {
                              setCloudActionErr(
                                `फक्त अधिकृत Admin (${PRIMARY_ADMIN_EMAIL}) खाते सिंक करू शकते.`
                              );
                            } else {
                              setCloudActionMsg('Google Admin खाते यशस्वीरीत्या जोडले गेले!');
                            }
                          } catch (err) {
                            const code = (err as { code?: string })?.code || '';
                            const rawMsg = err instanceof Error ? err.message : '';
                            if (code === 'auth/unauthorized-domain' || rawMsg.includes('unauthorized-domain')) {
                              const host = typeof window !== 'undefined' ? window.location.hostname : 'mauliservices.in';
                              setCloudActionErr(
                                `हा डोमेन (${host}) Firebase मध्ये परवानगी यादीत नाही. Firebase Console → Authentication → Settings → Authorized domains मध्ये "${host}" जोडा आणि पुन्हा प्रयत्न करा.`
                              );
                            } else if (code === 'auth/popup-blocked') {
                              setCloudActionErr('ब्राउझरने पॉप-अप ब्लॉक केला आहे. कृपया पॉप-अप allow करून पुन्हा क्लिक करा.');
                            } else if (code === 'auth/popup-closed-by-user') {
                              setCloudActionErr('Google लॉगिन विंडो बंद केली गेली.');
                            } else {
                              setCloudActionErr(
                                rawMsg || 'Google लॉगिन रद्द किंवा अयशस्वी झाले.'
                              );
                            }
                          } finally {
                            setCloudActionBusy(false);
                          }
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white rounded-lg font-bold text-[11px] transition-colors cursor-pointer"
                      >
                        <Cloud className="w-3.5 h-3.5" />
                        <span>{cloudActionBusy ? 'जोडत आहे...' : 'Google ने जोडा (Cloud सिंक)'}</span>
                      </button>
                      {cloudAdminEmail && (
                        <button
                          type="button"
                          onClick={() => void signOutAdminGoogle()}
                          className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg font-bold text-[11px] cursor-pointer"
                        >
                          बाहेर पडा
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              {!isCloudAdminVerified &&
                (authStatus.storageMode === 'ephemeral' || storageMode === 'ephemeral') && (
                  <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-950 font-semibold">
                    टीप: वरील <strong>“Google ने जोडा (Cloud सिंक)”</strong> वापरल्यास सर्व सेटिंग्ज व केंद्रे Vercel रीस्टार्ट झाल्यानंतरही कायमस्वरूपी सेव्ह राहतील.
                  </div>
                )}
              
              {/* TAB 1: WATERMARK CONTROLS */}
              {activeTab === 'watermark' && (
                <div className="space-y-4">
                  <div className="border-b pb-2 flex items-center justify-between">
                    <div>
                      <h4 className="font-extrabold text-base text-slate-900">
                        वॉटरमार्क व स्क्रीनशॉट संरक्षण नियंत्रण
                      </h4>
                      <p className="text-xs text-slate-500">
                        सर्व शासकीय फॉर्म्स व Farmer ID कार्डवरील वॉटरमार्कचा मजकूर, रंग, आकार व पारदर्शकता बदला.
                      </p>
                    </div>
                    {/* Toggle Watermark Switch */}
                    <label className="flex items-center gap-2 cursor-pointer bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-300">
                      <input
                        type="checkbox"
                        checked={draft.watermark.enabled}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            watermark: { ...prev.watermark, enabled: e.target.checked }
                          }))
                        }
                        className="w-4 h-4 text-amber-600 rounded"
                      />
                      <span className="text-xs font-bold text-slate-800">वॉटरमार्क चालू</span>
                    </label>
                  </div>

                  {/* Watermark Main Text Input */}
                  <div>
                    <label className="block text-xs font-extrabold text-slate-800 mb-1">
                      मुख्य वॉटरमार्क मजकूर (Permanent Watermark Text)
                    </label>
                    <input
                      type="text"
                      value="MAULISERVICES.IN"
                      readOnly
                      className="w-full text-sm font-bold text-red-700 px-3 py-2 border-2 border-slate-200 bg-slate-50 rounded-xl cursor-not-allowed"
                      placeholder="MAULISERVICES.IN"
                    />
                  </div>

                  {/* Subtitle Under Watermark */}
                  <div>
                    <label className="block text-xs font-extrabold text-slate-800 mb-1">
                      दुय्यम ओळ (Permanent Sub-Text)
                    </label>
                    <input
                      type="text"
                      value="डिजिटल फॉर्म्स, PDF, फोटो व सेवा टूल्स पोर्टल"
                      readOnly
                      className="w-full text-xs font-semibold px-3 py-2 border border-slate-200 bg-slate-50 rounded-xl cursor-not-allowed"
                      placeholder="डिजिटल फॉर्म्स, PDF, फोटो व सेवा टूल्स पोर्टल"
                    />
                    <p className="text-[10.5px] text-slate-500 mt-1">
                      हा वॉटरमार्क सर्व वापरकर्त्यांसाठी कायमस्वरूपी लागू केलेला आहे.
                    </p>
                  </div>

                  {/* Sliders: Opacity, Font Size, Rotation */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
                    <div>
                      <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                        <span>पारदर्शकता (Opacity)</span>
                        <span className="font-mono">{Math.round(draft.watermark.opacity * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.05"
                        max="0.70"
                        step="0.05"
                        value={draft.watermark.opacity}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            watermark: { ...prev.watermark, opacity: parseFloat(e.target.value) }
                          }))
                        }
                        className="w-full accent-amber-600"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                        <span>फॉन्ट आकार (Font Size)</span>
                        <span className="font-mono">{draft.watermark.fontSize}px</span>
                      </div>
                      <input
                        type="range"
                        min="18"
                        max="48"
                        step="2"
                        value={draft.watermark.fontSize}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            watermark: { ...prev.watermark, fontSize: parseInt(e.target.value) }
                          }))
                        }
                        className="w-full accent-amber-600"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                        <span>अँगल / फिरवा (Rotation)</span>
                        <span className="font-mono">{draft.watermark.rotation}°</span>
                      </div>
                      <input
                        type="range"
                        min="-60"
                        max="60"
                        step="5"
                        value={draft.watermark.rotation}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            watermark: { ...prev.watermark, rotation: parseInt(e.target.value) }
                          }))
                        }
                        className="w-full accent-amber-600"
                      />
                    </div>
                  </div>

                  {/* Color & Anti-Screenshot protection */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        वॉटरमार्क रंग
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={draft.watermark.color}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              watermark: { ...prev.watermark, color: e.target.value }
                            }))
                          }
                          className="w-10 h-10 rounded cursor-pointer border border-slate-300"
                        />
                        <input
                          type="text"
                          value={draft.watermark.color}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              watermark: { ...prev.watermark, color: e.target.value }
                            }))
                          }
                          className="text-xs font-mono font-bold px-3 py-2 border border-slate-300 rounded-xl"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        स्क्रीनशॉट व कॉपी संरक्षण
                      </label>
                      <label className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draft.watermark.antiScreenshotEnabled}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              watermark: {
                                ...prev.watermark,
                                antiScreenshotEnabled: e.target.checked
                              }
                            }))
                          }
                          className="w-4 h-4 text-amber-600 rounded"
                        />
                        <span className="text-xs font-semibold text-slate-700">
                          राईट-क्लिक व अनधिकृत स्क्रीनशॉट ब्लॉक करा
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* Live Preview Box */}
                  <div className="p-4 bg-slate-100 rounded-xl border border-slate-300 relative h-32 overflow-hidden flex items-center justify-center">
                    <div className="text-[10px] text-slate-400 absolute top-2 left-2 uppercase tracking-wider font-bold">
                      थेट प्रिव्ह्यू (Live Preview)
                    </div>
                    <div
                      style={{
                        transform: `rotate(${draft.watermark.rotation}deg)`,
                        opacity: draft.watermark.opacity,
                        color: draft.watermark.color
                      }}
                      className="text-center font-black uppercase tracking-wider"
                    >
                      <div style={{ fontSize: `${draft.watermark.fontSize}px` }} className="border-y-2 py-0.5 px-3">
                        {draft.watermark.text || 'वॉटरमार्क नमुना'}
                      </div>
                      <div className="text-[9px] text-slate-800 mt-0.5">
                        {draft.watermark.subText}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: PAYMENT & MONETIZATION SETTINGS */}
              {activeTab === 'payment' && (
                <div className="space-y-4">
                  <div className="border-b pb-2">
                    <h4 className="font-extrabold text-base text-slate-900">
                      पेमेंट पद्धती व फी नियंत्रण (Payment Methods)
                    </h4>
                    <p className="text-xs text-slate-500">
                      येथून तुम्ही संपूर्ण पोर्टलची पेमेंट सिस्टीम एका बटनाने चालू (ON) किंवा बंद (OFF) करू शकता.
                    </p>
                  </div>

                  {renderPlanPriceEditorCard()}

                  {/* MASTER PAYMENT BOX (ON / OFF) */}
                  <div className={`p-4 sm:p-5 rounded-2xl border-2 transition-all ${
                    draft.payment.isPaymentSystemActive
                      ? 'bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-emerald-500/15 border-emerald-500 shadow-sm'
                      : 'bg-slate-100 border-slate-300'
                  }`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-black ${
                          draft.payment.isPaymentSystemActive
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-slate-400 text-white'
                        }`}>
                          <CreditCard className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="text-sm font-black text-slate-900 flex items-center gap-2">
                            <span>पेमेंट बॉक्स नियंत्रण (Payment Box)</span>
                            <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                              draft.payment.isPaymentSystemActive
                                ? 'bg-emerald-600 text-white shadow-2xs'
                                : 'bg-slate-500 text-white'
                            }`}>
                              {draft.payment.isPaymentSystemActive ? '● चालू (ON)' : '○ बंद (OFF - मोफत)'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                            {draft.payment.isPaymentSystemActive
                              ? 'चालू असताना: ग्राहक किंवा ऑपरेटरने PDF डाउनलोड / प्रिंटवर क्लिक केल्यावर आधी AmPay / MixPay किंवा UPI QR कोडद्वारे पेमेंट करावे लागेल, मगच वॉटरमार्क निघून फाईल डाऊनलोड होईल.'
                              : 'बंद असताना: कोणत्याही पेमेंटशिवाय सर्व अर्ज व PDF फाईल्स थेट विनामूल्य डाऊनलोड व प्रिंट होतील!'}
                          </p>
                        </div>
                      </div>

                      <label className="relative inline-flex items-center cursor-pointer shrink-0 self-start sm:self-auto">
                        <input
                          type="checkbox"
                          checked={draft.payment.isPaymentSystemActive}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              payment: {
                                ...prev.payment,
                                isPaymentSystemActive: e.target.checked
                              }
                            }))
                          }
                          className="sr-only peer"
                        />
                        <div className="w-14 h-7 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[4px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-emerald-600"></div>
                      </label>
                    </div>

                    {/* Per-Document Specific Pricing (प्रत्येक दाखल्याचे स्वतंत्र पेमेंट नियंत्रण) */}
                    {draft.payment.isPaymentSystemActive && (
                      <div className="mt-4 pt-3 border-t border-emerald-300/60 space-y-3 animate-fade-in">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-black text-slate-900 text-xs block">
                              प्रत्येक PDF दाखल्याचे स्वतंत्र पेमेंट नियंत्रण (Per-Document Pricing):
                            </span>
                            <span className="text-[11px] text-slate-500">
                              प्रत्येक दाखल्यासाठी ग्राहक / ऑपरेटरकडून आकारायची स्वतंत्र फी खाली सेट करा.
                            </span>
                          </div>
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-black rounded-md">
                            ५ दाखल्यांचे दर
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {/* 1. ST Caste */}
                          <div className="p-2.5 bg-white rounded-xl border border-emerald-200 shadow-2xs flex items-center justify-between">
                            <div>
                              <div className="text-xs font-black text-slate-800">१. ST जात प्रमाणपत्र व वंशावळ</div>
                              <div className="text-[10px] text-slate-400">६ पाने संपूर्ण संच</div>
                            </div>
                            <div className="flex items-center gap-1 font-bold">
                              <span className="text-slate-400 font-mono text-xs">₹</span>
                              <input
                                type="number"
                                min="1"
                                max="500"
                                value={draft.payment.docFees?.stCasteFee ?? 20}
                                onChange={(e) =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    payment: {
                                      ...prev.payment,
                                      docFees: {
                                        ...(prev.payment.docFees || { stCasteFee: 20, obcScFee: 20, incomeFee: 10, selfDeclFee: 10, panCardFee: 15 }),
                                        stCasteFee: Math.max(1, parseInt(e.target.value) || 20)
                                      }
                                    }
                                  }))
                                }
                                className="w-16 px-1.5 py-1 text-center font-mono font-black text-xs border border-emerald-300 rounded-lg bg-emerald-50/50"
                              />
                            </div>
                          </div>

                          {/* 2. Income */}
                          <div className="p-2.5 bg-white rounded-xl border border-emerald-200 shadow-2xs flex items-center justify-between">
                            <div>
                              <div className="text-xs font-black text-slate-800">२. उत्पन्नाचा दाखला अर्ज</div>
                              <div className="text-[10px] text-slate-400">प्रपत्र-अ मिळकत घोषणापत्र</div>
                            </div>
                            <div className="flex items-center gap-1 font-bold">
                              <span className="text-slate-400 font-mono text-xs">₹</span>
                              <input
                                type="number"
                                min="1"
                                max="500"
                                value={draft.payment.docFees?.incomeFee ?? 10}
                                onChange={(e) =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    payment: {
                                      ...prev.payment,
                                      docFees: {
                                        ...(prev.payment.docFees || { stCasteFee: 20, obcScFee: 20, incomeFee: 10, selfDeclFee: 10, panCardFee: 15 }),
                                        incomeFee: Math.max(1, parseInt(e.target.value) || 10)
                                      }
                                    }
                                  }))
                                }
                                className="w-16 px-1.5 py-1 text-center font-mono font-black text-xs border border-emerald-300 rounded-lg bg-emerald-50/50"
                              />
                            </div>
                          </div>

                          {/* 3. OBC */}
                          <div className="p-2.5 bg-white rounded-xl border border-emerald-200 shadow-2xs flex items-center justify-between">
                            <div>
                              <div className="text-xs font-black text-slate-800">३. OBC / SC जात प्रमाणपत्र</div>
                              <div className="text-[10px] text-slate-400">७ पाने संच</div>
                            </div>
                            <div className="flex items-center gap-1 font-bold">
                              <span className="text-slate-400 font-mono text-xs">₹</span>
                              <input
                                type="number"
                                min="1"
                                max="500"
                                value={draft.payment.docFees?.obcScFee ?? 20}
                                onChange={(e) =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    payment: {
                                      ...prev.payment,
                                      docFees: {
                                        ...(prev.payment.docFees || { stCasteFee: 20, obcScFee: 20, incomeFee: 10, selfDeclFee: 10, panCardFee: 15 }),
                                        obcScFee: Math.max(1, parseInt(e.target.value) || 20)
                                      }
                                    }
                                  }))
                                }
                                className="w-16 px-1.5 py-1 text-center font-mono font-black text-xs border border-emerald-300 rounded-lg bg-emerald-50/50"
                              />
                            </div>
                          </div>

                          {/* 4. Self Declarations */}
                          <div className="p-2.5 bg-white rounded-xl border border-emerald-200 shadow-2xs flex items-center justify-between">
                            <div>
                              <div className="text-xs font-black text-slate-800">४. १६ विविध शासकीय स्वघोषणापत्रे</div>
                              <div className="text-[10px] text-slate-400">रहिवास, विधवा, विभक्त इ.</div>
                            </div>
                            <div className="flex items-center gap-1 font-bold">
                              <span className="text-slate-400 font-mono text-xs">₹</span>
                              <input
                                type="number"
                                min="1"
                                max="500"
                                value={draft.payment.docFees?.selfDeclFee ?? 10}
                                onChange={(e) =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    payment: {
                                      ...prev.payment,
                                      docFees: {
                                        ...(prev.payment.docFees || { stCasteFee: 20, obcScFee: 20, incomeFee: 10, selfDeclFee: 10, panCardFee: 15 }),
                                        selfDeclFee: Math.max(1, parseInt(e.target.value) || 10)
                                      }
                                    }
                                  }))
                                }
                                className="w-16 px-1.5 py-1 text-center font-mono font-black text-xs border border-emerald-300 rounded-lg bg-emerald-50/50"
                              />
                            </div>
                          </div>

                          {/* 5. PAN Card Form */}
                          <div className="p-2.5 bg-white rounded-xl border border-emerald-200 shadow-2xs flex items-center justify-between">
                            <div>
                              <div className="text-xs font-black text-slate-800">५. पॅन कार्ड अर्ज (२-पानी Form)</div>
                              <div className="text-[10px] text-slate-400">Form 49A / Correction CR01</div>
                            </div>
                            <div className="flex items-center gap-1 font-bold">
                              <span className="text-slate-400 font-mono text-xs">₹</span>
                              <input
                                type="number"
                                min="1"
                                max="500"
                                value={draft.payment.docFees?.panCardFee ?? 15}
                                onChange={(e) =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    payment: {
                                      ...prev.payment,
                                      docFees: {
                                        ...(prev.payment.docFees || { stCasteFee: 20, obcScFee: 20, incomeFee: 10, selfDeclFee: 10, panCardFee: 15 }),
                                        panCardFee: Math.max(1, parseInt(e.target.value) || 15)
                                      }
                                    }
                                  }))
                                }
                                className="w-16 px-1.5 py-1 text-center font-mono font-black text-xs border border-emerald-300 rounded-lg bg-emerald-50/50"
                              />
                            </div>
                          </div>

                          {/* 6. Default fallback fee */}
                          <div className="p-2.5 bg-white rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
                            <div>
                              <div className="text-xs font-black text-slate-800">सर्वसाधारण / इतर पृष्ठ फी</div>
                              <div className="text-[10px] text-slate-400">डीफॉल्ट प्रति पृष्ठ दर</div>
                            </div>
                            <div className="flex items-center gap-1 font-bold">
                              <span className="text-slate-400 font-mono text-xs">₹</span>
                              <input
                                type="number"
                                min="1"
                                max="500"
                                value={draft.payment.perPageFee || 10}
                                onChange={(e) =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    payment: {
                                      ...prev.payment,
                                      perPageFee: Math.max(1, parseInt(e.target.value) || 10)
                                    }
                                  }))
                                }
                                className="w-16 px-1.5 py-1 text-center font-mono font-black text-xs border border-slate-300 rounded-lg bg-slate-50"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Digital / Seva Tools Per-Tool Pricing */}
                    <div className="p-3.5 bg-indigo-50/70 rounded-xl border-2 border-indigo-200 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-black text-indigo-950 flex items-center gap-1.5">
                            <span>डिजिटल सेवा केंद्र टूल्स दर (Seva Tools Pricing)</span>
                          </div>
                          <div className="text-[10px] text-indigo-700 font-semibold">
                            ₹0 ठेवलेले टूल मोफत राहील; कोणतीही रक्कम टाकताच त्या टूलसाठी AmPay पेमेंट सुरू होईल.
                          </div>
                        </div>
                        <label className="flex items-center gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-indigo-200 cursor-pointer text-[11px] font-black text-indigo-900">
                          <input
                            type="checkbox"
                            checked={draft.payment.toolFeesEnabled !== false}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                payment: {
                                  ...prev.payment,
                                  toolFeesEnabled: e.target.checked
                                }
                              }))
                            }
                            className="w-4 h-4 accent-indigo-600 rounded"
                          />
                          <span>टूल्स पेमेंट {draft.payment.toolFeesEnabled !== false ? 'चालू' : 'बंद'}</span>
                        </label>
                      </div>

                      {draft.payment.toolFeesEnabled !== false && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                          {(
                            [
                              { key: 'pvcCropFee', label: 'PVC स्मार्ट कार्ड व ID क्रॉप', sub: 'Front व Back क्रॉप' },
                              { key: 'passportFee', label: 'पासपोर्ट फोटो मेकर', sub: '4×6 व A4 शीट' },
                              { key: 'photoSigJoinerFee', label: 'फोटो व सही जॉईनर (DOP)', sub: 'नाव-तारीख व सही' },
                              { key: 'docScannerFee', label: 'डॉक्युमेंट स्कॅनर', sub: 'मॅजिक व झेरॉक्स' },
                              { key: 'bgRemoverFee', label: 'बॅकग्राउंड रिमूव्हर', sub: 'White / Blue / PNG' },
                              { key: 'photoResizerFee', label: 'फोटो रिझायझर व KB फिक्सर', sub: 'Pixels व KB' },
                              { key: 'pdfCompressFee', label: 'PDF कॉम्प्रेसर', sub: '50–100 KB कमी' },
                              { key: 'pdfIncreaseFee', label: 'PDF साईज इन्क्रीझर', sub: 'किमान KB वाढवा' },
                              { key: 'pdfMergeSplitFee', label: 'Merge, Split & Organize PDF', sub: 'जोडा, काढा, फिरवा' },
                              { key: 'pdfToJpgFee', label: 'PDF to JPG / Image', sub: 'हाय-क्वालिटी इमेज' },
                              { key: 'jpgToPdfFee', label: 'JPG / Image to PDF', sub: 'A4 PDF मर्ज' },
                              { key: 'pdfProFee', label: 'PDF Pro संच (9 टूल्स)', sub: 'Crop, Watermark, Unlock, Text' },
                              { key: 'imageProFee', label: 'Image Pro संच (6 टूल्स)', sub: 'Batch, Convert, Crop, Merge' },
                              { key: 'utilitiesFee', label: 'GIF, ZIP व युटिलिटी (7 टूल्स)', sub: 'GIF, ZIP, Barcode, Password' },
                              { key: 'photoPrintFee', label: 'फोटो प्रिंट, QR व अल्बम (5 टूल्स)', sub: '4×6/A4, Notary, Joint, QR' },
                              { key: 'creativeStudioFee', label: 'क्रिएटिव्ह स्टुडिओ (5 टूल्स)', sub: 'Resume, Biodata, ID, अर्ज, पोस्टर' }
                            ] as const
                          ).map((item) => {
                            const currentFees = draft.payment.toolFees || {
                              pvcCropFee: 0,
                              passportFee: 0,
                              bgRemoverFee: 0,
                              photoResizerFee: 0,
                              pdfCompressFee: 0,
                              pdfIncreaseFee: 0,
                              pdfToJpgFee: 0,
                              jpgToPdfFee: 0,
                              pdfMergeSplitFee: 0,
                              docScannerFee: 0,
                              photoSigJoinerFee: 0,
                              pdfProFee: 0,
                              imageProFee: 0,
                              utilitiesFee: 0,
                              photoPrintFee: 0,
                              creativeStudioFee: 0
                            };
                            const value = currentFees[item.key] ?? 0;
                            return (
                              <div
                                key={item.key}
                                className="p-2.5 bg-white rounded-xl border border-indigo-200 shadow-2xs flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <div className="text-[11px] font-black text-slate-800 truncate">
                                    {item.label}
                                  </div>
                                  <div className="text-[10px] text-slate-400">
                                    {value > 0 ? `₹${value} पेड` : `${item.sub} · मोफत`}
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 font-bold shrink-0">
                                  <span className="text-slate-400 font-mono text-xs">₹</span>
                                  <input
                                    type="number"
                                    min="0"
                                    max="5000"
                                    value={value}
                                    onChange={(e) => {
                                      const parsed = parseInt(e.target.value, 10);
                                      const safeVal = Number.isFinite(parsed)
                                        ? Math.max(0, Math.min(5000, parsed))
                                        : 0;
                                      setDraft((prev) => ({
                                        ...prev,
                                        payment: {
                                          ...prev.payment,
                                          toolFees: {
                                            ...(prev.payment.toolFees || {
                                              pvcCropFee: 0,
                                              passportFee: 0,
                                              bgRemoverFee: 0,
                                              photoResizerFee: 0,
                                              pdfCompressFee: 0,
                                              pdfIncreaseFee: 0,
                                              pdfToJpgFee: 0,
                                              jpgToPdfFee: 0,
                                              pdfMergeSplitFee: 0,
                                              docScannerFee: 0,
                                              photoSigJoinerFee: 0,
                                              pdfProFee: 0,
                                              imageProFee: 0,
                                              utilitiesFee: 0,
                                              photoPrintFee: 0,
                                              creativeStudioFee: 0
                                            }),
                                            [item.key]: safeVal
                                          }
                                        }
                                      }));
                                    }}
                                    className="w-16 px-1.5 py-1 text-center font-mono font-black text-xs border border-indigo-300 rounded-lg bg-indigo-50/50"
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Anti-Theft & Copy Protection */}
                  <div className="p-3.5 bg-slate-900 text-white rounded-xl space-y-2">
                    <div className="text-xs font-black text-amber-400 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4" />
                      <span>वेबसाईट कोड व कॉपी संरक्षण (Anti-Theft Protection)</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      <label className="flex items-center gap-2 cursor-pointer bg-slate-800 p-2 rounded-lg">
                        <input
                          type="checkbox"
                          checked={draft.antiCopy?.disableRightClick ?? false}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              antiCopy: { ...(prev.antiCopy || { disableInspectShortcuts: false, disableTextSelection: false }), disableRightClick: e.target.checked }
                            }))
                          }
                          className="w-4 h-4 text-amber-500 rounded"
                        />
                        <span className="text-slate-200">राईट-क्लिक बंद</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer bg-slate-800 p-2 rounded-lg">
                        <input
                          type="checkbox"
                          checked={draft.antiCopy?.disableInspectShortcuts ?? false}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              antiCopy: { ...(prev.antiCopy || { disableRightClick: false, disableTextSelection: false }), disableInspectShortcuts: e.target.checked }
                            }))
                          }
                          className="w-4 h-4 text-amber-500 rounded"
                        />
                        <span className="text-slate-200">Inspect/Ctrl+U बंद</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer bg-slate-800 p-2 rounded-lg">
                        <input
                          type="checkbox"
                          checked={draft.antiCopy?.disableTextSelection ?? false}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              antiCopy: { ...(prev.antiCopy || { disableRightClick: false, disableInspectShortcuts: false }), disableTextSelection: e.target.checked }
                            }))
                          }
                          className="w-4 h-4 text-amber-500 rounded"
                        />
                        <span className="text-slate-200">मजकूर कॉपी रोखा</span>
                      </label>
                    </div>
                  </div>


                  {/* SHOP UPI QR CODE CONTROL (ON / OFF) */}
                  <div className={`p-4 rounded-2xl border-2 transition-all space-y-3.5 ${
                    draft.payment.enableShopQrPayment
                      ? 'bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/10 border-amber-400'
                      : 'bg-slate-50 border-slate-200'
                  }`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black ${
                          draft.payment.enableShopQrPayment
                            ? 'bg-amber-500 text-slate-950 shadow-xs'
                            : 'bg-slate-300 text-slate-600'
                        }`}>
                          <QrCode className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-2">
                            <span>स्वतःचा UPI QR कोड पर्याय (Shop UPI QR Code)</span>
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                              draft.payment.enableShopQrPayment
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-slate-400 text-white'
                            }`}>
                              {draft.payment.enableShopQrPayment ? '● चालू (ON)' : '○ बंद (OFF)'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                            {draft.payment.enableShopQrPayment
                              ? 'चालू असताना: ग्राहकांना थेट तुमच्या PhonePe/GPay QR वर पैसे पाठवण्याचा पर्याय दिसेल. (१२-अंकी UTR नंबर सक्तीचा राहील).'
                              : 'बंद असताना: थेट दुकानाचा UPI QR कोड पेमेंट पर्याय बंद राहील आणि सर्व फॉर्म्स विनामूल्य प्रिंट/डाउनलोड होतील.'}
                          </p>
                        </div>
                      </div>

                      <label className="relative inline-flex items-center cursor-pointer shrink-0 self-start sm:self-auto">
                        <input
                          type="checkbox"
                          checked={draft.payment.enableShopQrPayment ?? false}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              payment: {
                                ...prev.payment,
                                enableShopQrPayment: e.target.checked
                              }
                            }))
                          }
                          className="sr-only peer"
                        />
                        <div className="w-12 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                      </label>
                    </div>

                    {/* QR Code details when ON */}
                    {draft.payment.enableShopQrPayment && (
                      <div className="pt-3 border-t border-amber-300/60 space-y-3 animate-fade-in">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-800 mb-1">
                              UPI ID (ज्यावर पैसे जमा होतील)
                            </label>
                            <input
                              type="text"
                              value={draft.payment.upiId}
                              onChange={(e) =>
                                setDraft((prev) => ({
                                  ...prev,
                                  payment: { ...prev.payment, upiId: e.target.value }
                                }))
                              }
                              className="w-full text-xs font-mono font-bold px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                              placeholder="उदा. mauliseva@upi किंवा 9822xxxxxx@ybl"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-800 mb-1">
                              खातेदाराचे नाव (Payee Name)
                            </label>
                            <input
                              type="text"
                              value={draft.payment.payeeName}
                              onChange={(e) =>
                                setDraft((prev) => ({
                                  ...prev,
                                  payment: { ...prev.payment, payeeName: e.target.value }
                                }))
                              }
                              className="w-full text-xs font-bold px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                              placeholder="उदा. mauliservices.in"
                            />
                          </div>
                        </div>

                        {/* Custom QR Code Upload */}
                        <div className="p-3 bg-white rounded-xl border border-amber-200 flex flex-col sm:flex-row items-center gap-3">
                          <div className="w-20 h-20 bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl flex items-center justify-center overflow-hidden shrink-0">
                            {draft.payment.customQrCodeUrl ? (
                              <img
                                src={draft.payment.customQrCodeUrl}
                                alt="Custom QR"
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <QrCode className="w-8 h-8 text-slate-400" />
                            )}
                          </div>

                          <div className="flex-1 space-y-1 text-center sm:text-left">
                            <div className="text-xs font-bold text-slate-900">
                              तुमचा मूळ PhonePe / GooglePay QR फोटो अपलोड करा
                            </div>
                            <div className="flex items-center gap-2 justify-center sm:justify-start pt-1">
                              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-900 text-white rounded-lg text-xs font-bold cursor-pointer hover:bg-slate-800">
                                <Upload className="w-3.5 h-3.5" />
                                <span>QR फोटो निवडा</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={handleQrUpload}
                                  className="hidden"
                                />
                              </label>
                              {draft.payment.customQrCodeUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDraft((prev) => ({
                                      ...prev,
                                      payment: { ...prev.payment, customQrCodeUrl: '' }
                                    }))
                                  }
                                  className="text-xs text-red-600 font-bold hover:underline"
                                >
                                  काढून टाका
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Strict UTR Check Toggle */}
                        <label className="flex items-center gap-2 p-2.5 bg-amber-50 rounded-lg border border-amber-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={draft.payment.requireStrictUtrVerification ?? true}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                payment: {
                                  ...prev.payment,
                                  requireStrictUtrVerification: e.target.checked
                                }
                              }))
                            }
                            className="w-4 h-4 text-amber-600 rounded"
                          />
                          <span className="text-[11px] font-bold text-amber-950">
                            १२-अंकी UTR नंबर सक्तीचा ठेवा (बिगर UTR किंवा १२ अंकांशिवाय प्रिंट सुरू होणार नाही)
                          </span>
                        </label>
                      </div>
                    )}
                  </div>

                  {/* Free Watermarked Print Toggle */}
                  <label className="flex items-center gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.payment.allowFreeWatermarkedPrint}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          payment: {
                            ...prev.payment,
                            allowFreeWatermarkedPrint: e.target.checked
                          }
                        }))
                      }
                      className="w-4 h-4 text-amber-600 rounded"
                    />
                    <span className="text-xs font-bold text-slate-800">
                      पेमेंट न करणाऱ्यांना वॉटरमार्कसह मोफत प्रिव्ह्यू प्रिंट करू द्या (पर्याय सक्रिय)
                    </span>
                  </label>

                  {/* AmPay / MixPay Server-Side Gateway Toggle (NO Secret Keys in Browser!) */}
                  <div className="p-4 bg-gradient-to-r from-indigo-50/90 via-blue-50/90 to-indigo-100/90 border-2 border-indigo-400 rounded-2xl space-y-3.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-indigo-200 pb-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black shadow-sm shrink-0">
                          <Zap className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xs sm:text-sm font-black text-indigo-950 flex flex-wrap items-center gap-2">
                            <span>AmPay / MixPay पेमेंट गेटवे</span>
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                draft.payment.mixpay?.enabled
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-400 text-white'
                              }`}
                            >
                              {draft.payment.mixpay?.enabled ? '● चालू (ON)' : '○ बंद (OFF)'}
                            </span>
                          </div>
                          <span className="text-[11px] text-indigo-800 block mt-0.5">
                            ऑटो-व्हेरीफाय UPI पेमेंट (Webhook signature तपासणीसह · Keys सर्व्हरवर सुरक्षित)
                          </span>
                        </div>
                      </div>

                      <label className="flex items-center gap-1.5 cursor-pointer bg-white px-3 py-1.5 rounded-xl border border-indigo-300 shadow-2xs self-start sm:self-auto">
                        <input
                          type="checkbox"
                          checked={draft.payment.mixpay?.enabled ?? false}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              payment: {
                                ...prev.payment,
                                mixpay: { enabled: e.target.checked }
                              }
                            }))
                          }
                          className="w-4 h-4 text-indigo-600 rounded"
                        />
                        <span className="text-xs font-black text-indigo-950">AmPay चालू करा</span>
                      </label>
                    </div>

                    {/* Server Environment Variables Status */}
                    <div className="bg-white p-3 rounded-xl border border-indigo-200 space-y-2 text-[11px] text-slate-700">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-indigo-950 text-xs">
                          सर्व्हर Environment Variables स्थिती:
                        </span>
                        {mixpayStatus.loading ? (
                          <span className="text-[10px] font-bold text-slate-500">तपासत आहे...</span>
                        ) : mixpayStatus.ready ? (
                          <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                            ✓ सर्व्हर तयार आहे
                          </span>
                        ) : (
                          <span className="text-[10px] font-black text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                            सर्व्हर Keys बाकी आहेत
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[10px]">
                        <div className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between ${mixpayStatus.apiConfigured ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                          <span>MIXPAY_API</span>
                          <span className="font-bold">{mixpayStatus.apiConfigured ? '✓' : '—'}</span>
                        </div>
                        <div className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between ${mixpayStatus.keyConfigured ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                          <span>MIXPAY_KEY</span>
                          <span className="font-bold">{mixpayStatus.keyConfigured ? '✓' : '—'}</span>
                        </div>
                        <div className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between ${mixpayStatus.webhookSecretConfigured ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                          <span>MIXPAY_WEBHOOK_SECRET</span>
                          <span className="font-bold">{mixpayStatus.webhookSecretConfigured ? '✓' : '—'}</span>
                        </div>
                      </div>

                      <div className="text-[11px] text-slate-600 leading-relaxed pt-1 border-t border-slate-100 space-y-1">
                        <div>
                          <b>सुरक्षितता:</b> या Keys येथे ब्राउझरमध्ये टाकायच्या नाहीत. त्या तुमच्या होस्टिंग / सर्व्हरच्या <b>Environment Variables</b> (AI Studio Secrets किंवा Vercel Settings) मध्ये जोडा.
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-slate-800">Webhook URL:</span>
                          <code className="bg-slate-100 px-1.5 py-0.5 rounded text-indigo-800 font-mono text-[10px] break-all">
                            {typeof window !== 'undefined' ? `${window.location.origin}/api/payment/webhook` : '/api/payment/webhook'}
                          </code>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Google AdSense Monetization Card */}
                  <div className="p-4 bg-gradient-to-r from-amber-50/90 via-orange-50/90 to-amber-100/90 border-2 border-amber-400 rounded-2xl space-y-3.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200 pb-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center font-black shadow-sm shrink-0">
                          <Globe className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <div className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-2">
                            <span>Google AdSense जाहिरात नियंत्रण (Google AdSense)</span>
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                              draft.adsense?.enabled
                                ? 'bg-amber-600 text-white shadow-2xs'
                                : 'bg-slate-400 text-white'
                            }`}>
                              {draft.adsense?.enabled ? '● सक्रिय' : '○ बंद'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600">
                            कस्टम डोमेन मंजूर झाल्यानंतर AdSense पब्लिशर आयडी टाका व जाहिराती सुरू करा.
                          </p>
                        </div>
                      </div>

                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={draft.adsense?.enabled ?? true}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              adsense: {
                                ...(prev.adsense || { enabled: true, publisherId: '', showTopBanner: true, showSidebarBanner: true, showBottomBanner: true }),
                                enabled: e.target.checked
                              }
                            }))
                          }
                          className="sr-only peer"
                        />
                        <div className="w-12 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
                      </label>
                    </div>

                    {draft.adsense?.enabled && (
                      <div className="space-y-3 pt-1 animate-fade-in text-xs">
                        <div>
                          <label className="block text-xs font-bold text-slate-800 mb-1">
                            Google AdSense Publisher ID (Client ID):
                          </label>
                          <input
                            type="text"
                            value={draft.adsense?.publisherId || ''}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                adsense: {
                                  ...(prev.adsense || { enabled: true, publisherId: '', showTopBanner: true, showSidebarBanner: true, showBottomBanner: true }),
                                  publisherId: e.target.value.trim()
                                }
                              }))
                            }
                            placeholder="उदा. ca-pub-1234567890123456"
                            className="w-full text-xs font-mono font-bold px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-900"
                          />
                          <span className="text-[10px] text-slate-500 mt-0.5 block">
                            (AdSense खात्यात मंजुरी मिळाल्यावर मिळणारा पब्लिशर आयडी येथे पेस्ट करा)
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                          <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-amber-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draft.adsense?.showTopBanner ?? true}
                              onChange={(e) =>
                                setDraft((prev) => ({
                                  ...prev,
                                  adsense: {
                                    ...(prev.adsense || { enabled: true, publisherId: '', showTopBanner: true, showSidebarBanner: true, showBottomBanner: true }),
                                    showTopBanner: e.target.checked
                                  }
                                }))
                              }
                              className="w-4 h-4 text-amber-600 rounded"
                            />
                            <span className="text-[11px] font-bold text-slate-800">वरची जाहिरात (Top)</span>
                          </label>

                          <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-amber-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draft.adsense?.showSidebarBanner ?? true}
                              onChange={(e) =>
                                setDraft((prev) => ({
                                  ...prev,
                                  adsense: {
                                    ...(prev.adsense || { enabled: true, publisherId: '', showTopBanner: true, showSidebarBanner: true, showBottomBanner: true }),
                                    showSidebarBanner: e.target.checked
                                  }
                                }))
                              }
                              className="w-4 h-4 text-amber-600 rounded"
                            />
                            <span className="text-[11px] font-bold text-slate-800">साइडबार जाहिरात</span>
                          </label>

                          <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-amber-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draft.adsense?.showBottomBanner ?? true}
                              onChange={(e) =>
                                setDraft((prev) => ({
                                  ...prev,
                                  adsense: {
                                    ...(prev.adsense || { enabled: true, publisherId: '', showTopBanner: true, showSidebarBanner: true, showBottomBanner: true }),
                                    showBottomBanner: e.target.checked
                                  }
                                }))
                              }
                              className="w-4 h-4 text-amber-600 rounded"
                            />
                            <span className="text-[11px] font-bold text-slate-800">तळाची जाहिरात (Bottom)</span>
                          </label>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Top Ad Slot ID (ऐच्छिक)</label>
                            <input
                              type="text"
                              value={draft.adsense?.topAdSlot || ''}
                              onChange={(e) =>
                                setDraft((prev) => ({
                                  ...prev,
                                  adsense: {
                                    ...(prev.adsense || { enabled: true, publisherId: '', showTopBanner: true, showSidebarBanner: true, showBottomBanner: true }),
                                    topAdSlot: e.target.value.replace(/\D/g, '')
                                  }
                                }))
                              }
                              placeholder="उदा. 8492017365"
                              className="w-full text-[11px] font-mono px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-slate-900"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Sidebar Ad Slot ID (ऐच्छिक)</label>
                            <input
                              type="text"
                              value={draft.adsense?.sidebarAdSlot || ''}
                              onChange={(e) =>
                                setDraft((prev) => ({
                                  ...prev,
                                  adsense: {
                                    ...(prev.adsense || { enabled: true, publisherId: '', showTopBanner: true, showSidebarBanner: true, showBottomBanner: true }),
                                    sidebarAdSlot: e.target.value.replace(/\D/g, '')
                                  }
                                }))
                              }
                              placeholder="उदा. 8492017366"
                              className="w-full text-[11px] font-mono px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-slate-900"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Bottom Ad Slot ID (ऐच्छिक)</label>
                            <input
                              type="text"
                              value={draft.adsense?.bottomAdSlot || ''}
                              onChange={(e) =>
                                setDraft((prev) => ({
                                  ...prev,
                                  adsense: {
                                    ...(prev.adsense || { enabled: true, publisherId: '', showTopBanner: true, showSidebarBanner: true, showBottomBanner: true }),
                                    bottomAdSlot: e.target.value.replace(/\D/g, '')
                                  }
                                }))
                              }
                              placeholder="उदा. 8492017367"
                              className="w-full text-[11px] font-mono px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-slate-900"
                            />
                          </div>
                        </div>

                        <div className="p-2.5 bg-white/80 border border-amber-300 rounded-xl text-[11px] text-amber-950 flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>
                            Slot ID रिकामा ठेवल्यास कोणताही रिकामा बॉक्स दिसणार नाही; फक्त Google Auto Ads आणि प्रिंट-सुरक्षितता आपोआप सुरू राहील.
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* HOSTINGER & DOMAIN DEPLOYMENT CARD */}
                  <div className="p-4 bg-gradient-to-br from-purple-50 via-indigo-50 to-white rounded-2xl border-2 border-purple-300 shadow-sm space-y-3">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-purple-200 pb-2">
                      <div className="flex items-center gap-2">
                        <div className="p-2 bg-purple-600 text-white rounded-xl shadow-xs">
                          <Globe className="w-5 h-5" />
                        </div>
                        <div>
                          <h5 className="font-black text-sm text-purple-950 flex items-center gap-1.5">
                            <span>Hostinger वर वेबसाईट अपलोड करा (mauliservices.in)</span>
                            <span className="text-[10px] bg-purple-200 text-purple-900 px-2 py-0.5 rounded-full font-bold">
                              Ready Bundle
                            </span>
                          </h5>
                          <p className="text-[11px] text-purple-800">
                            Hostinger वर अवघ्या २ मिनिटांत ही वेबसाईट लाईव्ह सुरू करण्यासाठी रेडी ZIP पॅकेज.
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <a
                          href="/mauliservices-source-code.zip"
                          download="mauliservices-source-code.zip"
                          className="px-3 py-2 bg-slate-900 hover:bg-black text-white text-xs font-black rounded-xl shadow-md flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
                        >
                          <Download className="w-4 h-4 text-emerald-400" />
                          <span>GitHub Source Code ZIP (15 MB)</span>
                        </a>

                        <a
                          href="/mauliservices-hostinger-bundle.zip"
                          download="mauliservices-hostinger-bundle.zip"
                          className="px-3 py-2 bg-purple-700 hover:bg-purple-800 text-white text-xs font-black rounded-xl shadow-md flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
                        >
                          <Download className="w-4 h-4 text-amber-300" />
                          <span>Hostinger Bundle ZIP (14 MB)</span>
                        </a>
                      </div>
                    </div>

                    {/* Step-by-Step Instructions */}
                    <div className="bg-white/90 border border-purple-200 rounded-xl p-3 text-xs text-slate-800 space-y-2">
                      <div className="font-bold text-purple-900 text-xs flex items-center gap-1.5">
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                        <span>Hostinger वर वेबसाईट कनेक्ट करण्याच्या ५ सोप्या पायऱ्या:</span>
                      </div>
                      <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-700 leading-relaxed font-medium">
                        <li>
                          <b>Hostinger hPanel</b> मध्ये लॉगिन करा आणि <b>Websites</b> मधून <b>mauliservices.in</b> उघडा.
                        </li>
                        <li>
                          <b>File Manager (फाइल मॅनेजर)</b> वर क्लिक करा आणि <b>public_html</b> फोल्डर उघडा.
                        </li>
                        <li>
                          वरील जांभळ्या बटनाने डाउनलोड केलेली <b>mauliservices-hostinger-bundle.zip</b> फाइल <b>public_html</b> मध्ये Upload करा.
                        </li>
                        <li>
                          त्या ZIP फाइलवर राइट क्लिक करून <b>Extract (अनझिप)</b> करा. सर्व फाइल्स (`index.html`, `assets`, `.htaccess`, `ads.txt`) थेट `public_html` मध्ये दिसतील.
                        </li>
                        <li>
                          Hostinger वर <b>SSL (HTTPS)</b> इन्स्टॉल करा. तुमची संपूर्ण वेबसाईट <b>https://mauliservices.in</b> वर लगेच चालू होईल!
                        </li>
                      </ol>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: CENTERS & ID-PASSWORD MANAGEMENT */}
              {activeTab === 'centers' && (
                <div className="space-y-4">
                  <div className="border-b pb-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                        <Users className="w-5 h-5 text-amber-600" />
                        <span>अधिकृत केंद्रे, आयडी-पासवर्ड व सबस्क्रिप्शन व्यवस्थापन</span>
                      </h4>
                      <p className="text-xs text-slate-500">
                        सर्व नोंदणीकृत केंद्रांचे आयडी-पासवर्ड पहा, व्हॉट्सॲपवर पाठवा आणि नवीन केंद्रे जोडा.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowAddCenterModal(!showAddCenterModal)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      <span>+ नवीन केंद्र स्वतः जोडा</span>
                    </button>
                  </div>

                  {/* Instant Customer ID-PW Share Card when created */}
                  {justCreatedCenter && (
                    <div className="p-4 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-100 border-2 border-emerald-400 rounded-2xl shadow-md space-y-3 animate-fade-in">
                      <div className="flex items-center justify-between border-b border-emerald-200 pb-2">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-5 h-5 text-emerald-600" />
                          <span className="font-black text-xs sm:text-sm text-emerald-950">
                            🎉 नवीन ग्राहक आयडी व पासवर्ड यशस्वीरित्या तयार झाला!
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setJustCreatedCenter(null)}
                          className="text-xs font-bold text-slate-500 hover:text-slate-800"
                        >
                          ✕ बंद करा
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <div className="bg-white p-2.5 rounded-xl border border-emerald-200">
                          <span className="text-[10px] text-slate-500 font-bold block">केंद्राचे नाव व चालक:</span>
                          <span className="font-extrabold text-slate-900">{justCreatedCenter.centerName} ({justCreatedCenter.ownerName})</span>
                        </div>
                        <div className="bg-white p-2.5 rounded-xl border border-emerald-200">
                          <span className="text-[10px] text-slate-500 font-bold block">मोबाईल व वैधता:</span>
                          <span className="font-bold text-slate-800">{justCreatedCenter.mobile} · {new Date(justCreatedCenter.expiresAt).toLocaleDateString('mr-IN')}</span>
                        </div>
                        <div className="bg-white p-2.5 rounded-xl border-2 border-amber-300 flex items-center justify-between">
                          <div>
                            <span className="text-[10px] text-amber-800 font-bold block">ग्राहक आयडी (ID):</span>
                            <span className="font-mono font-black text-sm text-slate-950">{justCreatedCenter.id}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyText(justCreatedCenter.id, 'new_id')}
                            className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-lg font-bold text-[11px]"
                          >
                            {copiedKey === 'new_id' ? '✓ कॉपी झाले' : 'कॉपी'}
                          </button>
                        </div>
                        <div className="bg-white p-2.5 rounded-xl border-2 border-emerald-300 flex items-center justify-between">
                          <div>
                            <span className="text-[10px] text-emerald-800 font-bold block">पासवर्ड (Password):</span>
                            <span className="font-mono font-black text-sm text-emerald-900">{justCreatedCenter.password}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyText(justCreatedCenter.password, 'new_pass')}
                            className="px-2.5 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 rounded-lg font-bold text-[11px]"
                          >
                            {copiedKey === 'new_pass' ? '✓ कॉपी झाले' : 'कॉपी'}
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleSendWhatsAppCreds(justCreatedCenter)}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-md transition-all cursor-pointer"
                        >
                          <Smartphone className="w-4 h-4" />
                          <span>थेट चालकाच्या WhatsApp वर ID-Password पाठवा</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const expiryStr = new Date(justCreatedCenter.expiresAt).toLocaleDateString('mr-IN');
                            const msg = `*mauliservices.in - अधिकृत पोर्टल प्रवेश*\nकेंद्राचे नाव: ${justCreatedCenter.centerName}\nचालक: ${justCreatedCenter.ownerName}\nआयडी (ID): ${justCreatedCenter.id}\nपासवर्ड (Password): ${justCreatedCenter.password}\nवैधता: ${expiryStr}`;
                            handleCopyText(msg, 'full_msg');
                          }}
                          className="px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-all cursor-pointer"
                        >
                          {copiedKey === 'full_msg' ? '✓ सर्व कॉपी झाले' : 'मजकूर कॉपी करा'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Summary Badges (Clickable Filters) */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
                    <button
                      type="button"
                      onClick={() => setCenterFilter('all')}
                      className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                        centerFilter === 'all'
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-slate-100 text-slate-900 border-slate-200 hover:bg-slate-200/70'
                      }`}
                    >
                      <div className={`text-[11px] font-bold ${centerFilter === 'all' ? 'text-slate-300' : 'text-slate-500'}`}>
                        एकूण केंद्रे
                      </div>
                      <div className="text-lg font-black font-mono">{subscribedCenters.length}</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCenterFilter('expiring')}
                      className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                        centerFilter === 'expiring'
                          ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-xs'
                          : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                      }`}
                    >
                      <div className={`text-[11px] font-bold ${centerFilter === 'expiring' ? 'text-amber-950' : 'text-amber-800'}`}>
                        लवकरच संपणारे (७ दिवस)
                      </div>
                      <div className="text-lg font-black font-mono">{expiringSoonCenters.length}</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCenterFilter('expired')}
                      className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                        centerFilter === 'expired'
                          ? 'bg-rose-600 text-white border-rose-700 shadow-xs'
                          : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                      }`}
                    >
                      <div className={`text-[11px] font-bold ${centerFilter === 'expired' ? 'text-rose-100' : 'text-rose-700'}`}>
                        मुदत संपलेले
                      </div>
                      <div className="text-lg font-black font-mono">{expiredCenters.length}</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCenterFilter('active')}
                      className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                        centerFilter === 'active'
                          ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                      }`}
                    >
                      <div className={`text-[11px] font-bold ${centerFilter === 'active' ? 'text-emerald-100' : 'text-emerald-700'}`}>
                        सक्रिय प्लॅन
                      </div>
                      <div className="text-lg font-black font-mono">{activeValidCenters.length}</div>
                    </button>
                  </div>

                  {/* Add Center Manually Form */}
                  {showAddCenterModal && (
                    <form onSubmit={handleCreateCenterManually} className="p-4 bg-amber-50 border-2 border-amber-300 rounded-2xl space-y-3 animate-fade-in">
                      <div className="flex items-center justify-between border-b border-amber-200 pb-2">
                        <span className="font-extrabold text-xs text-amber-950 flex items-center gap-1.5">
                          <Plus className="w-4 h-4 text-amber-600" />
                          <span>नवीन केंद्र चालकासाठी आयडी-पासवर्ड तयार करा</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowAddCenterModal(false)}
                          className="text-amber-800 hover:text-amber-950 text-xs font-bold"
                        >
                          रद्द करा
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">केंद्राचे नाव: *</label>
                          <input
                            type="text"
                            value={newCenterName}
                            onChange={(e) => setNewCenterName(e.target.value)}
                            placeholder="उदा. साई डिजिटल सेवा केंद्र"
                            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-medium"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">चालकाचे नाव: *</label>
                          <input
                            type="text"
                            value={newOwnerName}
                            onChange={(e) => setNewOwnerName(e.target.value)}
                            placeholder="उदा. सागर सुरेश भामरे"
                            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-medium"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">मोबाईल नंबर: *</label>
                          <input
                            type="tel"
                            maxLength={10}
                            value={newMobile}
                            onChange={(e) => setNewMobile(e.target.value.replace(/\D/g, ''))}
                            placeholder="१० अंकी नंबर"
                            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-mono font-medium"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">सबस्क्रिप्शन प्लॅन:</label>
                          <select
                            value={newPlan}
                            onChange={(e) => setNewPlan(e.target.value as any)}
                            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-bold"
                          >
                            <option value="monthly">मासिक (३० दिवस) - ₹{draft.payment.monthlyPlanPrice}</option>
                            <option value="quarterly">त्रैमासिक (९० दिवस) - ₹{draft.payment.quarterlyPlanPrice || 499}</option>
                            <option value="yearly">वार्षिक (१ वर्ष) - ₹{draft.payment.yearlyPlanPrice}</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-2 border-t border-amber-200">
                        <button
                          type="button"
                          onClick={() => setShowAddCenterModal(false)}
                          className="px-3 py-1.5 bg-slate-200 text-slate-700 text-xs font-bold rounded-lg"
                        >
                          रद्द करा
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black rounded-lg shadow-sm"
                        >
                          तयार करा व आयडी-पासवर्ड द्या
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Centers List */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h5 className="font-extrabold text-xs text-slate-700 uppercase tracking-wider">
                        नोंदणीकृत केंद्रांची यादी ({filteredCenters.length})
                      </h5>
                      {subscribedCenters.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          {(
                            [
                              { id: 'all', label: `सर्व (${subscribedCenters.length})` },
                              { id: 'expiring', label: `लवकरच संपणारे (${expiringSoonCenters.length})` },
                              { id: 'expired', label: `मुदत संपलेले (${expiredCenters.length})` },
                              { id: 'active', label: `सक्रिय (${activeValidCenters.length})` }
                            ] as const
                          ).map((chip) => (
                            <button
                              key={chip.id}
                              type="button"
                              onClick={() => setCenterFilter(chip.id)}
                              className={`px-2.5 py-1 rounded-full font-bold border transition-colors cursor-pointer ${
                                centerFilter === chip.id
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                              }`}
                            >
                              {chip.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {subscribedCenters.length === 0 ? (
                      <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-500 text-xs">
                        अद्याप कोणतेही केंद्र नोंदणीकृत नाही. वरून "+ नवीन केंद्र स्वतः जोडा" बटण वापरून नवीन आयडी-पासवर्ड तयार करा.
                      </div>
                    ) : filteredCenters.length === 0 ? (
                      <div className="p-6 text-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-500 text-xs">
                        या फिल्टरमध्ये सध्या कोणतेही केंद्र नाही.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {filteredCenters.map((center) => {
                          const daysLeft = getDaysUntilExpiry(center);
                          const isExpired = daysLeft !== null && daysLeft < 0;
                          const isExpiringSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 7;
                          const isRevealed = revealedPasswords[center.id];
                          const renewalWaUrl = buildRenewalWaUrl(center);

                          return (
                            <div
                              key={center.id}
                              className={`p-3.5 rounded-2xl border transition-all ${
                                center.status === 'suspended'
                                  ? 'bg-rose-50/60 border-rose-200'
                                  : isExpired
                                  ? 'bg-amber-50/60 border-amber-200'
                                  : 'bg-white border-slate-200 shadow-2xs hover:shadow-xs'
                              }`}
                            >
                              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
                                <div className="flex items-center gap-2">
                                  <Building2 className="w-4 h-4 text-amber-600 shrink-0" />
                                  <span className="font-extrabold text-sm text-slate-900">{center.centerName}</span>
                                  <span className="text-xs text-slate-500">({center.ownerName})</span>
                                </div>

                                <div className="flex items-center gap-1.5 self-end sm:self-auto">
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                    center.status === 'suspended'
                                      ? 'bg-rose-100 text-rose-700 border border-rose-300'
                                      : isExpired
                                      ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                      : 'bg-emerald-100 text-emerald-700 border border-emerald-300'
                                  }`}>
                                    {center.status === 'suspended' ? 'स्थगित (Suspended)' : isExpired ? 'मुदत संपली (Expired)' : 'सक्रिय (Active)'}
                                  </span>

                                  <span className="text-[10px] bg-slate-100 text-slate-700 font-bold px-2 py-0.5 rounded-full uppercase">
                                    {center.plan}
                                  </span>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-2 text-xs">
                                {/* ID Box */}
                                <div className="flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-200">
                                  <span className="text-slate-500 text-[11px]">केंद्र आयडी:</span>
                                  <div className="flex items-center gap-1">
                                    <span className="font-mono font-black text-amber-700">{center.id}</span>
                                    <button
                                      type="button"
                                      onClick={() => handleCopyText(center.id, `id_${center.id}`)}
                                      className="text-slate-400 hover:text-slate-700 p-0.5"
                                      title="आयडी कॉपी करा"
                                    >
                                      {copiedKey === `id_${center.id}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                    </button>
                                  </div>
                                </div>

                                {/* Password Box */}
                                <div className="flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-200">
                                  <span className="text-slate-500 text-[11px]">पासवर्ड:</span>
                                  <div className="flex items-center gap-1">
                                    <span className="font-mono font-black text-slate-800">
                                      {isRevealed ? center.password : '••••••••'}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setRevealedPasswords((prev) => ({
                                          ...prev,
                                          [center.id]: !prev[center.id]
                                        }))
                                      }
                                      className="text-slate-400 hover:text-slate-700 p-0.5"
                                      title="पासवर्ड पहा / लपवा"
                                    >
                                      {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleCopyText(center.password, `pass_${center.id}`)}
                                      className="text-slate-400 hover:text-slate-700 p-0.5"
                                      title="पासवर्ड कॉपी करा"
                                    >
                                      {copiedKey === `pass_${center.id}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                    </button>
                                  </div>
                                </div>

                                {/* Validity & Mobile */}
                                <div className="flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-200">
                                  <span className="text-slate-500 text-[11px]">मोबाईल:</span>
                                  <span className="font-mono font-bold text-slate-800">{center.mobile}</span>
                                </div>
                              </div>

                              {/* Action Buttons for Center */}
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                                  <span>
                                    वैधता:{' '}
                                    <b className="text-slate-700">
                                      {center.plan === 'lifetime'
                                        ? 'कायमस्वरूपी'
                                        : new Date(center.expiresAt).toLocaleDateString('mr-IN')}
                                    </b>
                                  </span>
                                  {center.plan === 'lifetime' ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                      <Crown className="w-3 h-3" />
                                      लाइफटाईम
                                    </span>
                                  ) : isExpired && daysLeft !== null ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-rose-100 text-rose-700 border border-rose-300">
                                      <Clock className="w-3 h-3" />
                                      {Math.abs(daysLeft)} दिवसांपूर्वी संपले
                                    </span>
                                  ) : isExpiringSoon && daysLeft !== null ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-900 border border-amber-300">
                                      <Clock className="w-3 h-3" />
                                      {daysLeft === 0 ? 'आज संपणार!' : `${daysLeft} दिवस बाकी`}
                                    </span>
                                  ) : daysLeft !== null ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      {daysLeft} दिवस बाकी
                                    </span>
                                  ) : null}
                                </div>

                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {/* WhatsApp Renewal Reminder Link */}
                                  {renewalWaUrl && (
                                    <a
                                      href={renewalWaUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-[11px] shadow-2xs transition-colors ${
                                        isExpired
                                          ? 'bg-rose-600 hover:bg-rose-700 text-white'
                                          : isExpiringSoon
                                          ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                                          : 'bg-teal-600 hover:bg-teal-700 text-white'
                                      }`}
                                      title="नूतनीकरणासाठी व्हॉट्सॲपवर स्मरणपत्र पाठवा"
                                    >
                                      <Send className="w-3 h-3" />
                                      <span>WhatsApp रिमाइंडर</span>
                                    </a>
                                  )}

                                  {/* WhatsApp Credentials Button */}
                                  <button
                                    type="button"
                                    onClick={() => handleSendWhatsAppCreds(center)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] shadow-2xs transition-colors cursor-pointer"
                                    title="चालकाला व्हॉट्सॲपवर आयडी व पासवर्ड पाठवा"
                                  >
                                    <Smartphone className="w-3 h-3" />
                                    <span>WhatsApp मेसेज</span>
                                  </button>

                                  {/* Open Day / Month / Year Duration Adjuster */}
                                  <button
                                    type="button"
                                    onClick={() => toggleDurationAdjuster(`center:${center.id}`, center.expiresAt)}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-[11px] border cursor-pointer transition-colors ${
                                      editingPlanKey === `center:${center.id}`
                                        ? 'bg-indigo-600 text-white border-indigo-600'
                                        : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200'
                                    }`}
                                    title="दिवस, महिने किंवा वर्षे कमी/जास्त करा"
                                  >
                                    <Calendar className="w-3 h-3" />
                                    <span>मुदत बदला</span>
                                  </button>

                                  {/* Quick Extend Validity */}
                                  <button
                                    type="button"
                                    onClick={() => handleExtendCenter(center.id, 'month')}
                                    className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-[11px] border border-slate-300 cursor-pointer"
                                    title="१ महिना मुदत वाढवा"
                                  >
                                    +१ महिना
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleExtendCenter(center.id, 'year')}
                                    className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-[11px] border border-slate-300 cursor-pointer"
                                    title="१ वर्ष मुदत वाढवा"
                                  >
                                    +१ वर्ष
                                  </button>

                                  {/* Suspend / Active Toggle */}
                                  <button
                                    type="button"
                                    onClick={() => handleToggleCenterStatus(center.id)}
                                    className={`px-2 py-1 rounded-lg font-bold text-[11px] border ${
                                      center.status === 'active'
                                        ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border-amber-300'
                                        : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border-emerald-300'
                                    }`}
                                  >
                                    {center.status === 'active' ? 'स्थगित करा' : 'सक्रिय करा'}
                                  </button>

                                  {/* Delete */}
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteCenter(center.id)}
                                    className="p-1 text-slate-400 hover:text-red-600 rounded-lg"
                                    title="केंद्र हटवा"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {editingPlanKey === `center:${center.id}` &&
                                renderDurationAdjusterPanel({
                                  panelKey: `center:${center.id}`,
                                  currentPlan: center.plan,
                                  currentExpiresAt: center.expiresAt,
                                  planOptions: [
                                    { value: 'monthly', label: 'मासिक' },
                                    { value: 'quarterly', label: 'त्रैमासिक' },
                                    { value: 'yearly', label: 'वार्षिक' },
                                    { value: 'lifetime', label: 'लाइफटाईम' }
                                  ],
                                  onAdjust: (delta, unit) => handleAdjustCenterDuration(center, delta, unit),
                                  onSetDate: (dateStr) => handleSetCenterExactDate(center, dateStr),
                                  onChangePlan: (p) => handleChangeCenterPlan(center, p as SubscribedCenter['plan'])
                                })}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Online Self-Registered Customers (Firebase Auth + MixPay Auto-Activation) */}
                  <div className="pt-4 border-t border-slate-200 space-y-3">
                    {renderPlanPriceEditorCard()}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h5 className="font-extrabold text-xs text-indigo-900 uppercase tracking-wider flex items-center gap-1.5">
                          <Crown className="w-4 h-4 text-amber-500" />
                          <span>ऑनलाइन ग्राहक खाती / MixPay सबस्क्राइबर ({customerAccounts.length})</span>
                        </h5>
                        <p className="text-[11px] text-slate-500">
                          Google खात्याने लॉगिन करून केंद्राचे/संचालकाचे नाव व पेमेंट पूर्ण केलेली सर्व खाती येथे आपोआप सेव्ह होतात.
                        </p>
                      </div>
                      {isCloudAdminVerified && (
                        <button
                          type="button"
                          onClick={() => void loadCustomerAccounts()}
                          disabled={customersLoading}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-[11px] font-bold cursor-pointer disabled:opacity-60"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${customersLoading ? 'animate-spin' : ''}`} />
                          <span>रिफ्रेश</span>
                        </button>
                      )}
                    </div>

                    {!isCloudAdminVerified ? (
                      <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs">
                        ऑनलाइन ग्राहक खाती पाहण्यासाठी कृपया वरून अधिकृत Google खात्याने लॉगिन करा.
                      </div>
                    ) : (
                      <>
                        {customersError && (
                          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                            {customersError}
                          </div>
                        )}
                        {customersLoading && customerAccounts.length === 0 ? (
                          <div className="p-6 text-center bg-slate-50 rounded-xl border border-slate-200 text-slate-500 text-xs">
                            ग्राहक खाती लोड होत आहेत...
                          </div>
                        ) : customerAccounts.length === 0 ? (
                          <div className="p-6 text-center bg-slate-50 rounded-xl border border-slate-200 text-slate-500 text-xs">
                            अद्याप कोणत्याही ग्राहकाने ऑनलाइन नोंदणी केलेली नाही.
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {customerAccounts.map((acct) => {
                              const activeNow = isActiveSubscriptionRecord(acct);
                              const busy = busyCustomerUid === acct.uid;
                              const waUrl = buildCustomerWaReminderUrl(acct);
                              return (
                                <div
                                  key={acct.uid}
                                  className={`p-3.5 rounded-2xl border space-y-2 ${
                                    acct.status === 'suspended'
                                      ? 'bg-rose-50/60 border-rose-200'
                                      : activeNow
                                      ? 'bg-emerald-50/40 border-emerald-200'
                                      : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="space-y-0.5 text-xs">
                                      <div className="font-extrabold text-slate-900">
                                        {acct.centerName ? `केंद्र: ${acct.centerName}` : acct.ownerName || acct.email}
                                      </div>
                                      <div className="text-slate-600 text-[11px] flex flex-wrap gap-x-3 gap-y-0.5">
                                        {acct.ownerName && (
                                          <span>
                                            संचालक: <b className="text-slate-800">{acct.ownerName}</b>
                                          </span>
                                        )}
                                        {acct.email && <span>{acct.email}</span>}
                                        {acct.mobile && <span className="font-mono">{acct.mobile}</span>}
                                        {acct.village && <span>{acct.village}</span>}
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <span
                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                          acct.status === 'suspended'
                                            ? 'bg-rose-100 text-rose-700 border-rose-300'
                                            : activeNow
                                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                            : 'bg-slate-100 text-slate-600 border-slate-300'
                                        }`}
                                      >
                                        {acct.status === 'suspended'
                                          ? 'स्थगित'
                                          : activeNow
                                          ? 'सक्रिय'
                                          : acct.plan === 'free'
                                          ? 'मोफत'
                                          : 'मुदत संपली'}
                                      </span>
                                      <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold px-2 py-0.5 rounded-full uppercase">
                                        {acct.plan}
                                      </span>
                                    </div>
                                  </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
                                      <div className="text-slate-500 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                        <span>
                                          वैधता:{' '}
                                          <b className="text-slate-800">
                                            {formatExpiryMr(acct.expiresAt, acct.plan)}
                                          </b>
                                        </span>
                                        {(() => {
                                          const dLeft = getDaysUntilExpiryIso(acct.expiresAt, acct.plan);
                                          if (acct.plan === 'lifetime') {
                                            return (
                                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                                <Crown className="w-3 h-3" />
                                                लाइफटाईम
                                              </span>
                                            );
                                          }
                                          if (dLeft === null) return null;
                                          if (dLeft < 0) {
                                            return (
                                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-rose-100 text-rose-700 border border-rose-300">
                                                <Clock className="w-3 h-3" />
                                                {Math.abs(dLeft)} दिवसांपूर्वी संपले
                                              </span>
                                            );
                                          }
                                          if (dLeft <= 7) {
                                            return (
                                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-900 border border-amber-300">
                                                <Clock className="w-3 h-3" />
                                                {dLeft === 0 ? 'आज संपणार!' : `${dLeft} दिवस बाकी`}
                                              </span>
                                            );
                                          }
                                          return (
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                              {dLeft} दिवस बाकी
                                            </span>
                                          );
                                        })()}
                                        {acct.amountPaid > 0 && (
                                          <span className="font-mono">भरले: ₹{acct.amountPaid}</span>
                                        )}
                                        {acct.paymentReference && (
                                          <span className="font-mono text-slate-400">{acct.paymentReference}</span>
                                        )}
                                      </div>

                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        {waUrl && (
                                          <a
                                            href={waUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-bold"
                                          >
                                            <Send className="w-3 h-3" />
                                            <span>WhatsApp</span>
                                          </a>
                                        )}
                                        <button
                                          type="button"
                                          disabled={busy}
                                          onClick={() => toggleDurationAdjuster(`customer:${acct.uid}`, acct.expiresAt)}
                                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border cursor-pointer disabled:opacity-60 transition-colors ${
                                            editingPlanKey === `customer:${acct.uid}`
                                              ? 'bg-indigo-600 text-white border-indigo-600'
                                              : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200'
                                          }`}
                                          title="दिवस, महिने किंवा वर्षे कमी/जास्त करा"
                                        >
                                          <Calendar className="w-3 h-3" />
                                          <span>मुदत बदला</span>
                                        </button>
                                        <button
                                          type="button"
                                          disabled={busy}
                                          onClick={() => void handleExtendCustomer(acct, 'monthly')}
                                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg font-bold cursor-pointer disabled:opacity-60"
                                        >
                                          +१ महिना
                                        </button>
                                        <button
                                          type="button"
                                          disabled={busy}
                                          onClick={() => void handleExtendCustomer(acct, 'yearly')}
                                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg font-bold cursor-pointer disabled:opacity-60"
                                        >
                                          +१ वर्ष
                                        </button>
                                        <button
                                          type="button"
                                          disabled={busy}
                                          onClick={() => void handleToggleCustomerStatus(acct)}
                                          className={`px-2 py-1 rounded-lg font-bold border cursor-pointer disabled:opacity-60 ${
                                            acct.status === 'suspended'
                                              ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                              : 'bg-amber-100 text-amber-900 border-amber-300'
                                          }`}
                                        >
                                          {acct.status === 'suspended' ? 'सक्रिय करा' : 'स्थगित करा'}
                                        </button>
                                        {confirmDeleteCustomerUid === acct.uid ? (
                                          <span className="inline-flex items-center gap-1">
                                            <button
                                              type="button"
                                              disabled={busy}
                                              onClick={() => void handleDeleteCustomer(acct.uid)}
                                              className="px-2 py-1 bg-rose-600 text-white rounded-lg font-bold cursor-pointer"
                                            >
                                              होय
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => setConfirmDeleteCustomerUid(null)}
                                              className="px-2 py-1 bg-slate-200 text-slate-800 rounded-lg font-bold cursor-pointer"
                                            >
                                              नाही
                                            </button>
                                          </span>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => setConfirmDeleteCustomerUid(acct.uid)}
                                            className="p-1 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                                            title="खाते हटवा"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        )}
                                      </div>
                                    </div>

                                    {editingPlanKey === `customer:${acct.uid}` &&
                                      renderDurationAdjusterPanel({
                                        panelKey: `customer:${acct.uid}`,
                                        currentPlan: acct.plan,
                                        currentExpiresAt: acct.expiresAt,
                                        busy,
                                        planOptions: [
                                          { value: 'free', label: 'मोफत (Free)' },
                                          { value: 'monthly', label: 'मासिक' },
                                          { value: 'quarterly', label: 'त्रैमासिक' },
                                          { value: 'yearly', label: 'वार्षिक' },
                                          { value: 'lifetime', label: 'लाइफटाईम' }
                                        ],
                                        onAdjust: (delta, unit) => void handleAdjustCustomerDuration(acct, delta, unit),
                                        onSetDate: (dateStr) => void handleSetCustomerExactDate(acct, dateStr),
                                        onChangePlan: (p) => void handleChangeCustomerPlan(acct, p as CustomerAccountRecord['plan'])
                                      })}
                                  </div>
                                );
                            })}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: BRANDING & CENTER INFO */}
              {activeTab === 'branding' && (
                <div className="space-y-4">
                  <div className="border-b pb-2">
                    <h4 className="font-extrabold text-base text-slate-900">
                      ब्रँडिंग व केंद्र माहिती (Header & Center Info)
                    </h4>
                    <p className="text-xs text-slate-500">
                      वेबसाईटचे मुख्य शीर्षक, टॅगलाईन आणि संपर्क क्रमांक बदला.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        वेबसाईट मुख्य नाव (Portal Title)
                      </label>
                      <input
                        type="text"
                        value={draft.branding.portalTitle}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            branding: { ...prev.branding, portalTitle: e.target.value }
                          }))
                        }
                        className="w-full text-xs font-bold px-3 py-2 border border-slate-300 rounded-xl"
                        placeholder="उदा. MAULISERVICES.IN"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        हेडर बॅज मजकूर (Header Badge)
                      </label>
                      <input
                        type="text"
                        value={draft.branding.headerBadgeText}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            branding: { ...prev.branding, headerBadgeText: e.target.value }
                          }))
                        }
                        className="w-full text-xs font-bold px-3 py-2 border border-slate-300 rounded-xl font-mono text-amber-700"
                        placeholder="उदा. पोर्टल २०२४"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        टॅगलाईन (Header Subtitle)
                      </label>
                      <input
                        type="text"
                        value={draft.branding.portalTagline}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            branding: { ...prev.branding, portalTagline: e.target.value }
                          }))
                        }
                        className="w-full text-xs font-semibold px-3 py-2 border border-slate-300 rounded-xl"
                        placeholder="उदा. डिजिटल शासकीय फॉर्म्स व वंशावळ जनरेटर"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        हेडर लोगो मजकूर (Logo Badge Text)
                      </label>
                      <input
                        type="text"
                        value={draft.branding.headerLogoText || 'महा'}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            branding: { ...prev.branding, headerLogoText: e.target.value }
                          }))
                        }
                        className="w-full text-xs font-bold px-3 py-2 border border-slate-300 rounded-xl font-mono"
                        placeholder="उदा. महा किंवा M"
                      />
                    </div>
                  </div>

                  {/* Header Buttons On/Off Toggles Section */}
                  <div className="p-4 bg-amber-50/70 border-2 border-amber-300 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between border-b border-amber-200 pb-2">
                      <div className="text-xs font-black text-amber-950 flex items-center gap-1.5">
                        <Sliders className="w-4 h-4 text-amber-600" />
                        <span>हेडरमधील पर्याय व बटने ऑन/ऑफ (Header Buttons Control)</span>
                      </div>
                      <span className="text-[10px] bg-amber-200 text-amber-900 font-bold px-2 py-0.5 rounded-full">
                        थेट नियंत्रण
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      {/* Form Selector Dropdown */}
                      <label className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-slate-200 cursor-pointer">
                        <span className="font-bold text-slate-800">अर्ज निवड मेनू (Form Selector):</span>
                        <input
                          type="checkbox"
                          checked={draft.headerButtons?.showFormSelector ?? true}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              headerButtons: { ...(prev.headerButtons || { showDemoButton: true, showResetButton: true, showProfilesButton: true, showWalletButton: false, showAuthButton: false, showPageNavigation: true, showFormSelector: true }), showFormSelector: e.target.checked }
                            }))
                          }
                          className="w-4 h-4 text-amber-600 rounded"
                        />
                      </label>

                      {/* Page Navigation */}
                      <label className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-slate-200 cursor-pointer">
                        <span className="font-bold text-slate-800">पृष्ठ नेव्हिगेशन (१..६ पाने):</span>
                        <input
                          type="checkbox"
                          checked={draft.headerButtons?.showPageNavigation ?? true}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              headerButtons: { ...(prev.headerButtons || { showDemoButton: true, showResetButton: true, showProfilesButton: true, showWalletButton: false, showAuthButton: false, showPageNavigation: true, showFormSelector: true }), showPageNavigation: e.target.checked }
                            }))
                          }
                          className="w-4 h-4 text-amber-600 rounded"
                        />
                      </label>

                      {/* Demo Button */}
                      <label className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-slate-200 cursor-pointer">
                        <span className="font-bold text-slate-800">नमुना माहिती (Demo Data) बटण:</span>
                        <input
                          type="checkbox"
                          checked={draft.headerButtons?.showDemoButton ?? true}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              headerButtons: { ...(prev.headerButtons || { showDemoButton: true, showResetButton: true, showProfilesButton: true, showWalletButton: false, showAuthButton: false, showPageNavigation: true, showFormSelector: true }), showDemoButton: e.target.checked }
                            }))
                          }
                          className="w-4 h-4 text-amber-600 rounded"
                        />
                      </label>

                      {/* Reset Button */}
                      <label className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-slate-200 cursor-pointer">
                        <span className="font-bold text-slate-800">फॉर्म रिकामा करा (Reset) बटण:</span>
                        <input
                          type="checkbox"
                          checked={draft.headerButtons?.showResetButton ?? true}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              headerButtons: { ...(prev.headerButtons || { showDemoButton: true, showResetButton: true, showProfilesButton: true, showWalletButton: false, showAuthButton: false, showPageNavigation: true, showFormSelector: true }), showResetButton: e.target.checked }
                            }))
                          }
                          className="w-4 h-4 text-amber-600 rounded"
                        />
                      </label>

                      {/* Profiles Button */}
                      <label className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-slate-200 cursor-pointer">
                        <span className="font-bold text-slate-800">जतन केलेली गावे (Profiles) बटण:</span>
                        <input
                          type="checkbox"
                          checked={draft.headerButtons?.showProfilesButton ?? true}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              headerButtons: { ...(prev.headerButtons || { showDemoButton: true, showResetButton: true, showProfilesButton: true, showWalletButton: false, showAuthButton: false, showPageNavigation: true, showFormSelector: true }), showProfilesButton: e.target.checked }
                            }))
                          }
                          className="w-4 h-4 text-amber-600 rounded"
                        />
                      </label>

                      {/* Wallet Button */}
                      <label className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-slate-200 cursor-pointer">
                        <span className="font-bold text-slate-800">व्हॅलेट (Wallet) बटण:</span>
                        <input
                          type="checkbox"
                          checked={draft.headerButtons?.showWalletButton ?? false}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              headerButtons: { ...(prev.headerButtons || { showDemoButton: true, showResetButton: true, showProfilesButton: true, showWalletButton: false, showAuthButton: false, showPageNavigation: true, showFormSelector: true }), showWalletButton: e.target.checked }
                            }))
                          }
                          className="w-4 h-4 text-amber-600 rounded"
                        />
                      </label>

                      {/* Auth/Login Button */}
                      <label className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-slate-200 cursor-pointer">
                        <span className="font-bold text-slate-800">लॉगिन प्रोफाईल बटण:</span>
                        <input
                          type="checkbox"
                          checked={draft.headerButtons?.showAuthButton ?? false}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              headerButtons: { ...(prev.headerButtons || { showDemoButton: true, showResetButton: true, showProfilesButton: true, showWalletButton: false, showAuthButton: false, showPageNavigation: true, showFormSelector: true }), showAuthButton: e.target.checked }
                            }))
                          }
                          className="w-4 h-4 text-amber-600 rounded"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        केंद्राचे नाव (Center Name)
                      </label>
                      <input
                        type="text"
                        value={draft.branding.centerName}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            branding: { ...prev.branding, centerName: e.target.value }
                          }))
                        }
                        className="w-full text-xs font-bold px-3 py-2 border border-slate-300 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        केंद्राचा पत्ता (Center Address)
                      </label>
                      <input
                        type="text"
                        value={draft.branding.centerAddress}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            branding: { ...prev.branding, centerAddress: e.target.value }
                          }))
                        }
                        className="w-full text-xs font-medium px-3 py-2 border border-slate-300 rounded-xl"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        संपर्क फोन नंबर
                      </label>
                      <input
                        type="text"
                        value={draft.branding.centerContact}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            branding: { ...prev.branding, centerContact: e.target.value }
                          }))
                        }
                        className="w-full text-xs font-mono px-3 py-2 border border-slate-300 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        सपोर्ट WhatsApp नंबर
                      </label>
                      <input
                        type="text"
                        value={draft.branding.supportWhatsapp}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            branding: { ...prev.branding, supportWhatsapp: e.target.value }
                          }))
                        }
                        className="w-full text-xs font-mono px-3 py-2 border border-slate-300 rounded-xl"
                      />
                    </div>
                  </div>

                  {/* Center Logo Upload */}
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-4">
                    <div className="w-16 h-16 bg-white border border-slate-300 rounded-xl flex items-center justify-center overflow-hidden shrink-0">
                      {draft.branding.centerLogoUrl ? (
                        <img
                          src={draft.branding.centerLogoUrl}
                          alt="Center Logo"
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <span className="text-[10px] text-slate-400 font-bold">लोगो नाही</span>
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">वेबसाईट मुख्य लोगो (Header Logo)</div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        येथे अपलोड केलेला लोगो डाव्या कोपऱ्यात MAULISERVICES.IN जवळ सर्व ब्राउझरवरील वापरकर्त्यांना दिसेल. सेव्ह केल्यावर बदल लागू होतील.
                      </p>
                      <div className="flex gap-2 items-center mt-1.5">
                        <label className="inline-flex items-center gap-1 px-3 py-1 bg-slate-800 text-white rounded text-xs font-bold cursor-pointer hover:bg-slate-700">
                          <Upload className="w-3 h-3" />
                          <span>लोगो अपलोड</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleLogoUpload}
                            className="hidden"
                          />
                        </label>
                        {draft.branding.centerLogoUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((prev) => ({
                                ...prev,
                                branding: { ...prev.branding, centerLogoUrl: '' }
                              }))
                            }
                            className="text-xs text-red-600 hover:underline cursor-pointer"
                          >
                            काढून टाका
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: FORMS & TABS LABEL CUSTOMIZATION */}
              {activeTab === 'tabs' && (
                <div className="space-y-4">
                  <div className="border-b pb-2">
                    <h4 className="font-extrabold text-base text-slate-900">
                      फॉर्म्स व टॅब मेनूची नावे (Tabs & Categories)
                    </h4>
                    <p className="text-xs text-slate-500">
                      कोणताही फॉर्म चालू/बंद करा किंवा मेनूमधील टॅबचे नाव स्वतःच्या इच्छेनुसार बदला.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                      ४ मुख्य फॉर्म्सचे नाव व स्थिती
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={draft.tabs.stFormEnabled}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            tabs: { ...prev.tabs, stFormEnabled: e.target.checked }
                          }))
                        }
                        className="w-4 h-4 text-amber-600 rounded"
                      />
                      <input
                        type="text"
                        value={draft.tabs.stFormLabel}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            tabs: { ...prev.tabs, stFormLabel: e.target.value }
                          }))
                        }
                        className="flex-1 text-xs font-bold px-3 py-1.5 border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={draft.tabs.obcFormEnabled}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            tabs: { ...prev.tabs, obcFormEnabled: e.target.checked }
                          }))
                        }
                        className="w-4 h-4 text-amber-600 rounded"
                      />
                      <input
                        type="text"
                        value={draft.tabs.obcFormLabel}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            tabs: { ...prev.tabs, obcFormLabel: e.target.value }
                          }))
                        }
                        className="flex-1 text-xs font-bold px-3 py-1.5 border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={draft.tabs.incomeFormEnabled}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            tabs: { ...prev.tabs, incomeFormEnabled: e.target.checked }
                          }))
                        }
                        className="w-4 h-4 text-amber-600 rounded"
                      />
                      <input
                        type="text"
                        value={draft.tabs.incomeFormLabel}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            tabs: { ...prev.tabs, incomeFormLabel: e.target.value }
                          }))
                        }
                        className="flex-1 text-xs font-bold px-3 py-1.5 border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={draft.tabs.selfDeclFormEnabled}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            tabs: { ...prev.tabs, selfDeclFormEnabled: e.target.checked }
                          }))
                        }
                        className="w-4 h-4 text-amber-600 rounded"
                      />
                      <input
                        type="text"
                        value={draft.tabs.selfDeclFormLabel}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            tabs: { ...prev.tabs, selfDeclFormLabel: e.target.value }
                          }))
                        }
                        className="flex-1 text-xs font-bold px-3 py-1.5 border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="p-3 bg-blue-50/80 rounded-xl border border-blue-200 flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={draft.tabs.panFormEnabled ?? true}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            tabs: { ...prev.tabs, panFormEnabled: e.target.checked }
                          }))
                        }
                        className="w-4 h-4 text-blue-600 rounded"
                      />
                      <input
                        type="text"
                        value={draft.tabs.panFormLabel || '५. पॅन कार्ड (PAN) फोटो व सही पेस्ट'}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            tabs: { ...prev.tabs, panFormLabel: e.target.value }
                          }))
                        }
                        className="flex-1 text-xs font-bold px-3 py-1.5 border border-blue-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>

                  {/* Left Form Tabs Custom Names */}
                  <div className="pt-2 space-y-2">
                    <div className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                      डाव्या बाजूच्या टॅबची नावे (Left Sidebar Tabs)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div>
                        <label className="text-[11px] font-bold text-slate-600">टॅब १</label>
                        <input
                          type="text"
                          value={draft.tabs.tabApplicant}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              tabs: { ...prev.tabs, tabApplicant: e.target.value }
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-bold"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-600">टॅब २</label>
                        <input
                          type="text"
                          value={draft.tabs.tabFamily}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              tabs: { ...prev.tabs, tabFamily: e.target.value }
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-bold"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-600">टॅब ३</label>
                        <input
                          type="text"
                          value={draft.tabs.tabEducation}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              tabs: { ...prev.tabs, tabEducation: e.target.value }
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-bold"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-600">टॅब ४</label>
                        <input
                          type="text"
                          value={draft.tabs.tabOther}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              tabs: { ...prev.tabs, tabOther: e.target.value }
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-bold"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-600">टॅब ५</label>
                        <input
                          type="text"
                          value={draft.tabs.tabVanshaval}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              tabs: { ...prev.tabs, tabVanshaval: e.target.value }
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-bold"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-600">टॅब ६</label>
                        <input
                          type="text"
                          value={draft.tabs.tabSignatures}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              tabs: { ...prev.tabs, tabSignatures: e.target.value }
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-bold"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: ANNOUNCEMENT BANNER */}
              {activeTab === 'banner' && (
                <div className="space-y-4">
                  <div className="border-b pb-2 flex items-center justify-between">
                    <div>
                      <h4 className="font-extrabold text-base text-slate-900">
                        वरचा सूचना बॅनर (Top Announcement Banner)
                      </h4>
                      <p className="text-xs text-slate-500">
                        वेबसाईटवर सर्वात वर दिसणारा सूचना संदेश सेट करा.
                      </p>
                    </div>

                    <label className="flex items-center gap-2 cursor-pointer bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-300">
                      <input
                        type="checkbox"
                        checked={draft.announcement.enabled}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            announcement: { ...prev.announcement, enabled: e.target.checked }
                          }))
                        }
                        className="w-4 h-4 text-amber-600 rounded"
                      />
                      <span className="text-xs font-bold text-slate-800">बॅनर चालू</span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      सूचना संदेश (Banner Text)
                    </label>
                    <textarea
                      rows={3}
                      value={draft.announcement.message}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          announcement: { ...prev.announcement, message: e.target.value }
                        }))
                      }
                      className="w-full text-xs font-medium px-3 py-2 border border-slate-300 rounded-xl"
                      placeholder="उदा. सूचना: सर्व २०२४-२५ सुधारित जात प्रमाणपत्र व उत्पन्नाचे फॉर्म्स उपलब्ध झाले आहेत."
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      बॅनरचा प्रकार (रंग)
                    </label>
                    <div className="flex gap-4 text-xs font-bold">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="btype"
                          value="info"
                          checked={draft.announcement.type === 'info'}
                          onChange={() =>
                            setDraft((prev) => ({
                              ...prev,
                              announcement: { ...prev.announcement, type: 'info' }
                            }))
                          }
                        />
                        <span className="text-blue-700">माहिती (निळा / Info)</span>
                      </label>

                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="btype"
                          value="warning"
                          checked={draft.announcement.type === 'warning'}
                          onChange={() =>
                            setDraft((prev) => ({
                              ...prev,
                              announcement: { ...prev.announcement, type: 'warning' }
                            }))
                          }
                        />
                        <span className="text-amber-700">महत्वाचे (पिवळा / Warning)</span>
                      </label>

                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="btype"
                          value="success"
                          checked={draft.announcement.type === 'success'}
                          onChange={() =>
                            setDraft((prev) => ({
                              ...prev,
                              announcement: { ...prev.announcement, type: 'success' }
                            }))
                          }
                        />
                        <span className="text-emerald-700">यशस्वी / नवीन (हिरवा / Success)</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 6: TEXT OVERRIDES */}
              {activeTab === 'text' && (
                <div className="space-y-4">
                  <div className="border-b pb-2">
                    <h4 className="font-extrabold text-base text-slate-900">
                      मजकूर बदल व हेडर्स (Text Overrides)
                    </h4>
                    <p className="text-xs text-slate-500">
                      फॉर्म्सवरील मुख्य शीर्षके आणि बटनांचा मजकूर बदला.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        शासकीय मुख्य शीर्षक (Government Title)
                      </label>
                      <input
                        type="text"
                        value={draft.textOverrides.governmentTitle}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            textOverrides: { ...prev.textOverrides, governmentTitle: e.target.value }
                          }))
                        }
                        className="w-full text-xs font-bold px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        स्वयं घोषणापत्र शीर्षक (Affidavit Title)
                      </label>
                      <input
                        type="text"
                        value={draft.textOverrides.affidavitTitle}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            textOverrides: { ...prev.textOverrides, affidavitTitle: e.target.value }
                          }))
                        }
                        className="w-full text-xs font-bold px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        वंशावळ शीर्षक (Vanshaval Title)
                      </label>
                      <input
                        type="text"
                        value={draft.textOverrides.vanshavalTitle}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            textOverrides: { ...prev.textOverrides, vanshavalTitle: e.target.value }
                          }))
                        }
                        className="w-full text-xs font-bold px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        प्रिंट बटनाचा मजकूर (Print Button Text)
                      </label>
                      <input
                        type="text"
                        value={draft.textOverrides.printButtonText}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            textOverrides: { ...prev.textOverrides, printButtonText: e.target.value }
                          }))
                        }
                        className="w-full text-xs font-bold px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 8: ADMIN ID, PASSWORD & SECURITY */}
              {activeTab === 'security' && (
                <div className="space-y-4">
                  <div className="border-b pb-2">
                    <h4 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                      <KeyRound className="w-5 h-5 text-amber-600" />
                      <span>मास्टर ॲडमीन आयडी व पासवर्ड बदला (Admin Credentials)</span>
                    </h4>
                    <p className="text-xs text-slate-500">
                      येथून तुम्ही ॲडमीन पॅनेलचा लॉगिन आयडी आणि पासवर्ड दोन्ही तुमच्या सोयीनुसार बदलू शकता.
                    </p>
                  </div>

                  {/* Current Active Credentials Info Card */}
                  <div className="p-3.5 bg-slate-900 text-white rounded-xl flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-amber-300 font-bold block">सध्याचा सक्रिय ॲडमीन आयडी:</span>
                      <span className="font-mono font-black text-sm text-white">{activeAdminId || 'admin'}</span>
                    </div>
                    <span className="text-[10px] bg-amber-400 text-slate-950 font-black px-2 py-0.5 rounded-full">
                      {authStatus.configuredViaEnv ? 'Env लॉक' : 'मुख्य मालक'}
                    </span>
                  </div>
                  {credMessage && (
                    <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl text-xs text-emerald-800 font-bold flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4 shrink-0" />
                      <span>{credMessage}</span>
                    </div>
                  )}

                  <div className="p-4 bg-amber-50 rounded-xl border border-amber-300 space-y-3.5 max-w-lg">
                    <div className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5 border-b border-amber-200 pb-2">
                      <KeyRound className="w-4 h-4 text-amber-700" />
                      <span>नवीन ॲडमीन लॉगिन आयडी व पासवर्ड सेट करा</span>
                    </div>

                    {/* New Admin ID */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-800 mb-1">
                        १. नवीन ॲडमीन लॉगिन आयडी (Admin ID) *
                      </label>
                      <input
                        type="text"
                        value={changeAdminId}
                        onChange={(e) => setChangeAdminId(e.target.value)}
                        placeholder="उदा. admin किंवा prashant"
                        className="w-full text-xs font-bold px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-900"
                        required
                      />
                    </div>

                    {/* New Password */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-800 mb-1">
                        २. नवीन ॲडमीन पासवर्ड (New Password) *
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="किमान ४ अक्षरी नवीन पासवर्ड टाका..."
                          className="w-full text-xs px-3 py-2 pr-10 border border-slate-300 rounded-lg font-mono bg-white text-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-3 top-2 text-slate-400 hover:text-slate-700 p-0.5"
                          title={showNewPassword ? 'पासवर्ड लपवा' : 'पासवर्ड पहा'}
                        >
                          {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Confirm Password */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-800 mb-1">
                        ३. कन्फर्म नवीन पासवर्ड (Confirm Password) *
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="पुन्हा तोच पासवर्ड टाका..."
                          className="w-full text-xs px-3 py-2 pr-10 border border-slate-300 rounded-lg font-mono bg-white text-slate-900"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleCredentialsChange}
                      className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs rounded-xl shadow-sm transition-all cursor-pointer hover:shadow-md"
                    >
                      ✓ ॲडमीन आयडी व पासवर्ड सेव्ह करा
                    </button>
                  </div>

                  {/* Logout from Admin Panel */}
                  <div className="pt-4 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={handleAdminSignOut}
                      className="px-4 py-2 bg-red-50 text-red-700 hover:bg-red-100 border border-red-300 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>ॲडमीन पॅनेलमधून लॉगआउट करा</span>
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 9: CUSTOMER FORM REQUESTS INBOX */}
              {activeTab === 'requests' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b pb-2.5">
                    <div>
                      <h4 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                        <MessageSquarePlus className="w-5 h-5 text-emerald-600" />
                        <span>ग्राहक फॉर्म मागण्या (Request Inbox)</span>
                      </h4>
                      <p className="text-xs text-slate-500">
                        वापरकर्त्यांनी सुचवलेले नवीन फॉर्म्स, डिजिटल टूल्स आणि दुरुस्ती सूचना येथे दिसतात.
                      </p>
                    </div>
                    {isCloudAdminVerified && (
                      <button
                        type="button"
                        onClick={() => void loadFormRequests()}
                        disabled={requestsLoading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${requestsLoading ? 'animate-spin' : ''}`} />
                        <span>रिफ्रेश करा</span>
                      </button>
                    )}
                  </div>

                  {!isCloudAdminVerified ? (
                    <div className="p-5 rounded-2xl bg-sky-50 border border-sky-200 text-sky-950 text-xs space-y-1.5">
                      <p className="font-extrabold">क्लाउड ॲडमीन लॉगिन आवश्यक आहे</p>
                      <p className="text-sky-800">
                        ग्राहकांच्या फॉर्म मागण्या पाहण्यासाठी कृपया वरील हिरव्या/निळ्या क्लाउड सिंक बॉक्समधून अधिकृत Google खात्याने लॉगिन करा.
                      </p>
                    </div>
                  ) : (
                    <>
                      {requestsError && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold break-all whitespace-pre-wrap">
                          {requestsError}
                        </div>
                      )}

                      {/* Status Filter Chips */}
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        {(
                          [
                            { id: 'all', label: `सर्व (${formRequests.length})` },
                            { id: 'new', label: `नवीन (${formRequests.filter((r) => r.status === 'new').length})` },
                            { id: 'in_progress', label: `काम चालू (${formRequests.filter((r) => r.status === 'in_progress').length})` },
                            { id: 'done', label: `पूर्ण (${formRequests.filter((r) => r.status === 'done').length})` }
                          ] as const
                        ).map((chip) => (
                          <button
                            key={chip.id}
                            type="button"
                            onClick={() => setRequestFilter(chip.id)}
                            className={`px-3 py-1.5 rounded-full font-bold border transition-colors cursor-pointer ${
                              requestFilter === chip.id
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                            }`}
                          >
                            {chip.label}
                          </button>
                        ))}
                      </div>

                      {requestsLoading && formRequests.length === 0 ? (
                        <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-500 text-xs">
                          मागण्या लोड होत आहेत...
                        </div>
                      ) : filteredRequests.length === 0 ? (
                        <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-500 text-xs">
                          सध्या या विभागात कोणतीही फॉर्म मागणी नाही.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {filteredRequests.map((req) => {
                            const replyUrl = buildRequestReplyWaUrl(req);
                            const catLabel =
                              req.category === 'gov_form'
                                ? 'नवीन शासकीय फॉर्म'
                                : req.category === 'digital_tool'
                                ? 'नवीन डिजिटल टूल'
                                : req.category === 'correction'
                                ? 'फॉर्म दुरुस्ती'
                                : 'इतर सूचना';
                            const dateStr = req.createdAtMs
                              ? new Date(req.createdAtMs).toLocaleDateString('mr-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric'
                                })
                              : '—';
                            const isBusy = updatingRequestId === req.id;

                            return (
                              <div
                                key={req.id}
                                className="p-3.5 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-2.5"
                              >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                                        {catLabel}
                                      </span>
                                      <span
                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                          req.status === 'done'
                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                            : req.status === 'in_progress'
                                            ? 'bg-amber-50 text-amber-800 border-amber-300'
                                            : 'bg-sky-50 text-sky-700 border-sky-200'
                                        }`}
                                      >
                                        {req.status === 'done'
                                          ? 'पूर्ण'
                                          : req.status === 'in_progress'
                                          ? 'काम चालू'
                                          : 'नवीन'}
                                      </span>
                                      <span className="text-[10px] text-slate-400 font-mono">{dateStr}</span>
                                    </div>
                                    <h5 className="font-extrabold text-sm text-slate-900">{req.title}</h5>
                                  </div>

                                  <select
                                    value={req.status}
                                    disabled={isBusy}
                                    onChange={(e) =>
                                      void handleUpdateRequestStatus(
                                        req.id,
                                        e.target.value as FormRequestStatus
                                      )
                                    }
                                    className="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 cursor-pointer disabled:opacity-60"
                                  >
                                    <option value="new">नवीन</option>
                                    <option value="in_progress">काम चालू</option>
                                    <option value="done">पूर्ण</option>
                                  </select>
                                </div>

                                {req.details && (
                                  <p className="text-xs text-slate-700 bg-slate-50 border border-slate-100 rounded-xl p-2.5 whitespace-pre-wrap">
                                    {req.details}
                                  </p>
                                )}

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 text-[11px]">
                                  <div className="flex flex-wrap items-center gap-3 text-slate-600">
                                    {req.requesterName && (
                                      <span>
                                        नाव: <b className="text-slate-800">{req.requesterName}</b>
                                      </span>
                                    )}
                                    {req.requesterMobile && (
                                      <span className="font-mono">
                                        मो.: <b className="text-slate-800">{req.requesterMobile}</b>
                                      </span>
                                    )}
                                    <span className="font-mono text-slate-400">{req.id}</span>
                                  </div>

                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    {replyUrl && (
                                      <a
                                        href={replyUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] transition-colors"
                                      >
                                        <Send className="w-3 h-3" />
                                        <span>WhatsApp उत्तर</span>
                                      </a>
                                    )}

                                    {confirmDeleteRequestId === req.id ? (
                                      <div className="inline-flex items-center gap-1">
                                        <button
                                          type="button"
                                          disabled={isBusy}
                                          onClick={() => void handleDeleteFormRequest(req.id)}
                                          className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold text-[11px] cursor-pointer disabled:opacity-60"
                                        >
                                          होय, हटवा
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteRequestId(null)}
                                          className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg font-bold text-[11px] cursor-pointer"
                                        >
                                          नाही
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteRequestId(req.id)}
                                        className="inline-flex items-center gap-1 px-2 py-1 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg font-bold text-[11px] cursor-pointer"
                                        title="मागणी हटवा"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>हटवा</span>
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}


            </div>
          </div>
        )}

        {/* Footer with Save / Reset Actions */}
        <div className="bg-slate-100 p-3.5 sm:p-4 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('सर्व सेटिंग्ज डीफॉल्ट मूळ स्थितीत आणायच्या का?')) {
                    onResetDefault();
                    onClose();
                  }
                }}
                className="inline-flex items-center gap-1 text-slate-500 hover:text-red-700 text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>मूळ स्थितीत आणा (Reset)</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            {saveError && (
              <span className="text-xs font-bold text-red-600 flex items-center gap-1">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{saveError}</span>
              </span>
            )}
            {saveSuccess && (
              <span className={`text-xs font-bold flex items-center gap-1 ${saveMode === 'server' ? 'text-emerald-700' : 'text-amber-700'}`}>
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>
                  {saveMode === 'server'
                    ? 'सर्व सेटिंग्ज सर्व्हरवर यशस्वीरित्या सेव्ह झाल्या!'
                    : 'फक्त या ब्राउझरवर जतन झाले'}
                </span>
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg font-bold text-xs cursor-pointer"
            >
              बंद करा
            </button>
            {isAuthenticated && (
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs rounded-xl shadow-md transition-all cursor-pointer hover:shadow-lg disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>
                  {isSaving ? 'सेव्ह होत आहे...' : 'सर्व सेटिंग्ज सेव्ह करा'}
                </span>
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
