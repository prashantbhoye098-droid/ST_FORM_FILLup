import React, { useState } from 'react';
import { FormCategory, UserProfile } from '../types/form';
import { AdminSettings } from '../types/admin';
import {
  Printer,
  Sparkles,
  RefreshCw,
  MapPin,
  ChevronDown,
  Wallet,
  User,
  KeyRound,
  BookOpen,
  Sun,
  Moon,
  Monitor,
  Home,
  Menu,
  X,
  Wrench,
  FileText,
  Crown,
  Palette,
  Briefcase,
  Clock
} from 'lucide-react';
import { AccentTheme, ACCENT_THEMES, ThemeMode } from '../utils/theme';
import { CustomerAccountRecord } from '../firebase';
import { PWAInstallButton } from './PWAInstallButton';
import { LanguageSwitcher, useLanguage } from '../i18n/LanguageContext';
import { MauliLogo } from './MauliLogo';

interface HeaderProps {
  isHomeView: boolean;
  onGoHome: () => void;
  onOpenToolsHub: () => void;
  onOpenForms: () => void;
  onOpenSevaDesk?: () => void;
  onPrintAll: () => void;
  onLoadDemo: () => void;
  onReset: () => void;
  onOpenProfiles: () => void;
  onOpenAdmin: () => void;
  onOpenAuth: () => void;
  onOpenPayment: () => void;
  onOpenGuides?: () => void;
  onOpenCustomerPortal?: () => void;
  onRenewPlan?: () => void;
  customerAccount?: CustomerAccountRecord | null;
  isProSubscriber?: boolean;
  currentCategory: FormCategory;
  onSelectCategory: (cat: FormCategory) => void;
  currentPage: number;
  onSelectPage: (p: number) => void;
  totalPages: number;
  user: UserProfile;
  adminSettings: AdminSettings;
  themeMode: ThemeMode;
  onCycleTheme: () => void;
  accentTheme: AccentTheme;
  onSelectAccentTheme: (accent: AccentTheme) => void;
}

