/**
 * 100% Free, Offline, Client-Side Non-Destructive 1-Bit Bitmap Anti-Aliasing Helper
 *
 * Some official government card PDFs (such as ABHA) embed small Marathi/Devanagari
 * labels as raw 1-bit black/white bitmaps while rendering English details as crisp
 * vector fonts (Times-Bold).
 *
 * This helper is STRICTLY OFF by default so exported JPG/PNG/PDF files always match
 * the original PDF 1:1. When a user manually enables "मराठी स्मूथ", it:
 *  1. Strictly skips vector anti-aliased text (detects existing smooth mid-gray edges).
 *  2. Strictly skips colored headers, logos (ABDM circle), portrait photos & QR codes.
 *  3. Applies only gentle sub-pixel edge softening (never a large blur or destructive
 *     threshold) so thin English serifs, "@", digits, and Marathi matras NEVER break
 *     or turn blobby.
 */

export type TextSmoothLevel = 'light' | 'medium' | 'bold';

export interface TextSmoothOptions {
  enabled: boolean;
  level: TextSmoothLevel;
}

interface LevelParams {
  sigma: number;      // Tiny sub-pixel Gaussian sigma in px (0.45..0.82)
  blend: number;      // Blend strength on confirmed 1-bit staircase edges
  inkDeepen: number;  // Subtle darkening factor on thick dark stroke interiors only
}

const LEVEL_PARAMS: Record<TextSmoothLevel, LevelParams> = {
  light: {
    sigma: 0.46,
    blend: 0.48,
    inkDeepen: 0
  },
  medium: {
    sigma: 0.62,
    blend: 0.68,
    inkDeepen: 0.08
  },
  bold: {
    sigma: 0.80,
    blend: 0.82,
    inkDeepen: 0.14
  }
};

function buildGaussianKernel(sigma: number): Float32Array {
  const safeSigma = Math.max(0.35, Math.min(1.0, sigma));
  const radius = Math.max(1, Math.min(3, Math.ceil(safeSigma * 2.2)));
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
 * Detects QR-code rectangular regions so QR modules remain 100% razor-sharp & scannable.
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
          if (maxC - minC > 24) colored++;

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
      if (
        colored / count < 0.05 &&
        (dark + light) / count > 0.78 &&
        dark / count > 0.16 &&
        light / count > 0.16 &&
        hTrans / count > 0.045 &&
        vTrans / count > 0.045
      ) {
        rawQr[ty * cols + tx] = 1;
      }
    }
  }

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

    if (cluster.length >= minClusterTiles && aspect >= 0.6 && aspect <= 1.65 && fill >= 0.5) {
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
 * Identifies ONLY neutral, un-aliased (hard 1-bit) dark-on-white bitmap text tiles.
 * Vector-rendered PDF text (which already has smooth anti-aliased edge grays) is
 * strictly excluded so English names, emails, DOBs, and logos stay 100% untouched.
 */
function buildOneBitTextTileMask(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  tile: number,
  cols: number,
  rows: number,
  qrMask: Uint8Array
): Uint8Array {
  const mask = new Uint8Array(cols * rows);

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
      let hardEdges = 0;

      for (let y = y0; y < y1; y++) {
        let prevLum = -1;
        for (let x = x0; x < x1; x++) {
          const i = (y * w + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
          const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
          if (maxC - minC > 22) colored++;

          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum < 45) dark++;
          else if (lum > 225) white++;
          else mid++;

          if (prevLum !== -1 && Math.abs(lum - prevLum) > 175) {
            hardEdges++;
          }
          prevLum = lum;
          count++;
        }
      }

      if (count === 0) continue;
      const colorRatio = colored / count;
      const darkRatio = dark / count;
      const whiteRatio = white / count;
      const midRatio = mid / count;
      const hardEdgeRatio = hardEdges / count;

      // Key check: true 1-bit bitmap text has pure black + pure white with
      // crisp hard black↔white jumps and VERY few intermediate gray pixels,
      // unlike vector fonts (Times-Bold) or photos.
      if (
        colorRatio < 0.025 &&
        darkRatio >= 0.015 &&
        whiteRatio >= 0.35 &&
        midRatio < 0.085 &&
        hardEdgeRatio > 0.015
      ) {
        mask[idx] = 1;
      }
    }
  }

  return mask;
}

/**
 * Applies gentle, stroke-preserving sub-pixel anti-aliasing strictly to detected
 * 1-bit bitmap text tiles. Never breaks thin vector serifs, "@", logos, or QR codes.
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

  const tile = Math.max(16, Math.min(28, Math.round(width / 58)));
  const cols = Math.ceil(width / tile);
  const rows = Math.ceil(height / tile);
  const qrMask = detectQrTileMask(data, width, height, tile, cols, rows);
  const safeMask = buildOneBitTextTileMask(data, width, height, tile, cols, rows, qrMask);

  let hasSafeTile = false;
  for (let i = 0; i < safeMask.length; i++) {
    if (safeMask[i]) {
      hasSafeTile = true;
      break;
    }
  }
  if (!hasSafeTile) return;

  const totalPx = width * height;
  const gray = new Float32Array(totalPx);
  for (let p = 0; p < totalPx; p++) {
    const i = p * 4;
    gray[p] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }

  const kernel = buildGaussianKernel(params.sigma);
  const kRad = (kernel.length - 1) >> 1;

  // Dilate tile mask by 1 tile so horizontal convolution stays clean at tile boundaries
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

  const tempH = new Float32Array(gray);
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
            sum += gray[rowOff + sx] * kernel[k + kRad];
          }
          tempH[rowOff + x] = sum;
        }
      }
    }
  }

  const { blend, inkDeepen } = params;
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
          if (maxC - minC > 22) continue;

          const orig = gray[p];
          let smoothed = 0;
          for (let k = -kRad; k <= kRad; k++) {
            const sy = y + k < 0 ? 0 : y + k >= height ? height - 1 : y + k;
            smoothed += tempH[sy * width + x] * kernel[k + kRad];
          }

          // Protect thin 1px dark ridges (e.g. thin serifs, loops, matra lines):
          // if the original pixel is dark ink, never let smoothing wash it out toward white!
          let target = smoothed;
          if (orig < 110 && smoothed > orig) {
            target = orig + (smoothed - orig) * 0.25;
          } else if (orig < 150 && inkDeepen > 0) {
            target = Math.max(0, target * (1 - inkDeepen));
          }

          // Keep pure white paper completely clean
          const out = orig > 246 && smoothed > 242
            ? orig
            : Math.round(orig + (target - orig) * blend);
          const clamped = out < 0 ? 0 : out > 255 ? 255 : out;

          data[i] = clamped;
          data[i + 1] = clamped;
          data[i + 2] = clamped;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}
