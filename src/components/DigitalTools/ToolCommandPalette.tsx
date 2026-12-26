import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Bookmark, Clock, CornerDownLeft, Search, X } from 'lucide-react';
import { ToolLogoIcon } from './ToolLogoIcons';
import type { DigitalToolType } from './DigitalToolsHub';

export interface CommandPaletteToolItem {
  id: DigitalToolType;
  sectionLabel: string;
  name: string;
  sub: string;
  keywords: string;
  fee: number;
  isUnlocked: boolean;
}

interface ToolCommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  tools: CommandPaletteToolItem[];
  recentIds: DigitalToolType[];
  favoriteIds: DigitalToolType[];
  onSelectTool: (id: DigitalToolType) => void;
}

export const ToolCommandPalette: React.FC<ToolCommandPaletteProps> = ({
  isOpen,
  onClose,
  tools,
  recentIds,
  favoriteIds,
  onSelectTool
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      const t = window.setTimeout(() => inputRef.current?.focus(), 30);
      return () => window.clearTimeout(t);
    }
  }, [isOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      const seen = new Set<DigitalToolType>();
      const ordered: CommandPaletteToolItem[] = [];
      const pushById = (id: DigitalToolType) => {
        if (seen.has(id)) return;
        const found = tools.find((item) => item.id === id);
        if (found) {
          seen.add(id);
          ordered.push(found);
        }
      };
      recentIds.forEach(pushById);
      favoriteIds.forEach(pushById);
      tools.forEach((item) => {
        if (!seen.has(item.id) && ordered.length < 18) {
          seen.add(item.id);
          ordered.push(item);
        }
      });
      return ordered;
    }
    return tools
      .filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.sub.toLowerCase().includes(q) ||
          item.sectionLabel.toLowerCase().includes(q) ||
          item.keywords.includes(q)
      )
      .slice(0, 24);
  }, [query, tools, recentIds, favoriteIds]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          results.length ? (prev - 1 + results.length) % results.length : 0
        );
      } else if (e.key === 'Enter' && results[activeIndex]) {
        e.preventDefault();
        onSelectTool(results[activeIndex].id);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, results, activeIndex, onSelectTool, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-slate-950/70 backdrop-blur-xs px-4 pt-16 sm:pt-24 no-print"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="त्वरित टूल शोधा"
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Row */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="टूल शोधा... (उदा. PVC, Aadhaar, Compress, Passport, Bill)"
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="बंद करा"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Result List */}
        <div className="max-h-[56vh] overflow-y-auto py-2">
          {!query.trim() && (
            <div className="px-4 py-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <span>अलीकडे वापरलेली व आवडती टूल्स</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{tools.length} उपलब्ध</span>
            </div>
          )}

          {results.map((item, idx) => {
            const isRecent = recentIds.includes(item.id);
            const isFav = favoriteIds.includes(item.id);
            const isActive = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => {
                  onSelectTool(item.id);
                  onClose();
                }}
                className={`w-full px-4 py-2.5 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-slate-100 dark:bg-slate-800/90'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shrink-0">
                  <ToolLogoIcon toolId={item.id} className="w-6 h-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-bold text-slate-900 dark:text-slate-100 truncate">
                      {item.name}
                    </span>
                    {isFav && (
                      <Bookmark className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />
                    )}
                    {!isFav && isRecent && (
                      <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {item.sectionLabel} · {item.sub}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {item.fee > 0 && (
                    <span className="text-[11px] font-semibold tabular-nums text-slate-600 dark:text-amber-400">
                      {item.isUnlocked ? 'सक्रिय' : `₹${item.fee}`}
                    </span>
                  )}
                  {isActive ? (
                    <CornerDownLeft className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300" />
                  ) : (
                    <ArrowRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />
                  )}
                </div>
              </button>
            );
          })}

          {results.length === 0 && (
            <div className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              “{query}” साठी कोणतेही टूल सापडले नाही.
            </div>
          )}
        </div>

        {/* Footer Hint */}
        <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span>↑↓ निवडा</span>
            <span>Enter उघडा</span>
            <span>Esc बंद करा</span>
          </div>
          <span className="font-mono">mauliservices.in</span>
        </div>
      </div>
    </div>
  );
};