export const Header: React.FC<HeaderProps> = ({
  isHomeView,
  onGoHome,
  onOpenToolsHub,
  onOpenForms,
  onOpenSevaDesk,
  onPrintAll,
  onLoadDemo,
  onReset,
  onOpenProfiles,
  onOpenAdmin,
  onOpenAuth,
  onOpenPayment,
  onOpenGuides,
  onOpenCustomerPortal,
  onRenewPlan,
  customerAccount = null,
  isProSubscriber = false,
  currentCategory,
  onSelectCategory,
  currentPage,
  onSelectPage,
  totalPages,
  user,
  adminSettings,
  themeMode,
  onCycleTheme,
  accentTheme,
  onSelectAccentTheme
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const { t, lang } = useLanguage();
  const L = (mr: string, hi: string, en: string) => (lang === 'en' ? en : lang === 'hi' ? hi : mr);

  const activeLogoUrl =
    adminSettings.branding.customAsskLogoUrl ||
    adminSettings.branding.centerLogoUrl ||
    '';
  const rawTitle = (adminSettings.branding.portalTitle || '').trim();
  const displayBrandTitle =
    !rawTitle ||
    rawTitle === 'आपले सरकार सेवा केंद्र' ||
    rawTitle === 'mauliservices.in - आपले सरकार सेवा केंद्र'
      ? 'MAULISERVICES.IN'
      : rawTitle;
  const themeLabel =
    themeMode === 'auto'
      ? t.header.themeAuto
      : themeMode === 'dark'
      ? t.header.themeNight
      : t.header.themeDay;
  const themeTitle =
    themeMode === 'auto'
      ? t.header.themeAutoTitle
      : themeMode === 'dark'
      ? t.header.themeNightTitle
      : t.header.themeDayTitle;

  const isToolsView = !isHomeView && currentCategory === 'DIGITAL_TOOLS';
  const isFormView = !isHomeView && currentCategory !== 'DIGITAL_TOOLS';
  const activeAccentObj = ACCENT_THEMES.find((a) => a.id === accentTheme) || ACCENT_THEMES[0];

  const handleMobileAction = (fn: () => void) => {
    setMobileMenuOpen(false);
    setThemeMenuOpen(false);
    fn();
  };

  // Compute remaining subscription days for logged-in customer badge in top-right header
  const subDaysLeft: number | null = (() => {
    if (!customerAccount || customerAccount.plan === 'free' || customerAccount.plan === 'lifetime') {
      return null;
    }
    if (!customerAccount.expiresAt) return null;
    const exp = new Date(customerAccount.expiresAt);
    if (Number.isNaN(exp.getTime())) return null;
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const expStart = new Date(exp.getFullYear(), exp.getMonth(), exp.getDate()).getTime();
    return Math.round((expStart - todayStart) / (1000 * 60 * 60 * 24));
  })();

  const hasCustomerExpiredPlan =
    Boolean(customerAccount) &&
    customerAccount?.plan !== 'free' &&
    customerAccount?.plan !== 'lifetime' &&
    subDaysLeft !== null &&
    subDaysLeft < 0;

  const isLifetimeSub = Boolean(isProSubscriber && customerAccount?.plan === 'lifetime');
  const isExpiringSoonSub = Boolean(isProSubscriber && subDaysLeft !== null && subDaysLeft >= 0 && subDaysLeft <= 7);

  const subExpiryTooltip = (() => {
    if (!customerAccount) return isProSubscriber ? 'माझे प्रो सबस्क्रिप्शन खाते' : 'लॉगिन करा किंवा सबस्क्रिप्शन प्लॅन घ्या';
    if (isLifetimeSub) return 'लाइफटाईम प्रो प्लॅन सक्रिय — खाते पाहण्यासाठी क्लिक करा';
    if (hasCustomerExpiredPlan) return `सबस्क्रिप्शन ${Math.abs(subDaysLeft!)} दिवसांपूर्वी संपले — रिन्यू करा`;
    if (subDaysLeft !== null) {
      const expStr = new Date(customerAccount.expiresAt).toLocaleDateString('mr-IN');
      return `${subDaysLeft <= 0 ? 'आज संपणार' : `${subDaysLeft} दिवस बाकी`} (वैधता: ${expStr}) — खाते/रिन्यू उघडा`;
    }
    return 'माझे प्रो सबस्क्रिप्शन खाते';
  })();

  const handleRenewClick = () => {
    if (onRenewPlan) {
      onRenewPlan();
    } else if (onOpenCustomerPortal) {
      onOpenCustomerPortal();
    }
  };

  return (
    <header className="mauli-header studio-header no-print brand-hero text-white border-b border-white/10 sticky top-0 z-40 shadow-[0_18px_45px_-24px_rgba(8,20,38,0.95)] backdrop-blur-xl">
      <div className="max-w-[1750px] mx-auto px-3 sm:px-4 lg:px-6 h-14 sm:h-15 flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Brand Logo + Name (always goes Home) */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
          <button
            type="button"
            onClick={() => handleMobileAction(onGoHome)}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-lg"
            title={t.header.homeTitle}
          >
            {activeLogoUrl ? (
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white border border-slate-700 flex items-center justify-center shrink-0 overflow-hidden">
                <img src={activeLogoUrl} alt={displayBrandTitle} className="w-full h-full object-contain" />
              </div>
            ) : (
              <MauliLogo className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 drop-shadow-[0_6px_16px_rgba(249,115,22,0.45)]" />
            )}
            <div className="flex flex-col leading-none">
              <span className="font-extrabold text-xs sm:text-sm tracking-tight text-white whitespace-nowrap">
                {displayBrandTitle === 'MAULISERVICES.IN' ? (
                  <>MAULI<span className="text-orange-400">SERVICES</span><span className="text-amber-300">.IN</span></>
                ) : (
                  displayBrandTitle
                )}
              </span>
              {adminSettings.branding.portalTagline && (
                <span className="hidden xl:block text-[10px] text-slate-400 font-medium whitespace-nowrap mt-0.5">
                  {adminSettings.branding.portalTagline}
                </span>
              )}
            </div>
          </button>

          {/* Clean Primary Nav on Home & Tools views (Desktop) */}
          {!isFormView && (
            <nav className="hidden md:flex items-center gap-5 ml-4 text-xs sm:text-[13px] font-semibold">
              <button
                type="button"
                onClick={onGoHome}
                className={`py-1 cursor-pointer transition-colors hover:text-amber-300 ${
                  isHomeView ? 'text-amber-300 border-b-2 border-amber-400' : 'text-slate-300'
                }`}
              >
                {t.header.home}
              </button>
              <optgroup label={L('योजना ऑफलाइन फॉर्म','योजना ऑफलाइन फॉर्म','Scheme Offline Forms')}>
                <option value="SCHEME_FORMS">{L('१०. महाराष्ट्र ऑफलाइन योजना फॉर्म (विभागनिहाय)','१०. महाराष्ट्र ऑफलाइन योजना फॉर्म (विभाग अनुसार)','10. Maharashtra Offline Scheme Forms (by Department)')} </option>
              </optgroup>
              {(adminSettings.tabs.digitalToolsEnabled ?? true) && (
                <button
                  type="button"
                  onClick={onOpenToolsHub}
                  className={`py-1 cursor-pointer transition-colors hover:text-amber-300 ${
                    isToolsView ? 'text-amber-300 border-b-2 border-amber-400' : 'text-slate-300'
                  }`}
                >
                  {t.header.tools}
                </button>
              )}
              <button
                type="button"
                onClick={onOpenForms}
                className="py-1 cursor-pointer text-slate-300 transition-colors hover:text-amber-300"
              >
                {t.header.forms}
              </button>
              {onOpenSevaDesk && (
                <button
                  type="button"
                  onClick={onOpenSevaDesk}
                  className="py-1 cursor-pointer text-amber-300/95 hover:text-amber-200 transition-colors inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>{L('सेवा डेस्क','सेवा डेस्क','Seva Desk')}</span>
                </button>
              )}
              {onOpenGuides && (
                <button
                  type="button"
                  onClick={onOpenGuides}
                  className="py-1 cursor-pointer text-slate-300 transition-colors hover:text-amber-300"
                >
                  {t.header.guides}
                </button>
              )}
            </nav>
          )}

          {/* Form Switcher when inside Form Editor */}
          {isFormView && (
            <>
              <button
                type="button"
                onClick={onGoHome}
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-800 border border-slate-700 cursor-pointer whitespace-nowrap"
                title={t.header.backHomeTitle}
              >
                <Home className="w-3.5 h-3.5" />
                <span>{t.header.home}</span>
              </button>

              {(adminSettings.headerButtons?.showFormSelector ?? true) && (
                <div className="relative hidden md:block">
                  <select
                    value={currentCategory}
                    onChange={(e) => onSelectCategory(e.target.value as FormCategory)}
                    className="appearance-none bg-slate-800 dark:bg-slate-900 hover:bg-slate-700 text-white font-bold text-xs pl-2.5 pr-7 py-1.5 rounded-lg border border-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400 max-w-[260px] truncate"
                  >
                    <optgroup label={L('महसूल व जात प्रमाणपत्र','राजस्व व जाति प्रमाणपत्र','Revenue & Caste Certificate')}>
                      {(adminSettings.tabs.stFormEnabled ?? true) && (
                        <option value="ST_CASTE">{adminSettings.tabs.stFormLabel || L('१. अनुसूचित जमाती (ST) जात प्रमाणपत्र','१. अनुसूचित जनजाति (ST) जाति प्रमाणपत्र','1. Scheduled Tribe (ST) Caste Certificate')}</option>
                      )}
                      {(adminSettings.tabs.obcFormEnabled ?? true) && (
                        <option value="OBC_SC_CASTE">{adminSettings.tabs.obcFormLabel || L('२. OBC / SC / VJNT / SBC जात प्रमाणपत्र','२. OBC / SC / VJNT / SBC जाति प्रमाणपत्र','2. OBC / SC / VJNT / SBC Caste Certificate')}</option>
                      )}
                      {(adminSettings.tabs.incomeFormEnabled ?? true) && (
                        <option value="INCOME_DECLARATION">{adminSettings.tabs.incomeFormLabel || L('३. उत्पन्नाचा दाखला - प्रपत्र-अ','३. आय प्रमाणपत्र - प्रपत्र-अ','3. Income Certificate - Form-A')}</option>
                      )}
                      {(adminSettings.tabs.selfDeclFormEnabled ?? true) && (
                        <option value="SELF_DECLARATIONS_16">{adminSettings.tabs.selfDeclFormLabel || L('४. शासकीय स्वयं घोषणापत्र (१८ दाखले)','४. सरकारी स्वयं घोषणापत्र (१८ प्रमाणपत्र)','4. Government Self-Declarations (18)')}</option>
                      )}
                    </optgroup>
                    <optgroup label={L('कृषी विभाग','कृषि विभाग','Agriculture Dept')}>
                      {(adminSettings.tabs.krushiFormEnabled ?? true) && (
                        <option value="KRUSHI_FORMS">{adminSettings.tabs.krushiFormLabel || L('५. कृषी विभाग हमीपत्र व संमतीपत्रे (७)','५. कृषि विभाग हमीपत्र व सहमति पत्र (७)','5. Agriculture Undertakings & Consents (7)')}</option>
                      )}
                    </optgroup>
                    <optgroup label={L('घरकुल व ग्रामपंचायत','आवास व ग्राम पंचायत','Housing & Gram Panchayat')}>
                      {(adminSettings.tabs.gharkulFormEnabled ?? true) && (
                        <option value="GHARKUL_FORMS">{adminSettings.tabs.gharkulFormLabel || L('६. घरकुल संच (रमाई ५ / शबरी १२)','६. आवास सेट (रमाई ५ / शबरी १२)','6. Housing Set (Ramai 5 / Shabari 12)')}</option>
                      )}
                    </optgroup>
                    <optgroup label={L('पॅन कार्ड','पैन कार्ड','PAN Card')}>
                      {(adminSettings.tabs.panFormEnabled ?? true) && (
                        <option value="PAN_CARD_49A">{adminSettings.tabs.panFormLabel || L('७. पॅन कार्ड (PAN) फोटो व सही पेस्ट','७. पैन कार्ड (PAN) फोटो व हस्ताक्षर पेस्ट','7. PAN Card Photo & Signature Paste')}</option>
                      )}
                    </optgroup>
                    <optgroup label={L('शोकसंदेश पत्रिका','शोक संदेश पत्रिका','Condolence Card')}>
                      {(adminSettings.tabs.shoksandeshEnabled ?? true) && (
                        <option value="SHOKSANDESH">{adminSettings.tabs.shoksandeshLabel || L('८. शोकसंदेश पत्रिका मेकर (B&W A4)','८. शोक संदेश पत्रिका मेकर (B&W A4)','8. Condolence Card Maker (B&W A4)')}</option>
                      )}
                    </optgroup>
                    <optgroup label={L('रेझ्युमे / बायोडाटा','रिज्यूमे / बायोडाटा','Resume / Biodata')}>
                      {(adminSettings.tabs.resumeEnabled ?? true) && (
                        <option value="RESUME">{adminSettings.tabs.resumeLabel || L('९. रेझ्युमे / बायोडाटा मेकर (A4 + फोटो)','९. रिज्यूमे / बायोडाटा मेकर (A4 + फोटो)','9. Resume / Biodata Maker (A4 + Photo)')}</option>
                      )}
                    </optgroup>
                    <optgroup label={L('योजना ऑफलाइन फॉर्म','योजना ऑफलाइन फॉर्म','Scheme Offline Forms')}>
                      <option value="SCHEME_FORMS">{L('१०. महाराष्ट्र ऑफलाइन योजना फॉर्म (विभागनिहाय)','१०. महाराष्ट्र ऑफलाइन योजना फॉर्म (विभाग अनुसार)','10. Maharashtra Offline Scheme Forms (by Department)')} </option>
                    </optgroup>
                    {(adminSettings.tabs.digitalToolsEnabled ?? true) && (
                      <optgroup label={L('डिजिटल टूल्स','डिजिटल टूल्स','Digital Tools')}>
                        <option value="DIGITAL_TOOLS">{adminSettings.tabs.digitalToolsLabel || L('डिजिटल सेवा केंद्र टूल्स','डिजिटल सेवा केंद्र टूल्स','Digital Seva Kendra Tools')}</option>
                      </optgroup>
                    )}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2 pointer-events-none" />
                </div>
              )}

              <optgroup label={L('योजना ऑफलाइन फॉर्म','योजना ऑफलाइन फॉर्म','Scheme Offline Forms')}>
                <option value="SCHEME_FORMS">{L('१०. महाराष्ट्र ऑफलाइन योजना फॉर्म (विभागनिहाय)','१०. महाराष्ट्र ऑफलाइन योजना फॉर्म (विभाग अनुसार)','10. Maharashtra Offline Scheme Forms (by Department)')} </option>
              </optgroup>
              {(adminSettings.tabs.digitalToolsEnabled ?? true) && (
                <button
                  type="button"
                  onClick={onOpenToolsHub}
                  className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 cursor-pointer whitespace-nowrap"
                >
                  <Wrench className="w-3.5 h-3.5 text-amber-300" />
                  <span>{t.header.toolsHubBtn}</span>
                </button>
              )}
            </>
          )}
        </div>

        {/* Center Page Navigation (only for multi-page desktop form preview) */}
        {isFormView && totalPages > 1 && (adminSettings.headerButtons?.showPageNavigation ?? true) && (
          <nav className="hidden 2xl:flex items-center gap-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => onSelectPage(0)}
              className={`px-2 py-1 rounded-md text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                currentPage === 0
                  ? 'bg-orange-500 text-white shadow-[0_6px_16px_-6px_rgba(249,115,22,0.9)]'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              {t.header.allPages} ({totalPages})
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
              <button
                type="button"
                key={num}
                onClick={() => onSelectPage(num)}
                className={`px-1.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  currentPage === num
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                {num}
              </button>
            ))}
          </nav>
        )}

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <LanguageSwitcher variant="header" />
          <PWAInstallButton variant="header" />
          {/* Studio Accent Theme Palette Popover (Desktop) */}
          <div className="relative hidden md:block">
            <button
              type="button"
              onClick={() => setThemeMenuOpen((v) => !v)}
              title={L('वेबसाइट कलर थीम बदला','वेबसाइट कलर थीम बदलें','Change website colour theme')}
              aria-label={L('वेबसाइट कलर थीम बदला','वेबसाइट कलर थीम बदलें','Change website colour theme')}
              className="inline-flex items-center gap-1.5 px-2 py-1.5 text-xs font-bold text-slate-200 bg-white/10 hover:bg-white/20 border border-white/15 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <span
                className="w-3 h-3 rounded-full border border-white/60 shrink-0"
                style={{ background: activeAccentObj.swatch }}
              />
              <Palette className="w-3.5 h-3.5 text-amber-300" />
            </button>
            {themeMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setThemeMenuOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-3 z-50 studio-stage-enter">
                  <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-2 px-1">
                    {L('स्टुडिओ कलर थीम निवडा','स्टूडियो कलर थीम चुनें','Choose studio colour theme')} ({ACCENT_THEMES.length})
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ACCENT_THEMES.map((item) => {
                      const selected = accentTheme === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            onSelectAccentTheme(item.id);
                            setThemeMenuOpen(false);
                          }}
                          className={`flex items-center gap-2 px-2.5 py-2 rounded-xl text-left text-[11px] font-bold transition-colors cursor-pointer border ${
                            selected
                              ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-slate-950 dark:text-amber-200'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-md shrink-0 border border-white/50"
                            style={{ background: item.heroPreview }}
                          />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Auto / Day / Night Toggle */}
          <button
            type="button"
            onClick={onCycleTheme}
            title={themeTitle}
            aria-label={themeTitle}
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-bold text-slate-200 bg-white/10 hover:bg-white/20 border border-white/15 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {themeMode === 'auto' && <Monitor className="w-3.5 h-3.5 text-sky-400" />}
            {themeMode === 'light' && <Sun className="w-3.5 h-3.5 text-amber-400" />}
            {themeMode === 'dark' && <Moon className="w-3.5 h-3.5 text-indigo-300" />}
            <span className="hidden xl:inline">{themeLabel}</span>
          </button>

          {/* Form-specific desktop controls */}
          {isFormView && (
            <>
              {adminSettings.payment.isPaymentSystemActive && (adminSettings.headerButtons?.showWalletButton ?? false) && (
                <button
                  type="button"
                  onClick={onOpenPayment}
                  title={L('व्हॅलेट शिल्लक','वॉलेट बैलेंस','Wallet balance')}
                  className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 text-xs font-bold text-emerald-300 bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-700/80 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span className="font-mono">₹{user.walletBalance}</span>
                </button>
              )}

              {(adminSettings.headerButtons?.showProfilesButton ?? true) && (
                <button
                  type="button"
                  onClick={onOpenProfiles}
                  title={t.header.villagesTitle}
                  className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-indigo-300" />
                  <span>{t.header.villages}</span>
                </button>
              )}

              {(adminSettings.headerButtons?.showAuthButton ?? false) && (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  title={user.isLoggedIn ? `लॉगिन: ${user.name}` : 'लॉगिन करा'}
                  className="hidden lg:inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-800 border border-slate-700 cursor-pointer"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{t.header.login}</span>
                </button>
              )}

              {(adminSettings.headerButtons?.showDemoButton ?? true) && (
                <button
                  type="button"
                  onClick={onLoadDemo}
                  title={t.header.demoTitle}
                  className="hidden md:inline-flex p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                </button>
              )}

              {(adminSettings.headerButtons?.showResetButton ?? true) && (
                <button
                  type="button"
                  onClick={onReset}
                  title={t.header.resetTitle}
                  className="hidden md:inline-flex p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              )}
            </>
          )}

          {/* Customer Login / Active Days Left / Renew Plan Control (top-right corner) */}
          {onOpenCustomerPortal && (
            isProSubscriber || hasCustomerExpiredPlan ? (
              <div className="inline-flex items-center rounded-lg overflow-hidden shadow-xs shrink-0">
                <button
                  type="button"
                  onClick={onOpenCustomerPortal}
                  title={subExpiryTooltip}
                  className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                    hasCustomerExpiredPlan
                      ? 'bg-rose-600 hover:bg-rose-500 text-white'
                      : isExpiringSoonSub
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  }`}
                >
                  {hasCustomerExpiredPlan || isExpiringSoonSub ? (
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Crown className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                  )}
                  <span className="hidden sm:inline">
                    {isLifetimeSub
                      ? 'लाइफटाईम'
                      : hasCustomerExpiredPlan
                      ? 'मुदत संपली'
                      : subDaysLeft !== null
                      ? subDaysLeft === 0
                        ? 'आज संपणार!'
                        : `${subDaysLeft} दिवस बाकी`
                      : t.header.proActive}
                  </span>
                  <span className="sm:hidden">
                    {isLifetimeSub
                      ? '∞'
                      : hasCustomerExpiredPlan
                      ? 'संपले'
                      : subDaysLeft !== null
                      ? `${subDaysLeft} दि.`
                      : t.header.proShort}
                  </span>
                </button>
                {!isLifetimeSub && (
                  <button
                    type="button"
                    onClick={handleRenewClick}
                    title="प्लॅन रिन्यू करा किंवा वाढवा"
                    className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 text-[11px] font-black border-l transition-colors whitespace-nowrap cursor-pointer ${
                      hasCustomerExpiredPlan
                        ? 'bg-white text-rose-700 hover:bg-rose-50 border-rose-200'
                        : isExpiringSoonSub
                        ? 'bg-slate-900 text-amber-300 hover:bg-slate-800 border-amber-600/40'
                        : 'bg-emerald-800 hover:bg-emerald-700 text-amber-200 border-emerald-500/40'
                    }`}
                  >
                    <RefreshCw className="w-3 h-3 shrink-0" />
                    <span className="hidden sm:inline">{L('रिन्यू','रिन्यू','Renew')}</span>
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenCustomerPortal}
                title="लॉगिन करा किंवा सबस्क्रिप्शन प्लॅन घ्या"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-extrabold rounded-lg transition-colors whitespace-nowrap cursor-pointer bg-orange-600 hover:bg-orange-500 text-white shadow-[0_8px_20px_-8px_rgba(249,115,22,0.95)]"
              >
                <Crown className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.header.loginPlan}</span>
                <span className="sm:hidden">{t.header.planShort}</span>
              </button>
            )
          )}

          {/* Admin Panel Button */}
          <button
            type="button"
            onClick={onOpenAdmin}
            title={t.header.adminTitle}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              isHomeView || isToolsView
                ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700'
                : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.header.admin}</span>
          </button>

          {/* Print PDF button only in Form Workspace */}
          {isFormView && (
            <button
              type="button"
              onClick={onPrintAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-black text-white bg-orange-600 hover:bg-orange-500 rounded-lg shadow-[0_8px_20px_-8px_rgba(249,115,22,0.95)] transition-colors whitespace-nowrap cursor-pointer"
              title={t.header.printPdfBtn}
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.header.printPdfBtn}</span>
              <span className="sm:hidden">PDF</span>
            </button>
          )}

          {/* Mobile Hamburger Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? t.header.menuClose : t.header.menuOpen}
            className="md:hidden inline-flex items-center justify-center p-2 rounded-lg text-slate-200 hover:text-white bg-slate-800 border border-slate-700 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-slate-900 dark:bg-slate-950 border-t border-slate-800 px-4 py-4 space-y-4">
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => handleMobileAction(onGoHome)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold text-white bg-slate-800 hover:bg-slate-700 text-left cursor-pointer"
            >
              <Home className="w-4 h-4 text-amber-400" />
              <span>{t.header.mobileHome}</span>
            </button>
            <optgroup label={L('योजना ऑफलाइन फॉर्म','योजना ऑफलाइन फॉर्म','Scheme Offline Forms')}>
              <option value="SCHEME_FORMS">{L('१०. महाराष्ट्र ऑफलाइन योजना फॉर्म (विभागनिहाय)','१०. महाराष्ट्र ऑफलाइन योजना फॉर्म (विभाग अनुसार)','10. Maharashtra Offline Scheme Forms (by Department)')} </option>
            </optgroup>
            {(adminSettings.tabs.digitalToolsEnabled ?? true) && (
              <button
                type="button"
                onClick={() => handleMobileAction(onOpenToolsHub)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold text-white bg-slate-800 hover:bg-slate-700 text-left cursor-pointer"
              >
                <Wrench className="w-4 h-4 text-sky-400" />
                <span>{t.header.mobileTools}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleMobileAction(onOpenForms)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold text-white bg-slate-800 hover:bg-slate-700 text-left cursor-pointer"
            >
              <FileText className="w-4 h-4 text-emerald-400" />
              <span>{t.header.mobileForms}</span>
            </button>
            {onOpenSevaDesk && (
              <button
                type="button"
                onClick={() => handleMobileAction(onOpenSevaDesk)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 text-left cursor-pointer"
              >
                <Briefcase className="w-4 h-4" />
                <span>{L('सेवा डेस्क (हिशोब, दरपत्रक, चेकलिस्ट)','सेवा डेस्क (हिसाब, रेट कार्ड, चेकलिस्ट)','Seva Desk (Accounts, Rate Card, Checklist)')}</span>
              </button>
            )}
            {onOpenGuides && (
              <button
                type="button"
                onClick={() => handleMobileAction(onOpenGuides)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold text-white bg-slate-800 hover:bg-slate-700 text-left cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-amber-300" />
                <span>{t.header.mobileGuides}</span>
              </button>
            )}
            {onOpenCustomerPortal && (
              isProSubscriber || hasCustomerExpiredPlan ? (
                <div className={`p-3 rounded-xl space-y-2 text-white ${
                  hasCustomerExpiredPlan
                    ? 'bg-rose-700'
                    : isExpiringSoonSub
                    ? 'bg-amber-600'
                    : 'bg-emerald-700'
                }`}>
                  <button
                    type="button"
                    onClick={() => handleMobileAction(onOpenCustomerPortal)}
                    className="w-full flex items-center justify-between gap-2 text-left text-sm font-extrabold cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Crown className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>
                        {isLifetimeSub
                          ? 'लाइफटाईम प्रो प्लॅन सक्रिय'
                          : hasCustomerExpiredPlan
                          ? 'सबस्क्रिप्शन मुदत संपली'
                          : t.header.mobileProActive}
                      </span>
                    </span>
                    {!isLifetimeSub && subDaysLeft !== null && (
                      <span className="text-xs font-black bg-black/25 px-2 py-0.5 rounded-full whitespace-nowrap">
                        {hasCustomerExpiredPlan
                          ? `${Math.abs(subDaysLeft)} दि. संपले`
                          : subDaysLeft === 0
                          ? 'आज संपणार!'
                          : `${subDaysLeft} दिवस बाकी`}
                      </span>
                    )}
                  </button>
                  {!isLifetimeSub && (
                    <button
                      type="button"
                      onClick={() => handleMobileAction(handleRenewClick)}
                      className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white text-slate-900 font-black text-xs cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{L('प्लॅन रिन्यू करा / वाढवा','प्लान रिन्यू करें / बढ़ाएं','Renew / extend plan')}</span>
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleMobileAction(onOpenCustomerPortal)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-extrabold text-white text-left cursor-pointer bg-indigo-600 hover:bg-indigo-500"
                >
                  <Crown className="w-4 h-4 text-amber-300" />
                  <span>{t.header.mobileCustomerPlan}</span>
                </button>
              )
            )}
            <PWAInstallButton variant="drawer" onAction={() => setMobileMenuOpen(false)} />
          </div>

          {isFormView && (
            <div className="pt-3 border-t border-slate-800 space-y-2.5">
              <label className="block text-[11px] font-semibold text-slate-400">{t.header.mobileChangeForm}</label>
              <select
                value={currentCategory}
                onChange={(e) => handleMobileAction(() => onSelectCategory(e.target.value as FormCategory))}
                className="w-full bg-slate-800 text-white font-bold text-xs px-3 py-2.5 rounded-xl border border-slate-700"
              >
                <optgroup label={L('महसूल व जात प्रमाणपत्र','राजस्व व जाति प्रमाणपत्र','Revenue & Caste Certificate')}>
                  {(adminSettings.tabs.stFormEnabled ?? true) && (
                    <option value="ST_CASTE">{adminSettings.tabs.stFormLabel || L('१. अनुसूचित जमाती (ST) जात प्रमाणपत्र','१. अनुसूचित जनजाति (ST) जाति प्रमाणपत्र','1. Scheduled Tribe (ST) Caste Certificate')}</option>
                  )}
                  {(adminSettings.tabs.obcFormEnabled ?? true) && (
                    <option value="OBC_SC_CASTE">{adminSettings.tabs.obcFormLabel || L('२. OBC / SC / VJNT / SBC जात प्रमाणपत्र','२. OBC / SC / VJNT / SBC जाति प्रमाणपत्र','2. OBC / SC / VJNT / SBC Caste Certificate')}</option>
                  )}
                  {(adminSettings.tabs.incomeFormEnabled ?? true) && (
                    <option value="INCOME_DECLARATION">{adminSettings.tabs.incomeFormLabel || L('३. उत्पन्नाचा दाखला - प्रपत्र-अ','३. आय प्रमाणपत्र - प्रपत्र-अ','3. Income Certificate - Form-A')}</option>
                  )}
                  {(adminSettings.tabs.selfDeclFormEnabled ?? true) && (
                    <option value="SELF_DECLARATIONS_16">{adminSettings.tabs.selfDeclFormLabel || L('४. शासकीय स्वयं घोषणापत्र (१८ दाखले)','४. सरकारी स्वयं घोषणापत्र (१८ प्रमाणपत्र)','4. Government Self-Declarations (18)')}</option>
                  )}
                </optgroup>
                <optgroup label={L('कृषी विभाग','कृषि विभाग','Agriculture Dept')}>
                  {(adminSettings.tabs.krushiFormEnabled ?? true) && (
                    <option value="KRUSHI_FORMS">{adminSettings.tabs.krushiFormLabel || L('५. कृषी विभाग हमीपत्र व संमतीपत्रे (७)','५. कृषि विभाग हमीपत्र व सहमति पत्र (७)','5. Agriculture Undertakings & Consents (7)')}</option>
                  )}
                </optgroup>
                <optgroup label={L('घरकुल व ग्रामपंचायत','आवास व ग्राम पंचायत','Housing & Gram Panchayat')}>
                  {(adminSettings.tabs.gharkulFormEnabled ?? true) && (
                    <option value="GHARKUL_FORMS">{adminSettings.tabs.gharkulFormLabel || L('६. घरकुल संच (रमाई ५ / शबरी १२)','६. आवास सेट (रमाई ५ / शबरी १२)','6. Housing Set (Ramai 5 / Shabari 12)')}</option>
                  )}
                </optgroup>
                <optgroup label={L('पॅन कार्ड','पैन कार्ड','PAN Card')}>
                  {(adminSettings.tabs.panFormEnabled ?? true) && (
                    <option value="PAN_CARD_49A">{adminSettings.tabs.panFormLabel || L('७. पॅन कार्ड (PAN) फोटो व सही पेस्ट','७. पैन कार्ड (PAN) फोटो व हस्ताक्षर पेस्ट','7. PAN Card Photo & Signature Paste')}</option>
                  )}
                </optgroup>
                <optgroup label={L('शोकसंदेश पत्रिका','शोक संदेश पत्रिका','Condolence Card')}>
                  {(adminSettings.tabs.shoksandeshEnabled ?? true) && (
                    <option value="SHOKSANDESH">{adminSettings.tabs.shoksandeshLabel || L('८. शोकसंदेश पत्रिका मेकर (B&W A4)','८. शोक संदेश पत्रिका मेकर (B&W A4)','8. Condolence Card Maker (B&W A4)')}</option>
                  )}
                </optgroup>
                <optgroup label={L('रेझ्युमे / बायोडाटा','रिज्यूमे / बायोडाटा','Resume / Biodata')}>
                  {(adminSettings.tabs.resumeEnabled ?? true) && (
                    <option value="RESUME">{adminSettings.tabs.resumeLabel || L('९. रेझ्युमे / बायोडाटा मेकर (A4 + फोटो)','९. रिज्यूमे / बायोडाटा मेकर (A4 + फोटो)','9. Resume / Biodata Maker (A4 + Photo)')}</option>
                  )}
                </optgroup>
              </select>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleMobileAction(onOpenProfiles)}
                  className="px-3 py-2 rounded-lg text-xs font-semibold bg-slate-800 text-slate-200 cursor-pointer"
                >
                  {t.header.villages}
                </button>
                <button
                  type="button"
                  onClick={() => handleMobileAction(onLoadDemo)}
                  className="px-3 py-2 rounded-lg text-xs font-semibold bg-slate-800 text-amber-300 cursor-pointer"
                >
                  {t.header.mobileSample}
                </button>
                <button
                  type="button"
                  onClick={() => handleMobileAction(onReset)}
                  className="px-3 py-2 rounded-lg text-xs font-semibold bg-slate-800 text-slate-200 cursor-pointer"
                >
                  {t.header.mobileReset}
                </button>
              </div>
            </div>
          )}

          <LanguageSwitcher variant="drawer" />

          {/* Accent Theme Swatches inside Mobile Menu */}
          <div className="pt-3 border-t border-slate-800">
            <p className="text-[11px] font-semibold text-slate-400 mb-2">{t.header.mobileThemeColor}</p>
            <div className="flex flex-wrap gap-2">
              {ACCENT_THEMES.map((t) => {
                const isSelected = accentTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectAccentTheme(t.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      isSelected ? 'bg-white text-slate-950' : 'bg-slate-800 text-slate-200'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: t.swatch }}
                    />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
