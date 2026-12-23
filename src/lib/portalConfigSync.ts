import {
  doc,
  onSnapshot,
  setDoc,
  deleteDoc,
  getDocs,
  collection,
  query,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import {
  db,
  auth,
  isCloudAdminUser,
  OperationType,
  handleFirestoreError,
} from './firebase';
import {
  AdminSettings,
  DEFAULT_ADMIN_SETTINGS,
  SubscribedCenter,
} from '../types/admin';

const PORTAL_CONFIG_COLLECTION = 'portalConfig';
const PORTAL_CONFIG_DOC_ID = 'public';
const SUBSCRIBED_CENTERS_COLLECTION = 'subscribedCenters';

const clampStr = (val: unknown, maxLen: number, fallback = ''): string => {
  if (typeof val !== 'string') return fallback.slice(0, maxLen);
  return val.slice(0, maxLen);
};

const clampNum = (
  val: unknown,
  min: number,
  max: number,
  fallback: number
): number => {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
};

/**
 * Merges a cloud portalConfig/public snapshot onto DEFAULT_ADMIN_SETTINGS while
 * preserving every saved toggle and value verbatim (never storing secrets/passwords in cloud).
 */
export function mergeCloudConfigIntoAdminSettings(
  current: AdminSettings,
  cloud: Record<string, any>
): AdminSettings {
  const cPayment = cloud.payment && typeof cloud.payment === 'object' ? cloud.payment : {};
  const cDocFees = cPayment.docFees && typeof cPayment.docFees === 'object' ? cPayment.docFees : {};
  const cMixpay = cPayment.mixpay && typeof cPayment.mixpay === 'object' ? cPayment.mixpay : {};

  return {
    adminId: current.adminId || DEFAULT_ADMIN_SETTINGS.adminId,
    adminPassword: current.adminPassword || DEFAULT_ADMIN_SETTINGS.adminPassword,
    watermark: {
      ...DEFAULT_ADMIN_SETTINGS.watermark,
      ...(cloud.watermark || {}),
    },
    payment: {
      ...DEFAULT_ADMIN_SETTINGS.payment,
      ...cPayment,
      docFees: {
        ...DEFAULT_ADMIN_SETTINGS.payment.docFees,
        ...cDocFees,
      },
      mixpay: {
        enabled: Boolean(cMixpay.enabled ?? DEFAULT_ADMIN_SETTINGS.payment.mixpay?.enabled ?? false),
      },
    },
    antiCopy: {
      ...DEFAULT_ADMIN_SETTINGS.antiCopy,
      ...(cloud.antiCopy || {}),
    },
    branding: {
      ...DEFAULT_ADMIN_SETTINGS.branding,
      ...(cloud.branding || {}),
    },
    headerButtons: {
      ...DEFAULT_ADMIN_SETTINGS.headerButtons,
      ...(cloud.headerButtons || {}),
    },
    announcement: {
      ...DEFAULT_ADMIN_SETTINGS.announcement,
      ...(cloud.announcement || {}),
    },
    tabs: {
      ...DEFAULT_ADMIN_SETTINGS.tabs,
      ...(cloud.tabs || {}),
    },
    adsense: {
      ...DEFAULT_ADMIN_SETTINGS.adsense,
      ...(cloud.adsense || {}),
    },
    textOverrides: {
      ...DEFAULT_ADMIN_SETTINGS.textOverrides,
      ...(cloud.textOverrides || {}),
    },
  };
}

/**
 * Builds the exact sanitized payload matching firebase-blueprint.json & firestore.rules.
 * Strictly strips adminId, adminPassword, and any secret keys.
 */
function toPublicPortalConfigPayload(settings: AdminSettings, uid: string) {
  const d = DEFAULT_ADMIN_SETTINGS;
  const w = settings.watermark || d.watermark;
  const p = settings.payment || d.payment;
  const f = p.docFees || d.payment.docFees;
  const a = settings.antiCopy || d.antiCopy;
  const b = settings.branding || d.branding;
  const h = settings.headerButtons || d.headerButtons;
  const an = settings.announcement || d.announcement;
  const t = settings.tabs || d.tabs;
  const ad = settings.adsense || d.adsense;
  const to = settings.textOverrides || d.textOverrides;

  const asskLogoOption = ['official_assk', 'custom_uploaded', 'csc_logo', 'none'].includes(b.asskLogoOption)
    ? b.asskLogoOption
    : d.branding.asskLogoOption;
  const announcementType = ['info', 'warning', 'success'].includes(an.type)
    ? an.type
    : d.announcement.type;

  return {
    watermark: {
      enabled: Boolean(w.enabled),
      text: clampStr(w.text, 300, d.watermark.text),
      subText: clampStr(w.subText, 400, d.watermark.subText),
      opacity: clampNum(w.opacity, 0, 1, d.watermark.opacity),
      color: clampStr(w.color, 32, d.watermark.color),
      fontSize: clampNum(w.fontSize, 8, 120, d.watermark.fontSize),
      rotation: clampNum(w.rotation, -180, 180, d.watermark.rotation),
      antiScreenshotEnabled: Boolean(w.antiScreenshotEnabled),
    },
    payment: {
      isPaymentSystemActive: Boolean(p.isPaymentSystemActive),
      enforcePaidLogin: Boolean(p.enforcePaidLogin),
      autoApproveNewRegistrations: Boolean(p.autoApproveNewRegistrations),
      isPayPerPageActive: Boolean(p.isPayPerPageActive),
      perPageFee: clampNum(p.perPageFee, 0, 50000, d.payment.perPageFee),
      isWalletActive: Boolean(p.isWalletActive),
      isSubscriptionActive: Boolean(p.isSubscriptionActive),
      monthlyPlanPrice: clampNum(p.monthlyPlanPrice, 0, 100000, d.payment.monthlyPlanPrice),
      quarterlyPlanPrice: clampNum(p.quarterlyPlanPrice, 0, 100000, d.payment.quarterlyPlanPrice),
      yearlyPlanPrice: clampNum(p.yearlyPlanPrice, 0, 200000, d.payment.yearlyPlanPrice),
      lifetimePlanPrice: clampNum(p.lifetimePlanPrice, 0, 500000, d.payment.lifetimePlanPrice),
      upiId: clampStr(p.upiId, 120, ''),
      payeeName: clampStr(p.payeeName, 200, d.payment.payeeName),
      customQrCodeUrl: clampStr(p.customQrCodeUrl, 400000, ''),
      allowFreeWatermarkedPrint: Boolean(p.allowFreeWatermarkedPrint),
      docFees: {
        stCasteFee: clampNum(f.stCasteFee, 0, 50000, d.payment.docFees.stCasteFee),
        obcScFee: clampNum(f.obcScFee, 0, 50000, d.payment.docFees.obcScFee),
        incomeFee: clampNum(f.incomeFee, 0, 50000, d.payment.docFees.incomeFee),
        selfDeclFee: clampNum(f.selfDeclFee, 0, 50000, d.payment.docFees.selfDeclFee),
        panCardFee: clampNum(f.panCardFee, 0, 50000, d.payment.docFees.panCardFee),
      },
      enableShopQrPayment: Boolean(p.enableShopQrPayment),
      requireStrictUtrVerification: Boolean(p.requireStrictUtrVerification),
      mixpay: {
        enabled: Boolean(p.mixpay?.enabled),
      },
    },
    antiCopy: {
      disableRightClick: Boolean(a.disableRightClick),
      disableInspectShortcuts: Boolean(a.disableInspectShortcuts),
      disableTextSelection: Boolean(a.disableTextSelection),
    },
    branding: {
      portalTitle: clampStr(b.portalTitle, 200, d.branding.portalTitle),
      portalTagline: clampStr(b.portalTagline, 300, d.branding.portalTagline),
      headerBadgeText: clampStr(b.headerBadgeText, 100, d.branding.headerBadgeText),
      headerLogoText: clampStr(b.headerLogoText, 40, d.branding.headerLogoText),
      centerName: clampStr(b.centerName, 250, d.branding.centerName),
      centerAddress: clampStr(b.centerAddress, 400, d.branding.centerAddress),
      centerContact: clampStr(b.centerContact, 60, d.branding.centerContact),
      supportWhatsapp: clampStr(b.supportWhatsapp, 60, d.branding.supportWhatsapp),
      centerLogoUrl: clampStr(b.centerLogoUrl, 250000, ''),
      asskLogoOption,
      customAsskLogoUrl: clampStr(b.customAsskLogoUrl, 250000, ''),
    },
    headerButtons: {
      showDemoButton: Boolean(h.showDemoButton),
      showResetButton: Boolean(h.showResetButton),
      showProfilesButton: Boolean(h.showProfilesButton),
      showWalletButton: Boolean(h.showWalletButton),
      showAuthButton: Boolean(h.showAuthButton),
      showPageNavigation: Boolean(h.showPageNavigation),
      showFormSelector: Boolean(h.showFormSelector),
    },
    announcement: {
      enabled: Boolean(an.enabled),
      message: clampStr(an.message, 600, ''),
      type: announcementType,
    },
    tabs: {
      stFormEnabled: Boolean(t.stFormEnabled),
      stFormLabel: clampStr(t.stFormLabel, 180, d.tabs.stFormLabel),
      obcFormEnabled: Boolean(t.obcFormEnabled),
      obcFormLabel: clampStr(t.obcFormLabel, 180, d.tabs.obcFormLabel),
      incomeFormEnabled: Boolean(t.incomeFormEnabled),
      incomeFormLabel: clampStr(t.incomeFormLabel, 180, d.tabs.incomeFormLabel),
      selfDeclFormEnabled: Boolean(t.selfDeclFormEnabled),
      selfDeclFormLabel: clampStr(t.selfDeclFormLabel, 180, d.tabs.selfDeclFormLabel),
      panFormEnabled: Boolean(t.panFormEnabled),
      panFormLabel: clampStr(t.panFormLabel, 180, d.tabs.panFormLabel),
      digitalToolsEnabled: Boolean(t.digitalToolsEnabled),
      digitalToolsLabel: clampStr(t.digitalToolsLabel, 180, d.tabs.digitalToolsLabel),
      tabCenter: clampStr(t.tabCenter, 80, d.tabs.tabCenter),
      tabApplicant: clampStr(t.tabApplicant, 80, d.tabs.tabApplicant),
      tabFamily: clampStr(t.tabFamily, 80, d.tabs.tabFamily),
      tabEducation: clampStr(t.tabEducation, 80, d.tabs.tabEducation),
      tabOther: clampStr(t.tabOther, 80, d.tabs.tabOther),
      tabVanshaval: clampStr(t.tabVanshaval, 80, d.tabs.tabVanshaval),
      tabSignatures: clampStr(t.tabSignatures, 80, d.tabs.tabSignatures),
      tabIncome: clampStr(t.tabIncome, 80, d.tabs.tabIncome),
      tabSelfDecl: clampStr(t.tabSelfDecl, 80, d.tabs.tabSelfDecl),
      tabPanCard: clampStr(t.tabPanCard, 80, d.tabs.tabPanCard),
    },
    adsense: {
      enabled: Boolean(ad.enabled),
      publisherId: clampStr(ad.publisherId, 80, d.adsense.publisherId),
      showTopBanner: Boolean(ad.showTopBanner),
      showSidebarBanner: Boolean(ad.showSidebarBanner),
      showBottomBanner: Boolean(ad.showBottomBanner),
    },
    textOverrides: {
      governmentTitle: clampStr(to.governmentTitle, 160, d.textOverrides.governmentTitle),
      affidavitTitle: clampStr(to.affidavitTitle, 160, d.textOverrides.affidavitTitle),
      vanshavalTitle: clampStr(to.vanshavalTitle, 160, d.textOverrides.vanshavalTitle),
      submitButtonText: clampStr(to.submitButtonText, 80, d.textOverrides.submitButtonText),
      printButtonText: clampStr(to.printButtonText, 120, d.textOverrides.printButtonText),
    },
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };
}

export function subscribeToPortalConfig(
  onData: (cloudData: Record<string, any> | null, exists: boolean) => void,
  onErr?: (err: unknown) => void
) {
  const configPath = `${PORTAL_CONFIG_COLLECTION}/${PORTAL_CONFIG_DOC_ID}`;
  const ref = doc(db, PORTAL_CONFIG_COLLECTION, PORTAL_CONFIG_DOC_ID);
  return onSnapshot(
    ref,
    (snapshot) => {
      if (snapshot.exists()) {
        onData(snapshot.data() as Record<string, any>, true);
      } else {
        onData(null, false);
      }
    },
    (error) => {
      if (onErr) onErr(error);
      try {
        handleFirestoreError(error, OperationType.GET, configPath);
      } catch {
        // Already logged inside handleFirestoreError; keep public UI usable
      }
    }
  );
}

export async function savePortalConfigToCloud(settings: AdminSettings): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !isCloudAdminUser(user)) {
    return false;
  }
  const configPath = `${PORTAL_CONFIG_COLLECTION}/${PORTAL_CONFIG_DOC_ID}`;
  const payload = toPublicPortalConfigPayload(settings, user.uid);
  try {
    await setDoc(doc(db, PORTAL_CONFIG_COLLECTION, PORTAL_CONFIG_DOC_ID), payload);
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, configPath);
  }
}

