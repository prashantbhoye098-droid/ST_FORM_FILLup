import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision';

// Exact version matches installed @mediapipe/tasks-vision in package.json
const MEDIAPIPE_WASM_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm';
const SELFIE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite';

export type BgCompositeMode = 'transparent' | 'solid' | 'gradient' | 'blur' | 'image';

export interface AiSegmentationResult {
  width: number;
  height: number;
  originalCanvas: HTMLCanvasElement;
  /** Person foreground confidence in [0..1], length = width * height */
  rawMask: Float32Array;
  /** Manual brush overrides: -1 means use AI mask; [0..1] forces alpha directly */
  manualMask: Float32Array;
  /** Estimated dominant background RGB for edge color decontamination */
  borderRgb: [number, number, number];
  engine: 'mediapipe-ai' | 'studio-chroma';
}

export interface CompositeOptions {
  bgMode: BgCompositeMode;
  bgColor?: string;
  bgColor2?: string;
  gradientAngle?: number;
  blurRadius?: number;
  customBgImage?: HTMLImageElement | null;
  /** Confidence threshold [0.15..0.85] */
  threshold?: number;
  /** Feather radius in pixels [0..8] */
  feather?: number;
  /** Positive expands mask (keeps hair), negative shrinks mask (removes halos) [-4..4] */
  edgeOffset?: number;
  /** Edge halo decontamination strength [0..1] */
  decontaminate?: number;
  /** Image studio adjustments */
  brightness?: number; // -50..50
  contrast?: number; // -50..50
  saturation?: number; // -50..50
  sharpen?: number; // 0..100
}

let segmenterPromise: Promise<ImageSegmenter> | null = null;
let segmenterInstance: ImageSegmenter | null = null;

async function getAiSegmenter(onProgress?: (label: string, pct: number) => void): Promise<ImageSegmenter> {
  if (segmenterInstance) return segmenterInstance;
  if (segmenterPromise) return segmenterPromise;

  segmenterPromise = (async () => {
    onProgress?.('AI मॉडेल तयार होत आहे...', 20);
    const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_CDN);

    try {
      onProgress?.('AI Portrait Engine लोड होत आहे...', 45);
      const gpuSegmenter = await ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: SELFIE_MODEL_URL,
          delegate: 'GPU',
        },
        runningMode: 'IMAGE',
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      });
      segmenterInstance = gpuSegmenter;
      return gpuSegmenter;
    } catch {
      onProgress?.('CPU मोडमध्ये AI मॉडेल लोड होत आहे...', 55);
      const cpuSegmenter = await ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: SELFIE_MODEL_URL,
          delegate: 'CPU',
        },
        runningMode: 'IMAGE',
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      });
      segmenterInstance = cpuSegmenter;
      return cpuSegmenter;
    }
  })().catch((err) => {
    segmenterPromise = null;
    throw err;
  });

  return segmenterPromise;
}

export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('फोटो लोड होऊ शकला नाही. कृपया दुसरी फाईल निवडा.'));
    img.src = src;
  });
}

function drawWorkingCanvas(img: HTMLImageElement, maxDimension = 1400): HTMLCanvasElement {
  const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas तयार करता आला नाही.');
  ctx.drawImage(img, 0, 0, width, height);
  return canvas;
}

function estimateBorderRgb(imageData: ImageData): [number, number, number] {
  const { data, width, height } = imageData;
  let r = 0;
  let g = 0;
  let b = 0;
  let count = 0;
  const stepX = Math.max(1, Math.floor(width / 40));
  const stepY = Math.max(1, Math.floor(height / 40));
  const sample = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    if (data[i + 3] < 128) return;
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
    count++;
  };
  for (let x = 0; x < width; x += stepX) {
    sample(x, 0);
    sample(x, Math.max(0, height - 1));
  }
  for (let y = 0; y < Math.floor(height * 0.6); y += stepY) {
    sample(0, y);
    sample(Math.max(0, width - 1), y);
  }
  if (!count) return [245, 245, 245];
  return [Math.round(r / count), Math.round(g / count), Math.round(b / count)];
}

