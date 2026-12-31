import React, { useId, useState } from 'react';
import { RefreshCw, Upload, Plus, FileCheck2 } from 'lucide-react';

export type UploadAccent = 'navy' | 'amber' | 'indigo' | 'emerald' | 'rose' | 'sky';

export interface SmartUploadZoneProps {
  /** 'hero' for empty state, 'compact' for sleek top bar after file is loaded */
  variant?: 'hero' | 'compact' | 'stage' | 'replace';
  title: string;
  subtitle?: string;
  /** Displayed as clean inline text separated by middots (no pill boxes) */
  formats?: string;
  buttonLabel?: string;
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  loading?: boolean;
  loadingText?: string;
  /** Shown on compact variant to summarize active file(s) */
  fileSummary?: string;
  /** Optional custom icon element inside the framed icon well */
  icon?: React.ReactNode;
  accent?: UploadAccent;
  /** Direct File[] callback (used for both file picker and drag-and-drop) */
  onFiles?: (files: File[]) => void;
  /** Optional raw input change handler for compatibility with existing handlers */
  onInputChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  /** Optional inline footer/header controls (e.g. Auto-Crop checkbox) */
  trailing?: React.ReactNode;
  /** Optional helper line placed neatly below subtitle */
  hint?: string;
  className?: string;
}

const MAULI_UPLOAD_STYLE = {
  borderIdle: 'border-slate-300 dark:border-slate-700',
  borderHover: 'hover:border-orange-400 dark:hover:border-orange-400/80',
  borderDrag: 'border-orange-500',
  surfaceDrag: 'bg-orange-50 dark:bg-orange-500/10',
  iconBg: 'bg-[#081426] dark:bg-orange-500/15',
  iconColor: 'text-orange-400 dark:text-orange-300',
  button: 'bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white shadow-[0_14px_30px_-12px_rgba(249,115,22,0.95)]',
  compactSummaryBg: 'bg-emerald-50 dark:bg-emerald-500/10',
  compactSummaryIcon: 'text-emerald-700 dark:text-emerald-300',
};

// Phase 1 design system: every tool uses the same navy/orange upload
// treatment. Green is reserved for the loaded/success summary only.
// The accent prop is kept for API compatibility with existing tools.
const ACCENT_STYLES: Record<UploadAccent, typeof MAULI_UPLOAD_STYLE> = {
  navy: MAULI_UPLOAD_STYLE,
  amber: MAULI_UPLOAD_STYLE,
  indigo: MAULI_UPLOAD_STYLE,
  emerald: MAULI_UPLOAD_STYLE,
  rose: MAULI_UPLOAD_STYLE,
  sky: MAULI_UPLOAD_STYLE,
};

