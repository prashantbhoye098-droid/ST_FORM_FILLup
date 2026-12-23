export interface Point2D {
  x: number; // normalized [0..1]
  y: number; // normalized [0..1]
}

/**
 * Solves an 8x8 linear system (Gaussian elimination) to compute a true 3x3 homography matrix
 * mapping destination rectangle -> source quadrilateral.
 */
function computeHomography(src: Point2D[], dst: Point2D[]): number[] | null {
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const sx = src[i].x;
    const sy = src[i].y;
    const dx = dst[i].x;
    const dy = dst[i].y;
    A.push([dx, dy, 1, 0, 0, 0, -dx * sx, -dy * sx]);
    b.push(sx);
    A.push([0, 0, 0, dx, dy, 1, -dx * sy, -dy * sy]);
    b.push(sy);
  }

  const n = 8;
  for (let i = 0; i < n; i++) {
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(A[k][i]) > Math.abs(A[maxRow][i])) maxRow = k;
    }
    if (Math.abs(A[maxRow][i]) < 1e-10) return null;
    [A[i], A[maxRow]] = [A[maxRow], A[i]];
    [b[i], b[maxRow]] = [b[maxRow], b[i]];

    for (let k = i + 1; k < n; k++) {
      const f = A[k][i] / A[i][i];
      for (let j = i; j < n; j++) A[k][j] -= f * A[i][j];
      b[k] -= f * b[i];
    }
  }

  const h = new Array<number>(8).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = b[i];
    for (let j = i + 1; j < n; j++) sum -= A[i][j] * h[j];
    h[i] = sum / A[i][i];
  }
  return [...h, 1];
}

/**
 * Flattens a tilted 4-corner quadrilateral (TL, TR, BR, BL in normalized [0..1])
 * into a crisp rectangular canvas using true perspective homography + bilinear sampling.
 */
export function warpPerspectiveCanvas(
  sourceCanvas: HTMLCanvasElement,
  corners: [Point2D, Point2D, Point2D, Point2D]
): HTMLCanvasElement {
  const sw = sourceCanvas.width;
  const sh = sourceCanvas.height;
  const sPts: Point2D[] = corners.map((c) => ({ x: c.x * sw, y: c.y * sh }));

  const dist = (a: Point2D, b: Point2D) => Math.hypot(a.x - b.x, a.y - b.y);
  const topW = dist(sPts[0], sPts[1]);
  const botW = dist(sPts[3], sPts[2]);
  const leftH = dist(sPts[0], sPts[3]);
  const rightH = dist(sPts[1], sPts[2]);

  let outW = Math.max(200, Math.round(Math.max(topW, botW)));
  let outH = Math.max(200, Math.round(Math.max(leftH, rightH)));
  const maxSide = 1800;
  if (Math.max(outW, outH) > maxSide) {
    const s = maxSide / Math.max(outW, outH);
    outW = Math.round(outW * s);
    outH = Math.round(outH * s);
  }

  const dPts: Point2D[] = [
    { x: 0, y: 0 },
    { x: outW - 1, y: 0 },
    { x: outW - 1, y: outH - 1 },
    { x: 0, y: outH - 1 },
  ];

  const H = computeHomography(sPts, dPts);
  if (!H) return sourceCanvas;

  const sCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
  if (!sCtx) return sourceCanvas;
  const srcImg = sCtx.getImageData(0, 0, sw, sh);
  const sData = srcImg.data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const oCtx = outCanvas.getContext('2d');
  if (!oCtx) return sourceCanvas;
  const outImg = oCtx.createImageData(outW, outH);
  const oData = outImg.data;

  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      const denom = H[6] * x + H[7] * y + H[8];
      const sx = (H[0] * x + H[1] * y + H[2]) / denom;
      const sy = (H[3] * x + H[4] * y + H[5]) / denom;
      const oIdx = (y * outW + x) * 4;

      if (sx < 0 || sy < 0 || sx >= sw - 1 || sy >= sh - 1) {
        oData[oIdx] = 255;
        oData[oIdx + 1] = 255;
        oData[oIdx + 2] = 255;
        oData[oIdx + 3] = 255;
        continue;
      }

      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      const fx = sx - x0;
      const fy = sy - y0;
      const i00 = (y0 * sw + x0) * 4;
      const i10 = i00 + 4;
      const i01 = i00 + sw * 4;
      const i11 = i01 + 4;

      for (let c = 0; c < 3; c++) {
        const top = sData[i00 + c] * (1 - fx) + sData[i10 + c] * fx;
        const bot = sData[i01 + c] * (1 - fx) + sData[i11 + c] * fx;
        oData[oIdx + c] = Math.round(top * (1 - fy) + bot * fy);
      }
      oData[oIdx + 3] = 255;
    }
  }
  oCtx.putImageData(outImg, 0, 0);
  return outCanvas;
}

export interface ScanEnhanceOptions {
  mode: 'original' | 'magic' | 'xerox' | 'color';
  brightness: number; // 60..190 (100 neutral)
  contrast: number; // 70..210 (100 neutral)
  threshold: number; // 5..45 adaptive delta for xerox
  sharpen: number; // 0..100
  shadowRemoval: number; // 0..100
}

/**
 * Integral-image adaptive illumination normalization (removes uneven mobile camera shadows
 * like CamScanner / Microsoft Lens so white paper stays evenly white and Marathi text pops!).
 */
