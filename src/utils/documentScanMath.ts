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
  corners: [Point2D, Point2D, Point2D, Point2D],
  targetAspect?: number // optional desired width/height ratio (e.g. 85.6/54 for CR80 ID cards)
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

  // Gently lock aspect ratio when perspective angle slightly squishes a known card (e.g., Aadhaar/PAN)
  if (targetAspect && targetAspect > 0) {
    const naturalAspect = outW / outH;
    const isLandscape = naturalAspect >= 1;
    const effectiveTarget = isLandscape ? targetAspect : 1 / targetAspect;
    const ratioDiff = Math.abs(naturalAspect - effectiveTarget) / effectiveTarget;
    if (ratioDiff <= 0.35) {
      if (isLandscape) {
        outH = Math.max(200, Math.round(outW / effectiveTarget));
      } else {
        outW = Math.max(200, Math.round(outH * effectiveTarget));
      }
    }
  }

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

  const h0 = H[0], h1 = H[1], h2 = H[2];
  const h3 = H[3], h4 = H[4], h5 = H[5];
  const h6 = H[6], h7 = H[7], h8 = H[8];
  const maxSx = sw - 1;
  const maxSy = sh - 1;
  const stride = sw * 4;

  for (let y = 0; y < outH; y++) {
    const ry = h1 * y + h2;
    const ry2 = h4 * y + h5;
    const rd = h7 * y + h8;
    let oIdx = y * outW * 4;
    for (let x = 0; x < outW; x++) {
      const invD = 1 / (h6 * x + rd);
      const sx = (h0 * x + ry) * invD;
      const sy = (h3 * x + ry2) * invD;

      if (sx < 0 || sy < 0 || sx >= maxSx || sy >= maxSy) {
        oData[oIdx] = 255;
        oData[oIdx + 1] = 255;
        oData[oIdx + 2] = 255;
        oData[oIdx + 3] = 255;
        oIdx += 4;
        continue;
      }

      const x0 = sx | 0;
      const y0 = sy | 0;
      const fx = sx - x0;
      const fy = sy - y0;
      const ifx = 1 - fx;
      const ify = 1 - fy;
      const w00 = ifx * ify;
      const w10 = fx * ify;
      const w01 = ifx * fy;
      const w11 = fx * fy;
      const i00 = y0 * stride + x0 * 4;
      const i10 = i00 + 4;
      const i01 = i00 + stride;
      const i11 = i01 + 4;

      oData[oIdx] = (sData[i00] * w00 + sData[i10] * w10 + sData[i01] * w01 + sData[i11] * w11) | 0;
      oData[oIdx + 1] = (sData[i00 + 1] * w00 + sData[i10 + 1] * w10 + sData[i01 + 1] * w01 + sData[i11 + 1] * w11) | 0;
      oData[oIdx + 2] = (sData[i00 + 2] * w00 + sData[i10 + 2] * w10 + sData[i01 + 2] * w01 + sData[i11 + 2] * w11) | 0;
      oData[oIdx + 3] = 255;
      oIdx += 4;
    }
  }
  oCtx.putImageData(outImg, 0, 0);
  return outCanvas;
}

export interface ScanEnhanceOptions {
  mode: 'original' | 'magic' | 'xerox' | 'color' | 'restore';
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

  // Fast 1/4-resolution integral illumination map (smooth shadow removal at ~10x speed!)
  const step = Math.max(1, Math.min(4, Math.floor(Math.min(width, height) / 140)));
  const gw = Math.max(2, Math.ceil(width / step));
  const gh = Math.max(2, Math.ceil(height / step));
  const graySmall = new Float32Array(gw * gh);
  for (let sy = 0; sy < gh; sy++) {
    const py = Math.min(height - 1, sy * step);
    const pRow = py * width;
    const sRow = sy * gw;
    for (let sx = 0; sx < gw; sx++) {
      const p = (pRow + Math.min(width - 1, sx * step)) * 4;
      graySmall[sRow + sx] = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
    }
  }

  const iw = gw + 1;
  const integral = new Float64Array(iw * (gh + 1));
  for (let y = 0; y < gh; y++) {
    let rowSum = 0;
    const gRow = y * gw;
    const iRow = (y + 1) * iw;
    const prevRow = y * iw;
    for (let x = 0; x < gw; x++) {
      rowSum += graySmall[gRow + x];
      integral[iRow + x + 1] = integral[prevRow + x + 1] + rowSum;
    }
  }

