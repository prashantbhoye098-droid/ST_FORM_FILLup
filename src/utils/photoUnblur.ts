/**
 * Fast browser-based HD Photo Unblur, Edge-Preserving Denoise & Upscale Engine.
 * Designed specifically for blurry WhatsApp / low-light mobile passport photos.
 */

export type UnblurPresetId = 'off' | 'soft' | 'medium' | 'strong';

export interface UnblurOptions {
  /** Sharpening / Unblur intensity: 0..100 */
  amount: number;
  /** Light edge-preserving denoise before sharpening: 0..100 */
  denoise: number;
  /** Automatic local contrast & clarity lift: 0..100 */
  clarity: number;
  /** Target minimum width in pixels for upscaling tiny blurry photos */
  minWidth?: number;
}

export const UNBLUR_PRESETS: Array<{
  id: UnblurPresetId;
  label: string;
  sub: string;
  amount: number;
  denoise: number;
  clarity: number;
}> = [
  { id: 'off', label: 'मूळ', sub: 'बदल नाही', amount: 0, denoise: 0, clarity: 0 },
  { id: 'soft', label: 'हलका HD', sub: 'नैसर्गिक', amount: 35, denoise: 20, clarity: 15 },
  { id: 'medium', label: 'मध्यम Unblur', sub: 'शिफारस केलेले', amount: 65, denoise: 30, clarity: 28 },
  { id: 'strong', label: 'तीव्र स्पष्ट', sub: 'जास्त धूसर साठी', amount: 92, denoise: 42, clarity: 40 },
];

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/** Separable fast box blur (used to create smooth masks for unsharp masking & clarity). */
function boxBlurRgb(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number
): Float32Array {
  const len = width * height * 3;
  const tmp = new Float32Array(len);
  const out = new Float32Array(len);
  const r = Math.max(1, Math.min(8, Math.round(radius)));
  const win = r * 2 + 1;

  // Horizontal pass
  for (let y = 0; y < height; y++) {
    let sr = 0;
    let sg = 0;
    let sb = 0;
    const rowOff = y * width;
    for (let x = -r; x <= r; x++) {
      const cx = x < 0 ? 0 : x >= width ? width - 1 : x;
      const p = (rowOff + cx) * 4;
      sr += src[p];
      sg += src[p + 1];
      sb += src[p + 2];
    }
    for (let x = 0; x < width; x++) {
      const o = (rowOff + x) * 3;
      tmp[o] = sr / win;
      tmp[o + 1] = sg / win;
      tmp[o + 2] = sb / win;

      const xOut = Math.max(0, x - r);
      const xIn = Math.min(width - 1, x + r + 1);
      const pOut = (rowOff + xOut) * 4;
      const pIn = (rowOff + xIn) * 4;
      sr += src[pIn] - src[pOut];
      sg += src[pIn + 1] - src[pOut + 1];
      sb += src[pIn + 2] - src[pOut + 2];
    }
  }

  // Vertical pass
  for (let x = 0; x < width; x++) {
    let sr = 0;
    let sg = 0;
    let sb = 0;
    for (let y = -r; y <= r; y++) {
      const cy = y < 0 ? 0 : y >= height ? height - 1 : y;
      const i = (cy * width + x) * 3;
      sr += tmp[i];
      sg += tmp[i + 1];
      sb += tmp[i + 2];
    }
    for (let y = 0; y < height; y++) {
      const o = (y * width + x) * 3;
      out[o] = sr / win;
      out[o + 1] = sg / win;
      out[o + 2] = sb / win;

      const yOut = Math.max(0, y - r);
      const yIn = Math.min(height - 1, y + r + 1);
      const iOut = (yOut * width + x) * 3;
      const iIn = (yIn * width + x) * 3;
      sr += tmp[iIn] - tmp[iOut];
      sg += tmp[iIn + 1] - tmp[iOut + 1];
      sb += tmp[iIn + 2] - tmp[iOut + 2];
    }
  }

  return out;
}

