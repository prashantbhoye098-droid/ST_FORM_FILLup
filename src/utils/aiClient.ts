export interface AiStatusResponse {
  configured: boolean;
  model: string;
}

export interface AiOcrResponse {
  ok: boolean;
  text: string;
  model: string;
  error?: string;
}

export interface AiApplicationResult {
  toTitle: string;
  toAddress: string;
  subject: string;
  body: string;
}

export interface AiResumeResult {
  summary: string;
  experience: string;
  skills: string;
  declaration: string;
}

export interface AiPosterResult {
  headline: string;
  subheadline: string;
  bullets: string[];
  offerText: string;
}

export interface AiPhotoCheckResult {
  score: number;
  status: 'pass' | 'warning' | 'fail';
  summary: string;
  checks: Array<{ label: string; ok: boolean; note: string }>;
  tips: string[];
}

async function postAiJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    data = {};
  }
  if (!res.ok) {
    const errMsg =
      typeof data.error === 'string' && data.error.trim()
        ? data.error
        : `AI सेवेकडून त्रुटी आली (${res.status}).`;
    throw new Error(errMsg);
  }
  return data as T;
}

export async function getAiStatus(): Promise<AiStatusResponse> {
  const res = await fetch('/api/ai/status');
  if (!res.ok) return { configured: false, model: '' };
  return (await res.json()) as AiStatusResponse;
}

export async function runAiOcr(
  imageBase64: string,
  mimeType = 'image/jpeg',
  mode: 'text' | 'structured_doc' = 'structured_doc'
): Promise<string> {
  const data = await postAiJson<AiOcrResponse>('/api/ai/ocr', { imageBase64, mimeType, mode });
  return data.text || '';
}

export async function runAiWriter<T>(
  task: 'application' | 'resume' | 'poster' | 'enhance_text',
  details: string,
  language: 'marathi' | 'english' = 'marathi'
): Promise<T> {
  const data = await postAiJson<{ ok: boolean; result: T }>('/api/ai/write', {
    task,
    details,
    language,
  });
  return data.result;
}

export async function runAiPhotoCheck(
  imageBase64: string,
  mimeType = 'image/jpeg',
  purpose: 'passport' | 'pan' | 'exam' = 'passport'
): Promise<AiPhotoCheckResult> {
  const data = await postAiJson<{ ok: boolean; result: AiPhotoCheckResult }>('/api/ai/photo-check', {
    imageBase64,
    mimeType,
    purpose,
  });
  return data.result;
}

export type AiTranslateDirection = 'mr-to-en' | 'en-to-mr' | 'polish-mr' | 'polish-en';
export type AiTranslateTone = 'official' | 'simple' | 'legal';

export async function runAiTranslate(
  text: string,
  direction: AiTranslateDirection,
  tone: AiTranslateTone = 'official'
): Promise<string> {
  const data = await postAiJson<{ ok: boolean; translatedText: string }>('/api/ai/translate', {
    text,
    direction,
    tone,
  });
  return data.translatedText || '';
}

export interface AiDocDetectResult {
  found: boolean;
  docType: 'aadhaar_front' | 'aadhaar_back' | 'pan' | 'voter' | 'dl' | 'id_card' | 'document' | 'other';
  corners: [
    { x: number; y: number },
    { x: number; y: number },
    { x: number; y: number },
    { x: number; y: number },
  ];
  rotationDeg: 0 | 90 | 180 | 270;
  confidence: number;
  note: string;
}

export async function runAiDetectDoc(
  imageBase64: string,
  mimeType = 'image/jpeg',
  hint: 'document' | 'id_card' = 'document',
  timeoutMs = 4500
): Promise<AiDocDetectResult> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch('/api/ai/detect-doc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64, mimeType, hint }),
      signal: controller.signal,
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok || !data.result) {
      throw new Error(typeof data.error === 'string' ? data.error : 'Detect failed');
    }
    return data.result as AiDocDetectResult;
  } finally {
    window.clearTimeout(timer);
  }
}

export interface FarmerLandRow {
  state: string;
  district: string;
  subDistrict: string;
  village: string;
  gatNo: string;
  khataNo: string;
  ownerName: string;
  ownerType: string;
  shareType: string;
  totalArea: string;
  assignedArea: string;
}

export interface ParsedFarmerData {
  isFarmerForm: boolean;
  farmerId: string;
  enrollmentNo: string;
  nameEn: string;
  nameMr: string;
  gender: string;
  caste: string;
  dob: string;
  age: string;
  identifierNameEn: string;
  identifierNameMr: string;
  mobile: string;
  email: string;
  aadhaar: string;
  addressEn: string;
  addressMr: string;
  farmerType: string;
  occupation: string;
  registrationDate: string;
  totalAreaHectare: string;
  totalLands: string;
  lands: FarmerLandRow[];
  photoBox: {
    found: boolean;
    x: number;
    y: number;
    w: number;
    h: number;
  };
}

export async function runAiParseFarmerPdf(
  imageBase64: string,
  mimeType = 'image/jpeg',
  datePageBase64?: string,
  datePageMimeType = 'image/jpeg'
): Promise<ParsedFarmerData> {
  const data = await postAiJson<{ ok: boolean; result: ParsedFarmerData }>('/api/ai/parse-farmer-pdf', {
    imageBase64,
    mimeType,
    datePageBase64,
    datePageMimeType,
  });
  return data.result;
}

/** Downscales a data URL image so it stays crisp for OCR/vision while comfortably under 4MB JSON limit. */
export async function prepareImageForAi(
  dataUrl: string,
  maxDimension = 1600,
  quality = 0.86
): Promise<{ dataUrl: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context उपलब्ध नाही.'));
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      resolve({ dataUrl: canvas.toDataURL('image/jpeg', quality), mimeType: 'image/jpeg' });
    };
    img.onerror = () => reject(new Error('फोटो लोड करता आला नाही.'));
    img.src = dataUrl;
  });
}
