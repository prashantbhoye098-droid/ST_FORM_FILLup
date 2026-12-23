/**
 * High-performance browser-based image and PDF byte processing tools
 * Specifically designed for Maharashtra Digital Seva Kendra workflows
 */

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Trigger browser file download from Blob
 */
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

/**
 * Trigger browser file download from Data URL
 */
export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * Load HTMLImageElement from Data URL or Blob URL
 */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(new Error('Failed to load image: ' + e));
    img.src = src;
  });
}

/**
 * Crop a specific rectangle from an image and export as Data URL
 */
export async function cropImageToDataUrl(
  imageSrc: string,
  rect: CropRect,
  format: 'image/jpeg' | 'image/png' = 'image/jpeg',
  quality: number = 0.95
): Promise<string> {
  const img = await loadImage(imageSrc);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(rect.width));
  canvas.height = Math.max(1, Math.round(rect.height));

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context not available');

  ctx.drawImage(
    img,
    rect.x,
    rect.y,
    rect.width,
    rect.height,
    0,
    0,
    canvas.width,
    canvas.height
  );

  return canvas.toDataURL(format, quality);
}

/**
 * Resize image to exact width and height in pixels with optional quality
 */
export async function resizeImageToDataUrl(
  imageSrc: string,
  targetWidth: number,
  targetHeight: number,
  format: 'image/jpeg' | 'image/png' = 'image/jpeg',
  quality: number = 0.92
): Promise<string> {
  const img = await loadImage(imageSrc);
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context not available');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  return canvas.toDataURL(format, quality);
}

/**
 * Adjust image quality or dimensions to fit under or close to target KB
 */
export async function compressImageToTargetKb(
  imageSrc: string,
  targetKb: number,
  format: 'image/jpeg' | 'image/webp' = 'image/jpeg'
): Promise<{ dataUrl: string; sizeKb: number }> {
  const img = await loadImage(imageSrc);
  const targetBytes = targetKb * 1024;

  let minQ = 0.05;
  let maxQ = 0.98;
  let bestDataUrl = '';
  let bestSize = Infinity;

  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0);

  // Binary search quality
  for (let i = 0; i < 7; i++) {
    const midQ = (minQ + maxQ) / 2;
    const testUrl = canvas.toDataURL(format, midQ);
    const byteLength = Math.round((testUrl.length * 3) / 4);

    if (byteLength <= targetBytes) {
      bestDataUrl = testUrl;
      bestSize = byteLength;
      minQ = midQ; // try higher quality
    } else {
      maxQ = midQ; // need lower quality
    }
  }

  // If still too large even at minimum quality, scale down dimensions
  if (!bestDataUrl || bestSize > targetBytes) {
    let scale = 0.85;
    while (scale > 0.2) {
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const testUrl = canvas.toDataURL(format, 0.7);
      const byteLength = Math.round((testUrl.length * 3) / 4);
      if (byteLength <= targetBytes) {
        bestDataUrl = testUrl;
        bestSize = byteLength;
        break;
      }
      scale -= 0.15;
    }
  }

  if (!bestDataUrl) {
    bestDataUrl = canvas.toDataURL(format, 0.6);
    bestSize = Math.round((bestDataUrl.length * 3) / 4);
  }

  return { dataUrl: bestDataUrl, sizeKb: Math.round(bestSize / 1024) };
}

/**
 * Increase file size of a JPEG to exact target KB (Safe JPEG COM padding marker)
 * Without distorting or altering any pixel of the photograph!
 */
export function padJpegToTargetKb(jpegDataUrl: string, targetKb: number): Blob {
  // Convert Data URL to binary Uint8Array
  const base64 = jpegDataUrl.split(',')[1];
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const targetBytes = targetKb * 1024;
  if (bytes.length >= targetBytes) {
    return new Blob([bytes], { type: 'image/jpeg' });
  }

  const paddingNeeded = targetBytes - bytes.length;
  // JPEG comment marker format: 0xFF, 0xFE, length (2 bytes high/low), comment payload
  // Max comment length per marker is 65533 bytes
  const chunks: Uint8Array[] = [bytes];
  let remainingPadding = paddingNeeded;

  while (remainingPadding > 0) {
    const chunkPadding = Math.min(remainingPadding, 60000);
    const marker = new Uint8Array(4 + chunkPadding);
    marker[0] = 0xff;
    marker[1] = 0xfe; // COM marker
    const markerLen = 2 + chunkPadding;
    marker[2] = (markerLen >> 8) & 0xff;
    marker[3] = markerLen & 0xff;
    // Fill payload with safe ASCII whitespace/comment
    for (let j = 0; j < chunkPadding; j++) {
      marker[4 + j] = 0x20; // space character
    }
    chunks.push(marker);
    remainingPadding -= marker.length;
  }

  return new Blob(chunks as unknown as BlobPart[], { type: 'image/jpeg' });
}

