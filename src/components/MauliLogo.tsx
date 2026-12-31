import React from 'react';

/**
 * MauliServices.in brand mark — clean vector logo.
 * Navy rounded squircle, bold orange "M" whose centre valley carries a
 * small diya flame (माऊली), readable down to favicon size.
 */
export const MauliLogo: React.FC<{ className?: string; title?: string }> = ({
  className = 'w-9 h-9',
  title = 'MauliServices.in'
}) => (
  <svg viewBox="0 0 64 64" className={className} role="img" aria-label={title}>
    <defs>
      <linearGradient id="mauli-logo-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#12294d" />
        <stop offset="100%" stopColor="#081426" />
      </linearGradient>
      <linearGradient id="mauli-logo-m" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fbbf24" />
        <stop offset="100%" stopColor="#f97316" />
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="15" fill="url(#mauli-logo-bg)" />
    <rect x="1" y="1" width="62" height="62" rx="14" fill="none" stroke="#f97316" strokeOpacity="0.35" strokeWidth="1.5" />
    {/* Diya flame above the M valley */}
    <path
      d="M32 7.5c2.6 3.1 4 5.2 4 7.3a4 4 0 1 1-8 0c0-2.1 1.4-4.2 4-7.3z"
      fill="#fbbf24"
    />
    {/* Bold M */}
    <path
      d="M13 50V22l19 17 19-17v28"
      fill="none"
      stroke="url(#mauli-logo-m)"
      strokeWidth="7.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Service base line */}
    <rect x="17" y="54.5" width="30" height="3" rx="1.5" fill="#ffffff" opacity="0.85" />
  </svg>
);

export default MauliLogo;