export async function loadSubscribedCentersFromCloud(): Promise<SubscribedCenter[]> {
  const user = auth.currentUser;
  if (!user || !isCloudAdminUser(user)) return [];
  const q = query(collection(db, SUBSCRIBED_CENTERS_COLLECTION), limit(200));
  try {
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        password: String(data.password || ''),
        centerName: String(data.centerName || ''),
        ownerName: String(data.ownerName || ''),
        mobile: String(data.mobile || ''),
        village: String(data.village || ''),
        taluka: String(data.taluka || ''),
        district: String(data.district || ''),
        plan: (['monthly', 'quarterly', 'yearly', 'lifetime'].includes(data.plan) ? data.plan : 'yearly') as SubscribedCenter['plan'],
        amountPaid: Number(data.amountPaid || 0),
        utrNumber: String(data.utrNumber || ''),
        registeredAt: String(data.registeredAt || ''),
        expiresAt: String(data.expiresAt || ''),
        status: (['active', 'pending', 'suspended'].includes(data.status) ? data.status : 'active') as SubscribedCenter['status'],
        lastLoginAt: data.lastLoginAt ? String(data.lastLoginAt) : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, SUBSCRIBED_CENTERS_COLLECTION);
  }
}

export async function syncSubscribedCentersToCloud(
  previous: SubscribedCenter[],
  next: SubscribedCenter[]
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !isCloudAdminUser(user)) return false;

  const prevMap = new Map(previous.map((c) => [c.id, c]));
  const nextIds = new Set(next.map((c) => c.id));

  try {
    // Upsert created or changed centers
    for (const c of next) {
      if (!/^[a-zA-Z0-9_-]{1,128}$/.test(c.id)) continue;
      const old = prevMap.get(c.id);
      if (old && JSON.stringify(old) === JSON.stringify(c)) continue;

      const docPath = `${SUBSCRIBED_CENTERS_COLLECTION}/${c.id}`;
      try {
        await setDoc(doc(db, SUBSCRIBED_CENTERS_COLLECTION, c.id), {
          id: clampStr(c.id, 64),
          password: clampStr(c.password, 128, 'M@uli123'),
          centerName: clampStr(c.centerName, 200, 'Seva Kendra'),
          ownerName: clampStr(c.ownerName, 150, 'Operator'),
          mobile: clampStr(c.mobile, 25, '0000000000'),
          village: clampStr(c.village, 120, ''),
          taluka: clampStr(c.taluka, 120, ''),
          district: clampStr(c.district, 120, ''),
          plan: ['monthly', 'quarterly', 'yearly', 'lifetime'].includes(c.plan) ? c.plan : 'yearly',
          amountPaid: clampNum(c.amountPaid, 0, 500000, 0),
          utrNumber: clampStr(c.utrNumber, 80, ''),
          registeredAt: clampStr(c.registeredAt || new Date().toISOString(), 64),
          expiresAt: clampStr(c.expiresAt || new Date().toISOString(), 64),
          status: ['active', 'pending', 'suspended'].includes(c.status) ? c.status : 'active',
          ...(c.lastLoginAt ? { lastLoginAt: clampStr(c.lastLoginAt, 64) } : {}),
          updatedBy: user.uid,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, docPath);
      }
    }

    // Delete removed centers
    for (const old of previous) {
      if (!nextIds.has(old.id) && /^[a-zA-Z0-9_-]{1,128}$/.test(old.id)) {
        const docPath = `${SUBSCRIBED_CENTERS_COLLECTION}/${old.id}`;
        try {
          await deleteDoc(doc(db, SUBSCRIBED_CENTERS_COLLECTION, old.id));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, docPath);
        }
      }
    }
    return true;
  } catch (error) {
    console.error('Failed to sync centers:', error);
    throw error;
  }
}

/**
 * Compresses an uploaded QR/logo image so it fits safely inside Firestore's 1MB document limit.
 */
export function compressImageToDataUrl(
  file: File,
  maxWidth = 640,
  quality = 0.82,
  maxChars = 220000
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Image read failed'));
    reader.onload = () => {
      const raw = String(reader.result || '');
      if (raw.length <= maxChars && !file.type.includes('bmp')) {
        resolve(raw);
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(raw.slice(0, maxChars));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/webp', quality);
        if (compressed.length <= maxChars) {
          resolve(compressed);
        } else {
          resolve(canvas.toDataURL('image/jpeg', 0.65));
        }
      };
      img.src = raw;
    };
    reader.readAsDataURL(file);
  });
}