  const radiusS = Math.max(
    4,
    Math.round((Math.min(width, height) * (opts.mode === 'restore' ? 0.055 : 0.045)) / step)
  );
  const localMeans = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y++) {
    const y0 = Math.max(0, y - radiusS);
    const y1 = Math.min(gh - 1, y + radiusS);
    const iY0 = y0 * iw;
    const iY1 = (y1 + 1) * iw;
    const sRow = y * gw;
    for (let x = 0; x < gw; x++) {
      const x0 = Math.max(0, x - radiusS);
      const x1 = Math.min(gw - 1, x + radiusS);
      const area = (x1 - x0 + 1) * (y1 - y0 + 1);
      const sum = integral[iY1 + x1 + 1] - integral[iY0 + x1 + 1] - integral[iY1 + x0] + integral[iY0 + x0];
      const m = sum / area;
      localMeans[sRow + x] = m > 18 ? m : 18;
    }
  }

  const shadowMix = Math.max(0, Math.min(1, opts.shadowRemoval / 100));
  const brShift = (opts.brightness - 100) * 1.1;
  const cFactor = opts.contrast / 100;
  const xeroxDelta = Math.max(4, Math.min(48, opts.threshold));
  const invStep = 1 / step;

  for (let y = 0; y < height; y++) {
    const syF = y * invStep;
    const sy0 = Math.min(gh - 1, syF | 0);
    const sy1 = Math.min(gh - 1, sy0 + 1);
    const fy = syF - sy0;
    const ify = 1 - fy;
    const row0 = sy0 * gw;
    const row1 = sy1 * gw;
    let p = y * width * 4;
    for (let x = 0; x < width; x++) {
      const sxF = x * invStep;
      const sx0 = Math.min(gw - 1, sxF | 0);
      const sx1 = Math.min(gw - 1, sx0 + 1);
      const fx = sxF - sx0;
      const top = localMeans[row0 + sx0] * (1 - fx) + localMeans[row0 + sx1] * fx;
      const bot = localMeans[row1 + sx0] * (1 - fx) + localMeans[row1 + sx1] * fx;
      const localMean = top * ify + bot * fy;

      const grayVal = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];

      if (opts.mode === 'xerox') {
        // Local adaptive threshold (Bradley-Roth): crisp Xerox text even inside dark shadows!
        const val = grayVal;
        const cutoff = localMean * (1 - xeroxDelta / 100);
        if (val < cutoff) {
          const darkness = Math.max(0, Math.min(60, Math.round((val / Math.max(1, cutoff)) * 55)));
          d[p] = darkness;
          d[p + 1] = darkness;
          d[p + 2] = darkness;
        } else {
          d[p] = 255;
          d[p + 1] = 255;
          d[p + 2] = 255;
        }
        d[p + 3] = 255;
      } else if (opts.mode === 'restore') {
        // Heavy restoration for old, yellowed, folded, stained, or faded Aadhaar / certificates
        const ratio = localMean > 0 ? 250 / localMean : 1;
        const gain = 1 + (Math.min(3.8, ratio) - 1) * Math.max(0.6, shadowMix);
        let r = d[p] * gain;
        let g = d[p + 1] * gain;
        let b = d[p + 2] * gain;

        // Slightly neutralize yellowed/brown stains while retaining colored emblems/stamps
        const lum0 = 0.299 * r + 0.587 * g + 0.114 * b;
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const chroma = maxC - minC;
        if (lum0 > 155 && chroma < 48) {
          // Neutralize tinted paper noise toward clean white
          r = lum0;
          g = lum0;
          b = lum0;
        } else {
          // Gently keep vivid color stamps/photos clean
          const satKeep = chroma > 55 ? 1.08 : 0.85;
          r = lum0 + (r - lum0) * satKeep;
          g = lum0 + (g - lum0) * satKeep;
          b = lum0 + (b - lum0) * satKeep;
        }

        // Strong readable contrast curve around midtones
        const rc = (r + brShift - 142) * (cFactor * 1.15) + 148;
        const gc = (g + brShift - 142) * (cFactor * 1.15) + 148;
        const bc = (b + brShift - 142) * (cFactor * 1.15) + 148;

        const lum = 0.299 * rc + 0.587 * gc + 0.114 * bc;
        if (lum > 192) {
          const boost = Math.min(1, (lum - 192) / 38);
          r = rc + (255 - rc) * boost * 0.94;
          g = gc + (255 - gc) * boost * 0.94;
          b = bc + (255 - bc) * boost * 0.94;
        } else if (lum < 110) {
          // Deepen faded text ink cleanly
          const pull = (110 - lum) * 0.18;
          r = rc - pull;
          g = gc - pull;
          b = bc - pull;
        } else {
          r = rc;
          g = gc;
          b = bc;
        }

        d[p] = r < 0 ? 0 : r > 255 ? 255 : Math.round(r);
        d[p + 1] = g < 0 ? 0 : g > 255 ? 255 : Math.round(g);
        d[p + 2] = b < 0 ? 0 : b > 255 ? 255 : Math.round(b);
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
      p += 4;
    }
  }

  // Optional unsharp mask for razor-sharp Marathi & English characters
  if (opts.sharpen > 0 && opts.mode !== 'xerox') {
    const strength = (opts.sharpen / 100) * (opts.mode === 'restore' ? 1.4 : 1.25);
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

/* ============================================================================
 * Automatic Document / ID Card Corner Detection & Deskew (100% Client-Side)
 * ============================================================================ */

export interface AutoDetectResult {
  corners: [Point2D, Point2D, Point2D, Point2D];
  detected: boolean;
  confidence: number; // 0..1
  skewAngleDeg: number; // angle to rotate clockwise to straighten tilted text
  method: 'background' | 'edges' | 'deskew' | 'default';
}

const DEFAULT_SAFE_QUAD: [Point2D, Point2D, Point2D, Point2D] = [
  { x: 0.04, y: 0.04 },
  { x: 0.96, y: 0.04 },
  { x: 0.96, y: 0.96 },
  { x: 0.04, y: 0.96 },
];

function cross(o: Point2D, a: Point2D, b: Point2D): number {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

function polygonArea(pts: Point2D[]): number {
  if (pts.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    sum += p1.x * p2.y - p2.x * p1.y;
  }
  return Math.abs(sum) * 0.5;
}

function convexHull(points: Point2D[]): Point2D[] {
  if (points.length <= 3) return points;
  const pts = points.slice().sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));
  const lower: Point2D[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper: Point2D[] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

/**
 * Progressively simplifies a convex polygon to 4 vertices by dropping the vertex
 * whose removal reduces polygon area the least (max-area inscribed quad heuristic).
 */
function simplifyHullToQuad(hull: Point2D[]): Point2D[] | null {
  if (hull.length < 4) return null;
  const poly = hull.slice();
  while (poly.length > 4) {
    let minLoss = Infinity;
    let dropIdx = 0;
    const n = poly.length;
    for (let i = 0; i < n; i++) {
      const prev = poly[(i - 1 + n) % n];
      const curr = poly[i];
      const next = poly[(i + 1) % n];
      const triArea = Math.abs(cross(prev, curr, next)) * 0.5;
      if (triArea < minLoss) {
        minLoss = triArea;
        dropIdx = i;
      }
    }
    poly.splice(dropIdx, 1);
  }
  return poly;
}

export function orderQuadCorners(pts: Point2D[]): [Point2D, Point2D, Point2D, Point2D] {
  if (pts.length !== 4) return DEFAULT_SAFE_QUAD;
  let tl = pts[0];
  let tr = pts[0];
  let br = pts[0];
  let bl = pts[0];
  let minSum = Infinity;
  let maxSum = -Infinity;
  let minDiff = Infinity;
  let maxDiff = -Infinity;

  for (const p of pts) {
    const sum = p.x + p.y;
    const diff = p.x - p.y;
    if (sum < minSum) {
      minSum = sum;
      tl = p;
    }
    if (sum > maxSum) {
      maxSum = sum;
      br = p;
    }
    if (diff > maxDiff) {
      maxDiff = diff;
      tr = p;
    }
    if (diff < minDiff) {
      minDiff = diff;
      bl = p;
    }
  }

  const uniqueCount = new Set([tl, tr, br, bl]).size;
  if (uniqueCount === 4) {
    return [tl, tr, br, bl];
  }

  // Fallback: sort counter-clockwise around centroid and rotate so TL is first
  const cx = pts.reduce((s, p) => s + p.x, 0) / 4;
  const cy = pts.reduce((s, p) => s + p.y, 0) / 4;
  const sorted = pts.slice().sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  let startIdx = 0;
  let best = Infinity;
  for (let i = 0; i < 4; i++) {
    const s = sorted[i].x + sorted[i].y;
    if (s < best) {
      best = s;
      startIdx = i;
    }
  }
  return [
    sorted[startIdx],
    sorted[(startIdx + 1) % 4],
    sorted[(startIdx + 2) % 4],
    sorted[(startIdx + 3) % 4],
  ];
}

function isValidDocQuad(
  quad: [Point2D, Point2D, Point2D, Point2D],
  w: number,
  h: number,
  minAreaFrac = 0.11,
  maxAreaFrac = 0.96
): boolean {
  const area = polygonArea(quad) / (w * h);
  if (area < minAreaFrac || area > maxAreaFrac) return false;

  // Convexity + interior angle check
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const pPrev = quad[(i + 3) % 4];
    const pCurr = quad[i];
    const pNext = quad[(i + 1) % 4];
    const v1x = pPrev.x - pCurr.x;
    const v1y = pPrev.y - pCurr.y;
    const v2x = pNext.x - pCurr.x;
    const v2y = pNext.y - pCurr.y;
    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);
    if (len1 < Math.min(w, h) * 0.12 || len2 < Math.min(w, h) * 0.12) return false;
    const c = v1x * v2y - v1y * v2x;
    if (Math.abs(c) < 1e-6) return false;
    const s = Math.sign(c);
    if (sign === 0) sign = s;
    else if (s !== sign) return false;

    const dot = (v1x * v2x + v1y * v2y) / (len1 * len2);
    const angleDeg = (Math.acos(Math.max(-1, Math.min(1, dot))) * 180) / Math.PI;
    if (angleDeg < 42 || angleDeg > 138) return false;
  }
  return true;
}

