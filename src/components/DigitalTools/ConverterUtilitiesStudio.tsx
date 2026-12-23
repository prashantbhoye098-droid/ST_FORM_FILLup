import React, { useState, useEffect, useRef } from 'react';
import JSZip from 'jszip';
import JsBarcode from 'jsbarcode';
import {
  Upload,
  Download,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Archive,
  Film,
  Images,
  Barcode,
  KeyRound,
  Copy,
  Palette,
  FolderArchive,
  FolderOpen
} from 'lucide-react';
import { encodeAnimatedGif } from '../../utils/gifEncoder';
import { dataUrlToUint8Array, downloadBlob, downloadDataUrl, loadImage } from '../../utils/imageProcessors';
import { formatBytes } from '../../utils/pdfWorker';

export type UtilityMode =
  | 'images-to-gif'
  | 'gif-to-images'
  | 'zip-maker'
  | 'zip-extractor'
  | 'barcode-generator'
  | 'password-generator'
  | 'color-extractor';

interface ConverterUtilitiesStudioProps {
  mode: UtilityMode;
}

interface ColorSwatch {
  hex: string;
  rgb: string;
  count: number;
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function generateSecurePassword(opts: {
  length: number;
  upper: boolean;
  lower: boolean;
  digits: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
}): string {
  let pool = '';
  if (opts.upper) pool += opts.excludeAmbiguous ? 'ABCDEFGHJKLMNPQRSTUVWXYZ' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (opts.lower) pool += opts.excludeAmbiguous ? 'abcdefghijkmnopqrstuvwxyz' : 'abcdefghijklmnopqrstuvwxyz';
  if (opts.digits) pool += opts.excludeAmbiguous ? '23456789' : '0123456789';
  if (opts.symbols) pool += '!@#$%&*?+-_=';
  if (!pool) pool = 'abcdefghijklmnopqrstuvwxyz0123456789';

  const arr = new Uint32Array(opts.length);
  window.crypto.getRandomValues(arr);
  let out = '';
  for (let i = 0; i < opts.length; i++) {
    out += pool[arr[i] % pool.length];
  }
  return out;
}

export const ConverterUtilitiesStudio: React.FC<ConverterUtilitiesStudioProps> = ({ mode }) => {
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Images to GIF
  const [gifFrames, setGifFrames] = useState<Array<{ id: string; name: string; src: string }>>([]);
  const [gifWidth, setGifWidth] = useState(400);
  const [gifDelay, setGifDelay] = useState(450);
  const [gifOutputUrl, setGifOutputUrl] = useState('');

  // GIF to Images
  const [extractedFrames, setExtractedFrames] = useState<string[]>([]);

  // ZIP Maker
  const [zipFiles, setZipFiles] = useState<File[]>([]);
  const [zipName, setZipName] = useState('mauli-documents');

  // ZIP Extractor
  const [zipEntries, setZipEntries] = useState<Array<{ name: string; size: number; entry: JSZip.JSZipObject }>>([]);
  const [zipSourceName, setZipSourceName] = useState('');

  // Barcode Generator
  const [barcodeText, setBarcodeText] = useState('MAULI-2026-001');
  const [barcodeFormat, setBarcodeFormat] = useState<'CODE128' | 'EAN13' | 'CODE39' | 'UPC' | 'ITF14'>('CODE128');
  const [barcodeWidth, setBarcodeWidth] = useState(2);
  const [barcodeHeight, setBarcodeHeight] = useState(70);
  const [barcodeShowText, setBarcodeShowText] = useState(true);
  const [barcodeColor, setBarcodeColor] = useState('#0f172a');
  const barcodeSvgRef = useRef<SVGSVGElement | null>(null);

  // Password Generator
  const [pwLength, setPwLength] = useState(16);
  const [pwUpper, setPwUpper] = useState(true);
  const [pwLower, setPwLower] = useState(true);
  const [pwDigits, setPwDigits] = useState(true);
  const [pwSymbols, setPwSymbols] = useState(true);
  const [pwNoAmbig, setPwNoAmbig] = useState(true);
  const [pwList, setPwList] = useState<string[]>([]);

  // Color Extractor
  const [colorImgSrc, setColorImgSrc] = useState('');
  const [swatches, setSwatches] = useState<ColorSwatch[]>([]);
  const [pickedColor, setPickedColor] = useState<string>('');
  const colorImgRef = useRef<HTMLImageElement | null>(null);

  const clearMessages = () => {
    setErrorMsg('');
    setSuccessMsg('');
  };

  // Render live barcode whenever settings change
  useEffect(() => {
    if (mode !== 'barcode-generator' || !barcodeSvgRef.current) return;
    clearMessages();
    try {
      JsBarcode(barcodeSvgRef.current, barcodeText || '123456', {
        format: barcodeFormat,
        width: barcodeWidth,
        height: barcodeHeight,
        displayValue: barcodeShowText,
        lineColor: barcodeColor,
        background: '#ffffff',
        margin: 14
      });
    } catch {
      setErrorMsg('या फॉरमॅटसाठी दिलेला नंबर वैध नाही (उदा. EAN13 साठी १२-१३ अंक, CODE128 साठी कोणताही मजकूर).');
    }
  }, [mode, barcodeText, barcodeFormat, barcodeWidth, barcodeHeight, barcodeShowText, barcodeColor]);

  // Generate initial passwords when opening password generator
  useEffect(() => {
    if (mode === 'password-generator' && pwList.length === 0) {
      setPwList(
        Array.from({ length: 5 }, () =>
          generateSecurePassword({
            length: pwLength,
            upper: pwUpper,
            lower: pwLower,
            digits: pwDigits,
            symbols: pwSymbols,
            excludeAmbiguous: pwNoAmbig
          })
        )
      );
    }
  }, [mode, pwList.length, pwLength, pwUpper, pwLower, pwDigits, pwSymbols, pwNoAmbig]);

  const handleGifFrameUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    clearMessages();
    const added: Array<{ id: string; name: string; src: string }> = [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      const src = await new Promise<string>((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result as string);
        r.readAsDataURL(file);
      });
      added.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name: file.name, src });
    }
    setGifFrames((prev) => [...prev, ...added]);
  };

  const handleCreateGif = async () => {
    if (gifFrames.length < 2) {
      setErrorMsg('अॅनिमेटेड GIF बनवण्यासाठी किमान २ इमेजेस निवडा.');
      return;
    }
    setBusy(true);
    clearMessages();
    try {
      const imgs = await Promise.all(gifFrames.map((f) => loadImage(f.src)));
      const aspect = imgs[0].height / Math.max(1, imgs[0].width);
      const w = gifWidth;
      const h = Math.max(120, Math.min(720, Math.round(gifWidth * aspect)));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const imageDatas: ImageData[] = [];
      for (const img of imgs) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        const ratio = Math.min(w / img.width, h / img.height);
        const dw = img.width * ratio;
        const dh = img.height * ratio;
        ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
        imageDatas.push(ctx.getImageData(0, 0, w, h));
      }

      const blob = encodeAnimatedGif(imageDatas, w, h, gifDelay, true);
      if (gifOutputUrl) URL.revokeObjectURL(gifOutputUrl);
      const url = URL.createObjectURL(blob);
      setGifOutputUrl(url);
      setSuccessMsg(`GIF तयार झाली (${formatBytes(blob.size)}, ${imgs.length} फ्रेम्स)!`);
    } catch {
      setErrorMsg('GIF तयार करताना त्रुटी आली.');
    } finally {
      setBusy(false);
    }
  };

  const handleExtractGifFrames = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    clearMessages();
    setBusy(true);
    setExtractedFrames([]);
    try {
      // Use modern ImageDecoder when supported (Chrome/Edge) to extract all real animated frames
      if ('ImageDecoder' in window) {
        const buffer = await file.arrayBuffer();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const ImageDecoderCtor = (window as any).ImageDecoder;
        const decoder = new ImageDecoderCtor({ data: buffer, type: file.type || 'image/gif' });
        await decoder.tracks.ready;
        const count = Math.min(60, decoder.tracks.selectedTrack?.frameCount || 1);
        const urls: string[] = [];
        for (let i = 0; i < count; i++) {
          const { image } = await decoder.decode({ frameIndex: i });
          const canvas = document.createElement('canvas');
          canvas.width = image.displayWidth;
          canvas.height = image.displayHeight;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(image, 0, 0);
          image.close();
          urls.push(canvas.toDataURL('image/png'));
        }
        decoder.close();
        setExtractedFrames(urls);
        setSuccessMsg(`एकूण ${urls.length} फ्रेम्स वेगळ्या केल्या गेल्या!`);
      } else {
        const url = URL.createObjectURL(file);
        const img = await loadImage(url);
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        canvas.getContext('2d')?.drawImage(img, 0, 0);
        setExtractedFrames([canvas.toDataURL('image/png')]);
        setSuccessMsg('फ्रेम PNG म्हणून काढली गेली (सर्व फ्रेम्ससाठी Chrome/Edge वापरा).');
      }
    } catch {
      setErrorMsg('GIF मधील फ्रेम्स काढताना त्रुटी आली. कृपया वैध .gif फाईल निवडा.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateZip = async () => {
    if (!zipFiles.length) return;
    setBusy(true);
    clearMessages();
    try {
      const zip = new JSZip();
      for (const f of zipFiles) {
        zip.file(f.name, await f.arrayBuffer());
      }
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      const cleanName = (zipName.trim() || 'archive').replace(/[^a-zA-Z0-9_-]+/g, '-');
      downloadBlob(blob, `${cleanName}.zip`);
      setSuccessMsg(`${zipFiles.length} फाईल्सची ZIP (${formatBytes(blob.size)}) डाउनलोड झाली!`);
    } catch {
      setErrorMsg('ZIP बनवताना त्रुटी आली.');
    } finally {
      setBusy(false);
    }
  };

  const handleOpenZip = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    clearMessages();
    setBusy(true);
    try {
      const loaded = await JSZip.loadAsync(await file.arrayBuffer());
      const entries: Array<{ name: string; size: number; entry: JSZip.JSZipObject }> = [];
      for (const [name, entry] of Object.entries(loaded.files)) {
        if (!entry.dir) {
          const buf = await entry.async('uint8array');
          entries.push({ name, size: buf.length, entry });
        }
      }
      setZipSourceName(file.name);
      setZipEntries(entries);
      setSuccessMsg(`${entries.length} फाईल्स ZIP मधून वाचल्या गेल्या!`);
    } catch {
      setErrorMsg('ही वैध ZIP फाईल नाही किंवा ती पासवर्डने लॉक आहे.');
    } finally {
      setBusy(false);
    }
  };

  const downloadBarcodePng = () => {
    if (!barcodeSvgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(barcodeSvgRef.current);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width * 2;
      canvas.height = img.height * 2;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        downloadDataUrl(canvas.toDataURL('image/png'), `barcode-${barcodeText || 'code'}.png`);
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const downloadBarcodeSvg = () => {
    if (!barcodeSvgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(barcodeSvgRef.current);
    downloadBlob(new Blob([svgData], { type: 'image/svg+xml' }), `barcode-${barcodeText || 'code'}.svg`);
  };

  const handleExtractColors = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    clearMessages();
    const url = URL.createObjectURL(file);
    setColorImgSrc(url);
    const img = await loadImage(url);
    const canvas = document.createElement('canvas');
    const maxDim = 160;
    const ratio = Math.min(maxDim / img.width, maxDim / img.height, 1);
    canvas.width = Math.max(1, Math.round(img.width * ratio));
    canvas.height = Math.max(1, Math.round(img.height * ratio));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);

    // Bucket into coarse RGB bins to find dominant colors cleanly
    const bins = new Map<string, { r: number; g: number; b: number; count: number }>();
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const key = `${r >> 5}-${g >> 5}-${b >> 5}`;
      const existing = bins.get(key);
      if (existing) {
        existing.r += r;
        existing.g += g;
        existing.b += b;
        existing.count++;
      } else {
        bins.set(key, { r, g, b, count: 1 });
      }
    }
    const sorted = Array.from(bins.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)
      .map((b) => {
        const rr = Math.round(b.r / b.count);
        const gg = Math.round(b.g / b.count);
        const bb = Math.round(b.b / b.count);
        return {
          hex: rgbToHex(rr, gg, bb),
          rgb: `rgb(${rr}, ${gg}, ${bb})`,
          count: b.count
        };
      });
    setSwatches(sorted);
    if (sorted[0]) setPickedColor(sorted[0].hex);
  };

  const handleImagePixelPick = (e: React.MouseEvent<HTMLImageElement>) => {
    const imgEl = colorImgRef.current;
    if (!imgEl) return;
    const rect = imgEl.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * imgEl.naturalWidth);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * imgEl.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = imgEl.naturalWidth;
    canvas.height = imgEl.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(imgEl, 0, 0);
    const p = ctx.getImageData(x, y, 1, 1).data;
    const hex = rgbToHex(p[0], p[1], p[2]);
    setPickedColor(hex);
    navigator.clipboard?.writeText(hex);
    setSuccessMsg(`रंग कॉपी झाला: ${hex}`);
  };

  const titles: Record<UtilityMode, { title: string; sub: string; icon: React.ComponentType<{ className?: string }> }> = {
    'images-to-gif': {
      title: 'Images to GIF (अॅनिमेटेड GIF मेकर)',
      sub: 'एकाहून अधिक फोटो एकत्र करून हलणारे अॅनिमेटेड GIF तयार करा.',
      icon: Film
    },
    'gif-to-images': {
      title: 'GIF to Images (ZIP सह)',
      sub: 'GIF मधील सर्व फ्रेम्स PNG इमेजेस म्हणून वेगळ्या करा आणि ZIP डाउनलोड करा.',
      icon: Images
    },
    'zip-maker': {
      title: 'ZIP Maker (फाईल कॉम्प्रेसर)',
      sub: 'अनेक कागदपत्रे किंवा फोटो एकाच सुरक्षित .ZIP फाईलमध्ये पॅक करा.',
      icon: FolderArchive
    },
    'zip-extractor': {
      title: 'ZIP Extractor (अनरॅर / ओपन करा)',
      sub: 'कोणतीही .ZIP फाईल ब्राउझरमध्येच उघडून त्यातील फाईल्स एक-एक डाउनलोड करा.',
      icon: FolderOpen
    },
    'barcode-generator': {
      title: 'Barcode Generator (बारकोड तयार करा)',
      sub: 'उत्पादन, रसीद किंवा अर्जासाठी CODE128, EAN13, UPC, CODE39 बारकोड PNG/SVG.',
      icon: Barcode
    },
    'password-generator': {
      title: 'Password Generator (मजबूत पासवर्ड)',
      sub: 'ॲडमीन, ईमेल किंवा बँक खात्यांसाठी अतिसुरक्षित रँडम पासवर्ड बनवा.',
      icon: KeyRound
    },
    'color-extractor': {
      title: 'Color Extractor (रंग पॅलेट पिकर)',
      sub: 'कोणत्याही फोटोमधील मुख्य रंग आणि क्लिक केलेल्या जागेचा HEX/RGB कोड काढा.',
      icon: Palette
    }
  };

  const meta = titles[mode];
  const HeaderIcon = meta.icon;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-5">
      <div className="flex items-start gap-3 pb-4 border-b border-slate-200">
        <div className="p-2.5 rounded-xl bg-slate-100 text-indigo-700 shrink-0">
          <HeaderIcon className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">{meta.title}</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{meta.sub}</p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-medium text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Images to GIF */}
      {mode === 'images-to-gif' && (
        <div className="space-y-4">
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-xl p-8 bg-slate-50 cursor-pointer text-center">
            <Upload className="w-7 h-7 text-indigo-600 mb-2" />
            <span className="text-sm font-semibold text-slate-800">GIF फ्रेम्ससाठी फोटो निवडा (किमान २)</span>
            <input type="file" accept="image/*" multiple onChange={handleGifFrameUpload} className="hidden" />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="text-xs font-medium text-slate-700 space-y-1">
              <span>GIF रुंदी: {gifWidth}px</span>
              <input type="range" min={200} max={640} step={20} value={gifWidth} onChange={(e) => setGifWidth(Number(e.target.value))} className="w-full accent-indigo-600" />
            </label>
            <label className="text-xs font-medium text-slate-700 space-y-1">
              <span>फ्रेम वेग (Delay): {gifDelay}ms</span>
              <input type="range" min={100} max={1500} step={50} value={gifDelay} onChange={(e) => setGifDelay(Number(e.target.value))} className="w-full accent-indigo-600" />
            </label>
          </div>
          {gifFrames.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {gifFrames.map((f) => (
                <div key={f.id} className="relative group">
                  <img src={f.src} alt={f.name} className="w-16 h-16 object-cover rounded-lg border border-slate-200" />
                  <button
                    type="button"
                    onClick={() => setGifFrames((prev) => prev.filter((x) => x.id !== f.id))}
                    className="absolute -top-1.5 -right-1.5 p-1 bg-rose-600 text-white rounded-full cursor-pointer"
                    aria-label="काढा"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={handleCreateGif}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer disabled:opacity-60"
            >
              {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Film className="w-4 h-4" />}
              <span>अॅनिमेटेड GIF तयार करा</span>
            </button>
            {gifOutputUrl && (
              <a
                href={gifOutputUrl}
                download="mauli-animated.gif"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl"
              >
                <Download className="w-4 h-4" />
                <span>.GIF डाउनलोड करा</span>
              </a>
            )}
          </div>
          {gifOutputUrl && (
            <div className="bg-slate-100 rounded-xl p-4 flex justify-center">
              <img src={gifOutputUrl} alt="Generated GIF" className="max-h-72 rounded-lg border border-slate-300" />
            </div>
          )}
        </div>
      )}

      {/* GIF to Images */}
      {mode === 'gif-to-images' && (
        <div className="space-y-4">
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-xl p-8 bg-slate-50 cursor-pointer text-center">
            <Upload className="w-7 h-7 text-indigo-600 mb-2" />
            <span className="text-sm font-semibold text-slate-800">.GIF फाईल निवडा</span>
            <input type="file" accept="image/gif,.gif" onChange={handleExtractGifFrames} className="hidden" />
          </label>
          {busy && <div className="text-xs text-slate-600">फ्रेम्स काढल्या जात आहेत...</div>}
          {extractedFrames.length > 0 && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={async () => {
                  const zip = new JSZip();
                  extractedFrames.forEach((url, idx) => {
                    zip.file(`frame-${idx + 1}.png`, dataUrlToUint8Array(url));
                  });
                  downloadBlob(await zip.generateAsync({ type: 'blob' }), 'gif-frames.zip');
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl cursor-pointer"
              >
                <Archive className="w-4 h-4" />
                <span>सर्व फ्रेम्स ZIP डाउनलोड ({extractedFrames.length})</span>
              </button>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {extractedFrames.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => downloadDataUrl(url, `frame-${idx + 1}.png`)}
                    className="p-1.5 border border-slate-200 rounded-lg hover:border-indigo-400 bg-slate-50 cursor-pointer"
                    title={`फ्रेम ${idx + 1} डाउनलोड करा`}
                  >
                    <img src={url} alt={`Frame ${idx + 1}`} className="w-full h-20 object-contain" />
                    <div className="text-[10px] text-slate-600 mt-1 tabular-nums">#{idx + 1}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ZIP Maker */}
      {mode === 'zip-maker' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <label className="sm:col-span-2 text-xs font-medium text-slate-700 space-y-1">
              <span>ZIP फाईलचे नाव</span>
              <input
                type="text"
                value={zipName}
                onChange={(e) => setZipName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </label>
            <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold rounded-lg cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>फाईल्स जोडा</span>
              <input
                type="file"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  e.target.value = '';
                  if (files.length) setZipFiles((prev) => [...prev, ...files]);
                }}
                className="hidden"
              />
            </label>
          </div>

          {zipFiles.length > 0 && (
            <div className="space-y-2">
              {zipFiles.map((f, idx) => (
                <div key={`${f.name}-${idx}`} className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 text-xs">
                  <span className="truncate font-medium text-slate-800">{f.name}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-slate-500 tabular-nums">{formatBytes(f.size)}</span>
                    <button
                      type="button"
                      onClick={() => setZipFiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                disabled={busy}
                onClick={handleCreateZip}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer disabled:opacity-60"
              >
                {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                <span>ZIP डाउनलोड करा ({zipFiles.length} फाईल्स)</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ZIP Extractor */}
      {mode === 'zip-extractor' && (
        <div className="space-y-4">
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-xl p-8 bg-slate-50 cursor-pointer text-center">
            <Upload className="w-7 h-7 text-indigo-600 mb-2" />
            <span className="text-sm font-semibold text-slate-800">.ZIP फाईल निवडा</span>
            <input type="file" accept=".zip,application/zip" onChange={handleOpenZip} className="hidden" />
          </label>
          {zipEntries.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">
                {zipSourceName} · {zipEntries.length} फाईल्स
              </div>
              {zipEntries.map((item) => (
                <div key={item.name} className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border border-slate-200 text-xs">
                  <span className="truncate font-medium text-slate-800">{item.name}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-slate-500 tabular-nums">{formatBytes(item.size)}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        const blob = await item.entry.async('blob');
                        downloadBlob(blob, item.name.split('/').pop() || item.name);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold rounded-md cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>डाउनलोड</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Barcode Generator */}
      {mode === 'barcode-generator' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <label className="block text-xs font-medium text-slate-700 space-y-1">
              <span>बारकोड नंबर / मजकूर</span>
              <input
                type="text"
                value={barcodeText}
                onChange={(e) => setBarcodeText(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-medium text-slate-700 space-y-1">
                <span>प्रकार (Format)</span>
                <select
                  value={barcodeFormat}
                  onChange={(e) => setBarcodeFormat(e.target.value as typeof barcodeFormat)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm"
                >
                  <option value="CODE128">CODE128</option>
                  <option value="EAN13">EAN-13</option>
                  <option value="UPC">UPC</option>
                  <option value="CODE39">CODE39</option>
                  <option value="ITF14">ITF-14</option>
                </select>
              </label>
              <label className="text-xs font-medium text-slate-700 space-y-1">
                <span>रंग</span>
                <input
                  type="color"
                  value={barcodeColor}
                  onChange={(e) => setBarcodeColor(e.target.value)}
                  className="w-full h-9 rounded-lg border border-slate-300 cursor-pointer"
                />
              </label>
              <label className="text-xs font-medium text-slate-700 space-y-1">
                <span>रेघ जाडी ({barcodeWidth})</span>
                <input type="range" min={1} max={4} step={0.5} value={barcodeWidth} onChange={(e) => setBarcodeWidth(Number(e.target.value))} className="w-full accent-indigo-600" />
              </label>
              <label className="text-xs font-medium text-slate-700 space-y-1">
                <span>उंची ({barcodeHeight}px)</span>
                <input type="range" min={35} max={140} value={barcodeHeight} onChange={(e) => setBarcodeHeight(Number(e.target.value))} className="w-full accent-indigo-600" />
              </label>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={barcodeShowText}
                onChange={(e) => setBarcodeShowText(e.target.checked)}
                className="w-4 h-4 accent-indigo-600"
              />
              <span>खाली मजकूर दाखवा</span>
            </label>
            <div className="flex flex-wrap gap-3 pt-2">
              <button type="button" onClick={downloadBarcodePng} className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer">
                <Download className="w-4 h-4" />
                <span>PNG डाउनलोड</span>
              </button>
              <button type="button" onClick={downloadBarcodeSvg} className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl cursor-pointer">
                <Download className="w-4 h-4" />
                <span>SVG डाउनलोड</span>
              </button>
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 flex items-center justify-center min-h-[200px] overflow-x-auto">
            <svg ref={barcodeSvgRef} />
          </div>
        </div>
      )}

      {/* Password Generator */}
      {mode === 'password-generator' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-center">
            <label className="sm:col-span-2 lg:col-span-1 text-xs font-medium text-slate-700 space-y-1">
              <span>पासवर्ड लांबी: {pwLength} अक्षरे</span>
              <input type="range" min={8} max={48} value={pwLength} onChange={(e) => setPwLength(Number(e.target.value))} className="w-full accent-indigo-600" />
            </label>
            <div className="sm:col-span-2 flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-slate-700">
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={pwUpper} onChange={(e) => setPwUpper(e.target.checked)} className="accent-indigo-600" /> ABC</label>
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={pwLower} onChange={(e) => setPwLower(e.target.checked)} className="accent-indigo-600" /> abc</label>
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={pwDigits} onChange={(e) => setPwDigits(e.target.checked)} className="accent-indigo-600" /> 0-9</label>
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={pwSymbols} onChange={(e) => setPwSymbols(e.target.checked)} className="accent-indigo-600" /> @#$%</label>
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={pwNoAmbig} onChange={(e) => setPwNoAmbig(e.target.checked)} className="accent-indigo-600" /> गोंधळवणारे टाळा (0/O/l/1)</label>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setPwList(
                Array.from({ length: 5 }, () =>
                  generateSecurePassword({
                    length: pwLength,
                    upper: pwUpper,
                    lower: pwLower,
                    digits: pwDigits,
                    symbols: pwSymbols,
                    excludeAmbiguous: pwNoAmbig
                  })
                )
              );
              clearMessages();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>नवीन ५ मजबूत पासवर्ड तयार करा</span>
          </button>

          <div className="space-y-2">
            {pwList.map((pw, idx) => (
              <div key={idx} className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50">
                <code className="text-sm font-mono font-semibold text-slate-900 break-all">{pw}</code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(pw);
                    setSuccessMsg(`पासवर्ड #${idx + 1} कॉपी झाला!`);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg text-xs font-semibold shrink-0 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>कॉपी</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Color Extractor */}
      {mode === 'color-extractor' && (
        <div className="space-y-4">
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-xl p-6 bg-slate-50 cursor-pointer text-center">
            <Upload className="w-6 h-6 text-indigo-600 mb-1.5" />
            <span className="text-sm font-semibold text-slate-800">कोणतीही इमेज निवडा (क्लिक करून अचूक रंग कॉपी करा)</span>
            <input type="file" accept="image/*" onChange={handleExtractColors} className="hidden" />
          </label>
          {colorImgSrc && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-slate-100 rounded-xl p-4 flex items-center justify-center">
                <img
                  ref={colorImgRef}
                  src={colorImgSrc}
                  alt="Color source"
                  onClick={handleImagePixelPick}
                  className="max-h-72 object-contain rounded-lg cursor-crosshair shadow-sm"
                />
              </div>
              <div className="space-y-4">
                {pickedColor && (
                  <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50">
                    <div className="w-10 h-10 rounded-lg border border-slate-300 shrink-0" style={{ backgroundColor: pickedColor }} />
                    <div>
                      <div className="text-xs text-slate-500">निवडलेला रंग</div>
                      <div className="text-sm font-mono font-bold text-slate-900">{pickedColor}</div>
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  {swatches.map((s) => (
                    <button
                      key={s.hex}
                      type="button"
                      onClick={() => {
                        setPickedColor(s.hex);
                        navigator.clipboard?.writeText(s.hex);
                        setSuccessMsg(`कॉपी झाले: ${s.hex}`);
                      }}
                      className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:border-indigo-400 text-left cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg border border-slate-200 shrink-0" style={{ backgroundColor: s.hex }} />
                      <div className="min-w-0">
                        <div className="text-xs font-mono font-bold text-slate-900">{s.hex}</div>
                        <div className="text-[10px] font-mono text-slate-500 truncate">{s.rgb}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
