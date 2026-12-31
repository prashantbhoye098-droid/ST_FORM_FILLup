import React from 'react';
import { Crown, Lock, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

/** New operator settings/features — subscription plan holders only.
 *  Each operator's saved customers/data stay in their own login only. */
export const PREMIUM_OPERATOR_TOOLS = new Set([
  'customer-work-tracker',
  'deadline-reminders',
  'portal-photo-presets',
  'quick-qr-generator',
  'whatsapp-rate-docs'
]);

interface SubscriptionGateProps {
  title: string;
  isLoggedIn: boolean;
  onOpenSubscription?: () => void;
  compact?: boolean;
}

export const SubscriptionGate: React.FC<SubscriptionGateProps> = ({
  title,
  isLoggedIn,
  onOpenSubscription,
  compact = false
}) => {
  const { lang } = useLanguage();
  const L = (mr: string, hi: string, en: string) => (lang === 'en' ? en : lang === 'hi' ? hi : mr);
  const plans = [
    { price: '₹199', period: L('३० दिवस', '३० दिन', '30 days') },
    { price: '₹499', period: L('९० दिवस', '९० दिन', '90 days') },
    { price: '₹1199', period: L('३६५ दिवस', '३६५ दिन', '365 days') }
  ];
  return (
    <div className={`rounded-[22px] border border-amber-200 dark:border-amber-500/30 bg-gradient-to-b from-amber-50 to-white dark:from-slate-900 dark:to-slate-950 text-center shadow-sm ${compact ? 'p-5' : 'p-8 sm:p-12'}`}>
      <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-900 text-amber-400 grid place-items-center relative">
        <Crown className="w-8 h-8" />
        <span className="absolute -bottom-2 -right-2 w-7 h-7 rounded-full bg-amber-400 text-slate-950 grid place-items-center border-2 border-white dark:border-slate-900">
          <Lock className="w-3.5 h-3.5" />
        </span>
      </div>
      <h2 className="mt-4 text-xl font-black text-slate-900 dark:text-white">{title}</h2>
      <p className="mt-2 text-sm font-semibold text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
        {L(
          'हे फीचर फक्त Subscription Plan घेतलेल्या ऑपरेटरसाठी आहे.',
          'यह फीचर केवल Subscription Plan लेने वाले ऑपरेटर के लिए है.',
          'This feature is only for operators with a Subscription Plan.'
        )}
      </p>
      <p className="mt-2 inline-flex items-start gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 max-w-md mx-auto leading-relaxed">
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          {L(
            'तुमचे कस्टमर व तुमची माहिती फक्त तुमच्या स्वतःच्या लॉगिनमध्येच दिसेल — इतर कोणालाही नाही.',
            'आपके कस्टमर व आपकी जानकारी केवल आपके अपने लॉगिन में दिखेगी — किसी और को नहीं.',
            'Your customers and data are visible only in your own login — never to anyone else.'
          )}
        </span>
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {plans.map((p) => (
          <span key={p.price} className="rounded-2xl border border-orange-200 dark:border-orange-400/30 bg-orange-50 dark:bg-orange-500/10 px-4 py-2 text-sm font-black text-orange-700 dark:text-amber-300">
            {p.price} <span className="text-xs font-bold text-slate-500 dark:text-slate-400">/ {p.period}</span>
          </span>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onOpenSubscription?.()}
        className="mt-6 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 px-7 text-sm font-black text-white shadow-lg shadow-orange-500/25 cursor-pointer"
      >
        <Crown className="w-4 h-4" />
        {isLoggedIn
          ? L('Subscription Plan घ्या', 'Subscription Plan लें', 'Get Subscription Plan')
          : L('लॉगिन करून Plan घ्या', 'लॉगिन करके Plan लें', 'Login & Get Plan')}
      </button>
    </div>
  );
};