export const SmartUploadZone: React.FC<SmartUploadZoneProps> = ({
  variant = 'hero',
  title,
  subtitle,
  formats,
  buttonLabel = 'फाईल निवडा',
  accept,
  multiple = false,
  disabled = false,
  loading = false,
  loadingText = 'फाईल लोड होत आहे...',
  fileSummary,
  icon,
  accent = 'navy',
  onFiles,
  onInputChange,
  trailing,
  hint,
  className = '',
}) => {
  const inputId = useId();
  const [isDragging, setIsDragging] = useState(false);
  const style = ACCENT_STYLES[accent];
  const isBlocked = disabled || loading;

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isBlocked) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (isBlocked) return;
    const dropped = Array.from(e.dataTransfer.files || []);
    if (!dropped.length) return;
    const picked = multiple ? dropped : [dropped[0]];
    if (onFiles) {
      onFiles(picked);
    } else if (onInputChange) {
      // Reuse the existing input handler so drag-and-drop works everywhere.
      onInputChange({ target: { files: picked, value: '' } } as unknown as React.ChangeEvent<HTMLInputElement>);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (onInputChange) {
      onInputChange(e);
      return;
    }
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (!picked.length) return;
    onFiles?.(multiple ? picked : [picked[0]]);
  };

  if (variant === 'compact') {
    return (
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`mauli-upload-zone studio-upload rounded-[20px] border transition-all px-4 py-3.5 shadow-[0_16px_38px_-28px_rgba(8,20,38,0.55)] flex flex-wrap items-center justify-between gap-2.5 shadow-sm focus-within:ring-2 focus-within:ring-orange-500/70 focus-within:ring-offset-1 dark:focus-within:ring-offset-slate-950 ${
          isDragging
            ? `${style.borderDrag} ${style.surfaceDrag}`
            : 'border-slate-200 bg-white hover:border-orange-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-orange-400/70'
        } ${className}`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${style.compactSummaryBg} ${style.compactSummaryIcon}`}
          >
            {loading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <FileCheck2 className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
              {loading ? loadingText : fileSummary || title}
            </div>
            {(formats || subtitle) && (
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {isDragging ? 'फाईल येथे सोडा...' : subtitle || formats}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {trailing}
          <label
            htmlFor={inputId}
            className={`inline-flex items-center justify-center gap-1.5 px-4 min-h-[44px] rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
              isBlocked ? 'opacity-50 pointer-events-none' : 'cursor-pointer'
            } ${style.button}`}
          >
            {multiple ? <Plus className="w-3.5 h-3.5" /> : <Upload className="w-3.5 h-3.5" />}
            <span>{loading ? 'लोड होत आहे' : buttonLabel}</span>
            <input
              id={inputId}
              type="file"
              accept={accept}
              multiple={multiple}
              disabled={isBlocked}
              onChange={handleChange}
              className="sr-only"
            />
          </label>
        </div>
      </div>
    );
  }

  // Small replace / add-more button shown in the preview corner after upload.
  if (variant === 'replace') {
    return (
      <label
        htmlFor={inputId}
        title={fileSummary || title}
        className={`inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[40px] rounded-xl text-xs font-extrabold bg-white/95 dark:bg-slate-900/95 text-slate-800 dark:text-white border border-orange-300 dark:border-orange-500/60 shadow-[0_10px_24px_-12px_rgba(8,20,38,0.7)] hover:border-orange-500 transition-colors whitespace-nowrap ${
          isBlocked ? 'opacity-50 pointer-events-none' : 'cursor-pointer'
        } ${className}`}
      >
        {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : multiple ? <Plus className="w-3.5 h-3.5 text-orange-600" /> : <Upload className="w-3.5 h-3.5 text-orange-600" />}
        <span>{loading ? 'लोड होत आहे...' : buttonLabel}</span>
        <input id={inputId} type="file" accept={accept} multiple={multiple} disabled={isBlocked} onChange={handleChange} className="sr-only" />
      </label>
    );
  }

  // Centered upload section that IS the preview empty state: the whole
  // preview stage is the dropzone, heading in the middle, button below it.
  if (variant === 'stage') {
    return (
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`mauli-upload-zone studio-upload-stage group relative w-full h-full flex-1 min-h-[300px] lg:min-h-[400px] overflow-hidden rounded-[18px] border-2 border-dashed transition-all focus-within:ring-2 focus-within:ring-orange-500/70 ${
          isDragging
            ? `${style.borderDrag} ${style.surfaceDrag}`
            : `${style.borderIdle} ${style.borderHover} bg-gradient-to-b from-white to-orange-50/50 dark:from-slate-900 dark:to-slate-900/80`
        } ${className}`}
      >
        <label
          htmlFor={inputId}
          className={`flex h-full min-h-[300px] lg:min-h-[400px] flex-col items-center justify-center text-center gap-2 px-6 py-10 ${isBlocked ? 'opacity-60 pointer-events-none' : 'cursor-pointer'}`}
        >
          <span className={`w-16 h-16 rounded-[20px] flex items-center justify-center border border-white/10 shadow-[0_18px_36px_-16px_rgba(8,20,38,0.85)] transition-transform duration-150 group-hover:scale-105 group-hover:-rotate-2 ${style.iconBg} ${style.iconColor}`}>
            {loading ? <RefreshCw className="w-7 h-7 animate-spin" /> : icon || <Upload className="w-7 h-7" />}
          </span>
          <span className="mt-2 text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug max-w-md">
            {loading ? loadingText : isDragging ? 'आता फाईल येथे सोडा!' : title}
          </span>
          {subtitle && (
            <span className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-md">{subtitle}</span>
          )}
          {(formats || hint) && (
            <span className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
              {formats && formats.split(/[·,|/]/).map((f) => f.trim()).filter(Boolean).map((f) => (
                <span key={f} className="px-2 py-0.5 rounded-full bg-white/85 dark:bg-slate-800 border border-orange-100 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300">{f}</span>
              ))}
              {hint && <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{hint}</span>}
            </span>
          )}
          <span className={`mt-3 inline-flex items-center justify-center gap-2 px-6 min-h-[50px] rounded-2xl text-sm font-extrabold whitespace-nowrap ${style.button}`}>
            <Upload className="w-4 h-4 shrink-0" />
            <span>{loading ? 'कृपया थांबा...' : buttonLabel}</span>
          </span>
          {!loading && <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">किंवा फाईल थेट येथे ड्रॅग करून सोडा</span>}
          <input id={inputId} type="file" accept={accept} multiple={multiple} disabled={isBlocked} onChange={handleChange} className="sr-only" />
        </label>
        {loading && <div className="studio-loading-bar absolute bottom-0 left-0 h-1.5 w-full" role="progressbar" aria-label={loadingText} />}
        {trailing && (
          <div className="absolute bottom-3 left-0 right-0 flex flex-wrap items-center justify-center gap-2 px-4 text-xs text-slate-600 dark:text-slate-300 [&>*]:bg-white/90 [&>*]:dark:bg-slate-900/90 [&>*]:rounded-full [&>*]:px-3 [&>*]:py-1.5 [&>*]:shadow-sm">
            {trailing}
          </div>
        )}
      </div>
    );
  }


  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`mauli-upload-zone studio-upload group relative overflow-hidden rounded-[26px] border-2 border-dashed transition-all shadow-[0_22px_50px_-32px_rgba(8,20,38,0.6)] hover:shadow-[0_28px_60px_-32px_rgba(249,115,22,0.55)] hover:-translate-y-px focus-within:ring-2 focus-within:ring-orange-500/70 focus-within:ring-offset-1 dark:focus-within:ring-offset-slate-950 ${
        isDragging
          ? `${style.borderDrag} ${style.surfaceDrag}`
          : `${style.borderIdle} ${style.borderHover} bg-gradient-to-b from-white to-orange-50/40 dark:from-slate-900 dark:to-slate-900/80`
      } ${className}`}
    >
      <label
        htmlFor={inputId}
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 p-4 sm:px-5 sm:py-5 min-h-[104px] ${
          isBlocked ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
        }`}
      >
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border border-white/10 shadow-[0_16px_32px_-16px_rgba(8,20,38,0.8)] transition-transform duration-150 group-hover:scale-105 group-hover:-rotate-2 ${style.iconBg} ${style.iconColor}`}
          >
            {loading ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : (
              icon || <Upload className="w-5 h-5" />
            )}
          </div>

          <div className="min-w-0 space-y-1">
            <div className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug">
              {loading ? loadingText : isDragging ? 'आता फाईल येथे सोडा!' : title}
            </div>
            {subtitle && (
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                {subtitle}
              </p>
            )}
            {(formats || hint) && (
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-0.5">
                {formats && formats.split(/[·,|/]/).map((f) => f.trim()).filter(Boolean).map((f) => (
                  <span key={f} className="px-2 py-0.5 rounded-full bg-white/80 dark:bg-slate-800 border border-orange-100 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300">{f}</span>
                ))}
                {formats && hint && <span aria-hidden="true">·</span>}
                {hint && <span className="text-slate-600 dark:text-slate-300">{hint}</span>}
                {!hint && !loading && <span className="text-slate-600 dark:text-slate-300">फाईल येथे ड्रॅग करा किंवा बटनवरून निवडा</span>}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <span
            className={`inline-flex items-center justify-center gap-2 px-5 min-h-[48px] rounded-2xl text-sm font-extrabold transition-colors whitespace-nowrap shadow-xs ${style.button}`}
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>{loading ? 'कृपया थांबा...' : buttonLabel}</span>
          </span>
        </div>

        <input
          id={inputId}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={isBlocked}
          onChange={handleChange}
          className="sr-only"
        />
      </label>

      {loading && <div className="studio-loading-bar h-1.5 w-full" role="progressbar" aria-label={loadingText} />}
      {trailing && (
        <div className="px-5 sm:px-6 py-3 border-t border-slate-200/80 dark:border-slate-700/80 bg-white/70 dark:bg-slate-900/70 rounded-b-2xl flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
          {trailing}
        </div>
      )}
    </div>
  );
};
