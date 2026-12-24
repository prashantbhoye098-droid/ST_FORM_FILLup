import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Crop,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Check,
  X,
  Sparkles,
  Move,
  Maximize2,
  SkipForward
} from 'lucide-react';

export type CropMode = 'photo' | 'signature';

interface AspectPreset {
  id: 'passport' | 'signature' | 'square' | 'free';
  label: string;
  ratio: number | null; // width / height
}

const ASPECT_PRESETS: AspectPreset[] = [
  { id: 'passport', label: 'पासपोर्ट 3.5×4.5', ratio: 3.5 / 4.5 },
  { id: 'signature', label: 'स्वाक्षरी 3:1', ratio: 3 / 1 },
  { id: 'square', label: 'चौरस 1:1', ratio: 1 },
  { id: 'free', label: 'फ्री क्रॉप', ratio: null }
];

interface CropRect {
  x: number; // 0..stageW
  y: number; // 0..stageH
  w: number;
  h: number;
}

type DragHandle = 'move' | 'nw' | 'ne' | 'sw' | 'se';

interface DragState {
  handle: DragHandle;
  startX: number;
  startY: number;
  startRect: CropRect;
}

interface ImageCropModalProps {
  isOpen: boolean;
  imageSrc: string;
  mode: CropMode;
  title?: string;
  onConfirm: (croppedDataUrl: string) => void;
  onSkip?: (originalDataUrl: string) => void;
  onClose: () => void;
}

const MAX_STAGE_W = 520;
const MAX_STAGE_H = 380;
const MIN_CROP_SIZE = 32;

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

function getDefaultCropRect(stageW: number, stageH: number, ratio: number | null): CropRect {
  if (!ratio) {
    const padX = stageW * 0.1;
    const padY = stageH * 0.1;
    return { x: padX, y: padY, w: stageW - padX * 2, h: stageH - padY * 2 };
  }

  let w = stageW * 0.84;
  let h = w / ratio;
  if (h > stageH * 0.84) {
    h = stageH * 0.84;
    w = h * ratio;
  }
  return {
    x: (stageW - w) / 2,
    y: (stageH - h) / 2,
    w,
    h
  };
}

/**
 * Enhances photographed signatures on grey/shadowed paper by stretching
 * luminance into crisp dark ink on a pure white background.
 */
