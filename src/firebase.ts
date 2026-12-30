import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
  type User
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  limit,
  serverTimestamp,
  getDocFromServer
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  AdminSettings,
  DEFAULT_ADMIN_SETTINGS,
  PERMANENT_WATERMARK_TEXT,
  PERMANENT_WATERMARK_SUBTEXT,
  SubscribedCenter
} from './types/admin';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const PRIMARY_ADMIN_EMAIL = 'prashantbhoye098@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Startup connectivity validation (per Firebase integration guidelines)
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function isVerifiedAdminUser(user: User | null): boolean {
  if (!user || !user.emailVerified || !user.email) return false;
  return user.email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase();
}

export async function signInAdminWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutAdminGoogle(): Promise<void> {
  await signOut(auth);
}

const utf8Encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

const clampStr = (v: unknown, maxLen: number, fallback = ''): string => {
  const s = typeof v === 'string' ? v : fallback;
  let out = s.length > maxLen ? s.slice(0, maxLen) : s;
  if (utf8Encoder && out.length > 0 && out.length * 3 > maxLen) {
    while (out.length > 0 && utf8Encoder.encode(out).length > maxLen) {
      out = out.slice(0, Math.max(0, Math.floor(out.length * 0.9)));
    }
  }
  return out;
};

const clampNum = (v: unknown, min: number, max: number, fallback: number): number => {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
};

const toBool = (v: unknown, fallback: boolean): boolean =>
  typeof v === 'boolean' ? v : fallback;

const ID_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;

