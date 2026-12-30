import React, { useId, useState } from 'react';
import { RefreshCw, Upload, Plus, FileCheck2 } from 'lucide-react';

export type UploadAccent = 'navy' | 'amber' | 'indigo' | 'emerald' | 'rose' | 'sky';

export interface SmartUploadZoneProps {
  /** 'hero' for empty state, 'compact' for sleek top bar after file is loaded */
  variant?: 'hero' | 'compact';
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

const ACCENT_STYLES: Record<
  UploadAccent,
  {
    borderIdle: string;
    borderHover: string;
    borderDrag: string;
    surfaceDrag: string;
    iconBg: string;
    iconColor: string;
    button: string;
    compactSummaryBg: string;
    compactSummaryIcon: string;
  }
> = {
  navy: {
    borderIdle: 'border-slate-300',
    borderHover: 'hover:border-slate-500',
    borderDrag: 'border-slate-900',
    surfaceDrag: 'bg-slate-100',
    iconBg: 'bg-slate-900',
    iconColor: 'text-amber-300',
    button: 'bg-slate-900 hover:bg-slate-800 text-white',
    compactSummaryBg: 'bg-slate-100',
    compactSummaryIcon: 'text-slate-700',
  },
  amber: {
    borderIdle: 'border-slate-300',
    borderHover: 'hover:border-amber-500',
    borderDrag: 'border-amber-600',
    surfaceDrag: 'bg-amber-50',
    iconBg: 'bg-amber-100',
    iconColor: 'text-amber-700',
    button: 'bg-slate-900 hover:bg-slate-800 text-white',
    compactSummaryBg: 'bg-amber-50',
    compactSummaryIcon: 'text-amber-700',
  },
  indigo: {
    borderIdle: 'border-slate-300',
    borderHover: 'hover:border-indigo-500',
    borderDrag: 'border-indigo-600',
    surfaceDrag: 'bg-indigo-50',
    iconBg: 'bg-indigo-50',
    iconColor: 'text-indigo-700',
    button: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    compactSummaryBg: 'bg-indigo-50',
    compactSummaryIcon: 'text-indigo-700',
  },
  emerald: {
    borderIdle: 'border-slate-300',
    borderHover: 'hover:border-emerald-500',
    borderDrag: 'border-emerald-600',
    surfaceDrag: 'bg-emerald-50',
    iconBg: 'bg-emerald-50',
    iconColor: 'text-emerald-700',
    button: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    compactSummaryBg: 'bg-emerald-50',
    compactSummaryIcon: 'text-emerald-700',
  },
  rose: {
    borderIdle: 'border-slate-300',
    borderHover: 'hover:border-rose-500',
    borderDrag: 'border-rose-600',
    surfaceDrag: 'bg-rose-50',
    iconBg: 'bg-rose-50',
    iconColor: 'text-rose-700',
    button: 'bg-rose-600 hover:bg-rose-700 text-white',
    compactSummaryBg: 'bg-rose-50',
    compactSummaryIcon: 'text-rose-700',
  },
  sky: {
    borderIdle: 'border-slate-300',
    borderHover: 'hover:border-sky-500',
    borderDrag: 'border-sky-600',
    surfaceDrag: 'bg-sky-50',
    iconBg: 'bg-sky-50',
    iconColor: 'text-sky-700',
    button: 'bg-sky-600 hover:bg-sky-700 text-white',
    compactSummaryBg: 'bg-sky-50',
    compactSummaryIcon: 'text-sky-700',
  },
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
    onFiles?.(multiple ? dropped : [dropped[0]]);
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
        className={`rounded-xl border transition-colors px-3 py-2.5 flex flex-wrap items-center justify-between gap-2.5 ${
          isDragging
            ? `${style.borderDrag} ${style.surfaceDrag}`
            : 'border-slate-200 bg-slate-50/90 hover:border-slate-300'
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
            <div className="text-xs font-bold text-slate-900 truncate">
              {loading ? loadingText : fileSummary || title}
            </div>
            {(formats || subtitle) && (
              <div className="text-[11px] text-slate-500 truncate">
                {isDragging ? 'फाईल येथे सोडा...' : subtitle || formats}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {trailing}
          <label
            htmlFor={inputId}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[38px] rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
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

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`group rounded-2xl border border-dashed transition-colors ${
        isDragging
          ? `${style.borderDrag} ${style.surfaceDrag}`
          : `${style.borderIdle} ${style.borderHover} bg-gradient-to-b from-white to-slate-50/80`
      } ${className}`}
    >
      <label
        htmlFor={inputId}
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:px-6 sm:py-5 ${
          isBlocked ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
        }`}
      >
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border border-slate-900/5 transition-transform duration-150 group-hover:scale-105 ${style.iconBg} ${style.iconColor}`}
          >
            {loading ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : (
              icon || <Upload className="w-5 h-5" />
            )}
          </div>

          <div className="min-w-0 space-y-1">
            <div className="text-sm sm:text-[15px] font-bold text-slate-900 leading-snug">
              {loading ? loadingText : isDragging ? 'आता फाईल येथे सोडा!' : title}
            </div>
            {subtitle && (
              <p className="text-xs text-slate-600 leading-relaxed max-w-xl">
                {subtitle}
              </p>
            )}
            {(formats || hint) && (
              <div className="text-[11px] font-medium text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-0.5">
                {formats && <span>{formats}</span>}
                {formats && hint && <span aria-hidden="true">·</span>}
                {hint && <span className="text-slate-600">{hint}</span>}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <span
            className={`inline-flex items-center justify-center gap-2 px-5 min-h-[42px] rounded-xl text-xs sm:text-[13px] font-bold transition-colors whitespace-nowrap shadow-xs ${style.button}`}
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

      {trailing && (
        <div className="px-5 sm:px-6 py-2.5 border-t border-slate-200/80 bg-white/70 rounded-b-2xl flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          {trailing}
        </div>
      )}
    </div>
  );
};
