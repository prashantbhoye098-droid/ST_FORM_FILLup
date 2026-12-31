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
import { useLanguage } from '../i18n/LanguageContext';
import { MauliLogo } from './MauliLogo';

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
  const { t, lang } = useLanguage();
  const L = (mr: string, hi: string, en: string) => (lang === 'en' ? en : lang === 'hi' ? hi : mr);
  const rawCenterName = (adminSettings.branding.centerName || '').trim();
  const rawCenterAddress = (adminSettings.branding.centerAddress || '').trim();
  const isLegacyName = !rawCenterName || /माऊली डिजिटल|माउली डिजिटल|पठावे दिगर|पाथवे दिगर/i.test(rawCenterName) || rawCenterName.toLowerCase() === 'mauliservices.in';
  const isLegacyAddress = !rawCenterAddress || /मु\.?\s*पो\.?|पठावे दिगर|पाथवे दिगर/i.test(rawCenterAddress) || rawCenterAddress.toLowerCase() === 'mauliservices.in';
  const centerName = isLegacyName ? '' : rawCenterName;
  const centerAddress = isLegacyAddress ? '' : rawCenterAddress;
  const rawContact = (adminSettings.branding.centerContact || '').trim();
  const centerContact = /७०८३०३४६०७|7083034607/.test(rawContact) ? '' : rawContact;
  const activeLogoUrl =
    adminSettings.branding.customAsskLogoUrl ||
    adminSettings.branding.centerLogoUrl ||
    '';

  return (
    <footer className="no-print studio-footer bg-gradient-to-b from-[#0b1b33] to-[#050b16] text-slate-300 border-t border-orange-400/15 text-xs py-7 px-4 sm:px-6 mt-auto shrink-0 select-text">
      <div className="max-w-[1750px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Left: Branding & Center Information */}
        <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 text-center sm:text-left">
          <div className="flex items-center gap-2">
            {activeLogoUrl ? (
              <div className="w-9 h-9 rounded-xl bg-white border border-slate-700 flex items-center justify-center overflow-hidden shrink-0">
                <img src={activeLogoUrl} alt="MAULISERVICES.IN" className="w-full h-full object-contain" />
              </div>
            ) : (
              <MauliLogo className="w-9 h-9 shrink-0" />
            )}
            <a
              href="https://mauliservices.in"
              className="font-extrabold text-white text-xs tracking-wide hover:text-amber-400 transition-colors"
            >
              mauliservices.in
            </a>
            {centerName && (
              <>
                <span className="text-slate-600 hidden sm:inline">•</span>
                <span className="text-slate-300 text-xs font-semibold">{centerName}</span>
              </>
            )}
          </div>
          {centerAddress && (
            <>
              <span className="text-slate-600 hidden sm:inline">•</span>
              <span className="text-slate-400 text-[11px]">{centerAddress}</span>
            </>
          )}
          <span className="text-slate-600 hidden sm:inline">•</span>
          <a
            href="mailto:prashantbhoye098@gmail.com"
            className="text-slate-400 hover:text-amber-300 text-[11px] font-mono transition-colors"
          >
            prashantbhoye098@gmail.com
          </a>
          {centerContact && (
            <>
              <span className="text-slate-600 hidden sm:inline">•</span>
              <span className="text-slate-400 text-[11px] font-mono">{t.footer.mobilePrefix} {centerContact}</span>
            </>
          )}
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
                <span>{t.footer.suggestForm}</span>
              </button>
              <span className="text-slate-700 hidden sm:inline">|</span>
            </>
          )}

          <a
            href="/tools/"
            className="text-violet-300 hover:text-violet-200 font-bold transition-colors flex items-center gap-1 hover:underline"
          >
            <span>{L('सर्व टूल्स व फॉर्म्स','सभी टूल्स व फॉर्म','All Tools & Forms')}</span>
          </a>

          <span className="text-slate-700 hidden sm:inline">|</span>

          <a
            href="/marathi-font-converter/"
            className="text-sky-400 hover:text-sky-300 font-bold transition-colors flex items-center gap-1 hover:underline"
          >
            <span>{L('फॉन्ट कन्व्हर्टर','फॉन्ट कन्वर्टर','Font Converter')}</span>
          </a>

          <span className="text-slate-700 hidden sm:inline">|</span>

          <a
            href="/guides/"
            className="text-amber-400 hover:text-amber-300 font-bold transition-colors flex items-center gap-1 hover:underline"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{t.footer.guidesFaq}</span>
          </a>

          <span className="text-slate-700 hidden sm:inline">|</span>

          <a
            href="/privacy-policy/"
            className="text-slate-300 hover:text-white transition-colors flex items-center gap-1 hover:underline"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>{t.footer.privacy}</span>
          </a>

          <span className="text-slate-700 hidden sm:inline">|</span>

          <a
            href="/terms/"
            className="text-slate-300 hover:text-white transition-colors flex items-center gap-1 hover:underline"
          >
            <Scale className="w-3.5 h-3.5 text-indigo-400" />
            <span>{t.footer.terms}</span>
          </a>

          <span className="text-slate-700 hidden sm:inline">|</span>

          <a
            href="/disclaimer/"
            className="text-amber-300 hover:text-amber-200 transition-colors flex items-center gap-1 hover:underline font-semibold"
          >
            <FileText className="w-3.5 h-3.5 text-amber-400" />
            <span>{t.footer.disclaimer}</span>
          </a>

          <span className="text-slate-700 hidden sm:inline">|</span>

          <a
            href="/about/"
            className="text-slate-300 hover:text-white transition-colors flex items-center gap-1 hover:underline"
          >
            <Building2 className="w-3.5 h-3.5 text-blue-400" />
            <span>{t.footer.about}</span>
          </a>

          <span className="text-slate-700 hidden sm:inline">|</span>

          <a
            href="/contact/"
            className="text-slate-300 hover:text-white transition-colors flex items-center gap-1 hover:underline"
          >
            <Phone className="w-3.5 h-3.5 text-teal-400" />
            <span>{L('संपर्क','संपर्क','Contact')}</span>
          </a>
        </div>
      </div>

      <div className="max-w-[1750px] mx-auto mt-3 pt-2.5 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between text-[10px] text-slate-400 gap-1 text-center sm:text-left">
        <div>
          © {new Date().getFullYear()} <span className="text-slate-200 font-semibold">mauliservices.in</span> · {t.footer.rights}
        </div>
        <div>
          {t.footer.independent}
        </div>
      </div>
    </footer>
  );
};