export function buildPublicPortalConfigPayload(settings: AdminSettings, uid: string) {
  const w = settings.watermark || DEFAULT_ADMIN_SETTINGS.watermark;
  const p = settings.payment || DEFAULT_ADMIN_SETTINGS.payment;
  const f = p.docFees || DEFAULT_ADMIN_SETTINGS.payment.docFees;
  const tf = p.toolFees || DEFAULT_ADMIN_SETTINGS.payment.toolFees!;
  const a = settings.antiCopy || DEFAULT_ADMIN_SETTINGS.antiCopy;
  const b = settings.branding || DEFAULT_ADMIN_SETTINGS.branding;
  const h = settings.headerButtons || DEFAULT_ADMIN_SETTINGS.headerButtons;
  const an = settings.announcement || DEFAULT_ADMIN_SETTINGS.announcement;
  const t = settings.tabs || DEFAULT_ADMIN_SETTINGS.tabs;
  const ad = settings.adsense || DEFAULT_ADMIN_SETTINGS.adsense;
  const to = settings.textOverrides || DEFAULT_ADMIN_SETTINGS.textOverrides;

  return {
    watermark: {
      enabled: toBool(w.enabled, true),
      text: PERMANENT_WATERMARK_TEXT,
      subText: PERMANENT_WATERMARK_SUBTEXT,
      opacity: clampNum(w.opacity, 0, 1, 0.25),
      color: clampStr(w.color, 32, '#b91c1c'),
      fontSize: clampNum(w.fontSize, 8, 120, 30),
      rotation: clampNum(w.rotation, -180, 180, -30),
      antiScreenshotEnabled: toBool(w.antiScreenshotEnabled, true),
    },
    payment: {
      isPaymentSystemActive: toBool(p.isPaymentSystemActive, true),
      enforcePaidLogin: toBool(p.enforcePaidLogin, false),
      autoApproveNewRegistrations: toBool(p.autoApproveNewRegistrations, true),
      isPayPerPageActive: toBool(p.isPayPerPageActive, true),
      perPageFee: clampNum(p.perPageFee, 0, 50000, 10),
      isWalletActive: toBool(p.isWalletActive, false),
      isSubscriptionActive: toBool(p.isSubscriptionActive, false),
      monthlyPlanPrice: clampNum(p.monthlyPlanPrice, 0, 100000, 199),
      quarterlyPlanPrice: clampNum(p.quarterlyPlanPrice, 0, 100000, 499),
      yearlyPlanPrice: clampNum(p.yearlyPlanPrice, 0, 200000, 1199),
      lifetimePlanPrice: clampNum(p.lifetimePlanPrice, 0, 500000, 2999),
      upiId: clampStr(p.upiId, 120, ''),
      payeeName: clampStr(p.payeeName, 200, ''),
      customQrCodeUrl: clampStr(p.customQrCodeUrl, 400000, ''),
      allowFreeWatermarkedPrint: toBool(p.allowFreeWatermarkedPrint, true),
      docFees: {
        stCasteFee: clampNum(f.stCasteFee, 0, 50000, 20),
        obcScFee: clampNum(f.obcScFee, 0, 50000, 20),
        incomeFee: clampNum(f.incomeFee, 0, 50000, 10),
        selfDeclFee: clampNum(f.selfDeclFee, 0, 50000, 10),
        panCardFee: clampNum(f.panCardFee, 0, 50000, 15),
        krushiFee: clampNum(f.krushiFee, 0, 50000, 10),
        gharkulFee: clampNum(f.gharkulFee, 0, 50000, 20),
        shoksandeshFee: clampNum(f.shoksandeshFee, 0, 50000, 10),
        resumeFee: clampNum(f.resumeFee, 0, 50000, 10),
      },
      enableShopQrPayment: toBool(p.enableShopQrPayment, false),
      requireStrictUtrVerification: toBool(p.requireStrictUtrVerification, false),
      mixpay: {
        enabled: toBool(p.mixpay?.enabled, true),
      },
      toolFeesEnabled: toBool(p.toolFeesEnabled, true),
      toolFees: {
        pvcCropFee: clampNum(tf.pvcCropFee, 0, 50000, 0),
        passportFee: clampNum(tf.passportFee, 0, 50000, 0),
        bgRemoverFee: clampNum(tf.bgRemoverFee, 0, 50000, 0),
        photoResizerFee: clampNum(tf.photoResizerFee, 0, 50000, 0),
        pdfCompressFee: clampNum(tf.pdfCompressFee, 0, 50000, 0),
        pdfIncreaseFee: clampNum(tf.pdfIncreaseFee, 0, 50000, 0),
        pdfToJpgFee: clampNum(tf.pdfToJpgFee, 0, 50000, 0),
        jpgToPdfFee: clampNum(tf.jpgToPdfFee, 0, 50000, 0),
        pdfMergeSplitFee: clampNum(tf.pdfMergeSplitFee, 0, 50000, 0),
        docScannerFee: clampNum(tf.docScannerFee, 0, 50000, 0),
        photoSigJoinerFee: clampNum(tf.photoSigJoinerFee, 0, 50000, 0),
        pdfProFee: clampNum(tf.pdfProFee, 0, 50000, 0),
        imageProFee: clampNum(tf.imageProFee, 0, 50000, 0),
        utilitiesFee: clampNum(tf.utilitiesFee, 0, 50000, 0),
        photoPrintFee: clampNum(tf.photoPrintFee, 0, 50000, 0),
        creativeStudioFee: clampNum(tf.creativeStudioFee, 0, 50000, 0),
      },
    },
    antiCopy: {
      disableRightClick: toBool(a.disableRightClick, false),
      disableInspectShortcuts: toBool(a.disableInspectShortcuts, false),
      disableTextSelection: toBool(a.disableTextSelection, false),
    },
    branding: {
      portalTitle: clampStr(b.portalTitle, 200, 'MAULISERVICES.IN'),
      portalTagline: clampStr(b.portalTagline, 300, PERMANENT_WATERMARK_SUBTEXT),
      headerBadgeText: clampStr(b.headerBadgeText, 100, ''),
      headerLogoText: clampStr(b.headerLogoText, 40, 'M'),
      centerName: clampStr(b.centerName, 250, ''),
      centerAddress: clampStr(b.centerAddress, 400, ''),
      centerContact: clampStr(b.centerContact, 60, ''),
      supportWhatsapp: clampStr(b.supportWhatsapp, 60, ''),
      centerLogoUrl: clampStr(b.centerLogoUrl, 250000, ''),
      asskLogoOption: (['official_assk', 'custom_uploaded', 'csc_logo', 'none'].includes(
        b.asskLogoOption
      )
        ? b.asskLogoOption
        : 'official_assk') as 'official_assk' | 'custom_uploaded' | 'csc_logo' | 'none',
      customAsskLogoUrl: clampStr(b.customAsskLogoUrl, 250000, ''),
    },
    headerButtons: {
      showDemoButton: toBool(h.showDemoButton, true),
      showResetButton: toBool(h.showResetButton, true),
      showProfilesButton: toBool(h.showProfilesButton, true),
      showWalletButton: toBool(h.showWalletButton, false),
      showAuthButton: toBool(h.showAuthButton, false),
      showPageNavigation: toBool(h.showPageNavigation, true),
      showFormSelector: toBool(h.showFormSelector, true),
    },
    announcement: {
      enabled: toBool(an.enabled, true),
      message: clampStr(an.message, 600, ''),
      type: (['info', 'warning', 'success'].includes(an.type) ? an.type : 'info') as
        | 'info'
        | 'warning'
        | 'success',
    },
    tabs: {
      stFormEnabled: toBool(t.stFormEnabled, true),
      stFormLabel: clampStr(t.stFormLabel, 180, DEFAULT_ADMIN_SETTINGS.tabs.stFormLabel),
      obcFormEnabled: toBool(t.obcFormEnabled, true),
      obcFormLabel: clampStr(t.obcFormLabel, 180, DEFAULT_ADMIN_SETTINGS.tabs.obcFormLabel),
      incomeFormEnabled: toBool(t.incomeFormEnabled, true),
      incomeFormLabel: clampStr(t.incomeFormLabel, 180, DEFAULT_ADMIN_SETTINGS.tabs.incomeFormLabel),
      selfDeclFormEnabled: toBool(t.selfDeclFormEnabled, true),
      selfDeclFormLabel: clampStr(
        t.selfDeclFormLabel,
        180,
        DEFAULT_ADMIN_SETTINGS.tabs.selfDeclFormLabel
      ),
      panFormEnabled: toBool(t.panFormEnabled, true),
      panFormLabel: clampStr(t.panFormLabel, 180, DEFAULT_ADMIN_SETTINGS.tabs.panFormLabel),
      krushiFormEnabled: toBool(t.krushiFormEnabled, true),
      krushiFormLabel: clampStr(
        t.krushiFormLabel,
        180,
        DEFAULT_ADMIN_SETTINGS.tabs.krushiFormLabel || 'कृषी विभाग फॉर्म्स व संमतीपत्रे'
      ),
      gharkulFormEnabled: toBool(t.gharkulFormEnabled, true),
      gharkulFormLabel: clampStr(
        t.gharkulFormLabel,
        180,
        DEFAULT_ADMIN_SETTINGS.tabs.gharkulFormLabel || 'घरकुल व ग्रामपंचायत विभाग'
      ),
      shoksandeshEnabled: toBool(t.shoksandeshEnabled, true),
      shoksandeshLabel: clampStr(
        t.shoksandeshLabel,
        180,
        DEFAULT_ADMIN_SETTINGS.tabs.shoksandeshLabel || 'शोकसंदेश पत्रिका मेकर'
      ),
      resumeEnabled: toBool(t.resumeEnabled, true),
      resumeLabel: clampStr(
        t.resumeLabel,
        180,
        DEFAULT_ADMIN_SETTINGS.tabs.resumeLabel || '९. रेझ्युमे / बायोडाटा मेकर (A4 + फोटो)'
      ),
      digitalToolsEnabled: toBool(t.digitalToolsEnabled, true),
      digitalToolsLabel: clampStr(
        t.digitalToolsLabel,
        180,
        DEFAULT_ADMIN_SETTINGS.tabs.digitalToolsLabel
      ),
      tabCenter: clampStr(t.tabCenter, 80, DEFAULT_ADMIN_SETTINGS.tabs.tabCenter),
      tabApplicant: clampStr(t.tabApplicant, 80, DEFAULT_ADMIN_SETTINGS.tabs.tabApplicant),
      tabFamily: clampStr(t.tabFamily, 80, DEFAULT_ADMIN_SETTINGS.tabs.tabFamily),
      tabEducation: clampStr(t.tabEducation, 80, DEFAULT_ADMIN_SETTINGS.tabs.tabEducation),
      tabOther: clampStr(t.tabOther, 80, DEFAULT_ADMIN_SETTINGS.tabs.tabOther),
      tabVanshaval: clampStr(t.tabVanshaval, 80, DEFAULT_ADMIN_SETTINGS.tabs.tabVanshaval),
      tabSignatures: clampStr(t.tabSignatures, 80, DEFAULT_ADMIN_SETTINGS.tabs.tabSignatures),
      tabIncome: clampStr(t.tabIncome, 80, DEFAULT_ADMIN_SETTINGS.tabs.tabIncome),
      tabSelfDecl: clampStr(t.tabSelfDecl, 80, DEFAULT_ADMIN_SETTINGS.tabs.tabSelfDecl),
      tabPanCard: clampStr(t.tabPanCard, 80, DEFAULT_ADMIN_SETTINGS.tabs.tabPanCard),
    },
    adsense: {
      enabled: toBool(ad.enabled, true),
      publisherId: clampStr(ad.publisherId, 80, ''),
      showTopBanner: toBool(ad.showTopBanner, true),
      showSidebarBanner: toBool(ad.showSidebarBanner, true),
      showBottomBanner: toBool(ad.showBottomBanner, true),
      topAdSlot: clampStr(ad.topAdSlot, 40, ''),
      sidebarAdSlot: clampStr(ad.sidebarAdSlot, 40, ''),
      bottomAdSlot: clampStr(ad.bottomAdSlot, 40, ''),
    },
    textOverrides: {
      governmentTitle: clampStr(to.governmentTitle, 160, 'महाराष्ट्र शासन'),
      affidavitTitle: clampStr(to.affidavitTitle, 160, 'स्वयं घोषणापत्र'),
      vanshavalTitle: clampStr(to.vanshavalTitle, 160, 'नमुना ३ (वंशावळ)'),
      submitButtonText: clampStr(to.submitButtonText, 80, 'जतन करा'),
      printButtonText: clampStr(to.printButtonText, 120, 'PDF डाउनलोड / प्रिंट'),
    },
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };
}

