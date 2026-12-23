/**
 * Compresses an uploaded QR/logo image so it stays compact for server storage and fast loading.
 */
export function compressImageToDataUrl(
  file: File,
  maxWidth = 640,
  quality = 0.82,
  maxChars = 220000
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Image read failed'));
    reader.onload = () => {
      const raw = String(reader.result || '');
      if (raw.length <= maxChars && !file.type.includes('bmp')) {
        resolve(raw);
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(raw.slice(0, maxChars));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/webp', quality);
        if (compressed.length <= maxChars) {
          resolve(compressed);
        } else {
          resolve(canvas.toDataURL('image/jpeg', 0.65));
        }
      };
      img.src = raw;
    };
    reader.readAsDataURL(file);
  });
}