export function applyAdaptiveScanFilter(
  inputCanvas: HTMLCanvasElement,
  opts: ScanEnhanceOptions
): HTMLCanvasElement {
  const { width, height } = inputCanvas;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = width;
  outCanvas.height = height;
  const outCtx = outCanvas.getContext('2d', { willReadFrequently: true });
  const inCtx = inputCanvas.getContext('2d', { willReadFrequently: true });
  if (!outCtx || !inCtx) return inputCanvas;

  const img = inCtx.getImageData(0, 0, width, height);
  const d = img.data;
  const total = width * height;

  if (opts.mode === 'original') {
    outCtx.putImageData(img, 0, 0);
    return outCanvas;
  }

  // Compute grayscale + integral image for fast O(1) local window mean
  const gray = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    gray[i] = Math.round(0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]);
  }

  const iw = width + 1;
  const integral = new Float64Array(iw * (height + 1));
  for (let y = 0; y < height; y++) {
    let rowSum = 0;
    const gRow = y * width;
    const iRow = (y + 1) * iw;
    const prevRow = y * iw;
    for (let x = 0; x < width; x++) {
      rowSum += gray[gRow + x];
      integral[iRow + x + 1] = integral[prevRow + x + 1] + rowSum;
    }
  }

  const radius = Math.max(12, Math.round(Math.min(width, height) * 0.045));
  const shadowMix = Math.max(0, Math.min(1, opts.shadowRemoval / 100));
  const brShift = (opts.brightness - 100) * 1.1;
  const cFactor = opts.contrast / 100;
  const xeroxDelta = Math.max(4, Math.min(48, opts.threshold));

  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(height - 1, y + radius);
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(width - 1, x + radius);
      const area = (x1 - x0 + 1) * (y1 - y0 + 1);
      const sum =
        integral[(y1 + 1) * iw + (x1 + 1)] -
        integral[y0 * iw + (x1 + 1)] -
        integral[(y1 + 1) * iw + x0] +
        integral[y0 * iw + x0];
      const localMean = Math.max(18, sum / area);

      const idx = y * width + x;
      const p = idx * 4;

      if (opts.mode === 'xerox') {
        // Local adaptive threshold (Bradley-Roth): crisp Xerox text even inside dark shadows!
        const val = gray[idx];
        const cutoff = localMean * (1 - xeroxDelta / 100);
        if (val < cutoff) {
          // Dark ink with slight anti-alias edge
          const darkness = Math.max(0, Math.min(60, Math.round(((val / Math.max(1, cutoff)) * 55))));
          d[p] = darkness;
          d[p + 1] = darkness;
          d[p + 2] = darkness;
        } else {
          d[p] = 255;
          d[p + 1] = 255;
          d[p + 2] = 255;
        }
        d[p + 3] = 255;
      } else if (opts.mode === 'magic') {
        // Illumination division keeps colored stamps/signatures while whitening shaded paper!
        const gain = 248 / localMean;
        const mixGain = 1 + (Math.min(3.2, gain) - 1) * shadowMix;
        let r = d[p] * mixGain;
        let g = d[p + 1] * mixGain;
        let b = d[p + 2] * mixGain;

        r = (r + brShift - 128) * cFactor + 128;
        g = (g + brShift - 128) * cFactor + 128;
        b = (b + brShift - 128) * cFactor + 128;

        // Soft paper whitening for near-white background pixels
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum > 205) {
          const boost = Math.min(1, (lum - 205) / 36);
          r += (255 - r) * boost * 0.85;
          g += (255 - g) * boost * 0.85;
          b += (255 - b) * boost * 0.85;
        }
        d[p] = r < 0 ? 0 : r > 255 ? 255 : Math.round(r);
        d[p + 1] = g < 0 ? 0 : g > 255 ? 255 : Math.round(g);
        d[p + 2] = b < 0 ? 0 : b > 255 ? 255 : Math.round(b);
        d[p + 3] = 255;
      } else {
        // color enhance with gentle shadow lift + vivid saturation
        const gain = 1 + (Math.min(2.2, 232 / localMean) - 1) * (shadowMix * 0.55);
        let r = (d[p] * gain + brShift - 128) * cFactor + 128;
        let g = (d[p + 1] * gain + brShift - 128) * cFactor + 128;
        let b = (d[p + 2] * gain + brShift - 128) * cFactor + 128;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const sat = 1.24;
        r = lum + (r - lum) * sat;
        g = lum + (g - lum) * sat;
        b = lum + (b - lum) * sat;
        d[p] = r < 0 ? 0 : r > 255 ? 255 : Math.round(r);
        d[p + 1] = g < 0 ? 0 : g > 255 ? 255 : Math.round(g);
        d[p + 2] = b < 0 ? 0 : b > 255 ? 255 : Math.round(b);
        d[p + 3] = 255;
      }
    }
  }

  // Optional unsharp mask for razor-sharp Marathi & English characters
  if (opts.sharpen > 0 && opts.mode !== 'xerox') {
    const strength = (opts.sharpen / 100) * 1.25;
    const copy = new Uint8ClampedArray(d);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        for (let c = 0; c < 3; c++) {
          const avg =
            (copy[((y - 1) * width + x) * 4 + c] +
              copy[((y + 1) * width + x) * 4 + c] +
              copy[(y * width + x - 1) * 4 + c] +
              copy[(y * width + x + 1) * 4 + c]) *
            0.25;
          const val = copy[idx + c] + (copy[idx + c] - avg) * strength;
          d[idx + c] = val < 0 ? 0 : val > 255 ? 255 : Math.round(val);
        }
      }
    }
  }

  outCtx.putImageData(img, 0, 0);
  return outCanvas;
}
