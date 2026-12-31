import React, { useMemo } from 'react';
import { AlarmClock, CalendarDays, ClipboardList, Clock, FileText, Flame, LayoutGrid, MessageCircle, Star, Wrench } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { DigitalToolType, TOOL_CATALOG, TOOL_I18N } from './DigitalTools/DigitalToolsHub';
import { ToolLogoIcon } from './DigitalTools/ToolLogoIcons';
import { loadReminderSummary, loadWorkSummary } from './DigitalTools/workTrackerData';

const FAVORITES_STORAGE_KEY = 'mauli_favorite_tools_v1';
const RECENT_STORAGE_KEY = 'mauli_recent_tools_v1';
const USAGE_STORAGE_KEY = 'mauli_tool_usage_counts_v1';

function loadIds(key: string, max: number): DigitalToolType[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = new Set(TOOL_CATALOG.map((t) => t.id));
    return parsed.filter((id): id is DigitalToolType => valid.has(id)).slice(0, max);
  } catch {
    return [];
  }
}

function loadUsage(): Record<string, number> {
  try {
    const raw = localStorage.getItem(USAGE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

interface OperatorDashboardProps {
  onOpenTool: (toolId: DigitalToolType) => void;
  onOpenToolsHub: (section?: 'all' | 'crop' | 'image' | 'pdf' | 'design' | 'smart') => void;
  onOpenSevaDesk?: () => void;
}

/** Home “ऑपरेटर डॅशबोर्ड” — everything here comes from this device's own
 *  localStorage (favorites / recent / usage). No fake data. */
export const OperatorDashboard: React.FC<OperatorDashboardProps> = ({
  onOpenTool,
  onOpenToolsHub,
  onOpenSevaDesk
}) => {
  const { lang } = useLanguage();
  const L = (mr: string, hi: string, en: string) => (lang === 'en' ? en : lang === 'hi' ? hi : mr);

  const favoriteIds = useMemo(() => loadIds(FAVORITES_STORAGE_KEY, 12), []);
  const recentIds = useMemo(() => loadIds(RECENT_STORAGE_KEY, 6), []);
  const usage = useMemo(loadUsage, []);
  const workSummary = useMemo(loadWorkSummary, []);
  const reminderSummary = useMemo(loadReminderSummary, []);

  const mostUsedIds = useMemo(
    () =>
      Object.entries(usage)
        .filter(([id, count]) => count >= 2 && TOOL_CATALOG.some((t) => t.id === id))
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([id]) => id as DigitalToolType),
    [usage]
  );

  const toolName = (id: DigitalToolType) => {
    const tool = TOOL_CATALOG.find((t) => t.id === id);
    if (!tool) return id;
    const loc = lang !== 'mr' ? TOOL_I18N[id]?.[lang] : undefined;
    return loc?.[0] || tool.name;
  };

  const todayLabel = useMemo(() => {
    const locale = lang === 'en' ? 'en-IN' : lang === 'hi' ? 'hi-IN' : 'mr-IN';
    try {
      return new Intl.DateTimeFormat(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(new Date());
    } catch {
      return new Date().toLocaleDateString();
    }
  }, [lang]);

  const scrollToForms = () => {
    const el = document.getElementById('home-forms-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const chipRow = (ids: DigitalToolType[], emptyText: string) =>
    ids.length > 0 ? (
      <div className="flex flex-wrap gap-2 mt-3">
        {ids.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => onOpenTool(id)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-1.5 text-left hover:border-orange-400 hover:bg-orange-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <span className="w-8 h-8 shrink-0 grid place-items-center">
              <ToolLogoIcon toolId={id} className="w-8 h-8" />
            </span>
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 leading-tight max-w-[150px]">
              {toolName(id)}
              {usage[id] ? (
                <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  {usage[id]}× {L('वापरले', 'उपयोग', 'used')}
                </span>
              ) : null}
            </span>
          </button>
        ))}
      </div>
    ) : (
      <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{emptyText}</p>
    );

  const cardCls =
    'rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-[0_14px_36px_-24px_rgba(8,20,38,0.45)]';
  const headCls = 'flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white';

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-2 mb-5">
        <div>
          <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
            {L('तुमच्या कामासाठी खास', 'आपके काम के लिए खास', 'Made for your daily work')}
          </p>
          <h2 className="font-editorial text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight mt-0.5">
            {L('ऑपरेटर डॅशबोर्ड', 'ऑपरेटर डैशबोर्ड', 'Operator Dashboard')}
          </h2>
        </div>
        <p className="inline-flex items-center gap-2 rounded-full bg-slate-900 dark:bg-slate-800 text-white px-4 py-2 text-xs sm:text-sm font-extrabold">
          <CalendarDays className="w-4 h-4 text-amber-400" />
          {todayLabel}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Favorites */}
        <div className={cardCls}>
          <h3 className={headCls}>
            <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
            {L('माझे फेवरेट टूल्स', 'मेरे फेवरेट टूल्स', 'My favourite tools')}
            <span className="ml-auto rounded-full bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 px-2.5 py-0.5 text-xs font-black">
              {favoriteIds.length}
            </span>
          </h3>
          {chipRow(
            favoriteIds,
            L(
              'अजून फेवरेट नाही. टूल्समध्ये ⭐ दाबा, तुमची आवडती टूल्स इथे दिसतील.',
              'अभी फेवरेट नहीं है. टूल्स में ⭐ दबाएं, आपके पसंदीदा टूल्स यहां दिखेंगे.',
              'No favourites yet. Tap ⭐ on any tool and it will appear here.'
            )
          )}
        </div>

        {/* Recent */}
        <div className={cardCls}>
          <h3 className={headCls}>
            <Clock className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            {L('अलीकडे वापरलेली टूल्स', 'हाल में उपयोग किए टूल्स', 'Recently used tools')}
          </h3>
          {chipRow(
            recentIds,
            L(
              'अजून काही वापरले नाही. पहिले टूल उघडा, ते इथे दिसेल.',
              'अभी कुछ उपयोग नहीं किया. पहला टूल खोलें, वह यहां दिखेगा.',
              'Nothing used yet. Open your first tool and it will show here.'
            )
          )}
        </div>

        {/* Most used */}
        <div className={cardCls}>
          <h3 className={headCls}>
            <Flame className="w-5 h-5 text-orange-500" />
            {L('जास्त वापरलेली टूल्स', 'सबसे अधिक उपयोग वाले टूल्स', 'Most used tools')}
          </h3>
          {chipRow(
            mostUsedIds,
            L(
              'टूल्स वापरायला सुरुवात करा — जास्त वापरलेली टूल्स आपोआप इथे highlight होतील.',
              'टूल्स उपयोग करना शुरू करें — अधिक उपयोग वाले टूल्स अपने-आप यहां highlight होंगे.',
              'Start using tools — your most used ones will be highlighted here automatically.'
            )
          )}
        </div>

        {/* Quick actions */}
        <div className={`${cardCls} bg-gradient-to-br from-slate-900 to-slate-800 dark:from-slate-900 dark:to-slate-950 border-slate-800 text-white`}>
          <h3 className="flex items-center gap-2 text-sm font-black text-white">
            <LayoutGrid className="w-5 h-5 text-amber-400" />
            {L('झटपट कृती', 'झटपट एक्शन', 'Quick actions')}
          </h3>
          <div className="grid grid-cols-2 gap-2 mt-3">
            <button type="button" onClick={scrollToForms} className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 px-2 text-xs font-extrabold cursor-pointer">
              <FileText className="w-4 h-4 text-amber-300" /> {L('फॉर्म्स', 'फॉर्म्स', 'Forms')}
            </button>
            <button type="button" onClick={() => onOpenToolsHub('all')} className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 px-2 text-xs font-extrabold cursor-pointer">
              <Wrench className="w-4 h-4 text-amber-300" /> {L('सर्व टूल्स', 'सभी टूल्स', 'All tools')}
            </button>
            <button
              type="button"
              onClick={() => (onOpenSevaDesk ? onOpenSevaDesk() : onOpenToolsHub('smart'))}
              className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 px-2 text-xs font-extrabold cursor-pointer"
            >
              <LayoutGrid className="w-4 h-4 text-amber-300" /> {L('सेवा डेस्क', 'सेवा डेस्क', 'Seva Desk')}
            </button>
            <button type="button" onClick={() => onOpenTool('whatsapp-rate-docs')} className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-500 hover:from-emerald-500 hover:to-green-400 px-2 text-xs font-extrabold cursor-pointer">
              <MessageCircle className="w-4 h-4" /> {L('WhatsApp दर यादी', 'WhatsApp दर सूची', 'WhatsApp rate list')}
            </button>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-300">
            {L(
              'नवीन: ग्राहकाला दर व कागदपत्रांची यादी WhatsApp वर एका क्लिकमध्ये पाठवा.',
              'नया: ग्राहक को दर व दस्तावेज़ों की सूची WhatsApp पर एक क्लिक में भेजें.',
              'New: send rate + document list to customers on WhatsApp in one click.'
            )}
          </p>
        </div>
      </div>

      {/* Pending works + due reminders (this device only) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <button type="button" onClick={() => onOpenTool('customer-work-tracker')}
          className={`${cardCls} text-left hover:border-orange-400 cursor-pointer`}>
          <h3 className={headCls}>
            <ClipboardList className="w-5 h-5 text-orange-500" />
            {L('ग्राहक काम ट्रॅकर', 'ग्राहक काम ट्रैकर', 'Customer Work Tracker')}
            <span className="ml-auto rounded-full bg-orange-100 dark:bg-orange-500/15 text-orange-800 dark:text-orange-300 px-2.5 py-0.5 text-xs font-black">
              {workSummary.pendingWorks} {L('बाकी कामे', 'बाकी काम', 'pending')}
            </span>
          </h3>
          <p className="mt-2 text-sm font-bold text-slate-700 dark:text-slate-200">
            {L('बाकी रक्कम', 'बाकी रकम', 'Pending amount')}: ₹{workSummary.pendingAmount.toLocaleString('en-IN')}
            {' · '}{L('तयार', 'तैयार', 'Ready')}: {workSummary.readyWorks}
            {' · '}{L('आजची कामे', 'आज के काम', "Today's works")}: {workSummary.todayWorks}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {workSummary.pendingWorks > 0
              ? L('उघडून कामांची स्थिती बदला व WhatsApp मेसेज पाठवा.', 'खोलकर कामों की स्थिति बदलें व WhatsApp संदेश भेजें.', 'Open to update status and send WhatsApp messages.')
              : L('अजून कामे नाहीत — ट्रॅकरमध्ये पहिले ग्राहक काम जोडा.', 'अभी काम नहीं है — ट्रैकर में पहला ग्राहक काम जोड़ें.', 'No works yet — add your first customer work in the tracker.')}
          </p>
        </button>
        <button type="button" onClick={() => onOpenTool('deadline-reminders')}
          className={`${cardCls} text-left hover:border-red-400 cursor-pointer`}>
          <h3 className={headCls}>
            <AlarmClock className="w-5 h-5 text-red-500" />
            {L('Deadline / आठवणी', 'Deadline / रिमाइंडर', 'Deadlines / Reminders')}
            <span className="ml-auto rounded-full bg-red-100 dark:bg-red-500/15 text-red-800 dark:text-red-300 px-2.5 py-0.5 text-xs font-black">
              {reminderSummary.dueSoon + reminderSummary.overdue} {L('जवळ / उशीर', 'पास / देरी', 'due / overdue')}
            </span>
          </h3>
          <p className="mt-2 text-sm font-bold text-slate-700 dark:text-slate-200">
            {L('३ दिवसांत', '३ दिनों में', 'Due in 3 days')}: {reminderSummary.dueSoon}
            {' · '}{L('उशीर झालेले', 'देरी वाले', 'Overdue')}: {reminderSummary.overdue}
            {' · '}{L('एकूण चालू', 'कुल चालू', 'Open total')}: {reminderSummary.totalOpen}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {L('योजना व फॉर्मच्या शेवटच्या तारखा इथे जोडा, तारीख जवळ आली की इथे दिसेल.', 'योजना व फॉर्म की अंतिम तिथियां यहां जोड़ें, तिथि पास आने पर यहां दिखेगा.', 'Add scheme/form last dates; due ones will show here.')}
          </p>
        </button>
      </div>
    </section>
  );
};