/**
 * Ensures the float mask represents foreground person = 1 and background = 0.
 * Handles both 1-channel and 2-channel MediaPipe segmentation outputs cleanly.
 */
function ensurePersonForeground(mask: Float32Array, width: number, height: number): void {
  const sampleCorners: number[] = [];
  const sampleCenter: number[] = [];
  const m = Math.max(2, Math.floor(Math.min(width, height) * 0.04));

  for (let dy = 0; dy < m; dy++) {
    for (let dx = 0; dx < m; dx++) {
      sampleCorners.push(mask[dy * width + dx]);
      sampleCorners.push(mask[dy * width + (width - 1 - dx)]);
    }
  }
  const cx = Math.floor(width / 2);
  const cy = Math.floor(height * 0.45);
  for (let dy = -m; dy <= m; dy++) {
    for (let dx = -m; dx <= m; dx++) {
      const y = Math.min(height - 1, Math.max(0, cy + dy));
      const x = Math.min(width - 1, Math.max(0, cx + dx));
      sampleCenter.push(mask[y * width + x]);
    }
  }
  const cornerAvg = sampleCorners.reduce((a, b) => a + b, 0) / Math.max(1, sampleCorners.length);
  const centerAvg = sampleCenter.reduce((a, b) => a + b, 0) / Math.max(1, sampleCenter.length);
  if (cornerAvg > centerAvg + 0.12) {
    for (let i = 0; i < mask.length; i++) {
      mask[i] = 1 - mask[i];
    }
  }
}

/** Bilinear upsample of ML mask onto full working canvas resolution. */
function bilinearResizeMask(
  src: Float32Array,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number
): Float32Array {
  if (srcW === dstW && srcH === dstH) {
    return new Float32Array(src);
  }
  const out = new Float32Array(dstW * dstH);
  const xRatio = (srcW - 1) / Math.max(1, dstW - 1);
  const yRatio = (srcH - 1) / Math.max(1, dstH - 1);

  for (let y = 0; y < dstH; y++) {
    const sy = y * yRatio;
    const y0 = Math.floor(sy);
    const y1 = Math.min(srcH - 1, y0 + 1);
    const fy = sy - y0;
    const row0 = y0 * srcW;
    const row1 = y1 * srcW;
    const outRow = y * dstW;
    for (let x = 0; x < dstW; x++) {
      const sx = x * xRatio;
      const x0 = Math.floor(sx);
      const x1 = Math.min(srcW - 1, x0 + 1);
      const fx = sx - x0;
      const top = src[row0 + x0] * (1 - fx) + src[row0 + x1] * fx;
      const bot = src[row1 + x0] * (1 - fx) + src[row1 + x1] * fx;
      out[outRow + x] = top * (1 - fy) + bot * fy;
    }
  }
  return out;
}

/**
 * Runs real MediaPipe SelfieSegmenter ML inference on any photo (room, outdoor, selfie, studio).
 * Returns the raw float mask so subsequent background/color/edge/brush changes are instant!
 */