function morphMask(mask: Uint8Array, w: number, h: number, dilate: boolean): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      let hit = dilate ? 0 : 1;
      for (let dy = -1; dy <= 1; dy++) {
        const rr = (y + dy) * w;
        for (let dx = -1; dx <= 1; dx++) {
          const val = mask[rr + x + dx];
          if (dilate && val === 1) {
            hit = 1;
            break;
          }
          if (!dilate && val === 0) {
            hit = 0;
            break;
          }
        }
        if ((dilate && hit === 1) || (!dilate && hit === 0)) break;
      }
      out[row + x] = hit;
    }
  }
  return out;
}

function findLargestComponentBoundary(mask: Uint8Array, w: number, h: number): {
  boundary: Point2D[];
  area: number;
  borderTouches: number;
} | null {
  const visited = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let bestArea = 0;
  let bestBorder = 0;
  let bestBoundary: Point2D[] = [];
  const total = w * h;

  for (let start = 0; start < total; start++) {
    if (mask[start] !== 1 || visited[start] === 1) continue;
    let top = 0;
    stack[top++] = start;
    visited[start] = 1;
    let area = 0;
    let borderTouches = 0;
    const boundary: Point2D[] = [];

    while (top > 0) {
      const idx = stack[--top];
      const y = Math.floor(idx / w);
      const x = idx - y * w;
      area++;

      if (x <= 1 || y <= 1 || x >= w - 2 || y >= h - 2) {
        borderTouches++;
      }

      let isEdge = false;
      const nIdx = [idx - 1, idx + 1, idx - w, idx + w];
      const valid = [x > 0, x < w - 1, y > 0, y < h - 1];
      for (let k = 0; k < 4; k++) {
        if (!valid[k]) {
          isEdge = true;
          continue;
        }
        const ni = nIdx[k];
        if (mask[ni] === 0) {
          isEdge = true;
        } else if (visited[ni] === 0) {
          visited[ni] = 1;
          stack[top++] = ni;
        }
      }
      if (isEdge) {
        boundary.push({ x, y });
      }
    }

    if (area > bestArea) {
      bestArea = area;
      bestBorder = borderTouches;
      bestBoundary = boundary;
    }
  }

  if (bestArea < total * 0.08 || bestBoundary.length < 16) return null;
  return { boundary: bestBoundary, area: bestArea, borderTouches: bestBorder };
}

