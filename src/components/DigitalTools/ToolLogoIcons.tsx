import React from 'react';

interface ToolLogoProps {
  toolId: string;
  className?: string;
}

const S = '#1e293b'; // Crisp dark slate outline like illustrated tool packs

/** Dual document badge helper for PDF / Image converter logos */
const DualDocIcon: React.FC<{
  leftLabel: string;
  leftColor: string;
  rightLabel: string;
  rightColor: string;
  leftKind?: 'image' | 'doc';
  rightKind?: 'image' | 'doc' | 'delete';
}> = ({ leftLabel, leftColor, rightLabel, rightColor, leftKind = 'doc', rightKind = 'doc' }) => (
  <svg viewBox="0 0 80 52" className="w-16 h-11" aria-hidden="true">
    {/* Left doc / image */}
    <g transform="translate(2, 4)">
      {leftKind === 'image' ? (
        <>
          <rect x="2" y="4" width="28" height="34" rx="4" fill="#fef3c7" stroke={S} strokeWidth="2" />
          <circle cx="11" cy="13" r="3.5" fill="#f59e0b" />
          <path d="M4 28 L12 19 L19 26 L23 22 L28 28 Z" fill="#10b981" stroke={S} strokeWidth="1.2" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <path d="M4 2 H22 L30 10 V40 H4 Z" fill="#ffffff" stroke={S} strokeWidth="2" strokeLinejoin="round" />
          <path d="M22 2 V10 H30" fill="#e2e8f0" stroke={S} strokeWidth="1.6" strokeLinejoin="round" />
          <line x1="9" y1="14" x2="21" y2="14" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
          <line x1="9" y1="19" x2="25" y2="19" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      <rect x="2" y="25" width="28" height="12" rx="3" fill={leftColor} stroke={S} strokeWidth="1.6" />
      <text x="16" y="34" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="900" fontFamily="Arial, sans-serif">
        {leftLabel}
      </text>
    </g>

    {/* Center arrow */}
    <path d="M36 26 H44 M41 22 L45 26 L41 30" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

    {/* Right doc / image */}
    <g transform="translate(46, 4)">
      {rightKind === 'image' ? (
        <>
          <rect x="2" y="4" width="28" height="34" rx="4" fill="#dbeafe" stroke={S} strokeWidth="2" />
          <circle cx="11" cy="13" r="3.5" fill="#f59e0b" />
          <path d="M4 28 L12 19 L19 26 L23 22 L28 28 Z" fill="#22c55e" stroke={S} strokeWidth="1.2" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <path d="M4 2 H22 L30 10 V40 H4 Z" fill={rightKind === 'delete' ? '#fee2e2' : '#ffffff'} stroke={S} strokeWidth="2" strokeLinejoin="round" />
          <path d="M22 2 V10 H30" fill="#e2e8f0" stroke={S} strokeWidth="1.6" strokeLinejoin="round" />
          <line x1="9" y1="14" x2="21" y2="14" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
          <line x1="9" y1="19" x2="25" y2="19" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      <rect x="2" y="25" width="28" height="12" rx="3" fill={rightColor} stroke={S} strokeWidth="1.6" />
      <text x="16" y="34" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="900" fontFamily="Arial, sans-serif">
        {rightLabel}
      </text>
      {rightKind === 'delete' && (
        <g>
          <circle cx="26" cy="8" r="7" fill="#ef4444" stroke={S} strokeWidth="1.6" />
          <path d="M23.5 5.5 L28.5 10.5 M28.5 5.5 L23.5 10.5" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
    </g>
  </svg>
);

export const ToolLogoIcon: React.FC<ToolLogoProps> = ({ toolId, className = 'w-12 h-12' }) => {
  switch (toolId) {
    /* ─── Smart PDF / Image Dual Converters ─── */
    case 'jpg-to-pdf':
      return <DualDocIcon leftLabel="JPG" leftColor="#16a34a" rightLabel="PDF" rightColor="#ef4444" leftKind="image" />;
    case 'pdf-to-jpg':
      return <DualDocIcon leftLabel="PDF" leftColor="#ef4444" rightLabel="JPG" rightColor="#16a34a" rightKind="image" />;
    case 'pdf-merge-split':
      return <DualDocIcon leftLabel="PDF" leftColor="#ef4444" rightLabel="ALL" rightColor="#16a34a" />;
    case 'pdf-merge-image':
      return <DualDocIcon leftLabel="IMG" leftColor="#0ea5e9" rightLabel="PDF" rightColor="#ef4444" leftKind="image" />;
    case 'pdf-to-text':
      return <DualDocIcon leftLabel="PDF" leftColor="#ef4444" rightLabel="DOC" rightColor="#2563eb" />;
    case 'text-to-pdf':
      return <DualDocIcon leftLabel="TXT" leftColor="#475569" rightLabel="PDF" rightColor="#ef4444" />;
    case 'img-convert':
      return <DualDocIcon leftLabel="PNG" leftColor="#0284c7" rightLabel="JPG" rightColor="#ea580c" leftKind="image" rightKind="image" />;
    case 'pdf-extract-images':
      return <DualDocIcon leftLabel="PDF" leftColor="#ef4444" rightLabel="ZIP" rightColor="#d97706" />;

    /* ─── Seva Kendra Special Illustrated Icons ─── */
    case 'pvc-crop':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="13" y="13" width="30" height="30" rx="5" fill="#bae6fd" stroke={S} strokeWidth="2.4" />
          <path d="M7 18 H44 V49" fill="none" stroke={S} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M18 7 V39 H49" fill="none" stroke="#0284c7" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="21" y="21" width="14" height="10" rx="2" fill="#38bdf8" stroke={S} strokeWidth="1.6" />
        </svg>
      );
    case 'doc-scanner':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="10" y="26" width="36" height="16" rx="4" fill="#fde047" stroke={S} strokeWidth="2.2" />
          <path d="M12 26 L42 12 L46 18 L18 26 Z" fill="#818cf8" stroke={S} strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="17" cy="34" r="2.5" fill="#ef4444" />
          <line x1="24" y1="34" x2="39" y2="34" stroke={S} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M16 42 V47 H40 V42" fill="#e2e8f0" stroke={S} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'passport':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="11" y="6" width="34" height="44" rx="5" fill="#f59e0b" stroke={S} strokeWidth="2.2" />
          <rect x="15" y="10" width="26" height="36" rx="2" fill="#fef3c7" stroke={S} strokeWidth="1.8" />
          <circle cx="28" cy="23" r="6.5" fill="#fed7aa" stroke={S} strokeWidth="1.8" />
          <path d="M21 22 C21 15 35 15 35 22" fill="#1e293b" />
          <path d="M17 44 C17 34 39 34 39 44" fill="#ef4444" stroke={S} strokeWidth="1.8" />
        </svg>
      );
    case 'photo-resizer':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="8" y="20" width="26" height="26" rx="4" fill="#a7f3d0" stroke={S} strokeWidth="2.2" />
          <circle cx="17" cy="29" r="3" fill="#f59e0b" />
          <path d="M10 42 L18 33 L25 39 L29 35 L33 42 Z" fill="#10b981" stroke={S} strokeWidth="1.4" />
          <rect x="20" y="9" width="28" height="28" rx="4" fill="none" stroke="#6366f1" strokeWidth="2.2" strokeDasharray="4 3" />
          <path d="M35 21 L44 12 M44 12 H38 M44 12 V18" fill="none" stroke={S} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'bg-remover':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="10" y="10" width="36" height="36" rx="5" fill="#e2e8f0" stroke={S} strokeWidth="2.2" />
          <rect x="10" y="10" width="18" height="18" fill="#ffffff" />
          <rect x="28" y="28" width="18" height="18" fill="#ffffff" />
          <path d="M14 40 L24 27 L31 35 L36 29 L43 40 Z" fill="#22c55e" stroke={S} strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="20" cy="20" r="3.5" fill="#f59e0b" stroke={S} strokeWidth="1.4" />
          <path d="M7 15 V7 H15 M41 7 H49 V15 M49 41 V49 H41 M15 49 H7 V41" fill="none" stroke={S} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'photo-sig-joiner':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="12" y="6" width="32" height="44" rx="5" fill="#e0e7ff" stroke={S} strokeWidth="2.2" />
          <circle cx="28" cy="19" r="6" fill="#fed7aa" stroke={S} strokeWidth="1.8" />
          <path d="M19 33 C19 26 37 26 37 33" fill="#4f46e5" stroke={S} strokeWidth="1.8" />
          <rect x="16" y="36" width="24" height="10" rx="2" fill="#ffffff" stroke={S} strokeWidth="1.5" />
          <path d="M19 43 C23 38 26 44 29 40 C32 37 35 43 37 41" fill="none" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    /* ─── Brand-New Cyber Cafe Tools (akprinthub style) ─── */
    case 'photo-print-sheet':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="14" y="8" width="28" height="14" rx="2" fill="#60a5fa" stroke={S} strokeWidth="2.2" />
          <rect x="7" y="19" width="42" height="21" rx="5" fill="#3b82f6" stroke={S} strokeWidth="2.2" />
          <rect x="14" y="33" width="28" height="16" rx="2" fill="#fde047" stroke={S} strokeWidth="2.2" />
          <circle cx="42" cy="27" r="2.5" fill="#fde047" />
          <line x1="20" y1="39" x2="36" y2="39" stroke={S} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="20" y1="44" x2="32" y2="44" stroke={S} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'notary-photo':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="8" y="8" width="28" height="36" rx="4" fill="#ffffff" stroke={S} strokeWidth="2.2" />
          <line x1="14" y1="16" x2="30" y2="16" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
          <line x1="14" y1="22" x2="26" y2="22" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
          <line x1="14" y1="28" x2="24" y2="28" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
          <circle cx="38" cy="34" r="10" fill="#fee2e2" stroke="#dc2626" strokeWidth="2.2" />
          <rect x="33" y="20" width="10" height="8" rx="3" fill="#ef4444" stroke={S} strokeWidth="1.8" />
          <path d="M29 44 H47" stroke={S} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'joint-photo':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="7" y="10" width="42" height="36" rx="6" fill="#fef2f2" stroke={S} strokeWidth="2.2" />
          <circle cx="20" cy="23" r="5.5" fill="#fed7aa" stroke={S} strokeWidth="1.8" />
          <path d="M12 40 C12 31 28 31 28 40" fill="#0ea5e9" stroke={S} strokeWidth="1.8" />
          <circle cx="36" cy="23" r="5.5" fill="#fed7aa" stroke={S} strokeWidth="1.8" />
          <path d="M28 40 C28 31 44 31 44 40" fill="#ec4899" stroke={S} strokeWidth="1.8" />
          <path d="M28 13 C26 10 23 12 28 17 C33 12 30 10 28 13 Z" fill="#ef4444" />
        </svg>
      );
    case 'marriage-biodata':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M8 22 L28 8 L48 22 V44 C48 46.5 46 48 44 48 H12 C10 48 8 46.5 8 44 Z" fill="#facc15" stroke={S} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M14 22 H42 V36 H14 Z" fill="#fef9c3" stroke={S} strokeWidth="1.6" />
          <path d="M8 24 L28 38 L48 24" fill="none" stroke={S} strokeWidth="2.2" strokeLinejoin="round" />
          <text x="28" y="31" textAnchor="middle" fill="#b45309" fontSize="9" fontWeight="900">VIP</text>
        </svg>
      );
    case 'resume-maker':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="11" y="6" width="34" height="44" rx="4" fill="#ffffff" stroke={S} strokeWidth="2.2" />
          <rect x="11" y="6" width="13" height="44" rx="3" fill="#ec4899" stroke={S} strokeWidth="2" />
          <circle cx="17.5" cy="17" r="4" fill="#fde047" stroke={S} strokeWidth="1.4" />
          <line x1="28" y1="16" x2="40" y2="16" stroke="#334155" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="28" y1="24" x2="39" y2="24" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
          <line x1="28" y1="31" x2="41" y2="31" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
          <line x1="28" y1="38" x2="36" y2="38" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'id-card-maker':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="7" y="14" width="42" height="30" rx="5" fill="#ecfdf5" stroke={S} strokeWidth="2.2" />
          <rect x="23" y="8" width="10" height="10" rx="2" fill="#4f46e5" stroke={S} strokeWidth="1.8" />
          <circle cx="18" cy="28" r="5" fill="#6ee7b7" stroke={S} strokeWidth="1.8" />
          <path d="M12 39 C12 34 24 34 24 39" fill="#059669" />
          <line x1="29" y1="26" x2="43" y2="26" stroke={S} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="29" y1="32" x2="40" y2="32" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
          <line x1="29" y1="38" x2="38" y2="38" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'payment-qr-maker':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="8" y="8" width="40" height="40" rx="6" fill="#ffffff" stroke={S} strokeWidth="2.2" />
          <rect x="13" y="13" width="12" height="12" rx="1.5" fill="none" stroke={S} strokeWidth="2.4" />
          <rect x="16.5" y="16.5" width="5" height="5" fill={S} />
          <rect x="31" y="13" width="12" height="12" rx="1.5" fill="none" stroke={S} strokeWidth="2.4" />
          <rect x="34.5" y="16.5" width="5" height="5" fill={S} />
          <rect x="13" y="31" width="12" height="12" rx="1.5" fill="none" stroke={S} strokeWidth="2.4" />
          <rect x="16.5" y="34.5" width="5" height="5" fill={S} />
          <rect x="31" y="31" width="5" height="5" fill="#4f46e5" />
          <rect x="38" y="31" width="5" height="5" fill={S} />
          <rect x="31" y="38" width="5" height="5" fill={S} />
          <rect x="38" y="38" width="5" height="5" fill="#16a34a" />
        </svg>
      );
    case 'document-album':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="11" y="8" width="36" height="40" rx="4" fill="#cbd5e1" stroke={S} strokeWidth="2.2" />
          <rect x="16" y="13" width="26" height="20" rx="2" fill="#e0f2fe" stroke={S} strokeWidth="1.6" />
          <path d="M16 33 L24 23 L30 29 L35 24 L42 33 Z" fill="#22c55e" stroke={S} strokeWidth="1.2" />
          <circle cx="22" cy="19" r="2.5" fill="#f59e0b" />
          {[14, 22, 30, 38].map((y) => (
            <rect key={y} x="7" y={y} width="8" height="3.5" rx="1.5" fill="#475569" stroke={S} strokeWidth="1.2" />
          ))}
        </svg>
      );
    case 'application-maker':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="12" y="10" width="32" height="40" rx="5" fill="#e0e7ff" stroke="#3730a3" strokeWidth="2.4" />
          <rect x="20" y="6" width="16" height="8" rx="3" fill="#4f46e5" stroke="#3730a3" strokeWidth="2" />
          <rect x="17" y="21" width="22" height="5" rx="1.5" fill="#ffffff" stroke="#3730a3" strokeWidth="1.6" />
          <rect x="17" y="30" width="22" height="5" rx="1.5" fill="#ffffff" stroke="#3730a3" strokeWidth="1.6" />
          <rect x="17" y="39" width="15" height="5" rx="1.5" fill="#ffffff" stroke="#3730a3" strokeWidth="1.6" />
        </svg>
      );
    case 'poster-maker':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="8" y="16" width="40" height="28" rx="6" fill="#38bdf8" stroke={S} strokeWidth="2.2" />
          <path d="M18 16 L22 10 H34 L38 16 Z" fill="#facc15" stroke={S} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="28" cy="30" r="9" fill="#ffffff" stroke={S} strokeWidth="2.2" />
          <circle cx="28" cy="30" r="5" fill="#fb923c" stroke={S} strokeWidth="1.8" />
          <circle cx="40" cy="23" r="2.2" fill="#fde047" />
        </svg>
      );

    /* ─── Remaining PDF, Image & Utility Tools ─── */
    case 'pdf-compress':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M14 6 H35 L44 15 V48 H14 Z" fill="#fee2e2" stroke={S} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M35 6 V15 H44" fill="#fca5a5" stroke={S} strokeWidth="1.8" />
          <path d="M29 18 V27 M24 23 L29 28 L34 23" fill="none" stroke="#dc2626" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="18" y="33" width="22" height="10" rx="2.5" fill="#ef4444" stroke={S} strokeWidth="1.6" />
          <text x="29" y="41" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="900">PDF</text>
        </svg>
      );
    case 'pdf-increase':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M14 6 H35 L44 15 V48 H14 Z" fill="#e0e7ff" stroke={S} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M29 30 V18 M24 23 L29 17 L34 23" fill="none" stroke="#4f46e5" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="18" y="34" width="22" height="10" rx="2.5" fill="#4f46e5" stroke={S} strokeWidth="1.6" />
          <text x="29" y="42" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="900">KB+</text>
        </svg>
      );
    case 'pdf-crop':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M14 14 H42 V42 H14 Z" fill="#fee2e2" stroke={S} strokeWidth="2.2" />
          <path d="M8 20 H36 V48 M20 8 V36 H48" fill="none" stroke="#dc2626" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'pdf-page-number':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="12" y="6" width="32" height="44" rx="4" fill="#fef3c7" stroke={S} strokeWidth="2.2" />
          <line x1="18" y1="16" x2="38" y2="16" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="18" y1="24" x2="34" y2="24" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="20" y="34" width="16" height="11" rx="3" fill="#d97706" stroke={S} strokeWidth="1.6" />
          <text x="28" y="42.5" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="900">123</text>
        </svg>
      );
    case 'pdf-watermark':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="12" y="6" width="32" height="44" rx="4" fill="#ede9fe" stroke={S} strokeWidth="2.2" />
          <rect x="14" y="23" width="28" height="10" rx="2" transform="rotate(-22 28 28)" fill="#7c3aed" opacity="0.85" />
          <text x="28" y="31" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="900" transform="rotate(-22 28 28)">STAMP</text>
        </svg>
      );
    case 'pdf-unlock':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M18 24 V16 C18 9 36 9 36 16" fill="none" stroke="#16a34a" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="12" y="24" width="32" height="24" rx="5" fill="#bbf7d0" stroke={S} strokeWidth="2.2" />
          <circle cx="28" cy="34" r="3.5" fill={S} />
          <rect x="26.5" y="36" width="3" height="6" rx="1" fill={S} />
        </svg>
      );
    case 'pdf-protect':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M28 6 L46 13 V27 C46 39 38 46 28 50 C18 46 10 39 10 27 V13 Z" fill="#fef3c7" stroke={S} strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="20" y="26" width="16" height="13" rx="3" fill="#f59e0b" stroke={S} strokeWidth="1.8" />
          <path d="M23 26 V21 C23 17 33 17 33 21 V26" fill="none" stroke={S} strokeWidth="2.2" />
        </svg>
      );
    case 'img-compress':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="8" y="10" width="40" height="36" rx="6" fill="#d1fae5" stroke={S} strokeWidth="2.2" />
          <circle cx="19" cy="21" r="4" fill="#f59e0b" stroke={S} strokeWidth="1.4" />
          <path d="M12 40 L22 28 L31 36 L37 30 L44 40 Z" fill="#10b981" stroke={S} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M28 13 V22 M24 19 L28 23 L32 19" fill="none" stroke={S} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'img-crop':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="14" y="14" width="28" height="28" rx="3" fill="#fce7f3" stroke={S} strokeWidth="2.2" />
          <path d="M8 18 H40 V48 M18 8 V38 H48" fill="none" stroke="#db2777" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'img-crop-circle':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <circle cx="28" cy="28" r="20" fill="#dbeafe" stroke={S} strokeWidth="2.4" />
          <circle cx="28" cy="22" r="6" fill="#f59e0b" stroke={S} strokeWidth="1.8" />
          <path d="M14 40 C16 31 40 31 42 40" fill="#2563eb" stroke={S} strokeWidth="1.8" />
        </svg>
      );
    case 'img-rotate':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="14" y="14" width="28" height="28" rx="5" fill="#e0f2fe" stroke={S} strokeWidth="2.2" />
          <path d="M20 26 A9 9 0 1 1 28 37" fill="none" stroke="#0284c7" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M16 22 L20 27 L25 23" fill="none" stroke="#0284c7" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'img-merge':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="7" y="10" width="19" height="17" rx="3" fill="#fde68a" stroke={S} strokeWidth="2" />
          <rect x="30" y="10" width="19" height="17" rx="3" fill="#bbf7d0" stroke={S} strokeWidth="2" />
          <rect x="7" y="31" width="19" height="17" rx="3" fill="#bfdbfe" stroke={S} strokeWidth="2" />
          <rect x="30" y="31" width="19" height="17" rx="3" fill="#fbcfe8" stroke={S} strokeWidth="2" />
        </svg>
      );
    case 'images-to-gif':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="7" y="12" width="42" height="32" rx="6" fill="#fae8ff" stroke={S} strokeWidth="2.2" />
          <rect x="14" y="20" width="28" height="16" rx="4" fill="#a21caf" />
          <text x="28" y="32" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="900">GIF</text>
        </svg>
      );
    case 'gif-to-images':
      return <DualDocIcon leftLabel="GIF" leftColor="#a21caf" rightLabel="PNG" rightColor="#0284c7" leftKind="image" rightKind="image" />;
    case 'zip-maker':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M8 14 H22 L27 19 H48 V44 H8 Z" fill="#fde047" stroke={S} strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="24" y="19" width="8" height="25" fill="#fff" stroke={S} strokeWidth="1.6" strokeDasharray="3 2" />
          <rect x="21" y="29" width="14" height="9" rx="2" fill="#b45309" />
          <text x="28" y="36" textAnchor="middle" fill="#fff" fontSize="6.5" fontWeight="900">ZIP</text>
        </svg>
      );
    case 'zip-extractor':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M8 20 H48 V44 H8 Z" fill="#fed7aa" stroke={S} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M18 10 H38 V26 H18 Z" fill="#ffffff" stroke={S} strokeWidth="2" />
          <path d="M28 19 V9 M23 14 L28 8 L33 14" fill="none" stroke="#ea580c" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'barcode-generator':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="7" y="12" width="42" height="32" rx="5" fill="#f8fafc" stroke={S} strokeWidth="2.2" />
          {[13, 17, 22, 25, 30, 34, 38, 42].map((x, idx) => (
            <line key={x} x1={x} y1="19" x2={x} y2="37" stroke={S} strokeWidth={idx % 3 === 0 ? 3 : 1.8} />
          ))}
        </svg>
      );
    case 'password-generator':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <circle cx="21" cy="28" r="10" fill="#fde047" stroke={S} strokeWidth="2.2" />
          <circle cx="21" cy="28" r="3.5" fill="#ffffff" stroke={S} strokeWidth="1.8" />
          <path d="M31 28 H48 V36 M42 28 V34" fill="none" stroke={S} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'color-extractor':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <circle cx="28" cy="22" r="11" fill="#f43f5e" fillOpacity="0.82" stroke={S} strokeWidth="1.8" />
          <circle cx="21" cy="34" r="11" fill="#22c55e" fillOpacity="0.82" stroke={S} strokeWidth="1.8" />
          <circle cx="35" cy="34" r="11" fill="#3b82f6" fillOpacity="0.82" stroke={S} strokeWidth="1.8" />
        </svg>
      );
    case 'ai-translator':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="6" y="8" width="26" height="24" rx="6" fill="#dbeafe" stroke={S} strokeWidth="2.2" />
          <text x="19" y="25" textAnchor="middle" fill="#1d4ed8" fontSize="13" fontWeight="900">अ</text>
          <rect x="24" y="24" width="26" height="24" rx="6" fill="#4f46e5" stroke={S} strokeWidth="2.2" />
          <text x="37" y="41" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="900">A</text>
          <path d="M36 12 H44 V20" fill="none" stroke="#f59e0b" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'gov-draft-suite':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="11" y="7" width="34" height="42" rx="5" fill="#ecfdf5" stroke={S} strokeWidth="2.2" />
          <line x1="18" y1="16" x2="38" y2="16" stroke="#059669" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="18" y1="24" x2="38" y2="24" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
          <line x1="18" y1="31" x2="32" y2="31" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
          <circle cx="36" cy="39" r="7" fill="#f59e0b" stroke={S} strokeWidth="2" />
          <path d="M33 39 L35.5 41.5 L39.5 36.5" fill="none" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'bill-receipt-maker':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M12 8 H44 V48 L38 44 L33 48 L28 44 L23 48 L18 44 L12 48 Z" fill="#fef3c7" stroke={S} strokeWidth="2.2" strokeLinejoin="round" />
          <line x1="18" y1="17" x2="38" y2="17" stroke="#d97706" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="18" y1="25" x2="38" y2="25" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
          <line x1="18" y1="32" x2="31" y2="32" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
          <text x="38" y="39" textAnchor="middle" fill="#b45309" fontSize="11" fontWeight="900">₹</text>
        </svg>
      );
    case 'rate-card-maker':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="9" y="8" width="38" height="40" rx="5" fill="#fff1f2" stroke={S} strokeWidth="2.2" />
          <rect x="9" y="8" width="38" height="12" rx="4" fill="#be123c" />
          <line x1="15" y1="27" x2="31" y2="27" stroke={S} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="36" y1="27" x2="41" y2="27" stroke="#be123c" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="15" y1="35" x2="31" y2="35" stroke={S} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="36" y1="35" x2="41" y2="35" stroke="#be123c" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="15" y1="42" x2="29" y2="42" stroke={S} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'smart-calculators':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="11" y="7" width="34" height="42" rx="6" fill="#e0f2fe" stroke={S} strokeWidth="2.2" />
          <rect x="16" y="12" width="24" height="10" rx="2" fill="#0369a1" />
          <circle cx="19" cy="29" r="3" fill="#fff" stroke={S} strokeWidth="1.6" />
          <circle cx="28" cy="29" r="3" fill="#fff" stroke={S} strokeWidth="1.6" />
          <circle cx="37" cy="29" r="3" fill="#f59e0b" stroke={S} strokeWidth="1.6" />
          <circle cx="19" cy="39" r="3" fill="#fff" stroke={S} strokeWidth="1.6" />
          <circle cx="28" cy="39" r="3" fill="#fff" stroke={S} strokeWidth="1.6" />
          <rect x="34" y="36" width="6" height="6" rx="2" fill="#10b981" stroke={S} strokeWidth="1.6" />
        </svg>
      );
    case 'form-checklist-validator':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="9" y="8" width="38" height="40" rx="6" fill="#dcfce7" stroke={S} strokeWidth="2.2" />
          <path d="M16 20 L19 23 L25 17" fill="none" stroke="#15803d" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="29" y1="20" x2="41" y2="20" stroke={S} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M16 30 L19 33 L25 27" fill="none" stroke="#15803d" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="29" y1="30" x2="41" y2="30" stroke={S} strokeWidth="2.2" strokeLinecap="round" />
          <rect x="16" y="37" width="8" height="6" rx="1.5" fill="#fff" stroke={S} strokeWidth="1.6" />
          <line x1="29" y1="40" x2="39" y2="40" stroke={S} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
      case 'marathi-typing-tool':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="6" y="15" width="44" height="28" rx="6" fill="#f3e8ff" stroke={S} strokeWidth="2.2" />
          <rect x="12" y="21" width="7" height="6" rx="1.5" fill="#fff" stroke={S} strokeWidth="1.5" />
          <rect x="21" y="21" width="7" height="6" rx="1.5" fill="#fff" stroke={S} strokeWidth="1.5" />
          <rect x="30" y="21" width="7" height="6" rx="1.5" fill="#7c3aed" stroke={S} strokeWidth="1.5" />
          <rect x="39" y="21" width="6" height="6" rx="1.5" fill="#fff" stroke={S} strokeWidth="1.5" />
          <rect x="16" y="31" width="24" height="6" rx="2" fill="#7c3aed" stroke={S} strokeWidth="1.6" />
        </svg>
      );
    case 'font-converter':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="5" y="12" width="21" height="32" rx="4" fill="#e0e7ff" stroke={S} strokeWidth="2" />
          <text x="15.5" y="33" textAnchor="middle" fill="#312e81" fontSize="14" fontWeight="900" fontFamily="sans-serif">क</text>
          <path d="M27 24 H31 M29 21 L32 24 L29 27" fill="none" stroke="#4f46e5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M31 32 H27 M29 29 L26 32 L29 35" fill="none" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="30" y="12" width="21" height="32" rx="4" fill="#d1fae5" stroke={S} strokeWidth="2" />
          <text x="40.5" y="33" textAnchor="middle" fill="#065f46" fontSize="13" fontWeight="900" fontFamily="Arial, sans-serif">A</text>
        </svg>
      );
    case 'festival-poster-maker':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="10" y="7" width="36" height="42" rx="5" fill="#7c2d12" stroke={S} strokeWidth="2.2" />
          <rect x="14" y="11" width="28" height="34" rx="3" fill="none" stroke="#fde047" strokeWidth="1.8" />
          <circle cx="28" cy="23" r="6" fill="#fbbf24" stroke="#7c2d12" strokeWidth="1.4" />
          <path d="M28 15 L29.5 19 L33.5 19.5 L30.5 22 L31.2 26 L28 24 L24.8 26 L25.5 22 L22.5 19.5 L26.5 19 Z" fill="#dc2626" />
          <rect x="17" y="33" width="22" height="4" rx="2" fill="#fde047" />
          <rect x="20" y="39" width="16" height="3" rx="1.5" fill="#fed7aa" />
        </svg>
      );
    case 'invitation-maker':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="8" y="10" width="40" height="36" rx="6" fill="#9f1239" stroke={S} strokeWidth="2.2" />
          <rect x="12" y="14" width="32" height="28" rx="3" fill="none" stroke="#fde68a" strokeWidth="1.8" strokeDasharray="3 2" />
          <circle cx="28" cy="24" r="5.5" fill="#fde68a" stroke="#7f1d1d" strokeWidth="1.4" />
          <path d="M25.5 24 L28 21 L30.5 24 L28 27 Z" fill="#dc2626" />
          <line x1="18" y1="34" x2="38" y2="34" stroke="#fde68a" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="22" y1="39" x2="34" y2="39" stroke="#fcd34d" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'signature-cleaner':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="7" y="13" width="42" height="30" rx="5" fill="#eff6ff" stroke={S} strokeWidth="2.2" />
          <path d="M13 33 C17 20 22 36 26 26 C29 19 32 34 36 28 C39 24 41 31 44 27" fill="none" stroke="#1d4ed8" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="12" y1="37" x2="44" y2="37" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="3 2" />
          <path d="M40 9 L42 13 L46 15 L42 17 L40 21 L38 17 L34 15 L38 13 Z" fill="#f59e0b" stroke={S} strokeWidth="1.2" />
        </svg>
      );
    case 'bond-paper-printer':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="11" y="6" width="34" height="44" rx="4" fill="#fffbeb" stroke={S} strokeWidth="2.2" />
          <rect x="11" y="6" width="34" height="16" rx="3" fill="#f59e0b" stroke={S} strokeWidth="2" />
          <text x="28" y="17" textAnchor="middle" fill="#451a03" fontSize="9" fontWeight="900">₹100</text>
          <line x1="17" y1="29" x2="39" y2="29" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
          <line x1="17" y1="35" x2="39" y2="35" stroke="#a16207" strokeWidth="2" strokeLinecap="round" />
          <line x1="17" y1="41" x2="32" y2="41" stroke="#a16207" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'daily-cashbook':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="10" y="7" width="36" height="42" rx="5" fill="#d1fae5" stroke={S} strokeWidth="2.2" />
          <rect x="10" y="7" width="9" height="42" rx="3" fill="#059669" stroke={S} strokeWidth="1.8" />
          <circle cx="32" cy="24" r="9.5" fill="#ffffff" stroke="#059669" strokeWidth="2" />
          <text x="32" y="28.5" textAnchor="middle" fill="#047857" fontSize="13" fontWeight="900">₹</text>
          <line x1="23" y1="39" x2="41" y2="39" stroke="#047857" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'gov-complaint-pack':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="11" y="7" width="34" height="42" rx="4" fill="#eef2ff" stroke={S} strokeWidth="2.2" />
          <rect x="17" y="13" width="22" height="6" rx="2" fill="#4338ca" />
          <line x1="17" y1="25" x2="39" y2="25" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
          <line x1="17" y1="31" x2="35" y2="31" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
          <circle cx="36" cy="39" r="7" fill="#dc2626" stroke={S} strokeWidth="1.8" />
          <text x="36" y="42" textAnchor="middle" fill="#ffffff" fontSize="7" fontWeight="900">RTI</text>
        </svg>
      );
    case 'whatsapp-rate-docs':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <path d="M28 6 C16 6 7 15 7 26 C7 30 8 33 10 36 L7 48 L19 45 C22 46 25 47 28 47 C40 47 49 38 49 26 C49 15 40 6 28 6 Z" fill="#22c55e" stroke={S} strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="17" y="16" width="22" height="5" rx="2.5" fill="#ffffff" />
          <rect x="17" y="25" width="16" height="5" rx="2.5" fill="#dcfce7" />
          <text x="36" y="41" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="900">₹</text>
        </svg>
      );
    case 'customer-work-tracker':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="10" y="7" width="36" height="42" rx="5" fill="#fff7ed" stroke={S} strokeWidth="2.2" />
          <rect x="20" y="4" width="16" height="8" rx="3" fill="#ea580c" stroke={S} strokeWidth="1.8" />
          <circle cx="20" cy="22" r="3" fill="#f97316" /><line x1="27" y1="22" x2="40" y2="22" stroke="#9a3412" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="20" cy="32" r="3" fill="#22c55e" /><line x1="27" y1="32" x2="37" y2="32" stroke="#166534" strokeWidth="2.6" strokeLinecap="round" />
          <text x="28" y="46" textAnchor="middle" fill="#ea580c" fontSize="10" fontWeight="900">₹ बाकी</text>
        </svg>
      );
    case 'deadline-reminders':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="8" y="11" width="40" height="38" rx="5" fill="#fef3c7" stroke={S} strokeWidth="2.2" />
          <rect x="8" y="11" width="40" height="11" rx="5" fill="#dc2626" />
          <circle cx="18" cy="8" r="3" fill="#fff" stroke={S} strokeWidth="1.8" /><circle cx="38" cy="8" r="3" fill="#fff" stroke={S} strokeWidth="1.8" />
          <path d="M28 27 a7 7 0 0 1 7 7 c0 5 2 6 2 6 H19 c0 0 2-1 2-6 a7 7 0 0 1 7-7Z" fill="#f59e0b" stroke={S} strokeWidth="1.8" />
          <circle cx="28" cy="44" r="2.6" fill="#92400e" />
        </svg>
      );
    case 'portal-photo-presets':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="12" y="6" width="32" height="38" rx="4" fill="#e0f2fe" stroke={S} strokeWidth="2.2" />
          <circle cx="28" cy="20" r="7" fill="#fbbf24" stroke={S} strokeWidth="1.8" />
          <path d="M16 42 C20 33 36 33 40 42 Z" fill="#0284c7" stroke={S} strokeWidth="1.8" />
          <rect x="8" y="42" width="40" height="9" rx="4" fill="#ea580c" stroke={S} strokeWidth="1.8" />
          <text x="28" y="49" textAnchor="middle" fill="#fff" fontSize="7" fontWeight="900">200×230 · KB</text>
        </svg>
      );
    case 'quick-qr-generator':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="8" y="8" width="40" height="40" rx="6" fill="#ffffff" stroke={S} strokeWidth="2.2" />
          <rect x="14" y="14" width="11" height="11" fill="#0f172a" /><rect x="17" y="17" width="5" height="5" fill="#fff" />
          <rect x="32" y="14" width="11" height="11" fill="#0f172a" /><rect x="35" y="17" width="5" height="5" fill="#fff" />
          <rect x="14" y="32" width="11" height="11" fill="#0f172a" /><rect x="17" y="35" width="5" height="5" fill="#fff" />
          <rect x="32" y="32" width="5" height="5" fill="#ea580c" /><rect x="39" y="39" width="5" height="5" fill="#0f172a" /><rect x="32" y="42" width="4" height="4" fill="#0f172a" />
        </svg>
      );
    case 'envelope-token-printer':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="7" y="12" width="42" height="28" rx="4" fill="#e0f2fe" stroke={S} strokeWidth="2.2" />
          <path d="M8 14 L28 29 L48 14" fill="none" stroke="#0284c7" strokeWidth="2.4" strokeLinejoin="round" />
          <rect x="26" y="30" width="24" height="16" rx="3" fill="#0891b2" stroke={S} strokeWidth="1.8" />
          <text x="38" y="41" textAnchor="middle" fill="#ffffff" fontSize="7.5" fontWeight="900">T-101</text>
        </svg>
      );
    case 'pdf-merge-compress':
      return <DualDocIcon leftLabel="MRG" leftColor="#ef4444" rightLabel="KB" rightColor="#059669" />;
    case 'word-to-pdf':
      return <DualDocIcon leftLabel="DOC" leftColor="#2563eb" rightLabel="PDF" rightColor="#ef4444" />;
    case 'excel-to-pdf':
      return <DualDocIcon leftLabel="XLS" leftColor="#16a34a" rightLabel="PDF" rightColor="#ef4444" />;
    case 'pdf-to-excel':
      return <DualDocIcon leftLabel="PDF" leftColor="#ef4444" rightLabel="XLS" rightColor="#16a34a" />;
    case 'ppt-to-pdf':
    case 'ppt-viewer':
      return <DualDocIcon leftLabel="PPT" leftColor="#ea580c" rightLabel={toolId === 'ppt-viewer' ? 'VIEW' : 'PDF'} rightColor="#ef4444" />;
    case 'epub-to-pdf':
      return <DualDocIcon leftLabel="EPUB" leftColor="#7c3aed" rightLabel="PDF" rightColor="#ef4444" />;
    case 'pdf-to-epub':
      return <DualDocIcon leftLabel="PDF" leftColor="#ef4444" rightLabel="EPUB" rightColor="#7c3aed" />;
    case 'pdf-ocr':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="10" y="8" width="36" height="40" rx="5" fill="#f5f3ff" stroke={S} strokeWidth="2.2" />
          <path d="M15 28 H41" stroke="#7c3aed" strokeWidth="2.8" strokeLinecap="round" />
          <text x="28" y="23" textAnchor="middle" fill="#4c1d95" fontSize="11" fontWeight="900">अ A</text>
          <text x="28" y="40" textAnchor="middle" fill="#6d28d9" fontSize="8" fontWeight="900">OCR</text>
        </svg>
      );
    case 'pdf-edit':
    case 'pdf-sign':
    case 'pdf-fill-form':
    case 'pdf-add-image':
    case 'pdf-highlight':
    case 'pdf-redact':
    case 'pdf-verify-sign':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="10" y="7" width="32" height="42" rx="4" fill={toolId === 'pdf-redact' ? '#f1f5f9' : '#eef2ff'} stroke={S} strokeWidth="2.2" />
          {toolId === 'pdf-redact' ? (
            <rect x="15" y="22" width="22" height="8" rx="1" fill="#0f172a" />
          ) : toolId === 'pdf-highlight' ? (
            <rect x="15" y="22" width="22" height="8" rx="1" fill="#facc15" />
          ) : toolId === 'pdf-verify-sign' ? (
            <circle cx="26" cy="28" r="9" fill="#bbf7d0" stroke="#15803d" strokeWidth="2.2" />
          ) : (
            <path d="M16 32 C20 22 24 34 29 25 C32 21 35 30 37 28" fill="none" stroke="#1d4ed8" strokeWidth="2.4" strokeLinecap="round" />
          )}
          <path d="M34 39 L47 26 L51 30 L38 43 L32 45 Z" fill="#f59e0b" stroke={S} strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'pdf-rearrange':
    case 'pdf-delete-pages':
    case 'pdf-rotate-pages':
    case 'pdf-page-size':
    case 'pdf-n-up':
    case 'pdf-bates':
    case 'pdf-contrast':
    case 'pdf-bw':
    case 'pdf-word-count':
    case 'pdf-crop-image':
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="9" y="9" width="17" height="17" rx="3" fill={toolId === 'pdf-bw' ? '#334155' : '#99f6e4'} stroke={S} strokeWidth="2" />
          <rect x="30" y="9" width="17" height="17" rx="3" fill={toolId === 'pdf-bw' ? '#e2e8f0' : '#bae6fd'} stroke={S} strokeWidth="2" />
          <rect x="9" y="30" width="17" height="17" rx="3" fill={toolId === 'pdf-bates' ? '#fde68a' : '#fef3c7'} stroke={S} strokeWidth="2" />
          <rect x="30" y="30" width="17" height="17" rx="3" fill={toolId === 'pdf-delete-pages' ? '#fee2e2' : '#ddd6fe'} stroke={S} strokeWidth="2" />
        </svg>
      );
    case 'meesho-label-crop':
    case 'flipkart-label-crop':
    case 'amazon-label-crop': {
      const bg = toolId === 'meesho-label-crop' ? '#fce7f3' : toolId === 'flipkart-label-crop' ? '#dbeafe' : '#fef3c7';
      const bar = toolId === 'meesho-label-crop' ? '#be185d' : toolId === 'flipkart-label-crop' ? '#1d4ed8' : '#d97706';
      const lbl = toolId === 'meesho-label-crop' ? 'MSHO' : toolId === 'flipkart-label-crop' ? 'FLPK' : 'AMZN';
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="9" y="9" width="38" height="38" rx="5" fill={bg} stroke={S} strokeWidth="2.2" strokeDasharray="5 2" />
          <rect x="14" y="14" width="28" height="11" rx="2" fill={bar} />
          <text x="28" y="22.5" textAnchor="middle" fill="#fff" fontSize="7.5" fontWeight="900">{lbl}</text>
          {[16, 20, 25, 29, 34, 38].map((x, idx) => (
            <line key={x} x1={x} y1="30" x2={x} y2="41" stroke={S} strokeWidth={idx % 2 === 0 ? 2.6 : 1.5} />
          ))}
        </svg>
      );
    }
    default:
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="10" y="10" width="36" height="36" rx="8" fill="#e0e7ff" stroke={S} strokeWidth="2.2" />
          <circle cx="28" cy="28" r="8" fill="#4f46e5" />
        </svg>
      );
  }
};