export async function segmentPersonAi(
  imageSrc: string,
  onProgress?: (label: string, pct: number) => void,
  maxDimension = 1400
): Promise<AiSegmentationResult> {
  onProgress?.('फोटो तयार होत आहे...', 10);
  const img = await loadHtmlImage(imageSrc);
  const originalCanvas = drawWorkingCanvas(img, maxDimension);
  const { width, height } = originalCanvas;
  const ctx = originalCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas उपलब्ध नाही.');
  const imageData = ctx.getImageData(0, 0, width, height);

  const segmenter = await getAiSegmenter(onProgress);
  onProgress?.('AI व्यक्ती ओळखून बॅकग्राउंड वेगळे करत आहे...', 72);

  let rawMask: Float32Array;
  const result = segmenter.segment(originalCanvas);
  try {
    const confMasks = result.confidenceMasks;
    if (confMasks && confMasks.length > 0) {
      // If 2+ masks (0 = background, 1 = person), select index 1. Otherwise index 0.
      const chosen = confMasks.length >= 2 ? confMasks[1] : confMasks[0];
      const srcData = chosen.getAsFloat32Array();
      const resized = bilinearResizeMask(srcData, chosen.width, chosen.height, width, height);
      ensurePersonForeground(resized, width, height);
      rawMask = resized;
    } else if (result.categoryMask) {
      const cat = result.categoryMask;
      const bytes = cat.getAsUint8Array();
      const floatSrc = new Float32Array(bytes.length);
      for (let i = 0; i < bytes.length; i++) {
        floatSrc[i] = bytes[i] > 0 ? 1 : 0;
      }
      const resized = bilinearResizeMask(floatSrc, cat.width, cat.height, width, height);
      ensurePersonForeground(resized, width, height);
      rawMask = resized;
    } else {
      throw new Error('AI मास्क तयार होऊ शकला नाही.');
    }
  } finally {
    result.close();
  }

  onProgress?.('कडा स्मूथ करत आहे...', 92);
  const manualMask = new Float32Array(width * height);
  manualMask.fill(-1);

  const borderRgb = estimateBorderRgb(imageData);
  onProgress?.('पूर्ण झाले!', 100);

  return {
    width,
    height,
    originalCanvas,
    rawMask,
    manualMask,
    borderRgb,
    engine: 'mediapipe-ai',
  };
}

/**
 * Fast solid-wall chroma flood-fill mode (great for studio plain walls or non-human objects).
 * Supports custom eyedropper seed RGB and returns the same AiSegmentationResult structure for brush touch-up.
 */
export async function segmentFastChroma(
  imageSrc: string,
  tolerance = 36,
  seedRgb?: [number, number, number],
  maxDimension = 1400
): Promise<AiSegmentationResult> {
  const img = await loadHtmlImage(imageSrc);
  const originalCanvas = drawWorkingCanvas(img, maxDimension);
  const { width, height } = originalCanvas;
  const ctx = originalCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas उपलब्ध नाही.');
  const imageData = ctx.getImageData(0, 0, width, height);
  const { data } = imageData;

  const targetRgb = seedRgb || estimateBorderRgb(imageData);
  const total = width * height;
  const visited = new Uint8Array(total);
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tolSq = Math.pow(Math.max(8, tolerance) * 1.48, 2);
  const colorDistSq = (idx: number, refR: number, refG: number, refB: number) => {
    const i = idx * 4;
    const dr = data[i] - refR;
    const dg = data[i + 1] - refG;
    const db = data[i + 2] - refB;
    return 0.3 * dr * dr + 0.59 * dg * dg + 0.11 * db * db;
  };

  const tryPush = (idx: number) => {
    if (idx < 0 || idx >= total || visited[idx]) return;
    visited[idx] = 1;
    if (colorDistSq(idx, targetRgb[0], targetRgb[1], targetRgb[2]) <= tolSq) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    tryPush(x);
    tryPush((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    tryPush(y * width);
    tryPush(y * width + (width - 1));
  }

  while (head < tail) {
    const cur = queue[head++];
    const x = cur % width;
    const y = (cur - x) / width;
    if (x > 0) tryPush(cur - 1);
    if (x < width - 1) tryPush(cur + 1);
    if (y > 0) tryPush(cur - width);
    if (y < height - 1) tryPush(cur + width);
  }

  const rawMask = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    rawMask[i] = isBg[i] ? 0 : 1;
  }
  const manualMask = new Float32Array(total);
  manualMask.fill(-1);

  return {
    width,
    height,
    originalCanvas,
    rawMask,
    manualMask,
    borderRgb: targetRgb,
    engine: 'studio-chroma',
  };
}

/** Fast separable box blur on a 1-channel Float32Array. */
function blurMask(mask: Float32Array, width: number, height: number, radius: number): Float32Array {
  const r = Math.max(1, Math.min(8, Math.round(radius)));
  const temp = new Float32Array(mask.length);
  const out = new Float32Array(mask.length);
  const win = r * 2 + 1;

  // Horizontal pass
  for (let y = 0; y < height; y++) {
    const row = y * width;
    let sum = 0;
    for (let x = -r; x <= r; x++) {
      sum += mask[row + Math.min(width - 1, Math.max(0, x))];
    }
    for (let x = 0; x < width; x++) {
      temp[row + x] = sum / win;
      const removeX = Math.max(0, x - r);
      const addX = Math.min(width - 1, x + r + 1);
      sum += mask[row + addX] - mask[row + removeX];
    }
  }

  // Vertical pass
  for (let x = 0; x < width; x++) {
    let sum = 0;
    for (let y = -r; y <= r; y++) {
      sum += temp[Math.min(height - 1, Math.max(0, y)) * width + x];
    }
    for (let y = 0; y < height; y++) {
      out[y * width + x] = sum / win;
      const removeY = Math.max(0, y - r);
      const addY = Math.min(height - 1, y + r + 1);
      sum += temp[addY * width + x] - temp[removeY * width + x];
    }
  }
  return out;
}

/** Simple 3x3 morphological erode (isErode=true) or dilate (isErode=false). */
function morphMask(mask: Float32Array, width: number, height: number, isErode: boolean): Float32Array {
  const out = new Float32Array(mask.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let best = mask[y * width + x];
      const y0 = Math.max(0, y - 1);
      const y1 = Math.min(height - 1, y + 1);
      const x0 = Math.max(0, x - 1);
      const x1 = Math.min(width - 1, x + 1);
      for (let ny = y0; ny <= y1; ny++) {
        for (let nx = x0; nx <= x1; nx++) {
          const v = mask[ny * width + nx];
          if (isErode ? v < best : v > best) best = v;
        }
      }
      out[y * width + x] = best;
    }
  }
  return out;
}