function measureEdgeSupport(
  grad: Float32Array,
  w: number,
  h: number,
  quad: [Point2D, Point2D, Point2D, Point2D],
  gradThreshold: number
): number {
  let totalSamples = 0;
  let hits = 0;
  for (let i = 0; i < 4; i++) {
    const a = quad[i];
    const b = quad[(i + 1) % 4];
    const steps = Math.max(12, Math.round(Math.hypot(b.x - a.x, b.y - a.y) * 0.5));
    const nx = -(b.y - a.y) / Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
    const ny = (b.x - a.x) / Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const px = a.x + (b.x - a.x) * t;
      const py = a.y + (b.y - a.y) * t;
      totalSamples++;
      let found = false;
      for (let off = -3; off <= 3; off++) {
        const sx = Math.round(px + nx * off);
        const sy = Math.round(py + ny * off);
        if (sx >= 1 && sx < w - 1 && sy >= 1 && sy < h - 1) {
          if (grad[sy * w + sx] >= gradThreshold) {
            found = true;
            break;
          }
        }
      }
      if (found) hits++;
    }
  }
  return totalSamples > 0 ? hits / totalSamples : 0;
}

function medianOf(arr: number[]): number {
  if (!arr.length) return 0;
  const s = arr.slice().sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

/**
 * Estimates dominant text line skew angle (degrees clockwise to rotate to straighten)
 * using horizontal projection profile variance on adaptive-thresholded ink pixels.
 */
export function detectSkewAngle(sourceCanvas: HTMLCanvasElement, maxAbsDeg = 18): {
  angleDeg: number;
  strength: number;
} {
  const maxDim = 280;
  const scale = Math.min(1, maxDim / Math.max(sourceCanvas.width, sourceCanvas.height));
  const w = Math.max(40, Math.round(sourceCanvas.width * scale));
  const h = Math.max(40, Math.round(sourceCanvas.height * scale));
  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { angleDeg: 0, strength: 0 };
  ctx.drawImage(sourceCanvas, 0, 0, w, h);

  const img = ctx.getImageData(0, 0, w, h).data;
  const gray = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    gray[i] = Math.round(0.299 * img[p] + 0.587 * img[p + 1] + 0.114 * img[p + 2]);
  }

  // Local integral mean for shadow-immune ink detection
  const iw = w + 1;
  const integral = new Float64Array(iw * (h + 1));
  for (let y = 0; y < h; y++) {
    let rs = 0;
    for (let x = 0; x < w; x++) {
      rs += gray[y * w + x];
      integral[(y + 1) * iw + x + 1] = integral[y * iw + x + 1] + rs;
    }
  }

  const r = Math.max(6, Math.round(Math.min(w, h) * 0.04));
  const inkPoints: Array<{ x: number; y: number }> = [];
  // Ignore outer 6% margins to avoid dark desk/border skewing projection
  const xStart = Math.round(w * 0.06);
  const xEnd = Math.round(w * 0.94);
  const yStart = Math.round(h * 0.06);
  const yEnd = Math.round(h * 0.94);
  const cx = w * 0.5;
  const cy = h * 0.5;

  for (let y = yStart; y < yEnd; y += 2) {
    const y0 = Math.max(0, y - r);
    const y1 = Math.min(h - 1, y + r);
    for (let x = xStart; x < xEnd; x += 2) {
      const x0 = Math.max(0, x - r);
      const x1 = Math.min(w - 1, x + r);
      const area = (x1 - x0 + 1) * (y1 - y0 + 1);
      const mean =
        (integral[(y1 + 1) * iw + (x1 + 1)] -
          integral[y0 * iw + (x1 + 1)] -
          integral[(y1 + 1) * iw + x0] +
          integral[y0 * iw + x0]) /
        area;
      if (gray[y * w + x] < mean * 0.84) {
        inkPoints.push({ x: x - cx, y: y - cy });
      }
    }
  }

  if (inkPoints.length < 80) return { angleDeg: 0, strength: 0 };

  const maxRad = Math.hypot(w, h) * 0.5;
  const bins = Math.max(60, Math.round(maxRad * 2));
  const offset = bins * 0.5;

  const scoreAngle = (deg: number): number => {
    const rad = (deg * Math.PI) / 180;
    const sin = Math.sin(rad);
    const cos = Math.cos(rad);
    const hist = new Float32Array(bins);
    for (let i = 0; i < inkPoints.length; i++) {
      const pt = inkPoints[i];
      const ry = Math.round(pt.x * sin + pt.y * cos + offset);
      if (ry >= 0 && ry < bins) hist[ry] += 1;
    }
    let varSum = 0;
    for (let i = 1; i < bins; i++) {
      const diff = hist[i] - hist[i - 1];
      varSum += diff * diff;
    }
    return varSum;
  };

  const zeroScore = Math.max(1, scoreAngle(0));
  let bestAngle = 0;
  let bestScore = zeroScore;

  // Coarse search
  for (let a = -maxAbsDeg; a <= maxAbsDeg; a += 1) {
    const sc = scoreAngle(a);
    if (sc > bestScore) {
      bestScore = sc;
      bestAngle = a;
    }
  }

  // Fine search
  const coarseWinner = bestAngle;
  for (let a = coarseWinner - 1.25; a <= coarseWinner + 1.25; a += 0.25) {
    const sc = scoreAngle(a);
    if (sc > bestScore) {
      bestScore = sc;
      bestAngle = a;
    }
  }

  const gain = (bestScore - zeroScore) / zeroScore;
  if (Math.abs(bestAngle) < 0.6 || gain < 0.08) {
    return { angleDeg: 0, strength: 0 };
  }
  return {
    angleDeg: Math.round(bestAngle * 10) / 10,
    strength: Math.min(1, gain),
  };
}

