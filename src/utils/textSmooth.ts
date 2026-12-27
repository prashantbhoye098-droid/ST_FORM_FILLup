/**
 * 100% Free, Offline, Client-Side Selective 1-Bit Marathi / Devanagari Text Repair Engine
 *
 * Official government card PDFs (such as ABHA) often embed Marathi/Hindi labels and names
 * as tiny 19–21px pure 1-bit black/white bitmaps (zero anti-aliasing). When cropped and
 * scaled for CR-80 300 DPI PVC printing, those strokes look jagged and disconnected ("tutak tutak").
 *
 * This engine selectively repairs dark neutral text sitting on clean white backgrounds:
 *  1. Detects & strictly excludes colored headers/logos (e.g., ABHA royal-blue top bar).
 *  2. Detects & strictly excludes portrait photos (multi-tone/low-binary tiles).
 *  3. Detects & strictly excludes QR code grids (dense square bimodal clusters + quiet zone).
 *  4. Reconnects micro-gaps inside thin Devanagari strokes (ि, ी, ू, ं, ्, Shirorekha).
 *  5. Applies resolution-aware separable Gaussian anti-aliasing + calibrated ink S-curve
 *     so jagged stair-steps become smooth, deep, print-ready dark curves.
 *
 * Zero external APIs, zero network requests, zero cost.
 */

export type TextSmoothLevel = 'light' | 'medium' | 'bold';

export interface TextSmoothOptions {
  enabled: boolean;
  level: TextSmoothLevel;
}

interface LevelParams {
  sigmaFactor: number; // Gaussian sigma relative to resolution unit
  closeStrength: number; // 0..1 micro-gap stroke bridging weight
  curveLow: number; // 0..1 ink black point (after smoothing)
  curveHigh: number; // 0..1 paper white point (after smoothing)
}

const LEVEL_PARAMS: Record<TextSmoothLevel, LevelParams> = {
  light: {
    sigmaFactor: 0.72,
    closeStrength: 0.35,
    curveLow: 0.32,
    curveHigh: 0.66
  },
  medium: {
    sigmaFactor: 0.98,
    closeStrength: 0.62,
    curveLow: 0.38,
    curveHigh: 0.72
  },
  bold: {
    sigmaFactor: 1.22,
    closeStrength: 0.85,
    curveLow: 0.44,
    curveHigh: 0.78
  }
};

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Builds a 1D normalized Gaussian kernel for fast separable 2D convolution.
 */
function buildGaussianKernel(sigma: number): Float32Array {
  const safeSigma = Math.max(0.35, sigma);
  const radius = Math.max(1, Math.min(8, Math.ceil(safeSigma * 2.6)));
  const size = radius * 2 + 1;
  const kernel = new Float32Array(size);
  const inv2s2 = 1 / (2 * safeSigma * safeSigma);
  let sum = 0;
  for (let i = -radius; i <= radius; i++) {
    const val = Math.exp(-i * i * inv2s2);
    kernel[i + radius] = val;
    sum += val;
  }
  for (let i = 0; i < size; i++) {
    kernel[i] /= sum;
  }
  return kernel;
}

/**
 * Detects QR-code rectangular regions using tile-level bimodal + 2D transition density
 * + connected component cluster size analysis.
 * Returns a boolean tile mask (`1` = protected QR area, including a 1-tile quiet-zone margin).
 */
