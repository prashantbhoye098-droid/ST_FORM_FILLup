/**
 * High-performance browser-based image and PDF byte processing tools
 * Specifically designed for Maharashtra Digital Seva Kendra workflows
 */
import { applySelectiveTextSmoothToCanvas, TextSmoothOptions } from './textSmooth';

export type { TextSmoothLevel, TextSmoothOptions } from './textSmooth';

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ImageEnhanceOptions {
  brightness?: number; // 50 - 200 (default 100)
  contrast?: number; // 50 - 220 (default 100)
  saturation?: number; // 0 - 200 (default 100)
  grayscale?: boolean;
  rotateDeg?: number; // any degree
  bwThreshold?: number | null; // 0 - 255 for photocopy/xerox effect
  textSmooth?: TextSmoothOptions; // 100% free offline 1-bit Marathi/Devanagari stroke smoothing
}

export type BgPresetColor = 'white' | 'blue' | 'sky' | 'red' | 'grey' | 'transparent';

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  if (comma === -1) return 0;
  const base64Len = dataUrl.length - comma - 1;
  const padding = dataUrl.endsWith('==') ? 2 : dataUrl.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64Len * 3) / 4) - padding);
}

export function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('इमेज लोड होऊ शकली नाही'));
    img.src = src;
  });
}

export type PvcFitMode = 'smart' | 'fill' | 'contain';

/**
 * Scans inward from all 4 edges across pure blank white pixels (R,G,B >= 245)
 * to strip stray accidental white space outside a cropped card while keeping
 * every printed line, border, header, photo, and QR code 100% intact.
 */
function findContentTrimBounds(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): { x: number; y: number; w: number; h: number } | null {
  if (w < 24 || h < 24) return null;
  try {
    const { data } = ctx.getImageData(0, 0, w, h);
    const isPixelWhite = (idx: number) =>
      data[idx] >= 245 && data[idx + 1] >= 245 && data[idx + 2] >= 245;

    const rowNonWhiteRatio = (y: number) => {
      const rowOff = y * w;
      let nonWhite = 0;
      for (let x = 0; x < w; x++) {
        if (!isPixelWhite((rowOff + x) * 4)) nonWhite++;
      }
      return nonWhite / Math.max(1, w);
    };

    const colNonWhiteRatio = (x: number, y0: number, y1: number) => {
      let nonWhite = 0;
      const span = Math.max(1, y1 - y0 + 1);
      for (let y = y0; y <= y1; y++) {
        if (!isPixelWhite((y * w + x) * 4)) nonWhite++;
      }
      return nonWhite / span;
    };

    const rowHasContent = (y: number) => {
      const rowOff = y * w;
      let nonWhite = 0;
      const needed = Math.max(2, Math.floor(w * 0.004));
      for (let x = 0; x < w; x++) {
        if (!isPixelWhite((rowOff + x) * 4)) {
          nonWhite++;
          if (nonWhite >= needed) return true;
        }
      }
      return false;
    };

    const colHasContent = (x: number, y0: number, y1: number) => {
      let nonWhite = 0;
      const span = Math.max(1, y1 - y0 + 1);
      const needed = Math.max(2, Math.floor(span * 0.004));
      for (let y = y0; y <= y1; y++) {
        if (!isPixelWhite((y * w + x) * 4)) {
          nonWhite++;
          if (nonWhite >= needed) return true;
        }
      }
      return false;
    };

    let top = 0;
    while (top < h - 1 && !rowHasContent(top)) top++;
    let bottom = h - 1;
    while (bottom > top && !rowHasContent(bottom)) bottom--;
    let left = 0;
    while (left < w - 1 && !colHasContent(left, top, bottom)) left++;
    let right = w - 1;
    while (right > left && !colHasContent(right, top, bottom)) right--;

    const tw = right - left + 1;
    const th = bottom - top + 1;
    // Only trim when we have real content (avoid over-trimming nearly blank cards)
    if (tw < w * 0.35 || th < h * 0.35) return null;

    // Sample a thin 3px strip just inside each detected edge:
    // - Solid card border / colored header / tinted bg (>= 35% non-white): trim tightly (1px guard).
    // - Open white-background text edge (e.g. Ayushman Back, ABHA bottom/sides): preserve a
    //   comfortable breathing margin (only trim excess stray blank space beyond 3.5%).
    const isSolidRow = (yStart: number, dir: 1 | -1) => {
      let maxRatio = 0;
      for (let k = 0; k < 4; k++) {
        const y = Math.max(0, Math.min(h - 1, yStart + dir * k));
        maxRatio = Math.max(maxRatio, rowNonWhiteRatio(y));
      }
      return maxRatio >= 0.35;
    };
    const isSolidCol = (xStart: number, dir: 1 | -1) => {
      let maxRatio = 0;
      for (let k = 0; k < 4; k++) {
        const x = Math.max(0, Math.min(w - 1, xStart + dir * k));
        maxRatio = Math.max(maxRatio, colNonWhiteRatio(x, top, bottom));
      }
      return maxRatio >= 0.35;
    };

    const softPadX = Math.max(4, Math.round(w * 0.035));
    const softPadY = Math.max(4, Math.round(h * 0.035));

    const gx = isSolidCol(left, 1) ? Math.max(0, left - 1) : Math.max(0, left - softPadX);
    const gr = isSolidCol(right, -1) ? Math.min(w - 1, right + 1) : Math.min(w - 1, right + softPadX);
    const gy = isSolidRow(top, 1) ? Math.max(0, top - 1) : Math.max(0, top - softPadY);
    const gb = isSolidRow(bottom, -1) ? Math.min(h - 1, bottom + 1) : Math.min(h - 1, bottom + softPadY);

    const finalW = gr - gx + 1;
    const finalH = gb - gy + 1;
    if (finalW >= w - 2 && finalH >= h - 2) return null;
    return { x: gx, y: gy, w: finalW, h: finalH };
  } catch {
    return null;
  }
}