/** Paints a soft circular stroke directly onto manualMask (value 0 = erase, 1 = restore). */
export function applyBrushToMask(
  seg: AiSegmentationResult,
  cx: number,
  cy: number,
  radius: number,
  mode: 'erase' | 'restore'
): void {
  const { width, height, manualMask } = seg;
  const target = mode === 'erase' ? 0 : 1;
  const r = Math.max(2, radius);
  const rSq = r * r;
  const x0 = Math.max(0, Math.floor(cx - r));
  const x1 = Math.min(width - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const y1 = Math.min(height - 1, Math.ceil(cy + r));

  for (let y = y0; y <= y1; y++) {
    const dy = y - cy;
    const row = y * width;
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      if (dx * dx + dy * dy <= rSq) {
        manualMask[row + x] = target;
      }
    }
  }
}

export function resetManualMask(seg: AiSegmentationResult): void {
  seg.manualMask.fill(-1);
}

/** Applies mild unsharp-mask sharpen directly onto RGBA Uint8ClampedArray. */
function applyUnsharpMask(data: Uint8ClampedArray, width: number, height: number, amount: number): void {
  if (amount <= 0) return;
  const strength = (amount / 100) * 1.15;
  const copy = new Uint8ClampedArray(data);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      if (copy[idx + 3] < 20) continue;
      for (let c = 0; c < 3; c++) {
        const avg =
          (copy[((y - 1) * width + x) * 4 + c] +
            copy[((y + 1) * width + x) * 4 + c] +
            copy[(y * width + x - 1) * 4 + c] +
            copy[(y * width + x + 1) * 4 + c]) *
          0.25;
        const val = copy[idx + c] + (copy[idx + c] - avg) * strength;
        data[idx + c] = val < 0 ? 0 : val > 255 ? 255 : Math.round(val);
      }
    }
  }
}

/**
 * Renders the final foreground cutout + studio background + edge feather/decontamination + photo enhance.
 */