/**
 * Automatically detects the 4 perspective corners of a document or ID card (Aadhaar, PAN, etc.)
 * using dual-strategy background segmentation + edge hull scoring, with deskew fallback.
 */
export function detectDocumentCorners(sourceCanvas: HTMLCanvasElement): AutoDetectResult {
  const maxDim = 340;
  const scale = Math.min(1, maxDim / Math.max(sourceCanvas.width, sourceCanvas.height));
  const w = Math.max(48, Math.round(sourceCanvas.width * scale));
  const h = Math.max(48, Math.round(sourceCanvas.height * scale));
  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { corners: DEFAULT_SAFE_QUAD, detected: false, confidence: 0, skewAngleDeg: 0, method: 'default' };
  }
  ctx.drawImage(sourceCanvas, 0, 0, w, h);

  const img = ctx.getImageData(0, 0, w, h).data;
  const total = w * h;
  const gray = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    gray[i] = 0.299 * img[p] + 0.587 * img[p + 1] + 0.114 * img[p + 2];
  }

  // Compute smoothed grayscale + Sobel gradient magnitude for edge support scoring
  const smooth = new Float32Array(total);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      smooth[idx] =
        (gray[idx - w - 1] + gray[idx - w] + gray[idx - w + 1] +
          gray[idx - 1] + gray[idx] * 2 + gray[idx + 1] +
          gray[idx + w - 1] + gray[idx + w] + gray[idx + w + 1]) /
        10;
    }
  }

  const grad = new Float32Array(total);
  let gradSum = 0;
  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      const i = y * w + x;
      const gx =
        -smooth[i - w - 1] + smooth[i - w + 1] -
        2 * smooth[i - 1] + 2 * smooth[i + 1] -
        smooth[i + w - 1] + smooth[i + w + 1];
      const gy =
        -smooth[i - w - 1] - 2 * smooth[i - w] - smooth[i - w + 1] +
        smooth[i + w - 1] + 2 * smooth[i + w] + smooth[i + w + 1];
      const m = Math.hypot(gx, gy);
      grad[i] = m;
      gradSum += m;
    }
  }
  const meanGrad = gradSum / total;
  const edgeSupportThresh = Math.max(22, meanGrad * 1.65);

  const candidates: Array<{ quad: [Point2D, Point2D, Point2D, Point2D]; confidence: number; method: 'background' | 'edges' }> = [];

  // STRATEGY A: Dominant border background color distance (ideal for Aadhaar/docs on desks/beds/tables)
  const rSamples: number[] = [];
  const gSamples: number[] = [];
  const bSamples: number[] = [];
  const marginX = Math.max(3, Math.round(w * 0.04));
  const marginY = Math.max(3, Math.round(h * 0.04));
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const onBorder = x < marginX || x >= w - marginX || y < marginY || y >= h - marginY;
      if (!onBorder) continue;
      // Ignore extreme corners to avoid rounded vignette/thumbs
      const inCorner = (x < marginX * 1.5 || x >= w - marginX * 1.5) && (y < marginY * 1.5 || y >= h - marginY * 1.5);
      if (inCorner) continue;
      const p = (y * w + x) * 4;
      rSamples.push(img[p]);
      gSamples.push(img[p + 1]);
      bSamples.push(img[p + 2]);
    }
  }

  const bgR = medianOf(rSamples);
  const bgG = medianOf(gSamples);
  const bgB = medianOf(bSamples);
  const bgLum = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;

  const dists = new Float32Array(total);
  const borderDists: number[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const p = i * 4;
      const dr = img[p] - bgR;
      const dg = img[p + 1] - bgG;
      const db = img[p + 2] - bgB;
      const dl = gray[i] - bgLum;
      const dist = Math.hypot(dr, dg, db) + 0.5 * Math.abs(dl);
      dists[i] = dist;
      if (x < marginX || x >= w - marginX || y < marginY || y >= h - marginY) {
        borderDists.push(dist);
      }
    }
  }
  const bgSpread = medianOf(borderDists);

  const triedThresholds = [
    Math.max(24, bgSpread * 2.1 + 14),
    Math.max(36, bgSpread * 2.8 + 20),
    Math.max(18, bgSpread * 1.6 + 10),
  ];

  for (const thr of triedThresholds) {
    let mask = new Uint8Array(total);
    let fgCount = 0;
    for (let i = 0; i < total; i++) {
      if (dists[i] >= thr) {
        mask[i] = 1;
        fgCount++;
      }
    }
    const fgRatio = fgCount / total;
    if (fgRatio < 0.09 || fgRatio > 0.91) continue;

    // Close small gaps inside document & drop stray noise
    mask = morphMask(mask, w, h, true);
    mask = morphMask(mask, w, h, false);
    mask = morphMask(mask, w, h, false);
    mask = morphMask(mask, w, h, true);

    const comp = findLargestComponentBoundary(mask, w, h);
    if (!comp) continue;
    const perimApprox = 2 * (w + h);
    if (comp.borderTouches > perimApprox * 0.55) continue;

    const hull = convexHull(comp.boundary);
    const quadRaw = simplifyHullToQuad(hull);
    if (!quadRaw) continue;
    const quad = orderQuadCorners(quadRaw);
    if (!isValidDocQuad(quad, w, h)) continue;

    const hullArea = Math.max(1, polygonArea(hull));
    const qArea = polygonArea(quad);
    const rectangularity = Math.min(1, qArea / hullArea);
    const edgeSupport = measureEdgeSupport(grad, w, h, quad, edgeSupportThresh);
    const areaFrac = qArea / total;
    const areaBonus = areaFrac >= 0.18 && areaFrac <= 0.88 ? 1.0 : 0.78;
    const confidence = Math.min(1, (0.42 * rectangularity + 0.43 * edgeSupport + 0.15) * areaBonus);
    candidates.push({ quad, confidence, method: 'background' });
  }

  // STRATEGY B: Strong edge-cluster hull (helpful when paper/card is on light/white desk)
  const edgeThr = Math.max(32, meanGrad * 2.5);
  let edgeMask = new Uint8Array(total);
  const bx = Math.round(w * 0.03);
  const by = Math.round(h * 0.03);
  let edgeCount = 0;
  for (let y = by; y < h - by; y++) {
    for (let x = bx; x < w - bx; x++) {
      const i = y * w + x;
      if (grad[i] >= edgeThr) {
        edgeMask[i] = 1;
        edgeCount++;
      }
    }
  }

  if (edgeCount > 40 && edgeCount < total * 0.35) {
    edgeMask = morphMask(edgeMask, w, h, true);
    const comp = findLargestComponentBoundary(edgeMask, w, h);
    if (comp && comp.boundary.length >= 20) {
      const hull = convexHull(comp.boundary);
      const quadRaw = simplifyHullToQuad(hull);
      if (quadRaw) {
        const quad = orderQuadCorners(quadRaw);
        if (isValidDocQuad(quad, w, h)) {
          const qArea = polygonArea(quad);
          const hullArea = Math.max(1, polygonArea(hull));
          const rectangularity = Math.min(1, qArea / hullArea);
          const edgeSupport = measureEdgeSupport(grad, w, h, quad, edgeSupportThresh);
          const areaFrac = qArea / total;
          const areaBonus = areaFrac >= 0.16 && areaFrac <= 0.88 ? 1.0 : 0.72;
          const confidence = Math.min(1, (0.36 * rectangularity + 0.54 * edgeSupport + 0.1) * areaBonus);
          candidates.push({ quad, confidence, method: 'edges' });
        }
      }
    }
  }

  candidates.sort((a, b) => b.confidence - a.confidence);
  const best = candidates[0];

  if (best && best.confidence >= 0.46) {
    const normalized = best.quad.map((p) => ({
      x: Math.max(0.005, Math.min(0.995, p.x / w)),
      y: Math.max(0.005, Math.min(0.995, p.y / h)),
    })) as [Point2D, Point2D, Point2D, Point2D];

    return {
      corners: normalized,
      detected: true,
      confidence: Math.round(best.confidence * 100) / 100,
      skewAngleDeg: 0,
      method: best.method,
    };
  }

  // Fallback: detect tilted text skew angle (works great on tightly cropped crooked Aadhaar/docs)
  const skew = detectSkewAngle(sourceCanvas, 18);
  if (Math.abs(skew.angleDeg) >= 0.6 && skew.strength >= 0.08) {
    return {
      corners: DEFAULT_SAFE_QUAD,
      detected: true,
      confidence: Math.round(Math.min(0.95, 0.45 + skew.strength * 0.5) * 100) / 100,
      skewAngleDeg: skew.angleDeg,
      method: 'deskew',
    };
  }

  return {
    corners: DEFAULT_SAFE_QUAD,
    detected: false,
    confidence: 0,
    skewAngleDeg: 0,
    method: 'default',
  };
}