export async function fetchPublicPortalConfig(): Promise<Record<string, any> | null> {
  const path = 'portalConfig/public';
  try {
    const snap = await getDoc(doc(db, 'portalConfig', 'public'));
    if (!snap.exists()) return null;
    return snap.data() as Record<string, any>;
  } catch (error) {
    // Log structured error context without crashing unauthenticated public visitors if rules/quota block
    console.warn('Firestore config fetch fallback:', error instanceof Error ? error.message : String(error));
    return null;
  }
}

export async function savePublicPortalConfig(settings: AdminSettings): Promise<void> {
  const user = auth.currentUser;
  if (!user || !isVerifiedAdminUser(user)) {
    throw new Error('क्लाउड डेटाबेसमध्ये सेव्ह करण्यासाठी कृपया Admin Google खात्याने लॉगिन करा.');
  }
  const path = 'portalConfig/public';
  const payload = buildPublicPortalConfigPayload(settings, user.uid);
  try {
    await setDoc(doc(db, 'portalConfig', 'public'), payload);
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === 'permission-denied') {
      try {
        await user.getIdToken(true);
        await setDoc(doc(db, 'portalConfig', 'public'), buildPublicPortalConfigPayload(settings, user.uid));
        return;
      } catch (retryError) {
        handleFirestoreError(retryError, OperationType.WRITE, path);
      }
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchSubscribedCentersFromCloud(): Promise<SubscribedCenter[]> {
  const user = auth.currentUser;
  if (!user || !isVerifiedAdminUser(user)) return [];
  const path = 'subscribedCenters';
  try {
    const q = query(collection(db, path), limit(500));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, any>;
      return {
        id: String(data.id || d.id),
        password: String(data.password || ''),
        centerName: String(data.centerName || ''),
        ownerName: String(data.ownerName || ''),
        mobile: String(data.mobile || ''),
        village: String(data.village || ''),
        taluka: String(data.taluka || ''),
        district: String(data.district || ''),
        plan: (['monthly', 'quarterly', 'yearly', 'lifetime'].includes(data.plan)
          ? data.plan
          : 'monthly') as SubscribedCenter['plan'],
        amountPaid: Number(data.amountPaid || 0),
        utrNumber: String(data.utrNumber || ''),
        registeredAt: String(data.registeredAt || ''),
        expiresAt: String(data.expiresAt || ''),
        status: (['active', 'pending', 'suspended'].includes(data.status)
          ? data.status
          : 'active') as SubscribedCenter['status'],
        lastLoginAt: data.lastLoginAt ? String(data.lastLoginAt) : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function syncSubscribedCentersToCloud(
  prevCenters: SubscribedCenter[],
  nextCenters: SubscribedCenter[]
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !isVerifiedAdminUser(user)) return;

  const nextIds = new Set(nextCenters.map((c) => c.id));
  const prevById = new Map(prevCenters.map((c) => [c.id, c]));

  // Delete removed centers
  for (const prev of prevCenters) {
    if (!nextIds.has(prev.id) && ID_PATTERN.test(prev.id)) {
      const docPath = `subscribedCenters/${prev.id}`;
      try {
        await deleteDoc(doc(db, 'subscribedCenters', prev.id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, docPath);
      }
    }
  }

  // Upsert only created or modified centers (saves write units!)
  for (const c of nextCenters) {
    if (!ID_PATTERN.test(c.id)) continue;
    const prev = prevById.get(c.id);
    if (prev && JSON.stringify(prev) === JSON.stringify(c)) continue;

    const docPath = `subscribedCenters/${c.id}`;
    const payload: Record<string, any> = {
      id: clampStr(c.id, 64),
      password: clampStr(c.password, 128) || 'changeMe',
      centerName: clampStr(c.centerName, 200) || 'Service Center',
      ownerName: clampStr(c.ownerName, 150) || 'Operator',
      mobile: clampStr(c.mobile, 25) || '0000000000',
      village: clampStr(c.village, 120),
      taluka: clampStr(c.taluka, 120),
      district: clampStr(c.district, 120),
      plan: ['monthly', 'quarterly', 'yearly', 'lifetime'].includes(c.plan) ? c.plan : 'monthly',
      amountPaid: clampNum(c.amountPaid, 0, 500000, 0),
      utrNumber: clampStr(c.utrNumber, 80),
      registeredAt: clampStr(prev?.registeredAt || c.registeredAt, 64) || new Date().toISOString(),
      expiresAt: clampStr(c.expiresAt, 64),
      status: ['active', 'pending', 'suspended'].includes(c.status) ? c.status : 'active',
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    };
    if (c.lastLoginAt) {
      payload.lastLoginAt = clampStr(c.lastLoginAt, 64);
    }
    try {
      await setDoc(doc(db, 'subscribedCenters', c.id), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, docPath);
    }
  }
}

// ---- Customer Form / Tool Request Inbox ----
export type FormRequestCategory = 'gov_form' | 'digital_tool' | 'correction' | 'other';
export type FormRequestStatus = 'new' | 'in_progress' | 'done';

export interface FormRequestItem {
  id: string;
  title: string;
  category: FormRequestCategory;
  details: string;
  requesterName: string;
  requesterMobile: string;
  status: FormRequestStatus;
  createdAtMs: number;
}

export async function submitFormRequestToCloud(input: {
  title: string;
  category: FormRequestCategory;
  details: string;
  requesterName: string;
  requesterMobile: string;
}): Promise<string> {
  const title = clampStr(input.title.trim(), 160);
  if (title.length < 3) {
    throw new Error('कृपया फॉर्म किंवा टूलचे नाव किमान ३ अक्षरे लिहा.');
  }
  const category: FormRequestCategory = ['gov_form', 'digital_tool', 'correction', 'other'].includes(
    input.category
  )
    ? input.category
    : 'gov_form';
  const details = clampStr(input.details.trim(), 800);
  const requesterName = clampStr(input.requesterName.trim(), 120);
  const cleanMobile = input.requesterMobile.replace(/[^\d+\-\s]/g, '').trim();
  const requesterMobile = clampStr(cleanMobile, 20);

  const rand = Math.random().toString(36).slice(2, 8);
  const id = `REQ-${Date.now()}-${rand}`;
  const path = `formRequests/${id}`;
  try {
    await setDoc(doc(db, 'formRequests', id), {
      id,
      title,
      category,
      details,
      requesterName,
      requesterMobile,
      status: 'new',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchFormRequestsFromCloud(): Promise<FormRequestItem[]> {
  const user = auth.currentUser;
  if (!user || !isVerifiedAdminUser(user)) return [];
  const path = 'formRequests';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => {
      const data = d.data() as Record<string, any>;
      const rawTs = data.createdAt;
      const createdAtMs =
        rawTs && typeof rawTs.toMillis === 'function'
          ? rawTs.toMillis()
          : typeof rawTs === 'number'
          ? rawTs
          : 0;
      const cat: FormRequestCategory = ['gov_form', 'digital_tool', 'correction', 'other'].includes(
        data.category
      )
        ? data.category
        : 'other';
      const status: FormRequestStatus = ['new', 'in_progress', 'done'].includes(data.status)
        ? data.status
        : 'new';
      return {
        id: String(data.id || d.id),
        title: String(data.title || ''),
        category: cat,
        details: String(data.details || ''),
        requesterName: String(data.requesterName || ''),
        requesterMobile: String(data.requesterMobile || ''),
        status,
        createdAtMs,
      };
    });
    return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateFormRequestStatusInCloud(
  id: string,
  status: FormRequestStatus
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !isVerifiedAdminUser(user)) {
    throw new Error('कृपया प्रथम अधिकृत Admin Google खात्याने लॉगिन करा.');
  }
  if (!ID_PATTERN.test(id)) return;
  const path = `formRequests/${id}`;
  try {
    await updateDoc(doc(db, 'formRequests', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFormRequestFromCloud(id: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !isVerifiedAdminUser(user)) {
    throw new Error('कृपया प्रथम अधिकृत Admin Google खात्याने लॉगिन करा.');
  }
  if (!ID_PATTERN.test(id)) return;
  const path = `formRequests/${id}`;
  try {
    await deleteDoc(doc(db, 'formRequests', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Customer Registration, Login & MixPay Auto-Subscription ----

export type SubscriptionPlanId = 'monthly' | 'quarterly' | 'yearly' | 'lifetime';

export interface CustomerAccountRecord {
  uid: string;
  email: string;
  ownerName: string;
  centerName: string;
  mobile: string;
  village: string;
  plan: 'free' | SubscriptionPlanId;
  status: 'free' | 'active' | 'suspended';
  expiresAt: string;
  amountPaid: number;
  paymentReference: string;
  transactionId: string;
  grantedByAdmin: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export function isActiveSubscriptionRecord(account: CustomerAccountRecord | null | undefined): boolean {
  if (!account || account.status !== 'active' || account.plan === 'free') return false;
  if (account.plan === 'lifetime') return true;
  if (!account.expiresAt) return false;
  const expMs = new Date(account.expiresAt).getTime();
  return Number.isFinite(expMs) && expMs > Date.now();
}

export function computePlanExpiryIso(
  plan: SubscriptionPlanId,
  existingExpiresAt?: string
): string {
  const now = new Date();
  let base = now;
  if (existingExpiresAt) {
    const prev = new Date(existingExpiresAt);
    if (!Number.isNaN(prev.getTime()) && prev.getTime() > now.getTime()) {
      base = prev;
    }
  }
  const expiry = new Date(base.getTime());
  if (plan === 'monthly') {
    expiry.setDate(expiry.getDate() + 30);
  } else if (plan === 'quarterly') {
    expiry.setDate(expiry.getDate() + 90);
  } else if (plan === 'yearly') {
    expiry.setDate(expiry.getDate() + 365);
  } else {
    expiry.setFullYear(now.getFullYear() + 25);
  }
  return expiry.toISOString();
}

export type SubscriptionDurationUnit = 'day' | 'month' | 'year';

/**
 * Safely increases or decreases a subscription expiry ISO string by exact days,
 * months, or years (clamping month-end dates like Jan 31 + 1 month -> Feb 28/29).
 * - When adding (amount > 0): extends from existing expiry if still in the future, else from now.
 * - When reducing (amount < 0): subtracts from existing expiry (or now if empty/invalid).
 */
export function adjustExpiryDateIso(
  existingExpiresAt: string | undefined,
  amount: number,
  unit: SubscriptionDurationUnit
): string {
  const delta = Math.trunc(Number(amount) || 0);
  const now = new Date();
  let base = now;

  if (existingExpiresAt) {
    const parsed = new Date(existingExpiresAt);
    if (!Number.isNaN(parsed.getTime())) {
      if (delta >= 0) {
        base = parsed.getTime() > now.getTime() ? parsed : now;
      } else {
        base = parsed;
      }
    }
  }

  const next = new Date(base.getTime());
  if (unit === 'day') {
    next.setDate(next.getDate() + delta);
  } else if (unit === 'month') {
    const origDay = next.getDate();
    next.setDate(1);
    next.setMonth(next.getMonth() + delta);
    const maxDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
    next.setDate(Math.min(origDay, maxDay));
  } else {
    const origDay = next.getDate();
    const origMonth = next.getMonth();
    next.setDate(1);
    next.setFullYear(next.getFullYear() + delta);
    next.setMonth(origMonth);
    const maxDay = new Date(next.getFullYear(), origMonth + 1, 0).getDate();
    next.setDate(Math.min(origDay, maxDay));
  }
  return next.toISOString();
}

function mapCustomerAccountDoc(id: string, data: Record<string, any>): CustomerAccountRecord {
  const toMs = (raw: any) =>
    raw && typeof raw.toMillis === 'function'
      ? raw.toMillis()
      : typeof raw === 'number'
      ? raw
      : 0;
  const plan = ['free', 'monthly', 'quarterly', 'yearly', 'lifetime'].includes(data.plan)
    ? data.plan
    : 'free';
  const status = ['free', 'active', 'suspended'].includes(data.status)
    ? data.status
    : 'free';
  return {
    uid: String(data.uid || id),
    email: String(data.email || ''),
    ownerName: String(data.ownerName || ''),
    centerName: String(data.centerName || ''),
    mobile: String(data.mobile || ''),
    village: String(data.village || ''),
    plan,
    status,
    expiresAt: String(data.expiresAt || ''),
    amountPaid: Number(data.amountPaid || 0),
    paymentReference: String(data.paymentReference || ''),
    transactionId: String(data.transactionId || ''),
    grantedByAdmin: Boolean(data.grantedByAdmin),
    createdAtMs: toMs(data.createdAt),
    updatedAtMs: toMs(data.updatedAt),
  };
}

export async function signInCustomerWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function registerCustomerWithEmail(
  email: string,
  password: string,
  displayName: string
): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName.trim()) {
    try {
      await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 100) });
    } catch {
      // non-fatal
    }
  }
  return cred.user;
}

export async function signInCustomerWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function resetCustomerPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutCustomer(): Promise<void> {
  await signOut(auth);
}

export async function fetchCustomerAccount(uid: string): Promise<CustomerAccountRecord | null> {
  if (!ID_PATTERN.test(uid)) return null;
  const path = `customerAccounts/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'customerAccounts', uid));
    if (!snap.exists()) return null;
    return mapCustomerAccountDoc(snap.id, snap.data() as Record<string, any>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCustomerProfile(
  user: User,
  profile: {
    ownerName: string;
    centerName: string;
    mobile: string;
    village: string;
  }
): Promise<CustomerAccountRecord> {
  const uid = user.uid;
  const path = `customerAccounts/${uid}`;
  const cleanEmail = clampStr((user.email || '').trim(), 200);
  const cleanOwner = clampStr(profile.ownerName.trim() || user.displayName || '', 150);
  const cleanCenter = clampStr(profile.centerName.trim(), 200);
  const cleanMobile = clampStr(profile.mobile.replace(/[^\d+\-\s]/g, '').trim(), 20);
  const cleanVillage = clampStr(profile.village.trim(), 120);

  try {
    const existingSnap = await getDoc(doc(db, 'customerAccounts', uid));
    if (!existingSnap.exists()) {
      const payload = {
        uid,
        email: cleanEmail,
        ownerName: cleanOwner,
        centerName: cleanCenter,
        mobile: cleanMobile,
        village: cleanVillage,
        plan: 'free' as const,
        status: 'free' as const,
        expiresAt: '',
        amountPaid: 0,
        paymentReference: '',
        transactionId: '',
        grantedByAdmin: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'customerAccounts', uid), payload);
      return mapCustomerAccountDoc(uid, { ...payload, createdAt: Date.now(), updatedAt: Date.now() });
    }
    const prev = mapCustomerAccountDoc(existingSnap.id, existingSnap.data() as Record<string, any>);
    const updatePayload = {
      email: cleanEmail || prev.email,
      ownerName: cleanOwner,
      centerName: cleanCenter,
      mobile: cleanMobile,
      village: cleanVillage,
      updatedAt: serverTimestamp(),
    };
    await updateDoc(doc(db, 'customerAccounts', uid), updatePayload);
    return {
      ...prev,
      email: cleanEmail || prev.email,
      ownerName: cleanOwner,
      centerName: cleanCenter,
      mobile: cleanMobile,
      village: cleanVillage,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function activateCustomerSubscription(
  user: User,
  activation: {
    plan: SubscriptionPlanId;
    amountPaid: number;
    paymentReference: string;
    transactionId: string;
    ownerName?: string;
    centerName?: string;
    mobile?: string;
    village?: string;
  }
): Promise<CustomerAccountRecord> {
  const uid = user.uid;
  const path = `customerAccounts/${uid}`;
  if (!/^ms-[a-zA-Z0-9_-]{4,80}$/.test(activation.paymentReference)) {
    throw new Error('अवैध पेमेंट रेफरन्स आढळला.');
  }
  try {
    const existingSnap = await getDoc(doc(db, 'customerAccounts', uid));
    const prev = existingSnap.exists()
      ? mapCustomerAccountDoc(existingSnap.id, existingSnap.data() as Record<string, any>)
      : null;

    const expiresAt = computePlanExpiryIso(
      activation.plan,
      prev?.status === 'active' ? prev.expiresAt : undefined
    );
    const cleanEmail = clampStr((user.email || prev?.email || '').trim(), 200);
    const cleanOwner = clampStr((activation.ownerName || prev?.ownerName || user.displayName || '').trim(), 150);
    const cleanCenter = clampStr((activation.centerName || prev?.centerName || '').trim(), 200);
    const cleanMobile = clampStr((activation.mobile || prev?.mobile || '').replace(/[^\d+\-\s]/g, '').trim(), 20);
    const cleanVillage = clampStr((activation.village || prev?.village || '').trim(), 120);
    const cleanAmount = Math.max(1, Math.min(500000, Math.round(Number(activation.amountPaid || 0) * 100) / 100));
    const cleanTxId = clampStr((activation.transactionId || '').trim(), 64);

    if (!prev) {
      const payload = {
        uid,
        email: cleanEmail,
        ownerName: cleanOwner,
        centerName: cleanCenter,
        mobile: cleanMobile,
        village: cleanVillage,
        plan: activation.plan,
        status: 'active' as const,
        expiresAt,
        amountPaid: cleanAmount,
        paymentReference: activation.paymentReference,
        transactionId: cleanTxId,
        grantedByAdmin: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'customerAccounts', uid), payload);
      return mapCustomerAccountDoc(uid, { ...payload, createdAt: Date.now(), updatedAt: Date.now() });
    }

    const updatePayload = {
      email: cleanEmail,
      ownerName: cleanOwner,
      centerName: cleanCenter,
      mobile: cleanMobile,
      village: cleanVillage,
      plan: activation.plan,
      status: 'active' as const,
      expiresAt,
      amountPaid: cleanAmount,
      paymentReference: activation.paymentReference,
      transactionId: cleanTxId,
      updatedAt: serverTimestamp(),
    };
    await updateDoc(doc(db, 'customerAccounts', uid), updatePayload);
    return {
      ...prev,
      ...updatePayload,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAllCustomerAccountsForAdmin(): Promise<CustomerAccountRecord[]> {
  const user = auth.currentUser;
  if (!user || !isVerifiedAdminUser(user)) return [];
  const path = 'customerAccounts';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => mapCustomerAccountDoc(d.id, d.data() as Record<string, any>));
    return list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateCustomerAccount(
  uid: string,
  patch: Partial<Pick<CustomerAccountRecord, 'plan' | 'status' | 'expiresAt' | 'grantedByAdmin'>>
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !isVerifiedAdminUser(user)) {
    throw new Error('कृपया प्रथम अधिकृत Admin Google खात्याने लॉगिन करा.');
  }
  if (!ID_PATTERN.test(uid)) return;
  const path = `customerAccounts/${uid}`;
  try {
    await updateDoc(doc(db, 'customerAccounts', uid), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteCustomerAccount(uid: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !isVerifiedAdminUser(user)) {
    throw new Error('कृपया प्रथम अधिकृत Admin Google खात्याने लॉगिन करा.');
  }
  if (!ID_PATTERN.test(uid)) return;
  const path = `customerAccounts/${uid}`;
  try {
    await deleteDoc(doc(db, 'customerAccounts', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