function detectQrTileMask(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  tile: number,
  cols: number,
  rows: number
): Uint8Array {
  const rawQr = new Uint8Array(cols * rows);

  for (let ty = 0; ty < rows; ty++) {
    const y0 = ty * tile;
    const y1 = Math.min(h, y0 + tile);
    for (let tx = 0; tx < cols; tx++) {
      const x0 = tx * tile;
      const x1 = Math.min(w, x0 + tile);
      let count = 0;
      let dark = 0;
      let light = 0;
      let colored = 0;
      let hTrans = 0;
      let vTrans = 0;

      for (let y = y0; y < y1; y++) {
        let prevBin = -1;
        for (let x = x0; x < x1; x++) {
          const i = (y * w + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
          const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
          if (maxC - minC > 26) colored++;

          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const bin = lum < 128 ? 0 : 1;
          if (lum < 60) dark++;
          else if (lum > 200) light++;
          count++;

          if (prevBin !== -1 && prevBin !== bin) hTrans++;
          prevBin = bin;

          if (y > y0) {
            const ui = ((y - 1) * w + x) * 4;
            const ulum = 0.299 * data[ui] + 0.587 * data[ui + 1] + 0.114 * data[ui + 2];
            if ((ulum < 128 ? 0 : 1) !== bin) vTrans++;
          }
        }
      }

      if (count === 0) continue;
      const colorRatio = colored / count;
      const darkRatio = dark / count;
      const lightRatio = light / count;
      const bimodalRatio = (dark + light) / count;
      const hDensity = hTrans / count;
      const vDensity = vTrans / count;

      // QR modules are neutral, sharply bimodal, roughly balanced dark/light,
      // and have strong transitions in BOTH horizontal and vertical axes.
      if (
        colorRatio < 0.05 &&
        bimodalRatio > 0.8 &&
        darkRatio > 0.16 &&
        lightRatio > 0.16 &&
        hDensity > 0.045 &&
        vDensity > 0.045
      ) {
        rawQr[ty * cols + tx] = 1;
      }
    }
  }

  // Keep only dense connected clusters that are large enough to be a real QR code
  // (prevents accidentally skipping isolated text lines).
  const visited = new Uint8Array(cols * rows);
  const qrMask = new Uint8Array(cols * rows);
  const minClusterTiles = Math.max(9, Math.round((84 / tile) * (84 / tile)));

  for (let start = 0; start < cols * rows; start++) {
    if (!rawQr[start] || visited[start]) continue;
    const stack: number[] = [start];
    const cluster: number[] = [];
    visited[start] = 1;
    let minTx = cols;
    let maxTx = 0;
    let minTy = rows;
    let maxTy = 0;

    while (stack.length > 0) {
      const pos = stack.pop()!;
      cluster.push(pos);
      const tx = pos % cols;
      const ty = (pos - tx) / cols;
      if (tx < minTx) minTx = tx;
      if (tx > maxTx) maxTx = tx;
      if (ty < minTy) minTy = ty;
      if (ty > maxTy) maxTy = ty;

      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = tx + dx;
          const ny = ty + dy;
          if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
          const np = ny * cols + nx;
          if (rawQr[np] && !visited[np]) {
            visited[np] = 1;
            stack.push(np);
          }
        }
      }
    }

    const spanW = maxTx - minTx + 1;
    const spanH = maxTy - minTy + 1;
    const aspect = spanW / Math.max(1, spanH);
    const fill = cluster.length / Math.max(1, spanW * spanH);

    // Real QR codes are roughly square clusters (aspect ~0.65..1.55) with high tile density.
    if (cluster.length >= minClusterTiles && aspect >= 0.6 && aspect <= 1.65 && fill >= 0.52) {
      // Protect the entire bounding box + 1-tile quiet zone around the QR code
      const px0 = Math.max(0, minTx - 1);
      const px1 = Math.min(cols - 1, maxTx + 1);
      const py0 = Math.max(0, minTy - 1);
      const py1 = Math.min(rows - 1, maxTy + 1);
      for (let y = py0; y <= py1; y++) {
        for (let x = px0; x <= px1; x++) {
          qrMask[y * cols + x] = 1;
        }
      }
    }
  }

  return qrMask;
}

/**
 * Builds a tile mask (`1` = safe neutral dark-on-white text area) that excludes
 * colored banners, portrait photos (multi-tone/low-white background), and QR regions.
 */