/**
 * Rotates a canvas cleanly around its center with white fill and high-quality smoothing.
 */
export function rotateCanvasStraight(sourceCanvas: HTMLCanvasElement, angleDeg: number): HTMLCanvasElement {
  if (Math.abs(angleDeg) < 0.1) return sourceCanvas;
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const rad = (angleDeg * Math.PI) / 180;
  const sin = Math.abs(Math.sin(rad));
  const cos = Math.abs(Math.cos(rad));
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(w * cos + h * sin));
  out.height = Math.max(1, Math.round(w * sin + h * cos));
  const ctx = out.getContext('2d');
  if (!ctx) return sourceCanvas;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.translate(out.width / 2, out.height / 2);
  ctx.rotate(rad);
  ctx.drawImage(sourceCanvas, -w / 2, -h / 2, w, h);
  return out;
}

/**
 * One-shot auto-straighten: tries perspective quad detection + warp, then subtle text deskew fallback.
 */
export function autoStraightenCanvas(sourceCanvas: HTMLCanvasElement): {
  canvas: HTMLCanvasElement;
  result: AutoDetectResult;
} {
  const result = detectDocumentCorners(sourceCanvas);
  if ((result.method === 'background' || result.method === 'edges') && result.detected) {
    let warped = warpPerspectiveCanvas(sourceCanvas, result.corners);
    // Light residual deskew check after perspective warp (handles slightly slanted text)
    const residual = detectSkewAngle(warped, 10);
    if (Math.abs(residual.angleDeg) >= 0.8 && residual.strength >= 0.16) {
      warped = rotateCanvasStraight(warped, residual.angleDeg);
      return {
        canvas: warped,
        result: { ...result, skewAngleDeg: residual.angleDeg },
      };
    }
    return { canvas: warped, result };
  }

  if (result.method === 'deskew' && Math.abs(result.skewAngleDeg) >= 0.6) {
    const rotated = rotateCanvasStraight(sourceCanvas, result.skewAngleDeg);
    return { canvas: rotated, result };
  }

  return { canvas: sourceCanvas, result };
}