export function renderCompositeCanvas(
  seg: AiSegmentationResult,
  options: CompositeOptions
): HTMLCanvasElement {
  const { width, height, originalCanvas, rawMask, manualMask, borderRgb } = seg;
  const threshold = options.threshold ?? 0.5;
  const feather = options.feather ?? 1.6;
  const edgeOffset = Math.round(options.edgeOffset ?? 0);
  const decontaminate = options.decontaminate ?? 0.65;
  const brightness = options.brightness ?? 0;
  const contrast = options.contrast ?? 0;
  const saturation = options.saturation ?? 0;
  const sharpen = options.sharpen ?? 0;

  // 1. Combine AI mask + manual brush overrides
  const total = width * height;
  let alpha: Float32Array = new Float32Array(total);
  const halfBand = 0.14;
  const low = Math.max(0.01, threshold - halfBand);
  const high = Math.min(0.99, threshold + halfBand);

  for (let i = 0; i < total; i++) {
    const manual = manualMask[i];
    if (manual >= 0) {
      alpha[i] = manual;
    } else {
      const m = rawMask[i];
      if (m <= low) alpha[i] = 0;
      else if (m >= high) alpha[i] = 1;
      else {
        const t = (m - low) / (high - low);
        alpha[i] = t * t * (3 - 2 * t); // smoothstep
      }
    }
  }

  // 2. Optional erode/dilate edge offset
  if (edgeOffset !== 0) {
    const steps = Math.min(4, Math.abs(edgeOffset));
    const isErode = edgeOffset < 0;
    for (let s = 0; s < steps; s++) {
      alpha = morphMask(alpha, width, height, isErode);
    }
  }

  // 3. Soft edge feather
  if (feather > 0.4) {
    alpha = blurMask(alpha, width, height, feather);
  }

  // 4. Build foreground canvas with color decontamination + adjustments
  const fgCanvas = document.createElement('canvas');
  fgCanvas.width = width;
  fgCanvas.height = height;
  const fgCtx = fgCanvas.getContext('2d', { willReadFrequently: true });
  if (!fgCtx) throw new Error('Foreground canvas उपलब्ध नाही.');

  fgCtx.drawImage(originalCanvas, 0, 0);
  const fgImg = fgCtx.getImageData(0, 0, width, height);
  const d = fgImg.data;

  const brDelta = brightness * 1.4;
  const cFactor = contrast !== 0 ? (259 * (contrast * 1.2 + 255)) / (255 * (259 - contrast * 1.2)) : 1;
  const satFactor = 1 + saturation / 65;
  const [bgR, bgG, bgB] = borderRgb;

  for (let i = 0; i < total; i++) {
    const a = alpha[i];
    const p = i * 4;
    if (a <= 0.004) {
      d[p + 3] = 0;
      continue;
    }

    let r = d[p];
    let g = d[p + 1];
    let b = d[p + 2];

    // Edge color decontamination removes white/colored background halo around hair
    if (decontaminate > 0 && a > 0.08 && a < 0.94) {
      const inv = 1 - a;
      const pull = inv * decontaminate * 0.72;
      r = Math.min(255, Math.max(0, (r - bgR * pull) / Math.max(0.28, 1 - pull)));
      g = Math.min(255, Math.max(0, (g - bgG * pull) / Math.max(0.28, 1 - pull)));
      b = Math.min(255, Math.max(0, (b - bgB * pull) / Math.max(0.28, 1 - pull)));
    }

    // Studio enhance: brightness / contrast / saturation
    if (brightness !== 0 || contrast !== 0 || saturation !== 0) {
      r = cFactor * (r + brDelta - 128) + 128;
      g = cFactor * (g + brDelta - 128) + 128;
      b = cFactor * (b + brDelta - 128) + 128;
      if (saturation !== 0) {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        r = lum + (r - lum) * satFactor;
        g = lum + (g - lum) * satFactor;
        b = lum + (b - lum) * satFactor;
      }
    }

    d[p] = r < 0 ? 0 : r > 255 ? 255 : Math.round(r);
    d[p + 1] = g < 0 ? 0 : g > 255 ? 255 : Math.round(g);
    d[p + 2] = b < 0 ? 0 : b > 255 ? 255 : Math.round(b);
    d[p + 3] = Math.min(255, Math.max(0, Math.round(a * 255)));
  }

  if (sharpen > 0) {
    applyUnsharpMask(d, width, height, sharpen);
  }
  fgCtx.putImageData(fgImg, 0, 0);

  // 5. Composite onto selected background
  const outCanvas = document.createElement('canvas');
  outCanvas.width = width;
  outCanvas.height = height;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) throw new Error('Output canvas उपलब्ध नाही.');

  if (options.bgMode === 'solid') {
    outCtx.fillStyle = options.bgColor || '#ffffff';
    outCtx.fillRect(0, 0, width, height);
  } else if (options.bgMode === 'gradient') {
    const angle = ((options.gradientAngle ?? 135) * Math.PI) / 180;
    const cx = width / 2;
    const cy = height / 2;
    const len = Math.max(width, height) * 0.72;
    const grad = outCtx.createLinearGradient(
      cx - Math.cos(angle) * len,
      cy - Math.sin(angle) * len,
      cx + Math.cos(angle) * len,
      cy + Math.sin(angle) * len
    );
    grad.addColorStop(0, options.bgColor || '#1e40af');
    grad.addColorStop(1, options.bgColor2 || '#38bdf8');
    outCtx.fillStyle = grad;
    outCtx.fillRect(0, 0, width, height);
  } else if (options.bgMode === 'blur') {
    const br = Math.max(4, Math.min(36, options.blurRadius ?? 16));
    outCtx.save();
    outCtx.filter = `blur(${br}px)`;
    // Slight overscale prevents blurred transparent borders
    outCtx.drawImage(originalCanvas, -br, -br, width + br * 2, height + br * 2);
    outCtx.restore();
  } else if (options.bgMode === 'image' && options.customBgImage) {
    const bgImg = options.customBgImage;
    const scale = Math.max(width / bgImg.width, height / bgImg.height);
    const drawW = bgImg.width * scale;
    const drawH = bgImg.height * scale;
    outCtx.drawImage(bgImg, (width - drawW) / 2, (height - drawH) / 2, drawW, drawH);
  }

  outCtx.drawImage(fgCanvas, 0, 0);
  return outCanvas;
}

