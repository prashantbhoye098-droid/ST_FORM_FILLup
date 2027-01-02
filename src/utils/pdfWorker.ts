import * as pdfjsLib from 'pdfjs-dist';

// PDF.js worker, CMaps and standard fonts are served from our own origin
// (copied into dist/pdfjs by the Vite build, see vite.config.ts). Loading
// them from a third-party CDN meant that whenever that CDN was slow/blocked
// on the operator's network, PDF.js fell back to substitute fonts and the
// Marathi/Devanagari text inside uploaded card PDFs rendered garbled / in a
// different language. Same-origin files always match the bundled pdfjs-dist
// version exactly.
const PDFJS_BASE_URL =
  typeof window !== 'undefined' ? `${window.location.origin}/pdfjs/` : '/pdfjs/';

if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `${PDFJS_BASE_URL}pdf.worker.min.js`;
}

const PDFJS_CMAP_URL = `${PDFJS_BASE_URL}cmaps/`;
const PDFJS_STANDARD_FONTS_URL = `${PDFJS_BASE_URL}standard_fonts/`;

/**
 * Single source of truth for opening a PDF document.
 *
 * - cMapUrl/standardFontDataUrl: required so CID/Devanagari text and
 *   non-embedded standard fonts decode with the correct glyphs.
 * - useSystemFonts: false — never substitute a same-named system font for
 *   the font embedded in the PDF. Government card PDFs (Aadhaar, Ayushman,
 *   voter, ration) use legacy/custom Marathi fonts whose glyph mapping only
 *   matches the embedded font; a system substitute changes the language of
 *   the rendered text.
 * - disableFontFace: false — load the embedded font so canvas rendering
 *   looks exactly like the original PDF.
 */
export function pdfDocumentParams(
  data: ArrayBuffer | Uint8Array,
  password?: string
) {
  return {
    data: cloneBytes(data),
    password: password || undefined,
    cMapUrl: PDFJS_CMAP_URL,
    cMapPacked: true,
    standardFontDataUrl: PDFJS_STANDARD_FONTS_URL,
    useSystemFonts: false,
    disableFontFace: false,
    enableXfa: true
  };
}

const MAX_PDF_RENDER_DIM = 4500;

export interface RenderedPdfPage {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
  widthPt: number;
  heightPt: number;
}

export interface PdfRenderOptions {
  password?: string;
  scale?: number;
  format?: 'image/jpeg' | 'image/png';
  quality?: number;
  grayscale?: boolean;
  contrast?: number; // 100 = normal
}

export function cloneBytes(data: ArrayBuffer | Uint8Array): Uint8Array {
  if (data instanceof Uint8Array) {
    return new Uint8Array(data);
  }
  return new Uint8Array(data.slice(0));
}

export function isPdfPasswordError(err: unknown): 'need' | 'incorrect' | null {
  if (!err || typeof err !== 'object') return null;
  const anyErr = err as { name?: string; code?: number; message?: string };
  if (anyErr.name === 'PasswordException') {
    return anyErr.code === 2 ? 'incorrect' : 'need';
  }
  if (typeof anyErr.message === 'string' && /password/i.test(anyErr.message)) {
    return /incorrect|wrong/i.test(anyErr.message) ? 'incorrect' : 'need';
  }
  return null;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  const kb = bytes / 1024;
  if (kb >= 1024) {
    return `${(kb / 1024).toFixed(2)} MB`;
  }
  if (kb < 10) {
    return `${kb.toFixed(1)} KB`;
  }
  return `${Math.round(kb)} KB`;
}

function applyGrayscaleAndContrast(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  grayscale: boolean,
  contrast: number
) {
  if (!grayscale && contrast === 100) return;
  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;
  const factor = contrast / 100;

  for (let i = 0; i < d.length; i += 4) {
    let r = d[i];
    let g = d[i + 1];
    let b = d[i + 2];

    if (grayscale) {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum;
      g = lum;
      b = lum;
    }

    if (contrast !== 100) {
      r = Math.min(255, Math.max(0, (r - 128) * factor + 128));
      g = Math.min(255, Math.max(0, (g - 128) * factor + 128));
      b = Math.min(255, Math.max(0, (b - 128) * factor + 128));
    }

    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
  }
  ctx.putImageData(imgData, 0, 0);
}

export async function getPdfInfo(
  data: ArrayBuffer | Uint8Array,
  password?: string
): Promise<{ numPages: number; pageSizes: Array<{ widthPt: number; heightPt: number }> }> {
  const loadingTask = pdfjsLib.getDocument(pdfDocumentParams(data, password));
  const pdf = await loadingTask.promise;
  const pageSizes: Array<{ widthPt: number; heightPt: number }> = [];
  const limit = Math.min(pdf.numPages, 100);
  for (let i = 1; i <= limit; i++) {
    const page = await pdf.getPage(i);
    const vp = page.getViewport({ scale: 1 });
    pageSizes.push({ widthPt: vp.width, heightPt: vp.height });
  }
  const result = { numPages: pdf.numPages, pageSizes };
  await pdf.destroy();
  return result;
}