function buildTextRepairTileMask(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  tile: number,
  cols: number,
  rows: number,
  qrMask: Uint8Array
): Uint8Array {
  const safeMask = new Uint8Array(cols * rows);

  for (let ty = 0; ty < rows; ty++) {
    const y0 = ty * tile;
    const y1 = Math.min(h, y0 + tile);
    for (let tx = 0; tx < cols; tx++) {
      const idx = ty * cols + tx;
      if (qrMask[idx]) continue;

      const x0 = tx * tile;
      const x1 = Math.min(w, x0 + tile);
      let count = 0;
      let dark = 0;
      let white = 0;
      let mid = 0;
      let colored = 0;

      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * w + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
          const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
          if (maxC - minC > 30) colored++;

          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum < 75) dark++;
          else if (lum > 212) white++;
          else mid++;
          count++;
        }
      }

      if (count === 0) continue;
      const colorRatio = colored / count;
      const darkRatio = dark / count;
      const whiteRatio = white / count;
      const midRatio = mid / count;

      // Text-on-white tiles have:
      //  - negligible color saturation (skips blue header, orange/green logos, skin tones)
      //  - predominantly clean white paper background
      //  - some dark ink strokes
      //  - low midtone fraction (skips grayscale photos, shadows & smooth gradients)
      if (
        colorRatio < 0.04 &&
        darkRatio >= 0.008 &&
        whiteRatio >= 0.26 &&
        midRatio < 0.34
      ) {
        safeMask[idx] = 1;
      }
    }
  }

  return safeMask;
}

/**
 * Applies selective offline 1-bit Devanagari/Marathi stroke bridging & smooth
 * anti-aliasing directly onto a 2D canvas context in-place.
 */
export function applySelectiveTextSmoothToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  level: TextSmoothLevel = 'medium'
): void {
  if (width < 40 || height < 40) return;

  const params = LEVEL_PARAMS[level] || LEVEL_PARAMS.medium;
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  // 1. Build safety masks (QR protection + colored/photo exclusion)
  const tile = Math.max(16, Math.min(34, Math.round(width / 44)));
  const cols = Math.ceil(width / tile);
  const rows = Math.ceil(height / tile);
  const qrMask = detectQrTileMask(data, width, height, tile, cols, rows);
  const safeMask = buildTextRepairTileMask(data, width, height, tile, cols, rows, qrMask);

  // Quick exit if no repairable 1-bit text tiles were found
  let hasSafeTile = false;
  for (let i = 0; i < safeMask.length; i++) {
    if (safeMask[i]) {
      hasSafeTile = true;
      break;
    }
  }
  if (!hasSafeTile) return;

  // 2. Build normalized grayscale buffer (0 = black ink, 255 = pure white)
  const totalPx = width * height;
  const gray = new Float32Array(totalPx);
  for (let p = 0; p < totalPx; p++) {
    const i = p * 4;
    gray[p] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }

  // Resolution-aware unit: on a ~1011px CR80 card, 1-bit ABHA pixels are ~1.8–2.1px;
  // on a ~1650px crop, they are ~2.8–3.2px.
  const unit = Math.max(1, Math.min(3.2, width / 580));

  // 3. Micro-gap morphological closing (bridges tiny broken 1–2px gaps inside thin Devanagari strokes)
  // Using soft minimum across 4-neighbor + diagonal pairs prevents bloated characters while
  // reconnecting broken Shirorekha bars and matra loops (ि, ी, ू, ं, ्).
  const repaired = new Float32Array(gray);
  if (params.closeStrength > 0) {
    const step = level === 'light' ? 1 : unit >= 2.2 ? 2 : 1;
    const strength = params.closeStrength;
    for (let ty = 0; ty < rows; ty++) {
      const y0 = Math.max(step, ty * tile);
      const y1 = Math.min(height - step, (ty + 1) * tile);
      for (let tx = 0; tx < cols; tx++) {
        if (!safeMask[ty * cols + tx]) continue;
        const x0 = Math.max(step, tx * tile);
        const x1 = Math.min(width - step, (tx + 1) * tile);
        for (let y = y0; y < y1; y++) {
          const rowOff = y * width;
          for (let x = x0; x < x1; x++) {
            const p = rowOff + x;
            const cur = gray[p];
            // Only bridge bright gaps sandwiched between dark strokes on BOTH sides
            if (cur < 150) continue;
            const l = gray[p - step];
            const r = gray[p + step];
            const u = gray[p - step * width];
            const d = gray[p + step * width];
            const d1 = gray[p - step * width - step];
            const d2 = gray[p + step * width + step];
            const d3 = gray[p - step * width + step];
            const d4 = gray[p + step * width - step];

            let bridgeTarget = cur;
            // Horizontal bridge (reconnects Shirorekha top bar & horizontal glyphs)
            if (l < 95 && r < 95) bridgeTarget = Math.min(bridgeTarget, (l + r) * 0.5);
            // Vertical bridge (reconnects thin vertical matra stems ि, ी, ा)
            if (u < 95 && d < 95) bridgeTarget = Math.min(bridgeTarget, (u + d) * 0.5);
            // Diagonal bridges (reconnects curves like क, ल, क्ष, ह, ू, े)
            if (d1 < 90 && d2 < 90) bridgeTarget = Math.min(bridgeTarget, (d1 + d2) * 0.5);
            if (d3 < 90 && d4 < 90) bridgeTarget = Math.min(bridgeTarget, (d3 + d4) * 0.5);

            if (bridgeTarget < cur) {
              repaired[p] = cur + (bridgeTarget - cur) * strength;
            }
          }
        }
      }
    }
  }

  // 4. Separable Gaussian anti-aliasing pass (smooths 90° stair-steps into natural curves)
  // We compute convolution only inside safe tiles + kernel padding for high speed!
  const kernel = buildGaussianKernel(params.sigmaFactor * unit);
  const kRad = (kernel.length - 1) >> 1;

  // Compute slightly dilated active tile mask so Gaussian tails never hit uncomputed zeros
  const padMask = new Uint8Array(cols * rows);
  for (let ty = 0; ty < rows; ty++) {
    for (let tx = 0; tx < cols; tx++) {
      if (!safeMask[ty * cols + tx]) continue;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = tx + dx;
          const ny = ty + dy;
          if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
            padMask[ny * cols + nx] = 1;
          }
        }
      }
    }
  }

  const tempH = new Float32Array(repaired);
  for (let ty = 0; ty < rows; ty++) {
    const y0 = ty * tile;
    const y1 = Math.min(height, y0 + tile);
    for (let tx = 0; tx < cols; tx++) {
      if (!padMask[ty * cols + tx]) continue;
      const x0 = tx * tile;
      const x1 = Math.min(width, x0 + tile);
      for (let y = y0; y < y1; y++) {
        const rowOff = y * width;
        for (let x = x0; x < x1; x++) {
          let sum = 0;
          for (let k = -kRad; k <= kRad; k++) {
            const sx = x + k < 0 ? 0 : x + k >= width ? width - 1 : x + k;
            sum += repaired[rowOff + sx] * kernel[k + kRad];
          }
          tempH[rowOff + x] = sum;
        }
      }
    }
  }

  // 5. Vertical Gaussian pass + calibrated S-curve ink remap ONLY inside safe non-QR text pixels
  const { curveLow, curveHigh } = params;
  for (let ty = 0; ty < rows; ty++) {
    const y0 = ty * tile;
    const y1 = Math.min(height, y0 + tile);
    for (let tx = 0; tx < cols; tx++) {
      if (!safeMask[ty * cols + tx]) continue;
      const x0 = tx * tile;
      const x1 = Math.min(width, x0 + tile);
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const p = y * width + x;
          const i = p * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
          const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
          // Extra pixel-level color guard (never alter colored logos or skin tones)
          if (maxC - minC > 30) continue;

          let sum = 0;
          for (let k = -kRad; k <= kRad; k++) {
            const sy = y + k < 0 ? 0 : y + k >= height ? height - 1 : y + k;
            sum += tempH[sy * width + x] * kernel[k + kRad];
          }

          const remapped = Math.round(smoothstep(curveLow, curveHigh, sum / 255) * 255);
          // Soft blend preserving pure clean paper whites & deep neutral blacks
          data[i] = remapped;
          data[i + 1] = remapped;
          data[i + 2] = remapped;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}