/** Encodes a canvas to JPEG trying to hit <= targetKb (and crisp quality). */
export function exportCanvasToTargetKb(
  canvas: HTMLCanvasElement,
  targetKb: number,
  bgFill = '#ffffff'
): { dataUrl: string; kb: number } {
  const flat = document.createElement('canvas');
  flat.width = canvas.width;
  flat.height = canvas.height;
  const ctx = flat.getContext('2d');
  if (!ctx) return { dataUrl: canvas.toDataURL('image/jpeg', 0.9), kb: 0 };
  ctx.fillStyle = bgFill;
  ctx.fillRect(0, 0, flat.width, flat.height);
  ctx.drawImage(canvas, 0, 0);

  const calcKb = (url: string) => Math.round(((url.length - url.indexOf(',') - 1) * 0.75) / 1024);

  let lo = 0.08;
  let hi = 0.98;
  let bestUrl = flat.toDataURL('image/jpeg', 0.92);
  let bestKb = calcKb(bestUrl);
  if (bestKb <= targetKb) return { dataUrl: bestUrl, kb: bestKb };

  for (let i = 0; i < 8; i++) {
    const mid = (lo + hi) / 2;
    const candidate = flat.toDataURL('image/jpeg', mid);
    const kb = calcKb(candidate);
    if (kb <= targetKb) {
      bestUrl = candidate;
      bestKb = kb;
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return { dataUrl: bestUrl, kb: bestKb };
}
