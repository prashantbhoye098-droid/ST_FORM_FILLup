import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage } from 'node:http';
import { getHeaderValue } from './mixpay.js';

export interface StoredAdminCredential {
  adminId: string;
  salt: string;
  hash: string;
  updatedAt: string;
}

export interface StoredCenter {
  id: string;
  password: string;
  centerName: string;
  ownerName: string;
  mobile: string;
  village: string;
  taluka: string;
  district: string;
  plan: 'monthly' | 'quarterly' | 'yearly' | 'lifetime';
  amountPaid: number;
  utrNumber: string;
  registeredAt: string;
  expiresAt: string;
  status: 'active' | 'pending' | 'suspended';
  lastLoginAt?: string;
}

export interface PortalStoreData {
  adminCredential: StoredAdminCredential | null;
  settings: Record<string, any> | null;
  centers: StoredCenter[];
  updatedAt: string;
}

const DEFAULT_STORE: PortalStoreData = {
  adminCredential: null,
  settings: null,
  centers: [],
  updatedAt: '',
};

const isServerlessEphemeral = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const LOCAL_STORE_PATH = path.resolve(process.cwd(), 'data', 'portal-store.json');
const TMP_STORE_PATH = '/tmp/mauli-portal-store.json';

export function getStorageMode(): 'file' | 'ephemeral' {
  return isServerlessEphemeral ? 'ephemeral' : 'file';
}

function getStorePath(): string {
  return isServerlessEphemeral ? TMP_STORE_PATH : LOCAL_STORE_PATH;
}

// Keep in-memory fallback synchronized for warm processes
let memoryStore: PortalStoreData | null = null;

// Session signing key strictly from env or cryptographically random in-memory fallback
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');
function getSessionSecret(): string {
  return (process.env.ADMIN_SESSION_SECRET || '').trim() || EPHEMERAL_SESSION_SECRET;
}

export function readPortalStore(): PortalStoreData {
  const storePath = getStorePath();
  try {
    if (fs.existsSync(storePath)) {
      const raw = fs.readFileSync(storePath, 'utf8');
      if (raw.trim()) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          memoryStore = {
            adminCredential: parsed.adminCredential || null,
            settings: parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : null,
            centers: Array.isArray(parsed.centers) ? parsed.centers : [],
            updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
          };
          return memoryStore;
        }
      }
    }
  } catch (err) {
    console.warn('Portal store read warning:', err instanceof Error ? err.message : 'unknown');
  }

  if (memoryStore) return memoryStore;
  return { ...DEFAULT_STORE };
}

