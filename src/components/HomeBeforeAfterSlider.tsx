import React, { useState, useRef, useCallback } from 'react';
import { ArrowRight, MoveHorizontal, ScanLine, CreditCard } from 'lucide-react';
import { DigitalToolType } from './DigitalTools/DigitalToolsHub';
import scanBeforeImg from '../assets/images/demo_scan_before_1798293484469.jpg';
import scanAfterImg from '../assets/images/demo_scan_after_1798293481564.jpg';
import pvcShowcaseImg from '../assets/images/demo_pvc_showcase_1798293483326.jpg';

interface HomeBeforeAfterSliderProps {
  onOpenTool: (toolId: DigitalToolType) => void;
}

type DemoTab = 'scanner' | 'pvc';

export const HomeBeforeAfterSlider: React.FC<HomeBeforeAfterSliderProps> = ({ onOpenTool }) => {
  const [activeTab, setActiveTab] = useState<DemoTab>('scanner');
  const [splitPos, setSplitPos] = useState<number>(52);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const updateSplitFromClientX = useCallback((clientX: number) => {
    const el = frameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPos(Math.max(4, Math.min(96, pct)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore pointer capture issues on older browsers
    }
    updateSplitFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateSplitFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Editorial Narrative & Controls */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 tracking-wide">
              प्रत्यक्ष गुणवत्ता चाचणी
            </p>
            <h2 className="font-editorial text-2xl sm:text-4xl font-bold leading-[1.2] text-slate-900 dark:text-white [text-wrap:balance]">
              {activeTab === 'scanner'
                ? 'वाकडा फोटो ते स्वच्छ A4 झेरॉक्स — काही सेकंदांत'
                : 'अचूक CR80 साईझमध्ये Front व Back PVC प्रिंट'}
            </h2>
            <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-md">
              {activeTab === 'scanner'
                ? 'मोबाईलने काढलेला सावली असलेला किंवा वाकडा कागद स्लायडर सरकवून पहा — कडा आपोआप सरळ होतात, सावली निघून जाते आणि प्रिंट-रेडी A4 प्रत तयार होते.'
                : 'कोणत्याही ओळखपत्राची आतील माहिती न बदलता अचूक 85.6 × 54 mm मापात वेगळे JPG, JPEG, PNG किंवा A4 PDF डाउनलोड करा.'}
            </p>
          </div>

          {/* Interactive Tab Switcher */}
          <div
            role="tablist"
            aria-label="डेमो प्रकार निवडा"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800/90"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'scanner'}
              onClick={() => setActiveTab('scanner')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'scanner'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ScanLine className="w-3.5 h-3.5" />
              <span>AI Scanner</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'pvc'}
              onClick={() => setActiveTab('pvc')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'pvc'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>PVC Card Maker</span>
            </button>
          </div>

          {/* Clean unboxed spec readout */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-6 text-xs">
            {activeTab === 'scanner' ? (
              <>
                <div className="space-y-1">
                  <div className="text-slate-500 dark:text-slate-400">आउटपुट स्वरूप</div>
                  <div className="font-bold text-slate-900 dark:text-white tabular-nums">A4 · JPG / PDF</div>
                </div>
                <div className="space-y-1">
                  <div className="text-slate-500 dark:text-slate-400">ID कार्ड मोड</div>
                  <div className="font-bold text-slate-900 dark:text-white">Front + Back एकत्र</div>
                </div>
              </>
            ) : (
              <>
                <div className="space-y-1">
                  <div className="text-slate-500 dark:text-slate-400">अचूक कार्ड माप</div>
                  <div className="font-bold text-slate-900 dark:text-white tabular-nums">85.6 × 54 mm</div>
                </div>
                <div className="space-y-1">
                  <div className="text-slate-500 dark:text-slate-400">डाउनलोड फॉरमॅट</div>
                  <div className="font-bold text-slate-900 dark:text-white">JPG · JPEG · PNG · PDF</div>
                </div>
              </>
            )}
          </div>

          <div>
            <button
              type="button"
              onClick={() => onOpenTool(activeTab === 'scanner' ? 'doc-scanner' : 'pvc-crop')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 dark:bg-amber-400 hover:bg-slate-800 dark:hover:bg-amber-300 text-white dark:text-slate-950 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>
                {activeTab === 'scanner' ? 'AI Document Scanner उघडा' : 'PVC Card Maker उघडा'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right Interactive Visual Frame */}
        <div className="lg:col-span-7">
          {activeTab === 'scanner' ? (
            <div className="space-y-2.5">
              <div
                ref={frameRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-800 dark:to-slate-900 select-none touch-none cursor-ew-resize"
              >
                {/* Clean After Scan (Base) */}
                <img
                  src={scanAfterImg}
                  alt="सरळ व स्वच्छ A4 स्कॅन आउटपुट"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="absolute inset-0 w-full h-full object-cover"
                />

                {/* Raw Before Photo (Clipped Layer) */}
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                >
                  <img
                    src={scanBeforeImg}
                    alt="वाकडा व सावली असलेला मूळ फोटो"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Scrim captions */}
                <div className="absolute top-3.5 left-3.5 pointer-events-none px-2.5 py-1 rounded-md bg-slate-950/75 text-white text-[11px] font-bold">
                  पूर्वीचा फोटो
                </div>
                <div className="absolute top-3.5 right-3.5 pointer-events-none px-2.5 py-1 rounded-md bg-emerald-950/85 text-emerald-100 text-[11px] font-bold">
                  स्कॅननंतर A4
                </div>

                {/* Divider handle */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg pointer-events-none"
                  style={{ left: `${splitPos}%`, transform: 'translateX(-50%)' }}
                >
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-950 text-amber-400 border-2 border-white shadow-xl flex items-center justify-center">
                    <MoveHorizontal className="w-4 h-4" />
                  </div>
                </div>

                {/* Accessible Range Input Overlay */}
                <input
                  type="range"
                  min={4}
                  max={96}
                  value={Math.round(splitPos)}
                  onChange={(e) => setSplitPos(Number(e.target.value))}
                  aria-label="पूर्वी आणि नंतर तुलना स्लायडर"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
                />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
                <span>तुलना पाहण्यासाठी मधली रेषा डावी-उजवीकडे सरकवा</span>
                <span className="tabular-nums font-mono">{Math.round(splitPos)}%</span>
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-slate-800 to-slate-950">
                <img
                  src={pvcShowcaseImg}
                  alt="अचूक CR80 मापातील PVC Front व Back कार्ड"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent flex items-end p-5">
                  <div className="text-white space-y-0.5">
                    <div className="text-xs text-amber-300 font-semibold">
                      Front व Back स्वतंत्र किंवा एकत्र A4 शीट
                    </div>
                    <div className="text-sm sm:text-base font-bold">
                      मूळ गुणवत्ता राखून थेट प्रिंट-रेडी डाउनलोड
                    </div>
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                लॅमिनेशन कटिंग लाईन्ससह A4 पानावर १ ते ५ जोड्या एकाच क्लिकमध्ये सेट होतात.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