export async function cropImageToDataUrl(
  imageSrc: string,
  rect: CropRect,
  format: 'image/jpeg' | 'image/png' = 'image/png',
  quality: number = 0.99,
  filters?: ImageEnhanceOptions,
  outputSize?: { width: number; height: number },
  cr80FitMode: boolean | PvcFitMode = false
): Promise<string> {
  const img = await loadImage(imageSrc);
  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;

  const sx = Math.max(0, Math.min(natW - 1, Math.round(rect.x)));
  const sy = Math.max(0, Math.min(natH - 1, Math.round(rect.y)));
  const sw = Math.max(1, Math.min(natW - sx, Math.round(rect.width)));
  const sh = Math.max(1, Math.min(natH - sy, Math.round(rect.height)));

  const resolvedMode: PvcFitMode | 'raw' =
    cr80FitMode === false ? 'raw' : cr80FitMode === true ? 'smart' : cr80FitMode;

  const CR80_RATIO = 85.6 / 53.98;
  const MIN_CR80_W = 1012; // 85.6mm @ 300 DPI
  const MIN_CR80_H = 638;  // 53.98mm @ 300 DPI

  // First extract the exact user-cropped region into a lossless temp canvas so
  // outer blank white strips dragged outside a card (e.g. Ayushman/ABHA) can be
  // detected & trimmed accurately before fitting into the CR-80 PVC frame.
  let srcCanvas: HTMLCanvasElement | null = null;
  let effSx = sx;
  let effSy = sy;
  let effSw = sw;
  let effSh = sh;
  let drawFromTemp = false;

  if (resolvedMode !== 'raw' && sw >= 24 && sh >= 24) {
    srcCanvas = document.createElement('canvas');
    srcCanvas.width = sw;
    srcCanvas.height = sh;
    const sCtx = srcCanvas.getContext('2d', { willReadFrequently: true, alpha: false });
    if (sCtx) {
      sCtx.imageSmoothingEnabled = true;
      sCtx.imageSmoothingQuality = 'high';
      sCtx.fillStyle = '#ffffff';
      sCtx.fillRect(0, 0, sw, sh);
      sCtx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      const trim = findContentTrimBounds(sCtx, sw, sh);
      if (trim) {
        effSx = trim.x;
        effSy = trim.y;
        effSw = trim.w;
        effSh = trim.h;
        drawFromTemp = true;
      }
    }
  }

  let outW: number;
  let outH: number;
  let dx = 0;
  let dy = 0;
  let drawW: number;
  let drawH: number;

  if (resolvedMode !== 'raw') {
    const natRatio = effSw / Math.max(1, effSh);
    // Keep full native clarity if the cropped source is sharper than 300 DPI CR-80
    const baseW = Math.max(MIN_CR80_W, Math.round(effSw), Math.round(outputSize?.width ?? effSw));
    const baseH = Math.max(MIN_CR80_H, Math.round(effSh), Math.round(outputSize?.height ?? effSh));

    // In 'smart' mode: if the trimmed card is reasonably close to CR-80 (±16%: 1.33..1.84),
    // fill 100% edge-to-edge so NO ugly white side strips appear (e.g. Ayushman 1.56, ABHA 1.63).
    // For extreme portrait/banner rectangles, safely use 'contain' so faces & QR stay undistorted.
    const shouldFill =
      resolvedMode === 'fill' ||
      (resolvedMode === 'smart' && natRatio >= 1.33 && natRatio <= 1.84);

    if (baseW / baseH >= CR80_RATIO) {
      outW = baseW;
      outH = Math.max(MIN_CR80_H, Math.round(baseW / CR80_RATIO));
    } else {
      outH = baseH;
      outW = Math.max(MIN_CR80_W, Math.round(baseH * CR80_RATIO));
    }

    if (shouldFill) {
      drawW = outW;
      drawH = outH;
      dx = 0;
      dy = 0;
    } else {
      const scale = Math.min(outW / effSw, outH / effSh);
      drawW = Math.round(effSw * scale);
      drawH = Math.round(effSh * scale);
      dx = Math.round((outW - drawW) / 2);
      dy = Math.round((outH - drawH) / 2);
    }
  } else {
    outW = Math.max(1, Math.round(outputSize?.width ?? sw));
    outH = Math.max(1, Math.round(outputSize?.height ?? sh));
    drawW = outW;
    drawH = outH;
  }

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('2D context not available');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, outW, outH);

  if (filters) {
    const b = filters.brightness ?? 100;
    const c = filters.contrast ?? 100;
    const s = filters.grayscale ? 0 : (filters.saturation ?? 100);
    if (b !== 100 || c !== 100 || s !== 100) {
      ctx.filter = `brightness(${b}%) contrast(${c}%) saturate(${s}%)`;
    }
  }

  if (drawFromTemp && srcCanvas) {
    ctx.drawImage(srcCanvas, effSx, effSy, effSw, effSh, dx, dy, drawW, drawH);
  } else {
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, drawW, drawH);
  }
  ctx.filter = 'none';

  // Free offline 1-bit Devanagari/Marathi text repair (strictly OFF by default)
  if (filters?.textSmooth?.enabled) {
    applySelectiveTextSmoothToCanvas(ctx, outW, outH, filters.textSmooth.level);
  }

  return canvas.toDataURL(format, quality);
}

