import html2canvas from 'html2canvas-pro';
import { PDFDocument } from 'pdf-lib';
import { renderPdfPageToCanvas } from './pdfWorker';

const A4_WIDTH_PT = 595.28;
const A4_HEIGHT_PT = 841.89;

export interface ExportDomPdfOptions {
  elements: HTMLElement[];
  minKb: number;
  maxKb: number;
  fileName: string;
  baseScale?: number;
  onProgress?: (message: string, percent: number) => void;
}

export interface FitPdfBytesOptions {
  pdfBytes: Uint8Array;
  pageNumbers: number[];
  minKb: number;
  maxKb: number;
  onProgress?: (message: string, percent: number) => void;
}

export interface ExportPdfResult {
  blob: Blob;
  sizeBytes: number;
  sizeKb: number;
  pageCount: number;
  qualityUsed: number;
  scaleUsed: number;
}

export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const safeName = fileName.replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, '_');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName.toLowerCase().endsWith('.pdf') ? safeName : `${safeName}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function resizeCanvas(source: HTMLCanvasElement, factor: number): HTMLCanvasElement {
  if (Math.abs(factor - 1) < 0.01) return source;
  const target = document.createElement('canvas');
  target.width = Math.max(200, Math.round(source.width * factor));
  target.height = Math.max(280, Math.round(source.height * factor));
  const ctx = target.getContext('2d');
  if (!ctx) return source;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, target.width, target.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, target.width, target.height);
  return target;
}

async function buildPdfFromCanvases(
  canvases: HTMLCanvasElement[],
  quality: number
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();

  for (const canvas of canvases) {
    const jpegDataUrl = canvas.toDataURL('image/jpeg', Math.min(0.99, Math.max(0.18, quality)));
    const jpegBytes = dataUrlToUint8Array(jpegDataUrl);
    const embedded = await pdfDoc.embedJpg(jpegBytes);

    const aspect = canvas.width / Math.max(1, canvas.height);
    const isLandscape = canvas.width > canvas.height;
    const pageW = isLandscape ? A4_HEIGHT_PT : A4_WIDTH_PT;
    const pageH = isLandscape ? A4_WIDTH_PT : A4_HEIGHT_PT;
    let drawW = pageW;
    let drawH = drawW / aspect;
    let drawX = 0;
    let drawY = pageH - drawH;

    if (drawH > pageH) {
      drawH = pageH;
      drawW = drawH * aspect;
      drawX = (pageW - drawW) / 2;
      drawY = 0;
    }

    const page = pdfDoc.addPage([pageW, pageH]);
    page.drawImage(embedded, {
      x: drawX,
      y: drawY,
      width: drawW,
      height: drawH
    });
  }

  return await pdfDoc.save({ useObjectStreams: true });
}

async function compressCanvasesToTargetRange(
  baseCanvases: HTMLCanvasElement[],
  minKb: number,
  maxKb: number,
  onProgress?: (message: string, percent: number) => void
): Promise<ExportPdfResult> {
  const maxBytes = maxKb * 1024;
  const minBytes = minKb * 1024;

  // Target ideal upper-middle window so output is crisp AND strictly <= maxKb
  const sweetSpotMin = minBytes;
  const scaleSteps = [1.0, 0.88, 0.76, 0.65, 0.55, 0.46, 0.38];

  let bestBytes: Uint8Array | null = null;
  let bestQuality = 0.82;
  let bestScale = 1.0;

  onProgress?.('PDF कॉम्प्रेस करून आकार तपासला जात आहे...', 68);

  // First try scale 1.0 at crisp quality 0.88
  let testBytes = await buildPdfFromCanvases(baseCanvases, 0.88);
  if (testBytes.byteLength >= sweetSpotMin && testBytes.byteLength <= maxBytes) {
    return makeResult(testBytes, baseCanvases.length, 0.88, 1.0);
  }

  // Case A: Already smaller than minKb -> try higher quality & slight upscale to gain crispness
  if (testBytes.byteLength < sweetSpotMin) {
    bestBytes = testBytes;
    bestQuality = 0.88;
    bestScale = 1.0;

    const upScales = [1.0, 1.18, 1.35, 1.55];
    const hiQualities = [0.92, 0.96, 0.985];

    for (const up of upScales) {
      const scaled = up === 1.0 ? baseCanvases : baseCanvases.map((c) => resizeCanvas(c, up));
      for (const q of hiQualities) {
        const candidate = await buildPdfFromCanvases(scaled, q);
        if (candidate.byteLength <= maxBytes) {
          if (candidate.byteLength > bestBytes.byteLength) {
            bestBytes = candidate;
            bestQuality = q;
            bestScale = up;
          }
          if (candidate.byteLength >= sweetSpotMin) {
            return makeResult(candidate, baseCanvases.length, q, up);
          }
        }
      }
    }

    return makeResult(bestBytes, baseCanvases.length, bestQuality, bestScale);
  }

  // Case B: Larger than maxKb -> binary search quality across shrinking scales until <= maxBytes
  for (let sIdx = 0; sIdx < scaleSteps.length; sIdx++) {
    const scaleFactor = scaleSteps[sIdx];
    const scaled =
      scaleFactor === 1.0
        ? baseCanvases
        : baseCanvases.map((c) => resizeCanvas(c, scaleFactor));

    let lowQ = 0.28;
    let highQ = 0.88;

    // Quick check at lowest quality for this scale
    const lowBytes = await buildPdfFromCanvases(scaled, lowQ);
    if (lowBytes.byteLength > maxBytes) {
      // Save smallest seen in case even final scale is slightly over
      if (!bestBytes || lowBytes.byteLength < bestBytes.byteLength) {
        bestBytes = lowBytes;
        bestQuality = lowQ;
        bestScale = scaleFactor;
      }
      onProgress?.(`आकार ${Math.round(lowBytes.byteLength / 1024)} KB -> ${maxKb} KB आत बसवत आहे...`, 72 + sIdx * 4);
      continue;
    }

    // Binary search for highest quality that stays <= maxBytes
    let foundBytes = lowBytes;
    let foundQ = lowQ;

    for (let iter = 0; iter < 6; iter++) {
      const midQ = Number(((lowQ + highQ) / 2).toFixed(3));
      const midBytes = await buildPdfFromCanvases(scaled, midQ);
      if (midBytes.byteLength <= maxBytes) {
        foundBytes = midBytes;
        foundQ = midQ;
        lowQ = midQ;
      } else {
        highQ = midQ;
      }
    }

    return makeResult(foundBytes, baseCanvases.length, foundQ, scaleFactor);
  }

  // Final safety ultra-compact pass if an unusually dense 7-page scan was still > maxBytes
  const tiny = baseCanvases.map((c) => resizeCanvas(c, 0.32));
  const tinyBytes = await buildPdfFromCanvases(tiny, 0.22);
  if (!bestBytes || tinyBytes.byteLength < bestBytes.byteLength) {
    bestBytes = tinyBytes;
    bestQuality = 0.22;
    bestScale = 0.32;
  }

  return makeResult(bestBytes, baseCanvases.length, bestQuality, bestScale);
}

function makeResult(
  bytes: Uint8Array,
  pageCount: number,
  qualityUsed: number,
  scaleUsed: number
): ExportPdfResult {
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const blob = new Blob([buffer], { type: 'application/pdf' });
  const sizeBytes = blob.size;
  return {
    blob,
    sizeBytes,
    sizeKb: Math.max(1, Math.round(sizeBytes / 1024)),
    pageCount,
    qualityUsed,
    scaleUsed
  };
}

async function waitForImagesInElement(el: HTMLElement): Promise<void> {
  const imgs = Array.from(el.querySelectorAll('img'));
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) {
            resolve();
            return;
          }
          const done = () => {
            img.removeEventListener('load', done);
            img.removeEventListener('error', done);
            resolve();
          };
          img.addEventListener('load', done);
          img.addEventListener('error', done);
          setTimeout(done, 2500);
        })
    )
  );
}

/**
 * Captures rendered `.a4-page` DOM nodes into a single A4 PDF strictly targeted to [minKb..maxKb].
 * Uses `html2canvas-pro` so Tailwind v4 `oklch()` colors and Devanagari fonts render reliably.
 */
export async function exportDomElementsToCompressedPdf(
  options: ExportDomPdfOptions
): Promise<ExportPdfResult> {
  const { elements, minKb, maxKb, baseScale = 1.9, onProgress } = options;
  if (!elements.length) {
    throw new Error('PDF साठी कोणतेही पृष्ठ सापडले नाही.');
  }

  onProgress?.('फॉन्ट व पृष्ठे तयार होत आहेत...', 8);
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // continue
    }
  }

  const canvases: HTMLCanvasElement[] = [];

  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    await waitForImagesInElement(el);
    onProgress?.(
      `पृष्ठ ${i + 1} / ${elements.length} तयार होत आहे...`,
      12 + Math.round(((i + 0.5) / elements.length) * 50)
    );

    const canvas = await html2canvas(el, {
      scale: baseScale,
      useCORS: true,
      allowTaint: false,
      backgroundColor: '#ffffff',
      logging: false,
      removeContainer: true,
      windowWidth: el.scrollWidth || 794,
      windowHeight: el.scrollHeight || 1123
    });

    // Guarantee pure white background behind transparent areas before JPEG encoding
    const whiteCanvas = document.createElement('canvas');
    whiteCanvas.width = canvas.width;
    whiteCanvas.height = canvas.height;
    const ctx = whiteCanvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, whiteCanvas.width, whiteCanvas.height);
      ctx.drawImage(canvas, 0, 0);
      canvases.push(whiteCanvas);
    } else {
      canvases.push(canvas);
    }
  }

  const result = await compressCanvasesToTargetRange(canvases, minKb, maxKb, onProgress);
  onProgress?.(`तयार! आकार: ${result.sizeKb} KB`, 100);
  return result;
}

/**
 * Extracts selected pages from an uploaded/generated PDF (e.g. PAN Card Form)
 * and raster-optimizes them cleanly into [minKb..maxKb] (e.g. 500 KB - 1024 KB).
 */
export async function fitPdfBytesToSizeRange(
  options: FitPdfBytesOptions
): Promise<ExportPdfResult> {
  const { pdfBytes, pageNumbers, minKb, maxKb, onProgress } = options;
  const srcDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const totalSrcPages = srcDoc.getPageCount();
  const validPages = pageNumbers.filter((n) => n >= 1 && n <= totalSrcPages);
  if (!validPages.length) {
    throw new Error('निवडलेली पाने PDF मध्ये सापडली नाहीत.');
  }

  // Extract selected pages cleanly first
  let subsetBytes: Uint8Array;
  if (validPages.length === totalSrcPages && validPages.every((v, idx) => v === idx + 1)) {
    subsetBytes = pdfBytes;
  } else {
    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(
      srcDoc,
      validPages.map((p) => p - 1)
    );
    copied.forEach((p) => outDoc.addPage(p));
    subsetBytes = await outDoc.save({ useObjectStreams: true });
  }

  const subsetKb = subsetBytes.byteLength / 1024;
  // If raw vector PDF is already neatly within [minKb, maxKb], return it directly (sharpest possible!)
  if (subsetKb >= minKb && subsetKb <= maxKb) {
    onProgress?.(`तयार! आकार: ${Math.round(subsetKb)} KB`, 100);
    return makeResult(subsetBytes, validPages.length, 1.0, 1.0);
  }

  // Otherwise render pages via pdfjs-dist and compress/size cleanly into [minKb..maxKb]
  onProgress?.('PDF पृष्ठे उच्च गुणवत्तेत प्रोसेस होत आहेत...', 20);
  const canvases: HTMLCanvasElement[] = [];
  const renderScale = subsetKb < minKb ? 2.4 : 2.0;

  for (let i = 0; i < validPages.length; i++) {
    onProgress?.(
      `पृष्ठ ${validPages[i]} प्रोसेस होत आहे (${i + 1}/${validPages.length})...`,
      25 + Math.round(((i + 0.5) / validPages.length) * 40)
    );
    const { canvas } = await renderPdfPageToCanvas(subsetBytes, i + 1, renderScale);
    canvases.push(canvas);
  }

  const result = await compressCanvasesToTargetRange(canvases, minKb, maxKb, onProgress);
  onProgress?.(`तयार! आकार: ${result.sizeKb} KB`, 100);
  return result;
}