/**
 * Slightly expands a 4-corner quad outward from its centroid so printed borders
 * or digits right on the edge of Aadhaar/PAN/documents never get clipped.
 */
export function expandQuadSlightly(
  corners: [Point2D, Point2D, Point2D, Point2D],
  padFrac = 0.005
): [Point2D, Point2D, Point2D, Point2D] {
  const cx = (corners[0].x + corners[1].x + corners[2].x + corners[3].x) * 0.25;
  const cy = (corners[0].y + corners[1].y + corners[2].y + corners[3].y) * 0.25;
  return corners.map((p) => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const len = Math.max(1e-5, Math.hypot(dx, dy));
    return {
      x: Math.max(0, Math.min(1, p.x + (dx / len) * padFrac)),
      y: Math.max(0, Math.min(1, p.y + (dy / len) * padFrac)),
    };
  }) as [Point2D, Point2D, Point2D, Point2D];
}

interface Line2D {
  a: number;
  b: number;
  c: number; // a*x + b*y + c = 0, unit normal (a, b)
}

function fitLineTLS(pts: Point2D[]): Line2D | null {
  if (pts.length < 3) return null;
  const mx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
  const my = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const p of pts) {
    const dx = p.x - mx;
    const dy = p.y - my;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  const theta = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  // Line normal is perpendicular to principal axis (theta)
  const a = -Math.sin(theta);
  const b = Math.cos(theta);
  const c = -(a * mx + b * my);
  return { a, b, c };
}

function intersectLines(l1: Line2D, l2: Line2D): Point2D | null {
  const det = l1.a * l2.b - l2.a * l1.b;
  if (Math.abs(det) < 1e-6) return null;
  return {
    x: (l1.b * l2.c - l2.b * l1.c) / det,
    y: (l2.a * l1.c - l1.a * l2.c) / det,
  };
}

/**
 * Refines AI-detected semantic 4 corners by snapping each of the 4 sides onto the strongest
 * nearby physical edge ridge in pixel space using trimmed total-least-squares line fitting.
 */