export async function enhanceImageDataUrl(
  imageSrc: string,
  options: ImageEnhanceOptions,
  format: 'image/jpeg' | 'image/png' = 'image/png',
  quality: number = 0.95
): Promise<string> {
  const img = await loadImage(imageSrc);
  const rad = ((options.rotateDeg ?? 0) * Math.PI) / 180;
  const sin = Math.abs(Math.sin(rad));
  const cos = Math.abs(Math.cos(rad));

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * cos + img.height * sin));
  canvas.height = Math.max(1, Math.round(img.width * sin + img.height * cos));

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context not available');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const b = options.brightness ?? 100;
  const c = options.contrast ?? 100;
  const s = options.grayscale || options.bwThreshold != null ? 0 : (options.saturation ?? 100);
  ctx.filter = `brightness(${b}%) contrast(${c}%) saturate(${s}%)`;

  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(rad);
  ctx.drawImage(img, -img.width / 2, -img.height / 2);
  ctx.restore();
  ctx.filter = 'none';

  if (options.bwThreshold != null) {
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;
    const thr = options.bwThreshold;
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      // Soft knee around threshold so Devanagari text stays crisp instead of jagged
      const val = lum > thr + 12 ? 255 : lum < thr - 24 ? 0 : Math.round(((lum - (thr - 24)) / 36) * 255);
      data[i] = val;
      data[i + 1] = val;
      data[i + 2] = val;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  return canvas.toDataURL(format, quality);
}

export async function rotateImage90(imageSrc: string, clockwise = true): Promise<string> {
  return enhanceImageDataUrl(imageSrc, { rotateDeg: clockwise ? 90 : -90 }, 'image/png');
}

export async function resizeImageToDataUrl(
  imageSrc: string,
  targetWidth: number,
  targetHeight: number,
  format: 'image/jpeg' | 'image/png' = 'image/jpeg',
  quality: number = 0.92
): Promise<string> {
  const img = await loadImage(imageSrc);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(targetWidth));
  canvas.height = Math.max(1, Math.round(targetHeight));

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context not available');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (format === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  return canvas.toDataURL(format, quality);
}

