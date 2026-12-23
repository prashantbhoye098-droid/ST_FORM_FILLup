import * as pdfjsLib from 'pdfjs-dist';

// Configure worker using official CDN matching installed version
if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;
}

export interface RenderedPdfPage {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
}

/**
 * Get total number of pages in a PDF
 */
export async function getPdfPageCount(data: ArrayBuffer | Uint8Array): Promise<number> {
  const loadingTask = pdfjsLib.getDocument({
    data: data instanceof Uint8Array ? data : new Uint8Array(data)
  });
  const pdf = await loadingTask.promise;
  return pdf.numPages;
}

/**
 * Render a specific page of a PDF to an HTML5 Canvas
 */
export async function renderPdfPageToCanvas(
  data: ArrayBuffer | Uint8Array,
  pageNumber: number = 1,
  scale: number = 2.0
): Promise<HTMLCanvasElement> {
  const loadingTask = pdfjsLib.getDocument({
    data: data instanceof Uint8Array ? data : new Uint8Array(data)
  });
  const pdf = await loadingTask.promise;
  const page = await pdf.getPage(pageNumber);

  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Canvas 2D context not available');
  }

  canvas.width = viewport.width;
  canvas.height = viewport.height;

  await page.render({
    canvasContext: context,
    viewport: viewport
  }).promise;

  return canvas;
}

/**
 * Render a specific PDF page to Data URL (JPG or PNG)
 */
export async function renderPdfPageToDataUrl(
  data: ArrayBuffer | Uint8Array,
  pageNumber: number = 1,
  scale: number = 2.0,
  format: 'image/jpeg' | 'image/png' = 'image/jpeg',
  quality: number = 0.92
): Promise<RenderedPdfPage> {
  const canvas = await renderPdfPageToCanvas(data, pageNumber, scale);
  const dataUrl = canvas.toDataURL(format, quality);
  return {
    pageNumber,
    dataUrl,
    width: canvas.width,
    height: canvas.height
  };
}

/**
 * Render all pages of a PDF to images
 */
export async function renderAllPdfPages(
  data: ArrayBuffer | Uint8Array,
  scale: number = 2.0,
  format: 'image/jpeg' | 'image/png' = 'image/jpeg',
  quality: number = 0.92,
  onProgress?: (current: number, total: number) => void
): Promise<RenderedPdfPage[]> {
  const loadingTask = pdfjsLib.getDocument({
    data: data instanceof Uint8Array ? data : new Uint8Array(data)
  });
  const pdf = await loadingTask.promise;
  const total = pdf.numPages;
  const results: RenderedPdfPage[] = [];

  for (let i = 1; i <= total; i++) {
    onProgress?.(i, total);
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');

    if (context) {
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: context, viewport }).promise;
      results.push({
        pageNumber: i,
        dataUrl: canvas.toDataURL(format, quality),
        width: canvas.width,
        height: canvas.height
      });
    }
  }

  return results;
}