export function snapQuadToImageEdges(
  sourceCanvas: HTMLCanvasElement,
  initialCorners: [Point2D, Point2D, Point2D, Point2D],
  paddingFrac = 0.004
): [Point2D, Point2D, Point2D, Point2D] {
  const ordered = orderQuadCorners(initialCorners);
  const maxDim = 420;
  const scale = Math.min(1, maxDim / Math.max(sourceCanvas.width, sourceCanvas.height));
  const w = Math.max(60, Math.round(sourceCanvas.width * scale));
  const h = Math.max(60, Math.round(sourceCanvas.height * scale));
  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) return expandQuadSlightly(ordered, paddingFrac);
  ctx.drawImage(sourceCanvas, 0, 0, w, h);

  const img = ctx.getImageData(0, 0, w, h).data;
  const total = w * h;
  const gray = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    gray[i] = 0.299 * img[p] + 0.587 * img[p + 1] + 0.114 * img[p + 2];
  }

  // Sobel gradient magnitude
  const grad = new Float32Array(total);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx =
        -gray[i - w - 1] + gray[i - w + 1] -
        2 * gray[i - 1] + 2 * gray[i + 1] -
        gray[i + w - 1] + gray[i + w + 1];
      const gy =
        -gray[i - w - 1] - 2 * gray[i - w] - gray[i - w + 1] +
        gray[i + w - 1] + 2 * gray[i + w] + gray[i + w + 1];
      grad[i] = Math.hypot(gx, gy);
    }
  }

  const pxCorners: Point2D[] = ordered.map((c) => ({ x: c.x * w, y: c.y * h }));
  const maxShift = Math.max(6, Math.round(Math.min(w, h) * 0.04)); // conservative ±4% snap band
  const fittedLines: Array<Line2D | null> = [null, null, null, null];

  for (let edgeIdx = 0; edgeIdx < 4; edgeIdx++) {
    const pA = pxCorners[edgeIdx];
    const pB = pxCorners[(edgeIdx + 1) % 4];
    const ex = pB.x - pA.x;
    const ey = pB.y - pA.y;
    const edgeLen = Math.hypot(ex, ey);
    if (edgeLen < 24) continue;
    const nx = -ey / edgeLen;
    const ny = ex / edgeLen;

    const samples = 24;
    const edgePts: Array<{ x: number; y: number; score: number; shift: number }> = [];

    for (let s = 0; s < samples; s++) {
      const t = 0.14 + (0.72 * s) / Math.max(1, samples - 1);
      const bx = pA.x + ex * t;
      const by = pA.y + ey * t;
      let bestScore = 0;
      let bestX = bx;
      let bestY = by;
      let bestShift = 0;

      for (let off = -maxShift; off <= maxShift; off++) {
        const sx = Math.round(bx + nx * off);
        const sy = Math.round(by + ny * off);
        if (sx < 1 || sx >= w - 1 || sy < 1 || sy >= h - 1) continue;
        // Mild preference for closer to AI prediction so adjacent text lines don't hijack
        const distPenalty = 1 - (Math.abs(off) / (maxShift * 2.2));
        const sc = grad[sy * w + sx] * distPenalty;
        if (sc > bestScore) {
          bestScore = sc;
          bestX = sx;
          bestY = sy;
          bestShift = off;
        }
      }

      if (bestScore >= 32) {
        edgePts.push({ x: bestX, y: bestY, score: bestScore, shift: bestShift });
      }
    }

    if (edgePts.length >= 6) {
      // Trim outlier shifts around the median shift
      const shifts = edgePts.map((e) => e.shift).sort((a, b) => a - b);
      const medShift = shifts[Math.floor(shifts.length / 2)];
      const inliers = edgePts.filter((e) => Math.abs(e.shift - medShift) <= Math.max(3, maxShift * 0.45));
      if (inliers.length >= 5) {
        fittedLines[edgeIdx] = fitLineTLS(inliers);
      }
    }
  }

  // Intersect adjacent lines (if both sides snapped confidently)
  const refinedPx: Point2D[] = [...pxCorners];
  const maxCornerMove = Math.hypot(w, h) * 0.055;
  for (let i = 0; i < 4; i++) {
    const lPrev = fittedLines[(i + 3) % 4];
    const lCurr = fittedLines[i];
    if (!lPrev || !lCurr) continue;
    const hit = intersectLines(lPrev, lCurr);
    if (!hit) continue;
    if (hit.x < 0 || hit.x >= w || hit.y < 0 || hit.y >= h) continue;
    if (Math.hypot(hit.x - pxCorners[i].x, hit.y - pxCorners[i].y) <= maxCornerMove) {
      refinedPx[i] = hit;
    }
  }

  const orderedRefined = orderQuadCorners(refinedPx);
  if (!isValidDocQuad(orderedRefined, w, h, 0.08, 0.995)) {
    return expandQuadSlightly(ordered, paddingFrac);
  }

  const normRefined = orderedRefined.map((p) => ({
    x: Math.max(0, Math.min(1, p.x / w)),
    y: Math.max(0, Math.min(1, p.y / h)),
  })) as [Point2D, Point2D, Point2D, Point2D];

  return expandQuadSlightly(normRefined, paddingFrac);
}