export async function compressImageToTargetKb(
  imageSrc: string,
  targetKb: number,
  format: 'image/jpeg' | 'image/webp' = 'image/jpeg'
): Promise<{ dataUrl: string; sizeKb: number }> {
  const img = await loadImage(imageSrc);
  const targetBytes = Math.max(1024, targetKb * 1024);

  let minQ = 0.08;
  let maxQ = 0.96;
  let bestDataUrl = '';
  let bestSize = Infinity;

  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context not available');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);

  for (let i = 0; i < 8; i++) {
    const midQ = (minQ + maxQ) / 2;
    const testUrl = canvas.toDataURL(format, midQ);
    const byteLength = estimateDataUrlBytes(testUrl);

    if (byteLength <= targetBytes) {
      bestDataUrl = testUrl;
      bestSize = byteLength;
      minQ = midQ;
    } else {
      maxQ = midQ;
    }
  }

  if (!bestDataUrl || bestSize > targetBytes) {
    let scale = 0.85;
    while (scale >= 0.2) {
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const testUrl = canvas.toDataURL(format, 0.55);
      const byteLength = estimateDataUrlBytes(testUrl);
      bestDataUrl = testUrl;
      bestSize = byteLength;
      if (byteLength <= targetBytes) break;
      scale -= 0.12;
    }
  }

  return { dataUrl: bestDataUrl, sizeKb: Math.max(1, Math.round(bestSize / 1024)) };
}

export function padJpegToTargetKb(jpegDataUrl: string, targetKb: number): Blob {
  const bytes = dataUrlToUint8Array(jpegDataUrl);
  const targetBytes = Math.round(targetKb * 1024);
  if (bytes.length >= targetBytes) {
    return new Blob([bytes as unknown as BlobPart], { type: 'image/jpeg' });
  }

  const paddingNeeded = targetBytes - bytes.length;
  const chunks: Uint8Array[] = [bytes];
  let remainingPadding = paddingNeeded;

  while (remainingPadding > 0) {
    const chunkPayload = Math.min(remainingPadding - 4, 60000);
    if (chunkPayload <= 0) {
      const tiny = new Uint8Array(Math.max(4, remainingPadding));
      tiny[0] = 0xff;
      tiny[1] = 0xfe;
      const len = tiny.length - 2;
      tiny[2] = (len >> 8) & 0xff;
      tiny[3] = len & 0xff;
      tiny.fill(0x20, 4);
      chunks.push(tiny);
      break;
    }
    const marker = new Uint8Array(4 + chunkPayload);
    marker[0] = 0xff;
    marker[1] = 0xfe;
    const markerLen = 2 + chunkPayload;
    marker[2] = (markerLen >> 8) & 0xff;
    marker[3] = markerLen & 0xff;
    marker.fill(0x20, 4);
    chunks.push(marker);
    remainingPadding -= marker.length;
  }

  return new Blob(chunks as unknown as BlobPart[], { type: 'image/jpeg' });
}

export function padPdfToTargetKb(pdfBytes: Uint8Array, targetKb: number): Uint8Array {
  const targetBytes = Math.round(targetKb * 1024);
  if (pdfBytes.length >= targetBytes) {
    return pdfBytes;
  }

  const result = new Uint8Array(targetBytes);
  result.set(pdfBytes, 0);

  const encoder = new TextEncoder();
  const prefixBytes = encoder.encode('\n% PADDING_START\n% ');
  const suffixBytes = encoder.encode('\n% PADDING_END\n');

  let offset = pdfBytes.length;
  if (targetBytes - offset <= prefixBytes.length + suffixBytes.length) {
    result.fill(0x20, offset);
    return result;
  }

  result.set(prefixBytes, offset);
  offset += prefixBytes.length;

  const fillLength = Math.max(0, targetBytes - offset - suffixBytes.length);
  for (let i = 0; i < fillLength; i++) {
    result[offset + i] = i > 0 && i % 72 === 0 ? 0x0a : 0x30 + (i % 10);
  }
  offset += fillLength;
  result.set(suffixBytes, offset);
  return result;
}

/**
 * Edge-connected BFS flood-fill background removal.
 * Preserves interior pixels (like white shirts, eyes, and teeth) that share color with the background!
 */