/**
 * Increase file size of a PDF to exact target KB
 * Safely appends valid non-executable comment padding at the end of the PDF
 */
export function padPdfToTargetKb(pdfBytes: Uint8Array, targetKb: number): Uint8Array {
  const targetBytes = targetKb * 1024;
  if (pdfBytes.length >= targetBytes) {
    return pdfBytes;
  }

  const paddingNeeded = targetBytes - pdfBytes.length;
  const result = new Uint8Array(targetBytes);
  result.set(pdfBytes, 0);

  // Write safe PDF comment
  const prefix = '\n% MAULI_SEVA_KENDRA_BYTE_PADDING_START\n% ';
  const suffix = '\n% PADDING_END\n';
  const encoder = new TextEncoder();
  const prefixBytes = encoder.encode(prefix);
  const suffixBytes = encoder.encode(suffix);

  let offset = pdfBytes.length;
  result.set(prefixBytes, offset);
  offset += prefixBytes.length;

  const fillLength = Math.max(0, targetBytes - offset - suffixBytes.length);
  for (let i = 0; i < fillLength; i++) {
    result[offset + i] = 0x30 + (i % 10); // Safe ASCII numbers 0-9
  }
  offset += fillLength;

  result.set(suffixBytes, offset);
  return result;
}

/**
 * Client-side Background Removal and Color Replacement (White, Light Blue, Grey, Transparent)
 */
export async function removeOrReplaceBackground(
  imageSrc: string,
  options: {
    bgColor: 'white' | 'blue' | 'grey' | 'transparent';
    tolerance?: number; // 10 to 60
    feather?: number; // 1 to 4
  }
): Promise<string> {
  const img = await loadImage(imageSrc);
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context not available');

  ctx.drawImage(img, 0, 0);
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;

  // Sample corner background colors (top-left, top-right, edge points)
  const samplePoints = [
    { x: 2, y: 2 },
    { x: canvas.width - 3, y: 2 },
    { x: Math.round(canvas.width / 2), y: 2 },
    { x: 2, y: Math.round(canvas.height / 3) },
    { x: canvas.width - 3, y: Math.round(canvas.height / 3) }
  ];

  let sumR = 0, sumG = 0, sumB = 0;
  for (const p of samplePoints) {
    const idx = (p.y * canvas.width + p.x) * 4;
    sumR += data[idx];
    sumG += data[idx + 1];
    sumB += data[idx + 2];
  }
  const bgR = sumR / samplePoints.length;
  const bgG = sumG / samplePoints.length;
  const bgB = sumB / samplePoints.length;

  const tolerance = options.tolerance ?? 32;
  const tolSq = tolerance * tolerance;

  // Replacement target RGB
  let targetR = 255, targetG = 255, targetB = 255, targetA = 255;
  if (options.bgColor === 'transparent') {
    targetA = 0;
  } else if (options.bgColor === 'blue') {
    // Official Passport studio light blue
    targetR = 100; targetG = 165; targetB = 240;
  } else if (options.bgColor === 'grey') {
    targetR = 230; targetG = 233; targetB = 238;
  }

  // Simple flood / edge connected mask
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const dr = r - bgR;
    const dg = g - bgG;
    const db = b - bgB;
    const distSq = dr * dr + dg * dg + db * db;

    if (distSq < tolSq) {
      if (options.bgColor === 'transparent') {
        data[i + 3] = 0;
      } else {
        data[i] = targetR;
        data[i + 1] = targetG;
        data[i + 2] = targetB;
        data[i + 3] = targetA;
      }
    } else if (distSq < tolSq * 1.5) {
      // Soft edge feathering
      const ratio = (distSq - tolSq) / (tolSq * 0.5);
      if (options.bgColor === 'transparent') {
        data[i + 3] = Math.round(data[i + 3] * ratio);
      } else {
        data[i] = Math.round(r * ratio + targetR * (1 - ratio));
        data[i + 1] = Math.round(g * ratio + targetG * (1 - ratio));
        data[i + 2] = Math.round(b * ratio + targetB * (1 - ratio));
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL(options.bgColor === 'transparent' ? 'image/png' : 'image/jpeg', 0.95);
}
