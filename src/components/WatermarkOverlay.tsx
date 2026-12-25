import React from 'react';

interface WatermarkOverlayProps {
  text?: string;
  subText?: string;
  color?: string;
  opacity?: number;
  fontSize?: number;
  rotation?: number;
  enabled?: boolean;
  isRemoved?: boolean;
}

const PERMANENT_TEXT = 'MAULISERVICES.IN';
const PERMANENT_SUBTEXT = 'डिजिटल फॉर्म्स, PDF, फोटो व सेवा टूल्स पोर्टल';

const LEGACY_WATERMARK_REGEX = /माऊली\s*डिजिटल|पाथवे\s*दिगर|पठावे\s*दिगर|अधिकृत\s*वापरासाठी\s*सबस्क्रिप्शन/;

export const WatermarkOverlay: React.FC<WatermarkOverlayProps> = ({
  text = PERMANENT_TEXT,
  subText = PERMANENT_SUBTEXT,
  color = '#b91c1c',
  opacity = 0.25,
  fontSize = 30,
  rotation = -30,
  enabled = true,
  isRemoved = false
}) => {
  if (!enabled || isRemoved) return null;

  const safeText =
    !text?.trim() || LEGACY_WATERMARK_REGEX.test(text) ? PERMANENT_TEXT : text;
  const safeSubText =
    !subText?.trim() || LEGACY_WATERMARK_REGEX.test(subText) ? PERMANENT_SUBTEXT : subText;

  return (
    <div
      aria-hidden="true"
      style={{ opacity }}
      className="absolute inset-0 pointer-events-none z-30 overflow-hidden flex flex-col justify-around select-none print:opacity-30"
    >
      {[1, 2, 3].map((row) => (
        <div
          key={row}
          style={{ transform: `rotate(${rotation}deg)` }}
          className="flex flex-col items-center justify-center my-8 text-center"
        >
          <div
            style={{ color, borderColor: color, fontSize: `${fontSize}px` }}
            className="font-extrabold tracking-wider uppercase border-y-2 py-1 px-4 font-devanagari whitespace-nowrap"
          >
            {safeText}
          </div>
          {safeSubText && (
            <div className="text-slate-800 font-bold text-[11px] tracking-wide mt-1 whitespace-nowrap font-devanagari">
              {safeSubText}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
