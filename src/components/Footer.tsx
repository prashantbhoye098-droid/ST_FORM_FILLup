import React from 'react';
import { AdminSettings } from '../types/admin';
import {
  ShieldCheck,
  FileText,
  Building2,
  BookOpen,
  Scale,
  Phone,
  Heart,
  MessageSquarePlus
} from 'lucide-react';

interface FooterProps {
  adminSettings: AdminSettings;
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
  onOpenDisclaimer: () => void;
  onOpenAbout: () => void;
  onOpenGuides: () => void;
  onOpenFormRequest?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  adminSettings,
  onOpenPrivacy,
  onOpenTerms,
  onOpenDisclaimer,
  onOpenAbout,
  onOpenGuides,
  onOpenFormRequest
}) => {
  const centerName = adminSettings.branding.centerName || 'माऊली डिजिटल सेवा केंद्र';
  const centerAddress = adminSettings.branding.centerAddress || 'मु.पो. पठावे दिगर, ता. बागलाण, जि. नाशिक - ४२३३०१';
  const centerContact = adminSettings.branding.centerContact || '७०८३०३४६०७';
  const activeLogoUrl =
    adminSettings.branding.customAsskLogoUrl ||
    adminSettings.branding.centerLogoUrl ||
    '';

  return (
    <footer className="no-print bg-slate-900 dark:bg-slate-950 text-slate-300 border-t border-slate-800 text-xs py-5 px-3 sm:px-6 mt-auto shrink-0 select-text">
      <div className="max-w-[1750px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Left: Branding & Center Information */}
        <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 text-center sm:text-left">
          <div className="flex items-center gap-2">
            <div
              className={`w-7 h-7 rounded-md font-black flex items-center justify-center text-[10px] tracking-tight overflow-hidden shrink-0 ${
                activeLogoUrl
                  ? 'bg-white border border-slate-700'
                  : 'bg-amber-500 text-slate-950'
              }`}
            >
              {activeLogoUrl ? (
                <img src={activeLogoUrl} alt="MAULISERVICES.IN" className="w-full h-full object-contain" />
              ) : (
                'M'
              )}
            </div>
            <a
              href="https://mauliservices.in"
              className="font-extrabold text-white text-xs tracking-wide hover:text-amber-400 transition-colors"
            >
              MAULISERVICES.IN
            </a>
            <span className="text-slate-600 hidden sm:inline">•</span>
            <span className="text-slate-300 text-xs font-semibold">{centerName}</span>
          </div>
          <span className="text-slate-600 hidden sm:inline">•</span>
          <span className="text-slate-400 text-[11px]">{centerAddress}</span>
          <span className="text-slate-600 hidden sm:inline">•</span>
          <a
            href="mailto:prashantbhoye098@gmail.com"
            className="text-slate-400 hover:text-amber-300 text-[11px] font-mono transition-colors"
          >
            prashantbhoye098@gmail.com
          </a>
          <span className="text-slate-600 hidden sm:inline">•</span>
          <span className="text-slate-400 text-[11px] font-mono">मो. {centerContact}</span>
        </div>

        {/* Right: Compliance & Legal Links for Google AdSense Approval */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3.5 text-[11px] font-medium">
          {onOpenFormRequest && (
            <>
              <button
                type="button"
                onClick={onOpenFormRequest}
                className="text-emerald-400 hover:text-emerald-300 font-bold transition-colors cursor-pointer flex items-center gap-1 hover:underline"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>नवीन फॉर्म सुचवा</span>
              </button>
              <span className="text-slate-700 hidden sm:inline">|</span>
            </>
          )}

          <button
            type="button"
            onClick={onOpenGuides}
            className="text-amber-400 hover:text-amber-300 font-bold transition-colors cursor-pointer flex items-center gap-1 hover:underline"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>मार्गदर्शक व FAQ</span>
          </button>

          <span className="text-slate-700 hidden sm:inline">|</span>

          <button
            type="button"
            onClick={onOpenPrivacy}
            className="text-slate-300 hover:text-white transition-colors cursor-pointer flex items-center gap-1 hover:underline"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Privacy Policy</span>
          </button>

          <span className="text-slate-700 hidden sm:inline">|</span>

          <button
            type="button"
            onClick={onOpenTerms}
            className="text-slate-300 hover:text-white transition-colors cursor-pointer flex items-center gap-1 hover:underline"
          >
            <Scale className="w-3.5 h-3.5 text-indigo-400" />
            <span>Terms & Conditions</span>
          </button>

          <span className="text-slate-700 hidden sm:inline">|</span>

          <button
            type="button"
            onClick={onOpenDisclaimer}
            className="text-amber-300 hover:text-amber-200 transition-colors cursor-pointer flex items-center gap-1 hover:underline font-semibold"
          >
            <FileText className="w-3.5 h-3.5 text-amber-400" />
            <span>Disclaimer</span>
          </button>

          <span className="text-slate-700 hidden sm:inline">|</span>

          <button
            type="button"
            onClick={onOpenAbout}
            className="text-slate-300 hover:text-white transition-colors cursor-pointer flex items-center gap-1 hover:underline"
          >
            <Building2 className="w-3.5 h-3.5 text-blue-400" />
            <span>About & Contact</span>
          </button>
        </div>
      </div>

      <div className="max-w-[1750px] mx-auto mt-3 pt-2.5 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between text-[10px] text-slate-400 gap-1 text-center sm:text-left">
        <div>
          © {new Date().getFullYear()} <span className="text-slate-200 font-semibold">MAULISERVICES.IN</span> ({centerName}) · सर्व हक्क राखीव.
        </div>
        <div>
          स्वतंत्र ऑनलाइन PDF, फोटो व डिजिटल फॉर्म मसुदा टूल्स पोर्टल — कोणत्याही शासकीय संस्थेशी संलग्न नाही (Independent Private Portal)
        </div>
      </div>
    </footer>
  );
};