export async function getPdfPageCount(
  data: ArrayBuffer | Uint8Array,
  password?: string
): Promise<number> {
  const info = await getPdfInfo(data, password);
  return info.numPages;
}

export async function renderPdfPageToCanvas(
  data: ArrayBuffer | Uint8Array,
  pageNumber: number = 1,
  scale: number = 2.0,
  password?: string
): Promise<{ canvas: HTMLCanvasElement; widthPt: number; heightPt: number }> {
  const loadingTask = pdfjsLib.getDocument(pdfDocumentParams(data, password));
  const pdf = await loadingTask.promise;
  const page = await pdf.getPage(pageNumber);

  const baseViewport = page.getViewport({ scale: 1 });
  const maxBaseSide = Math.max(1, baseViewport.width, baseViewport.height);
  const safeScale =
    maxBaseSide * scale > MAX_PDF_RENDER_DIM
      ? Math.max(1, MAX_PDF_RENDER_DIM / maxBaseSide)
      : scale;
  const viewport = page.getViewport({ scale: safeScale });
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { alpha: false });

  if (!context) {
    await pdf.destroy();
    throw new Error('Canvas 2D context not available');
  }

  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));

  // Crisp pure white background so cards & text render without alpha halos
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvasContext: context,
    viewport,
    intent: 'print',
    annotationMode: pdfjsLib.AnnotationMode.ENABLE
  }).promise;

  await pdf.destroy();
  return {
    canvas,
    widthPt: baseViewport.width,
    heightPt: baseViewport.height
  };
}

export async function renderPdfPageToDataUrl(
  data: ArrayBuffer | Uint8Array,
  pageNumber: number = 1,
  scale: number = 2.0,
  format: 'image/jpeg' | 'image/png' = 'image/jpeg',
  quality: number = 0.92,
  options?: { password?: string; grayscale?: boolean; contrast?: number }
): Promise<RenderedPdfPage> {
  const { canvas, widthPt, heightPt } = await renderPdfPageToCanvas(
    data,
    pageNumber,
    scale,
    options?.password
  );
  const ctx = canvas.getContext('2d');
  if (ctx && (options?.grayscale || (options?.contrast && options.contrast !== 100))) {
    applyGrayscaleAndContrast(
      ctx,
      canvas.width,
      canvas.height,
      Boolean(options.grayscale),
      options.contrast ?? 100
    );
  }
  const dataUrl = canvas.toDataURL(format, quality);
  return {
    pageNumber,
    dataUrl,
    width: canvas.width,
    height: canvas.height,
    widthPt,
    heightPt
  };
}

export async function renderAllPdfPages(
  data: ArrayBuffer | Uint8Array,
  scale: number = 2.0,
  format: 'image/jpeg' | 'image/png' = 'image/jpeg',
  quality: number = 0.92,
  onProgress?: (current: number, total: number) => void,
  options?: {
    password?: string;
    grayscale?: boolean;
    contrast?: number;
    pageNumbers?: number[];
  }
): Promise<RenderedPdfPage[]> {
  const loadingTask = pdfjsLib.getDocument(pdfDocumentParams(data, options?.password));
  const pdf = await loadingTask.promise;
  const total = pdf.numPages;
  const pagesToRender =
    options?.pageNumbers && options.pageNumbers.length > 0
      ? options.pageNumbers.filter((n) => n >= 1 && n <= total)
      : Array.from({ length: total }, (_, idx) => idx + 1);

  const results: RenderedPdfPage[] = [];

  for (let idx = 0; idx < pagesToRender.length; idx++) {
    const pageNum = pagesToRender[idx];
    onProgress?.(idx + 1, pagesToRender.length);
    const page = await pdf.getPage(pageNum);
    const baseViewport = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');

    if (context) {
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: context, viewport }).promise;

      if (options?.grayscale || (options?.contrast && options.contrast !== 100)) {
        applyGrayscaleAndContrast(
          context,
          canvas.width,
          canvas.height,
          Boolean(options.grayscale),
          options.contrast ?? 100
        );
      }

      results.push({
        pageNumber: pageNum,
        dataUrl: canvas.toDataURL(format, quality),
        width: canvas.width,
        height: canvas.height,
        widthPt: baseViewport.width,
        heightPt: baseViewport.height
      });
    }
  }

  await pdf.destroy();
  return results;
}