export function writePortalStore(next: PortalStoreData): void {
  next.updatedAt = new Date().toISOString();
  memoryStore = next;

  const storePath = getStorePath();
  try {
    const dir = path.dirname(storePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmpPath = `${storePath}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(next, null, 2), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmpPath, storePath);
  } catch (err) {
    console.warn('Portal store persist warning:', err instanceof Error ? err.message : 'unknown');
  }
}

export function hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

export function verifyPasswordAgainstHash(password: string, salt: string, expectedHex: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function constantTimeStringEqual(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function getAdminAuthStatus() {
  const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
  const envAdminId = (process.env.ADMIN_ID || 'admin').trim() || 'admin';
  if (envPassword) {
    return {
      configuredViaEnv: true,
      needsSetup: false,
      adminIdHint: envAdminId,
      storageMode: getStorageMode(),
    };
  }
  const store = readPortalStore();
  if (store.adminCredential?.hash && store.adminCredential?.salt) {
    return {
      configuredViaEnv: false,
      needsSetup: false,
      adminIdHint: store.adminCredential.adminId || 'admin',
      storageMode: getStorageMode(),
    };
  }
  return {
    configuredViaEnv: false,
    needsSetup: true,
    adminIdHint: 'admin',
    storageMode: getStorageMode(),
  };
}

export function verifyAdminCredentials(enteredId: string, enteredPassword: string): { ok: boolean; adminId: string } {
  const normalizedId = enteredId.trim().toLowerCase();
  const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
  const envAdminId = (process.env.ADMIN_ID || 'admin').trim() || 'admin';

  // Configured env ADMIN_PASSWORD always overrides any claimed fallback hash
  if (envPassword) {
    const idOk = !normalizedId || constantTimeStringEqual(normalizedId, envAdminId.toLowerCase());
    const passOk = constantTimeStringEqual(enteredPassword, envPassword);
    return { ok: idOk && passOk, adminId: envAdminId };
  }

  const store = readPortalStore();
  if (!store.adminCredential) {
    return { ok: false, adminId: '' };
  }
  const storedId = (store.adminCredential.adminId || 'admin').trim();
  const idOk = !normalizedId || constantTimeStringEqual(normalizedId, storedId.toLowerCase());
  const passOk = verifyPasswordAgainstHash(enteredPassword, store.adminCredential.salt, store.adminCredential.hash);
  return { ok: idOk && passOk, adminId: storedId };
}

export function issueAdminToken(adminId: string, ttlMs = 24 * 60 * 60 * 1000): string {
  const now = Date.now();
  const payload = Buffer.from(
    JSON.stringify({ sub: adminId, iat: now, exp: now + ttlMs }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyAdminToken(token: string | undefined): { valid: boolean; adminId?: string } {
  if (!token || typeof token !== 'string') return { valid: false };
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [payload, sig] = parts;
  if (!payload || !sig) return { valid: false };

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return { valid: false };
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded || typeof decoded.exp !== 'number' || Date.now() > decoded.exp) {
      return { valid: false };
    }
    if (typeof decoded.sub !== 'string' || !decoded.sub.trim()) {
      return { valid: false };
    }
    return { valid: true, adminId: decoded.sub };
  } catch {
    return { valid: false };
  }
}

export function requireAdminRequest(req: IncomingMessage): { ok: boolean; adminId?: string } {
  const authHeader = getHeaderValue(req.headers, 'authorization') || '';
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  if (!match) return { ok: false };
  const verified = verifyAdminToken(match[1].trim());
  return verified.valid ? { ok: true, adminId: verified.adminId } : { ok: false };
}

const clampStr = (val: unknown, maxLen: number, fallback = ''): string => {
  if (typeof val !== 'string') return fallback.slice(0, maxLen);
  return val.slice(0, maxLen);
};

const clampNum = (val: unknown, min: number, max: number, fallback: number): number => {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
};

const isBool = (val: unknown, fallback = false): boolean =>
  typeof val === 'boolean' ? val : fallback;

/**
 * Strictly allowlists and sanitizes public non-secret portal settings.
 * Never allows adminPassword, adminId, MIXPAY_KEY, or unknown shadow keys.
 */
export function sanitizePublicSettings(raw: unknown): Record<string, any> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const src = raw as Record<string, any>;
  const w = src.watermark && typeof src.watermark === 'object' ? src.watermark : {};
  const p = src.payment && typeof src.payment === 'object' ? src.payment : {};
  const f = p.docFees && typeof p.docFees === 'object' ? p.docFees : {};
  const m = p.mixpay && typeof p.mixpay === 'object' ? p.mixpay : {};
  const a = src.antiCopy && typeof src.antiCopy === 'object' ? src.antiCopy : {};
  const b = src.branding && typeof src.branding === 'object' ? src.branding : {};
  const h = src.headerButtons && typeof src.headerButtons === 'object' ? src.headerButtons : {};
  const an = src.announcement && typeof src.announcement === 'object' ? src.announcement : {};
  const t = src.tabs && typeof src.tabs === 'object' ? src.tabs : {};
  const ad = src.adsense && typeof src.adsense === 'object' ? src.adsense : {};
  const to = src.textOverrides && typeof src.textOverrides === 'object' ? src.textOverrides : {};

  return {
    watermark: {
      enabled: isBool(w.enabled, true),
      text: clampStr(w.text, 300),
      subText: clampStr(w.subText, 400),
      opacity: clampNum(w.opacity, 0, 1, 0.25),
      color: clampStr(w.color, 32, '#b91c1c'),
      fontSize: clampNum(w.fontSize, 8, 120, 30),
      rotation: clampNum(w.rotation, -180, 180, -30),
      antiScreenshotEnabled: isBool(w.antiScreenshotEnabled, true),
    },
    payment: {
      isPaymentSystemActive: isBool(p.isPaymentSystemActive, false),
      enforcePaidLogin: isBool(p.enforcePaidLogin, false),
      autoApproveNewRegistrations: isBool(p.autoApproveNewRegistrations, true),
      isPayPerPageActive: isBool(p.isPayPerPageActive, false),
      perPageFee: clampNum(p.perPageFee, 0, 50000, 0),
      isWalletActive: isBool(p.isWalletActive, false),
      isSubscriptionActive: isBool(p.isSubscriptionActive, false),
      monthlyPlanPrice: clampNum(p.monthlyPlanPrice, 0, 100000, 0),
      quarterlyPlanPrice: clampNum(p.quarterlyPlanPrice, 0, 100000, 0),
      yearlyPlanPrice: clampNum(p.yearlyPlanPrice, 0, 200000, 0),
      lifetimePlanPrice: clampNum(p.lifetimePlanPrice, 0, 500000, 0),
      upiId: clampStr(p.upiId, 120),
      payeeName: clampStr(p.payeeName, 200),
      customQrCodeUrl: clampStr(p.customQrCodeUrl, 500000),
      allowFreeWatermarkedPrint: isBool(p.allowFreeWatermarkedPrint, true),
      docFees: {
        stCasteFee: clampNum(f.stCasteFee, 0, 50000, 0),
        obcScFee: clampNum(f.obcScFee, 0, 50000, 0),
        incomeFee: clampNum(f.incomeFee, 0, 50000, 0),
        selfDeclFee: clampNum(f.selfDeclFee, 0, 50000, 0),
        panCardFee: clampNum(f.panCardFee, 0, 50000, 0),
      },
      enableShopQrPayment: isBool(p.enableShopQrPayment, false),
      requireStrictUtrVerification: isBool(p.requireStrictUtrVerification, false),
      mixpay: {
        enabled: isBool(m.enabled, false),
      },
    },
    antiCopy: {
      disableRightClick: isBool(a.disableRightClick, true),
      disableInspectShortcuts: isBool(a.disableInspectShortcuts, true),
      disableTextSelection: isBool(a.disableTextSelection, false),
    },
    branding: {
      portalTitle: clampStr(b.portalTitle, 200),
      portalTagline: clampStr(b.portalTagline, 300),
      headerBadgeText: clampStr(b.headerBadgeText, 100),
      headerLogoText: clampStr(b.headerLogoText, 40),
      centerName: clampStr(b.centerName, 250),
      centerAddress: clampStr(b.centerAddress, 400),
      centerContact: clampStr(b.centerContact, 60),
      supportWhatsapp: clampStr(b.supportWhatsapp, 60),
      centerLogoUrl: clampStr(b.centerLogoUrl, 300000),
      asskLogoOption: ['official_assk', 'custom_uploaded', 'csc_logo', 'none'].includes(b.asskLogoOption)
        ? b.asskLogoOption
        : 'official_assk',
      customAsskLogoUrl: clampStr(b.customAsskLogoUrl, 300000),
    },
    headerButtons: {
      showDemoButton: isBool(h.showDemoButton, true),
      showResetButton: isBool(h.showResetButton, true),
      showProfilesButton: isBool(h.showProfilesButton, true),
      showWalletButton: isBool(h.showWalletButton, false),
      showAuthButton: isBool(h.showAuthButton, false),
      showPageNavigation: isBool(h.showPageNavigation, true),
      showFormSelector: isBool(h.showFormSelector, true),
    },
    announcement: {
      enabled: isBool(an.enabled, true),
      message: clampStr(an.message, 600),
      type: ['info', 'warning', 'success'].includes(an.type) ? an.type : 'info',
    },
    tabs: {
      stFormEnabled: isBool(t.stFormEnabled, true),
      stFormLabel: clampStr(t.stFormLabel, 180),
      obcFormEnabled: isBool(t.obcFormEnabled, true),
      obcFormLabel: clampStr(t.obcFormLabel, 180),
      incomeFormEnabled: isBool(t.incomeFormEnabled, true),
      incomeFormLabel: clampStr(t.incomeFormLabel, 180),
      selfDeclFormEnabled: isBool(t.selfDeclFormEnabled, true),
      selfDeclFormLabel: clampStr(t.selfDeclFormLabel, 180),
      panFormEnabled: isBool(t.panFormEnabled, true),
      panFormLabel: clampStr(t.panFormLabel, 180),
      digitalToolsEnabled: isBool(t.digitalToolsEnabled, true),
      digitalToolsLabel: clampStr(t.digitalToolsLabel, 180),
      tabCenter: clampStr(t.tabCenter, 80),
      tabApplicant: clampStr(t.tabApplicant, 80),
      tabFamily: clampStr(t.tabFamily, 80),
      tabEducation: clampStr(t.tabEducation, 80),
      tabOther: clampStr(t.tabOther, 80),
      tabVanshaval: clampStr(t.tabVanshaval, 80),
      tabSignatures: clampStr(t.tabSignatures, 80),
      tabIncome: clampStr(t.tabIncome, 80),
      tabSelfDecl: clampStr(t.tabSelfDecl, 80),
      tabPanCard: clampStr(t.tabPanCard, 80),
    },
    adsense: {
      enabled: isBool(ad.enabled, true),
      publisherId: clampStr(ad.publisherId, 80),
      showTopBanner: isBool(ad.showTopBanner, true),
      showSidebarBanner: isBool(ad.showSidebarBanner, true),
      showBottomBanner: isBool(ad.showBottomBanner, true),
    },
    textOverrides: {
      governmentTitle: clampStr(to.governmentTitle, 160),
      affidavitTitle: clampStr(to.affidavitTitle, 160),
      vanshavalTitle: clampStr(to.vanshavalTitle, 160),
      submitButtonText: clampStr(to.submitButtonText, 80),
      printButtonText: clampStr(to.printButtonText, 120),
    },
  };
}

export function sanitizeCenters(raw: unknown): StoredCenter[] | null {
  if (!Array.isArray(raw)) return null;
  if (raw.length > 500) return null;
  const result: StoredCenter[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const c = item as Record<string, any>;
    const id = clampStr(c.id, 64).trim();
    if (!id || !/^[a-zA-Z0-9_-]{2,64}$/.test(id)) continue;
    result.push({
      id,
      password: clampStr(c.password, 128),
      centerName: clampStr(c.centerName, 200),
      ownerName: clampStr(c.ownerName, 150),
      mobile: clampStr(c.mobile, 25),
      village: clampStr(c.village, 120),
      taluka: clampStr(c.taluka, 120),
      district: clampStr(c.district, 120),
      plan: ['monthly', 'quarterly', 'yearly', 'lifetime'].includes(c.plan) ? c.plan : 'yearly',
      amountPaid: clampNum(c.amountPaid, 0, 500000, 0),
      utrNumber: clampStr(c.utrNumber, 80),
      registeredAt: clampStr(c.registeredAt, 64),
      expiresAt: clampStr(c.expiresAt, 64),
      status: ['active', 'pending', 'suspended'].includes(c.status) ? c.status : 'active',
      ...(c.lastLoginAt ? { lastLoginAt: clampStr(c.lastLoginAt, 64) } : {}),
    });
  }
  return result;
}

export async function readJsonBody(req: IncomingMessage & { body?: any }, maxBytes = 2 * 1024 * 1024): Promise<Record<string, any>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body);
  }
  if (Buffer.isBuffer(req.body) && req.body.length > 0) {
    return JSON.parse(req.body.toString('utf8'));
  }

  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) {
      throw new Error('Payload too large');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw.trim() ? JSON.parse(raw) : {};
}