/** Light edge-preserving denoise so sharpening enhances faces without amplifying noise. */
function applyLightDenoise(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  strength: number
): void {
  if (strength <= 0) return;
  const copy = new Uint8ClampedArray(data);
  const blend = Math.min(0.62, (strength / 100) * 0.62);
  const edgeThreshold = 16 + (strength / 100) * 26; // preserve sharp edges (eyes, hair, collar)

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p = (y * width + x) * 4;
      if (copy[p + 3] < 20) continue;
      const cr = copy[p];
      const cg = copy[p + 1];
      const cb = copy[p + 2];

      let wr = 0;
      let wg = 0;
      let wb = 0;
      let wSum = 0;

      const neighbors = [
        p - 4,
        p + 4,
        p - width * 4,
        p + width * 4,
      ];

      for (let k = 0; k < 4; k++) {
        const np = neighbors[k];
        if (copy[np + 3] < 20) continue;
        const diff =
          Math.abs(copy[np] - cr) * 0.3 +
          Math.abs(copy[np + 1] - cg) * 0.59 +
          Math.abs(copy[np + 2] - cb) * 0.11;
        if (diff < edgeThreshold) {
          const w = 1 - diff / edgeThreshold;
          wr += copy[np] * w;
          wg += copy[np + 1] * w;
          wb += copy[np + 2] * w;
          wSum += w;
        }
      }

      if (wSum > 0.01) {
        const ar = wr / wSum;
        const ag = wg / wSum;
        const ab = wb / wSum;
        data[p] = clampByte(cr + (ar - cr) * blend);
        data[p + 1] = clampByte(cg + (ag - cg) * blend);
        data[p + 2] = clampByte(cb + (ab - cb) * blend);
      }
    }
  }
}

/**
 * Applies high-quality upscaling (if photo is small), edge-preserving denoise,
 * and 2-scale unsharp masking (fine edges + mid-tone clarity) to recover blurry photos.
 */
export async function applyUnblurEnhance(
  imageSrc: string,
  options: UnblurOptions
): Promise<string> {
  const { amount, denoise, clarity, minWidth = 826 } = options;
  if (amount <= 0 && denoise <= 0 && clarity <= 0) return imageSrc;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('फोटो लोड करता आला नाही.'));
    el.src = imageSrc;
  });

  // Cap max working dimension for speed while upscaling tiny blurry WhatsApp thumbnails
  let targetW = img.naturalWidth;
  let targetH = img.naturalHeight;
  if (targetW < minWidth && targetW > 0) {
    const up = Math.min(2.6, minWidth / targetW);
    targetW = Math.round(targetW * up);
    targetH = Math.round(targetH * up);
  }
  const maxDim = 1600;
  if (Math.max(targetW, targetH) > maxDim) {
    const down = maxDim / Math.max(targetW, targetH);
    targetW = Math.round(targetW * down);
    targetH = Math.round(targetH * down);
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, targetW);
  canvas.height = Math.max(1, targetH);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas उपलब्ध नाही.');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = imgData.data;

  // 1. Optional gentle edge-preserving denoise
  if (denoise > 0) {
    applyLightDenoise(d, canvas.width, canvas.height, denoise);
  }

  // 2. Multi-scale unsharp mask (fine detail radius=1, facial clarity radius=4)
  const fineBlur = amount > 0 ? boxBlurRgb(d, canvas.width, canvas.height, 1) : null;
  const midBlur = clarity > 0 || amount > 40 ? boxBlurRgb(d, canvas.width, canvas.height, 4) : null;

  const fineGain = (amount / 100) * 1.45;
  const midGain = (clarity / 100) * 0.52 + (amount / 100) * 0.22;

  const total = canvas.width * canvas.height;
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    if (d[p + 3] < 20) continue;
    const b3 = i * 3;

    let r = d[p];
    let g = d[p + 1];
    let b = d[p + 2];

    if (fineBlur) {
      const dr = r - fineBlur[b3];
      const dg = g - fineBlur[b3 + 1];
      const db = b - fineBlur[b3 + 2];
      // Coring threshold prevents boosting flat skin/background compression artifacts
      const mag = Math.abs(dr) + Math.abs(dg) + Math.abs(db);
      const coring = mag < 7 ? 0.25 : 1;
      r += dr * fineGain * coring;
      g += dg * fineGain * coring;
      b += db * fineGain * coring;
    }

    if (midBlur && midGain > 0) {
      r += (d[p] - midBlur[b3]) * midGain;
      g += (d[p + 1] - midBlur[b3 + 1]) * midGain;
      b += (d[p + 2] - midBlur[b3 + 2]) * midGain;
    }

    d[p] = clampByte(r);
    d[p + 1] = clampByte(g);
    d[p + 2] = clampByte(b);
  }

  ctx.putImageData(imgData, 0, 0);

  // Preserve transparency if source is PNG (transparent background cutout!)
  const preserveAlpha = imageSrc.startsWith('data:image/png');
  return preserveAlpha ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.96);
}