function applyCleanSignatureFilter(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // Compute an adaptive paper-brightness reference from sampled pixels
  let lumSum = 0;
  let lumCount = 0;
  const step = Math.max(1, Math.floor((w * h) / 2500));
  for (let i = 0; i < d.length; i += 4 * step) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    lumSum += lum;
    lumCount++;
  }
  const avgLum = lumCount > 0 ? lumSum / lumCount : 185;
  const whitePoint = clamp(avgLum - 12, 115, 225);
  const blackPoint = clamp(whitePoint * 0.48, 35, 115);

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;

    if (lum >= whitePoint) {
      d[i] = 255;
      d[i + 1] = 255;
      d[i + 2] = 255;
    } else if (lum <= blackPoint) {
      // Keep slight ink richness (dark blue/black)
      const factor = 0.22;
      d[i] = Math.round(r * factor);
      d[i + 1] = Math.round(g * factor);
      d[i + 2] = Math.round(b * factor);
    } else {
      const t = (lum - blackPoint) / (whitePoint - blackPoint);
      const curved = Math.pow(t, 1.35);
      const val = Math.round(curved * 255);
      d[i] = val;
      d[i + 1] = val;
      d[i + 2] = val;
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

export const ImageCropModal: React.FC<ImageCropModalProps> = ({
  isOpen,
  imageSrc,
  mode,
  title,
  onConfirm,
  onSkip,
  onClose
}) => {
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [zoom, setZoom] = useState(1);
  const [presetId, setPresetId] = useState<AspectPreset['id']>(
    mode === 'signature' ? 'signature' : 'passport'
  );
  const [cleanSignature, setCleanSignature] = useState(mode === 'signature');
  const [stageSize, setStageSize] = useState({ w: 400, h: 300 });
  const [crop, setCrop] = useState<CropRect>({ x: 40, y: 30, w: 320, h: 240 });
  const [previewUrl, setPreviewUrl] = useState('');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const activePreset = ASPECT_PRESETS.find((p) => p.id === presetId) ?? ASPECT_PRESETS[0];

  // Reset modal controls when opened with a new image/mode
  useEffect(() => {
    if (!isOpen) return;
    setRotation(0);
    setZoom(1);
    setPresetId(mode === 'signature' ? 'signature' : 'passport');
    setCleanSignature(mode === 'signature');
    setPreviewUrl('');
  }, [isOpen, imageSrc, mode]);

  // Load image element
  useEffect(() => {
    if (!isOpen || !imageSrc) {
      setImgEl(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setImgEl(img);
    };
    img.src = imageSrc;
  }, [isOpen, imageSrc]);

  // Compute responsive stage dimensions whenever image or rotation changes
  useEffect(() => {
    if (!imgEl) return;
    const isSideways = rotation === 90 || rotation === 270;
    const natW = isSideways ? imgEl.naturalHeight : imgEl.naturalWidth;
    const natH = isSideways ? imgEl.naturalWidth : imgEl.naturalHeight;

    const maxAvailW = Math.min(MAX_STAGE_W, Math.max(260, window.innerWidth - 64));
    const maxAvailH = Math.min(MAX_STAGE_H, Math.max(220, window.innerHeight - 360));
    const scale = Math.min(maxAvailW / natW, maxAvailH / natH);

    const w = Math.max(160, Math.round(natW * scale));
    const h = Math.max(120, Math.round(natH * scale));
    setStageSize({ w, h });
    setCrop(getDefaultCropRect(w, h, activePreset.ratio));
  }, [imgEl, rotation, activePreset.ratio]);

  // Helper: draw rotated + zoomed image onto a canvas of arbitrary size
  const drawTransformedSource = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      if (!imgEl) return;
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.translate(width / 2, height / 2);
      ctx.scale(zoom, zoom);
      ctx.rotate((rotation * Math.PI) / 180);

      const isSideways = rotation === 90 || rotation === 270;
      const drawW = isSideways ? height : width;
      const drawH = isSideways ? width : height;
      ctx.drawImage(imgEl, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    },
    [imgEl, rotation, zoom]
  );

  // Render preview canvas inside the stage
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imgEl) return;
    canvas.width = stageSize.w;
    canvas.height = stageSize.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawTransformedSource(ctx, stageSize.w, stageSize.h);
  }, [imgEl, stageSize, drawTransformedSource]);

  // Generate a live output canvas for preview thumbnail & final export
  const buildCroppedDataUrl = useCallback(
    (outputMaxWidth: number, isFinal: boolean): string => {
      if (!imgEl || crop.w < 4 || crop.h < 4) return '';

      // Compute full resolution of the rotated image
      const isSideways = rotation === 90 || rotation === 270;
      const baseNatW = isSideways ? imgEl.naturalHeight : imgEl.naturalWidth;
      const baseNatH = isSideways ? imgEl.naturalWidth : imgEl.naturalHeight;

      const scaleX = baseNatW / stageSize.w;
      const scaleY = baseNatH / stageSize.h;

      const srcX = crop.x * scaleX;
      const srcY = crop.y * scaleY;
      const srcW = crop.w * scaleX;
      const srcH = crop.h * scaleY;

      // Render transformed full image to offscreen canvas (capped for speed/memory)
      const capScale = Math.min(1, 2200 / Math.max(baseNatW, baseNatH));
      const fullW = Math.max(1, Math.round(baseNatW * capScale));
      const fullH = Math.max(1, Math.round(baseNatH * capScale));

      const fullCanvas = document.createElement('canvas');
      fullCanvas.width = fullW;
      fullCanvas.height = fullH;
      const fullCtx = fullCanvas.getContext('2d');
      if (!fullCtx) return '';
      drawTransformedSource(fullCtx, fullW, fullH);

      // Desired output dimensions
      let outW = Math.round(srcW * capScale);
      let outH = Math.round(srcH * capScale);
      if (isFinal) {
        if (mode === 'photo' && outW < 420) {
          const up = 420 / outW;
          outW = Math.round(outW * up);
          outH = Math.round(outH * up);
        }
        if (mode === 'signature' && outW < 500) {
          const up = 500 / outW;
          outW = Math.round(outW * up);
          outH = Math.round(outH * up);
        }
      }
      if (outW > outputMaxWidth) {
        const down = outputMaxWidth / outW;
        outW = Math.round(outW * down);
        outH = Math.round(outH * down);
      }
      outW = Math.max(1, outW);
      outH = Math.max(1, outH);

      const outCanvas = document.createElement('canvas');
      outCanvas.width = outW;
      outCanvas.height = outH;
      const outCtx = outCanvas.getContext('2d');
      if (!outCtx) return '';

      outCtx.fillStyle = '#ffffff';
      outCtx.fillRect(0, 0, outW, outH);
      outCtx.drawImage(
        fullCanvas,
        srcX * capScale,
        srcY * capScale,
        srcW * capScale,
        srcH * capScale,
        0,
        0,
        outW,
        outH
      );

      if (cleanSignature) {
        applyCleanSignatureFilter(outCtx, outW, outH);
      }

      return mode === 'signature'
        ? outCanvas.toDataURL('image/png')
        : outCanvas.toDataURL('image/jpeg', 0.92);
    },
    [imgEl, rotation, stageSize, crop, drawTransformedSource, cleanSignature, mode]
  );

  // Update live thumbnail preview (debounced slightly on drag)
  useEffect(() => {
    if (!isOpen || !imgEl) return;
    const timer = window.setTimeout(() => {
      const thumb = buildCroppedDataUrl(220, false);
      if (thumb) setPreviewUrl(thumb);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [isOpen, imgEl, crop, rotation, zoom, cleanSignature, buildCroppedDataUrl]);

  const handlePointerDown = (e: React.PointerEvent, handle: DragHandle) => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      startRect: { ...crop }
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    e.preventDefault();

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const s = drag.startRect;
    const ratio = activePreset.ratio;
    const W = stageSize.w;
    const H = stageSize.h;

    if (drag.handle === 'move') {
      const nextX = clamp(s.x + dx, 0, W - s.w);
      const nextY = clamp(s.y + dy, 0, H - s.h);
      setCrop({ ...s, x: nextX, y: nextY });
      return;
    }

    let nextX = s.x;
    let nextY = s.y;
    let nextW = s.w;
    let nextH = s.h;

    if (drag.handle === 'se') {
      nextW = clamp(s.w + dx, MIN_CROP_SIZE, W - s.x);
      if (ratio) {
        nextH = nextW / ratio;
        if (s.y + nextH > H) {
          nextH = H - s.y;
          nextW = nextH * ratio;
        }
      } else {
        nextH = clamp(s.h + dy, MIN_CROP_SIZE, H - s.y);
      }
    } else if (drag.handle === 'sw') {
      const right = s.x + s.w;
      nextW = clamp(s.w - dx, MIN_CROP_SIZE, right);
      if (ratio) {
        nextH = nextW / ratio;
        if (s.y + nextH > H) {
          nextH = H - s.y;
          nextW = nextH * ratio;
        }
      } else {
        nextH = clamp(s.h + dy, MIN_CROP_SIZE, H - s.y);
      }
      nextX = right - nextW;
    } else if (drag.handle === 'ne') {
      const bottom = s.y + s.h;
      nextW = clamp(s.w + dx, MIN_CROP_SIZE, W - s.x);
      if (ratio) {
        nextH = nextW / ratio;
        if (bottom - nextH < 0) {
          nextH = bottom;
          nextW = nextH * ratio;
        }
      } else {
        nextH = clamp(s.h - dy, MIN_CROP_SIZE, bottom);
      }
      nextY = bottom - nextH;
    } else if (drag.handle === 'nw') {
      const right = s.x + s.w;
      const bottom = s.y + s.h;
      nextW = clamp(s.w - dx, MIN_CROP_SIZE, right);
      if (ratio) {
        nextH = nextW / ratio;
        if (bottom - nextH < 0) {
          nextH = bottom;
          nextW = nextH * ratio;
        }
      } else {
        nextH = clamp(s.h - dy, MIN_CROP_SIZE, bottom);
      }
      nextX = right - nextW;
      nextY = bottom - nextH;
    }

    if (nextW >= MIN_CROP_SIZE && nextH >= MIN_CROP_SIZE) {
      setCrop({ x: nextX, y: nextY, w: nextW, h: nextH });
    }
  };

  const handlePointerUp = () => {
    dragRef.current = null;
    setIsDragging(false);
  };

  const handleRotate = (delta: 90 | -90) => {
    setRotation((prev) => {
      const next = (prev + delta + 360) % 360;
      return next as 0 | 90 | 180 | 270;
    });
  };

  const handleSelectFull = () => {
    setCrop({ x: 0, y: 0, w: stageSize.w, h: stageSize.h });
  };

  const handleConfirm = () => {
    const finalUrl = buildCroppedDataUrl(mode === 'signature' ? 900 : 1000, true);
    if (finalUrl) {
      onConfirm(finalUrl);
    } else {
      onConfirm(imageSrc);
    }
    onClose();
  };

  const handleSkip = () => {
    if (onSkip) {
      onSkip(imageSrc);
    } else {
      onConfirm(imageSrc);
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden flex flex-col max-h-[95vh]">
        {/* Header */}
        <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              <Crop className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black truncate">
                {title || (mode === 'signature' ? 'स्वाक्षरी क्रॉप व स्वच्छ करा' : 'पासपोर्ट फोटो क्रॉप करा')}
              </h3>
              <p className="text-[10.5px] text-slate-300 truncate">
                WhatsApp वरचा फोटो हवा तसा फिरवा, झूम करा आणि फक्त लागणारा भाग निवडा
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-600 text-slate-200 hover:text-white transition-colors cursor-pointer"
            title="बंद करा"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-3 sm:p-4 overflow-y-auto space-y-3 flex-1 bg-slate-50">
          {/* Quick Aspect Presets + Rotate */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-2 rounded-xl border border-slate-200 shadow-2xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10.5px] font-bold text-slate-500 px-1">आकार:</span>
              {ASPECT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setPresetId(preset.id);
                    setCrop(getDefaultCropRect(stageSize.w, stageSize.h, preset.ratio));
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                    presetId === preset.id
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-400'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleRotate(-90)}
                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                title="डावीकडे 90° फिरवा"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">डावे 90°</span>
              </button>
              <button
                type="button"
                onClick={() => handleRotate(90)}
                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                title="उजवीकडे 90° फिरवा"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">उजवे 90°</span>
              </button>
              {presetId === 'free' && (
                <button
                  type="button"
                  onClick={handleSelectFull}
                  className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  title="संपूर्ण फोटो निवडा"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Crop Stage + Live Result Preview */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_170px] gap-3 items-start">
            {/* Interactive Canvas Stage */}
            <div className="bg-slate-900 rounded-xl p-3 flex flex-col items-center justify-center min-h-[260px] select-none overflow-hidden">
              {!imgEl ? (
                <p className="text-xs text-slate-300 font-semibold">फोटो लोड होत आहे...</p>
              ) : (
                <div
                  ref={stageContainerRef}
                  className="relative shadow-lg touch-none"
                  style={{ width: stageSize.w, height: stageSize.h }}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                >
                  <canvas
                    ref={canvasRef}
                    className="block rounded-xs pointer-events-none"
                    style={{ width: stageSize.w, height: stageSize.h }}
                  />

                  {/* Dimmed Outside Mask (4 edges around crop rect) */}
                  <div
                    className="absolute bg-slate-950/60 pointer-events-none"
                    style={{ left: 0, top: 0, width: stageSize.w, height: crop.y }}
                  />
                  <div
                    className="absolute bg-slate-950/60 pointer-events-none"
                    style={{
                      left: 0,
                      top: crop.y + crop.h,
                      width: stageSize.w,
                      height: Math.max(0, stageSize.h - (crop.y + crop.h))
                    }}
                  />
                  <div
                    className="absolute bg-slate-950/60 pointer-events-none"
                    style={{ left: 0, top: crop.y, width: crop.x, height: crop.h }}
                  />
                  <div
                    className="absolute bg-slate-950/60 pointer-events-none"
                    style={{
                      left: crop.x + crop.w,
                      top: crop.y,
                      width: Math.max(0, stageSize.w - (crop.x + crop.w)),
                      height: crop.h
                    }}
                  />

                  {/* Interactive Crop Rectangle */}
                  <div
                    className={`absolute border-2 border-amber-400 shadow-[0_0_0_1px_rgba(0,0,0,0.5)] ${
                      isDragging ? 'cursor-grabbing' : 'cursor-grab'
                    }`}
                    style={{
                      left: crop.x,
                      top: crop.y,
                      width: crop.w,
                      height: crop.h
                    }}
                    onPointerDown={(e) => handlePointerDown(e, 'move')}
                  >
                    {/* Rule-of-thirds grid lines */}
                    <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 opacity-45">
                      <div className="border-r border-b border-white/70" />
                      <div className="border-r border-b border-white/70" />
                      <div className="border-b border-white/70" />
                      <div className="border-r border-b border-white/70" />
                      <div className="border-r border-b border-white/70" />
                      <div className="border-b border-white/70" />
                      <div className="border-r border-white/70" />
                      <div className="border-r border-white/70" />
                      <div />
                    </div>

                    {/* 4 Corner Resize Handles */}
                    {(
                      [
                        { id: 'nw', pos: '-top-2 -left-2 cursor-nwse-resize' },
                        { id: 'ne', pos: '-top-2 -right-2 cursor-nesw-resize' },
                        { id: 'sw', pos: '-bottom-2 -left-2 cursor-nesw-resize' },
                        { id: 'se', pos: '-bottom-2 -right-2 cursor-nwse-resize' }
                      ] as const
                    ).map((h) => (
                      <div
                        key={h.id}
                        onPointerDown={(e) => handlePointerDown(e, h.id)}
                        className={`absolute w-4.5 h-4.5 rounded-full bg-amber-400 border-2 border-slate-900 shadow-md ${h.pos}`}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-2.5 flex items-center gap-1.5 text-[10.5px] text-slate-300">
                <Move className="w-3 h-3 text-amber-300" />
                <span>पिवळा चौकोन आतल्या भागातून ड्रॅग करून सरकवा व कोपऱ्यांवरून लहान-मोठा करा</span>
              </div>
            </div>

            {/* Right Sidebar: Live Preview + Zoom + Signature Cleaner */}
            <div className="space-y-2.5">
              <div className="bg-white border border-slate-200 rounded-xl p-2.5 text-center space-y-2 shadow-2xs">
                <span className="text-[10.5px] font-black text-slate-700 block">
                  अपलोड होणारा फायनल प्रिव्ह्यू
                </span>
                <div
                  className={`mx-auto border-2 border-dashed border-emerald-400 bg-white rounded-lg overflow-hidden flex items-center justify-center p-1 ${
                    mode === 'signature' ? 'w-full h-16' : 'w-28 h-36'
                  }`}
                >
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Cropped preview"
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : (
                    <span className="text-[10px] text-slate-400">प्रिव्ह्यू...</span>
                  )}
                </div>
                <span className="text-[10px] text-slate-500 block font-semibold">
                  {Math.round(crop.w)} × {Math.round(crop.h)} px (रेशो:{' '}
                  {(crop.w / Math.max(1, crop.h)).toFixed(2)})
                </span>
              </div>

              {/* Zoom Control */}
              <div className="bg-white border border-slate-200 rounded-xl p-2.5 space-y-1.5 shadow-2xs">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                  <span className="flex items-center gap-1">
                    <ZoomIn className="w-3.5 h-3.5 text-indigo-600" />
                    झूम (Zoom)
                  </span>
                  <span className="text-indigo-700 font-black">{zoom.toFixed(1)}×</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => clamp(Number((z - 0.1).toFixed(1)), 1, 3))}
                    className="p-1 rounded bg-slate-100 hover:bg-slate-200 cursor-pointer"
                  >
                    <ZoomOut className="w-3 h-3 text-slate-700" />
                  </button>
                  <input
                    type="range"
                    min="1"
                    max="3"
                    step="0.05"
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => setZoom((z) => clamp(Number((z + 0.1).toFixed(1)), 1, 3))}
                    className="p-1 rounded bg-slate-100 hover:bg-slate-200 cursor-pointer"
                  >
                    <ZoomIn className="w-3 h-3 text-slate-700" />
                  </button>
                </div>
              </div>

              {/* Clean B&W Signature Filter */}
              <label
                className={`flex items-start gap-2 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                  cleanSignature
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={cleanSignature}
                  onChange={(e) => setCleanSignature(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-emerald-600 rounded shrink-0"
                />
                <div className="text-[10.5px] leading-snug">
                  <span className="font-black flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-emerald-600" />
                    स्वच्छ B&amp;W सही (पांढरा बॅकग्राउंड)
                  </span>
                  <span className="text-[9.5px] text-slate-600 block mt-0.5">
                    कागदाचा राखाडी/सावलीचा रंग काढून सही गडद व स्वच्छ करते.
                  </span>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleSkip}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>क्रॉपशिवाय वापरा</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
            >
              रद्द करा
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs shadow-md transition-all cursor-pointer active:scale-98"
            >
              <Check className="w-4 h-4" />
              <span>क्रॉप करून अपलोड करा</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