export async function removeOrReplaceBackground(
  imageSrc: string,
  options: {
    bgColor: BgPresetColor;
    tolerance?: number; // 10 to 80
    feather?: number; // 0 to 4
    seedColor?: { r: number; g: number; b: number } | null;
    edgeConnected?: boolean;
  }
): Promise<string> {
  const img = await loadImage(imageSrc);
  const canvas = document.createElement('canvas');
  // Limit very huge phone photos for instant responsiveness while preserving sharp print resolution
  const maxDim = 1400;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context not available');

  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;
  const w = canvas.width;
  const h = canvas.height;

  // Sample border background color unless user picked a specific color
  let bgR = 255;
  let bgG = 255;
  let bgB = 255;
  if (options.seedColor) {
    bgR = options.seedColor.r;
    bgG = options.seedColor.g;
    bgB = options.seedColor.b;
  } else {
    const samplePoints = [
      [2, 2],
      [w - 3, 2],
      [Math.round(w * 0.25), 2],
      [Math.round(w * 0.75), 2],
      [2, Math.round(h * 0.2)],
      [w - 3, Math.round(h * 0.2)]
    ];
    let sr = 0, sg = 0, sb = 0, cnt = 0;
    for (const [sx, sy] of samplePoints) {
      const cx = Math.min(w - 1, Math.max(0, sx));
      const cy = Math.min(h - 1, Math.max(0, sy));
      const idx = (cy * w + cx) * 4;
      sr += data[idx];
      sg += data[idx + 1];
      sb += data[idx + 2];
      cnt++;
    }
    bgR = sr / cnt;
    bgG = sg / cnt;
    bgB = sb / cnt;
  }

  const tol = options.tolerance ?? 32;
  const tolSq = tol * tol * 3; // RGB 3-channel distance squared
  const edgeOnly = options.edgeConnected !== false;

  // Replacement target RGB
  let tR = 255, tG = 255, tB = 255, tA = 255;
  if (options.bgColor === 'transparent') {
    tA = 0;
  } else if (options.bgColor === 'blue') {
    tR = 37; tG = 99; tB = 235;
  } else if (options.bgColor === 'sky') {
    tR = 135; tG = 195; tB = 245;
  } else if (options.bgColor === 'red') {
    tR = 215; tG = 38; tB = 56;
  } else if (options.bgColor === 'grey') {
    tR = 226; tG = 232; tB = 240;
  }

  const colorDistSq = (idx: number) => {
    const dr = data[idx] - bgR;
    const dg = data[idx + 1] - bgG;
    const db = data[idx + 2] - bgB;
    return dr * dr + dg * dg + db * db;
  };

  // Mask: 0 = foreground, 1 = background
  const mask = new Uint8Array(w * h);

  if (edgeOnly) {
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const pushIfBg = (x: number, y: number) => {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      const pos = y * w + x;
      if (visited[pos]) return;
      visited[pos] = 1;
      if (colorDistSq(pos * 4) <= tolSq) {
        mask[pos] = 1;
        queue[tail++] = pos;
      }
    };

    // Seed from top, left, and right edges (bottom usually holds shoulders/shirt)
    for (let x = 0; x < w; x++) {
      pushIfBg(x, 0);
    }
    for (let y = 0; y < h; y++) {
      pushIfBg(0, y);
      pushIfBg(w - 1, y);
    }

    while (head < tail) {
      const pos = queue[head++];
      const x = pos % w;
      const y = (pos - x) / w;
      if (x > 0) pushIfBg(x - 1, y);
      if (x < w - 1) pushIfBg(x + 1, y);
      if (y > 0) pushIfBg(x, y - 1);
      if (y < h - 1) pushIfBg(x, y + 1);
    }
  } else {
    for (let pos = 0; pos < w * h; pos++) {
      if (colorDistSq(pos * 4) <= tolSq) mask[pos] = 1;
    }
  }

  // Soft edge feathering pass on boundary foreground pixels
  const feather = options.feather ?? 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const pos = y * w + x;
      const i = pos * 4;
      if (mask[pos] === 1) {
        if (options.bgColor === 'transparent') {
          data[i + 3] = 0;
        } else {
          data[i] = tR;
          data[i + 1] = tG;
          data[i + 2] = tB;
          data[i + 3] = tA;
        }
      } else if (feather > 0 && x > 0 && x < w - 1 && y > 0 && y < h - 1) {
        const bgNeighbors =
          mask[pos - 1] + mask[pos + 1] + mask[pos - w] + mask[pos + w];
        if (bgNeighbors > 0) {
          const blend = (bgNeighbors / 4) * Math.min(0.65, 0.25 * feather);
          if (options.bgColor === 'transparent') {
            data[i + 3] = Math.round(data[i + 3] * (1 - blend));
          } else {
            data[i] = Math.round(data[i] * (1 - blend) + tR * blend);
            data[i + 1] = Math.round(data[i + 1] * (1 - blend) + tG * blend);
            data[i + 2] = Math.round(data[i + 2] * (1 - blend) + tB * blend);
          }
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL(
    options.bgColor === 'transparent' ? 'image/png' : 'image/jpeg',
    0.95
  );
}
