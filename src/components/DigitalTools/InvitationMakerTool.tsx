import React, { useState, useRef } from 'react';
import html2canvas from 'html2canvas-pro';
import {
  Download,
  Printer,
  Copy,
  Check,
  Send,
  Upload,
  Sparkles,
  Trash2
} from 'lucide-react';

type EventType = 'wedding' | 'engagement' | 'birthday' | 'naming' | 'vastu' | 'satyanarayan';

interface ColorTheme {
  id: string;
  label: string;
  bgFrom: string;
  bgVia: string;
  bgTo: string;
  border: string;
  accent: string;
  textPrimary: string;
  textSecondary: string;
  badgeBg: string;
  badgeText: string;
  isDark?: boolean;
}

const THEMES: ColorTheme[] = [
  {
    id: 'royal-red',
    label: 'शाही लाल-सोनेरी',
    bgFrom: '#580a16',
    bgVia: '#7f1224',
    bgTo: '#3d0710',
    border: '#f5c76b',
    accent: '#fde68a',
    textPrimary: '#fff8e7',
    textSecondary: '#fcd98e',
    badgeBg: '#d49a2a',
    badgeText: '#2c050c',
    isDark: true
  },
  {
    id: 'saffron-maratha',
    label: 'केशरी-मराठा शुभ',
    bgFrom: '#fff7ed',
    bgVia: '#ffedd5',
    bgTo: '#fde6c4',
    border: '#c2410c',
    accent: '#9a3412',
    textPrimary: '#431407',
    textSecondary: '#9a3412',
    badgeBg: '#ea580c',
    badgeText: '#ffffff'
  },
  {
    id: 'royal-blue',
    label: 'रॉयल नीळा-गोल्ड',
    bgFrom: '#0c1c3d',
    bgVia: '#132a5c',
    bgTo: '#09142c',
    border: '#f4cf7c',
    accent: '#fde68a',
    textPrimary: '#f8fafc',
    textSecondary: '#f6d58a',
    badgeBg: '#eab308',
    badgeText: '#0c1c3d',
    isDark: true
  },
  {
    id: 'rose-pink',
    label: 'गुलाबी-सुवर्ण उत्सव',
    bgFrom: '#fff1f2',
    bgVia: '#ffe4e6',
    bgTo: '#fecdd3',
    border: '#be123c',
    accent: '#9f1239',
    textPrimary: '#4c0519',
    textSecondary: '#881337',
    badgeBg: '#be123c',
    badgeText: '#ffffff'
  },
  {
    id: 'emerald-gold',
    label: 'शुभ हिरवा-पिवळा',
    bgFrom: '#064e3b',
    bgVia: '#065f46',
    bgTo: '#022c22',
    border: '#facc15',
    accent: '#fef08a',
    textPrimary: '#ecfdf5',
    textSecondary: '#fde047',
    badgeBg: '#facc15',
    badgeText: '#022c22',
    isDark: true
  },
  {
    id: 'cream-bronze',
    label: 'क्लासिक क्रीम-ब्रॉन्झ',
    bgFrom: '#fefce8',
    bgVia: '#fef9c3',
    bgTo: '#f5ecd7',
    border: '#854d0e',
    accent: '#713f12',
    textPrimary: '#422006',
    textSecondary: '#854d0e',
    badgeBg: '#854d0e',
    badgeText: '#fefce8'
  }
];

const FONTS = [
  { id: 'yatra', label: 'यात्रा वन (शाही)', css: '"Yatra One", "Noto Serif Devanagari", serif' },
  { id: 'rozha', label: 'रोझा वन (भव्य)', css: '"Rozha One", "Noto Serif Devanagari", serif' },
  { id: 'kalam', label: 'कलम (हस्तलिखित)', css: '"Kalam", "Noto Sans Devanagari", sans-serif' },
  { id: 'tiro', label: 'टीरो मराठी (पारंपरिक)', css: '"Tiro Devanagari Marathi", "Noto Serif Devanagari", serif' },
  { id: 'laila', label: 'लैला (आकर्षक)', css: '"Laila", "Mukta", sans-serif' },
  { id: 'eczar', label: 'एकझार (सणसणीत)', css: '"Eczar", "Noto Serif Devanagari", serif' }
];

const EVENT_PRESETS: Record<
  EventType,
  {
    label: string;
    shloka: string;
    heading: string;
    mainTitle: string;
    subTitle: string;
    message: string;
    defaultTheme: string;
    defaultFont: string;
  }
> = {
  wedding: {
    label: 'लग्नपत्रिका',
    shloka: '॥ श्री गणेशाय नमः ॥',
    heading: 'सस्नेह शुभविवाह निमंत्रण',
    mainTitle: 'चि. रोहन व चि. सौ. कां. स्नेहल',
    subTitle: 'येथे शुभविवाह सोहळा संपन्न होत आहे',
    message: 'आमच्या घरातील या मंगलमय शुभविवाह सोहळ्यास आपण सहकुटुंब सहपरिवार उपस्थित राहून वधू-वरांस शुभ आशीर्वाद द्यावेत, ही नम्र विनंती.',
    defaultTheme: 'royal-red',
    defaultFont: 'yatra'
  },
  engagement: {
    label: 'साखरपुडा',
    shloka: '॥ श्री गणेशाय नमः ॥',
    heading: 'सस्नेह साखरपुडा निमंत्रण',
    mainTitle: 'चि. ओमकार व चि. सौ. कां. प्रिया',
    subTitle: 'मंगल साखरपुडा (वाङ्निश्चय) सोहळा',
    message: 'आमच्या येथे साखरपुडा सोहळ्यानिमित्त आपण सहपरिवार उपस्थित राहून दोन्ही कुटुंबांचा आनंद द्विगुणित करावा, ही आग्रहाची विनंती.',
    defaultTheme: 'rose-pink',
    defaultFont: 'rozha'
  },
  birthday: {
    label: 'वाढदिवस',
    shloka: '॥ वाढदिवसाच्या हार्दिक शुभेच्छा ॥',
    heading: 'आनंद सोहळा — वाढदिवस निमंत्रण',
    mainTitle: 'चिरंजीव आर्याचा १ ला वाढदिवस',
    subTitle: 'केक कापणे, खेळ व स्नेहभोजन',
    message: 'आमच्या लाडक्या बाळाच्या वाढदिवसानिमित्त आयोजित स्नेहमेळाव्यात आपण सर्व मित्रपरिवार व नातेवाईकांनी नक्की यावे!',
    defaultTheme: 'royal-blue',
    defaultFont: 'kalam'
  },
  naming: {
    label: 'बारसे / नामकरण',
    shloka: '॥ श्री कुलदेवता प्रसन्न ॥',
    heading: 'सस्नेह बारसे व नामकरण सोहळा',
    mainTitle: 'आमच्या चिमुकल्याचे शुभ नामकरण',
    subTitle: 'पाळणा व स्नेहभोजनाचा आनंद सोहळा',
    message: 'देवाच्या कृपेने आमच्या घरी नव्या आनंदाचे आगमन झाले आहे. तरी नामकरण सोहळ्यास सहपरिवार उपस्थित राहून बाळास आशीर्वाद द्यावेत.',
    defaultTheme: 'saffron-maratha',
    defaultFont: 'laila'
  },
  vastu: {
    label: 'वास्तूशांती',
    shloka: '॥ शुभ लाभ ॥',
    heading: 'नूतन वास्तूशांती व गृहप्रवेश निमंत्रण',
    mainTitle: 'सस्नेह गृहप्रवेश व वास्तूशांती पूजा',
    subTitle: 'सत्यनारायण महापूजा व स्नेहभोजन',
    message: 'आपल्या आशीर्वादाने आम्ही नूतन वास्तूमध्ये प्रवेश करत आहोत. तरी वास्तूशांती व महाप्रसादास सहकुटुंब उपस्थित राहून शोभा वाढवावी.',
    defaultTheme: 'emerald-gold',
    defaultFont: 'tiro'
  },
  satyanarayan: {
    label: 'सत्यनारायण पूजा',
    shloka: '॥ श्री सत्यनारायणाय नमः ॥',
    heading: 'श्री सत्यनारायण महापूजा व तीर्थप्रसाद',
    mainTitle: 'पवित्र महापूजेचे सस्नेह निमंत्रण',
    subTitle: 'भजन, आरती व महाप्रसाद',
    message: 'आमच्या येथे श्री सत्यनारायण महापूजेचे आयोजन केले आहे. तरी आपण सहकुटुंब सहपरिवार उपस्थित राहून तीर्थप्रसादाचा लाभ घ्यावा.',
    defaultTheme: 'cream-bronze',
    defaultFont: 'eczar'
  }
};

export const InvitationMakerTool: React.FC = () => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [eventType, setEventType] = useState<EventType>('wedding');
  const [themeId, setThemeId] = useState('royal-red');
  const [fontId, setFontId] = useState('yatra');

  const [shloka, setShloka] = useState(EVENT_PRESETS.wedding.shloka);
  const [heading, setHeading] = useState(EVENT_PRESETS.wedding.heading);
  const [mainTitle, setMainTitle] = useState(EVENT_PRESETS.wedding.mainTitle);
  const [subTitle, setSubTitle] = useState(EVENT_PRESETS.wedding.subTitle);
  const [eventDate, setEventDate] = useState('रविवार, दि. १५ फेब्रुवारी २०२६');
  const [eventTime, setEventTime] = useState('सकाळी ११ वा. ३० मि. (शुभमुहूर्त)');
  const [venue, setVenue] = useState('माऊली मंगल कार्यालय, मुख्य रस्ता, नाशिक');
  const [message, setMessage] = useState(EVENT_PRESETS.wedding.message);
  const [hostName, setHostName] = useState('निमंत्रक: समस्त पाटील परिवार व आप्तस्वकीय');
  const [contactMobile, setContactMobile] = useState('98XXXXXXXX');
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [isDownloading, setIsDownloading] = useState(false);
  const [copiedWa, setCopiedWa] = useState(false);

  const theme = THEMES.find((t) => t.id === themeId) || THEMES[0];
  const font = FONTS.find((f) => f.id === fontId) || FONTS[0];

  const applyEventPreset = (type: EventType) => {
    const p = EVENT_PRESETS[type];
    setEventType(type);
    setShloka(p.shloka);
    setHeading(p.heading);
    setMainTitle(p.mainTitle);
    setSubTitle(p.subTitle);
    setMessage(p.message);
    setThemeId(p.defaultTheme);
    setFontId(p.defaultFont);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhotoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const buildWhatsappText = () =>
    `${shloka}\n` +
    `*${heading}*\n` +
    `━━━━━━━━━━━━━━━━━━\n` +
    `✨ *${mainTitle}*\n` +
    `${subTitle}\n\n` +
    `${message}\n\n` +
    `📅 *दिनांक:* ${eventDate}\n` +
    `⏰ *वेळ:* ${eventTime}\n` +
    `📍 *स्थळ:* ${venue}\n\n` +
    `🙏 *${hostName}*\n` +
    (contactMobile ? `📞 संपर्क: ${contactMobile}\n` : '') +
    `━━━━━━━━━━━━━━━━━━`;

  const handleCopyWa = async () => {
    try {
      await navigator.clipboard.writeText(buildWhatsappText());
      setCopiedWa(true);
      setTimeout(() => setCopiedWa(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleDownloadPng = async () => {
    if (!cardRef.current) return;
    setIsDownloading(true);
    try {
      const canvas = await html2canvas(cardRef.current, {
        scale: 3,
        useCORS: true,
        backgroundColor: null
      });
      const link = document.createElement('a');
      link.download = `marathi-patrika-${eventType}-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png', 1.0);
      link.click();
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-5">
      {/* Event Preset Selector */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>१. निमंत्रण प्रकार निवडा (रंगीत व स्टायलिश पत्रिका)</span>
          </h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(EVENT_PRESETS) as EventType[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => applyEventPreset(key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                eventType === key
                  ? 'bg-gradient-to-r from-rose-600 to-amber-600 text-white border-transparent shadow-sm'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              {EVENT_PRESETS[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Form Controls */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 no-print">
          {/* Theme Picker */}
          <div className="space-y-2">
            <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-100">
              रंग थीम निवडा:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setThemeId(t.id)}
                  className={`p-2 rounded-xl border-2 text-left text-[11px] font-bold flex items-center gap-2 cursor-pointer transition-all ${
                    themeId === t.id
                      ? 'border-amber-500 ring-2 ring-amber-400/30 bg-amber-50 dark:bg-slate-800'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-full shrink-0 border"
                    style={{
                      background: `linear-gradient(135deg, ${t.bgFrom}, ${t.bgTo})`,
                      borderColor: t.border
                    }}
                  />
                  <span className="text-slate-800 dark:text-slate-200 truncate">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Stylish Marathi Font Picker */}
          <div className="space-y-1.5">
            <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-100">
              स्टायलिश मराठी फॉन्ट निवडा:
            </label>
            <div className="grid grid-cols-2 gap-2">
              {FONTS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFontId(f.id)}
                  style={{ fontFamily: f.css }}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                    fontId === f.id
                      ? 'bg-slate-900 text-amber-300 border-slate-900 dark:bg-amber-400 dark:text-slate-950'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Photo Upload */}
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800 text-xs font-bold cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>फोटो जोडा (ऐच्छिक)</span>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
            {photoUrl && (
              <button
                type="button"
                onClick={() => setPhotoUrl('')}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>फोटो काढा</span>
              </button>
            )}
          </div>

          {/* Text Inputs */}
          <div className="space-y-2.5 text-xs">
            <input
              type="text"
              value={shloka}
              onChange={(e) => setShloka(e.target.value)}
              placeholder="शुभ श्लोक (उदा. ॥ श्री गणेशाय नमः ॥)"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={heading}
              onChange={(e) => setHeading(e.target.value)}
              placeholder="शीर्षक (उदा. सस्नेह शुभविवाह निमंत्रण)"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 font-bold text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={mainTitle}
              onChange={(e) => setMainTitle(e.target.value)}
              placeholder="मुख्य नाव (वधू-वर / बाळाचे नाव)"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 font-bold text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={subTitle}
              onChange={(e) => setSubTitle(e.target.value)}
              placeholder="उपशीर्षक"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
            />
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="निमंत्रण मजकूर"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                placeholder="दिनांक"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={eventTime}
                onChange={(e) => setEventTime(e.target.value)}
                placeholder="वेळ / मुहूर्त"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
              />
            </div>
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="कार्यक्रमाचे स्थळ व पत्ता"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={hostName}
              onChange={(e) => setHostName(e.target.value)}
              placeholder="निमंत्रक परिवार"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={contactMobile}
              onChange={(e) => setContactMobile(e.target.value)}
              placeholder="संपर्क मोबाईल नंबर"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 font-mono text-slate-900 dark:text-white"
            />
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              disabled={isDownloading}
              onClick={() => void handleDownloadPng()}
              className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>{isDownloading ? 'तयार होत आहे...' : 'HD PNG डाउनलोड'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>प्रिंट / PDF</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCopyWa()}
              className="py-2 px-3 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copiedWa ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedWa ? 'मेसेज कॉपी झाला!' : 'WhatsApp मेसेज कॉपी'}</span>
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(buildWhatsappText())}`}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2 px-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>WhatsApp शेअर</span>
            </a>
          </div>
        </div>

        {/* Right Live Colorful Patrika Preview */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div
            ref={cardRef}
            className="w-full max-w-[520px] rounded-3xl p-4 sm:p-5 shadow-2xl relative overflow-hidden"
            style={{
              background: `linear-gradient(155deg, ${theme.bgFrom} 0%, ${theme.bgVia} 50%, ${theme.bgTo} 100%)`,
              color: theme.textPrimary,
              fontFamily: font.css
            }}
          >
            {/* Outer Ornamental Frame */}
            <div
              className="rounded-2xl p-1.5"
              style={{ border: `3px solid ${theme.border}` }}
            >
              <div
                className="rounded-xl px-5 py-7 sm:px-7 sm:py-9 text-center space-y-4 relative"
                style={{ border: `1.5px dashed ${theme.border}` }}
              >
                {/* Corner Ornaments */}
                <span className="absolute top-2 left-3 text-lg" style={{ color: theme.accent }}>❈</span>
                <span className="absolute top-2 right-3 text-lg" style={{ color: theme.accent }}>❈</span>
                <span className="absolute bottom-2 left-3 text-lg" style={{ color: theme.accent }}>❈</span>
                <span className="absolute bottom-2 right-3 text-lg" style={{ color: theme.accent }}>❈</span>

                {/* Sacred Motif */}
                <div className="space-y-1">
                  <div className="text-3xl leading-none" style={{ color: theme.accent }}>ॐ</div>
                  <p className="text-xs sm:text-sm font-bold tracking-wide" style={{ color: theme.textSecondary }}>
                    {shloka}
                  </p>
                </div>

                {/* Heading Pill */}
                <div>
                  <span
                    className="inline-block px-4 py-1 rounded-full text-xs sm:text-sm font-bold shadow-sm"
                    style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
                  >
                    {heading}
                  </span>
                </div>

                {/* Optional Photo Frame */}
                {photoUrl && (
                  <div className="flex justify-center pt-1">
                    <div
                      className="w-28 h-28 rounded-full overflow-hidden shadow-lg"
                      style={{ border: `4px solid ${theme.border}` }}
                    >
                      <img src={photoUrl} alt="Event" className="w-full h-full object-cover" />
                    </div>
                  </div>
                )}

                {/* Main Title */}
                <div className="space-y-1.5 pt-1">
                  <h2
                    className="text-2xl sm:text-3xl font-bold leading-snug"
                    style={{ color: theme.textPrimary }}
                  >
                    {mainTitle}
                  </h2>
                  <p className="text-xs sm:text-sm font-semibold" style={{ color: theme.textSecondary }}>
                    {subTitle}
                  </p>
                </div>

                {/* Decorative Divider */}
                <div className="flex items-center justify-center gap-3 py-0.5">
                  <span className="h-px w-16" style={{ backgroundColor: theme.border }} />
                  <span style={{ color: theme.accent }}>❖</span>
                  <span className="h-px w-16" style={{ backgroundColor: theme.border }} />
                </div>

                {/* Message */}
                <p
                  className="text-xs sm:text-[13.5px] leading-relaxed max-w-md mx-auto"
                  style={{ fontFamily: '"Noto Serif Devanagari", serif', color: theme.textPrimary }}
                >
                  {message}
                </p>

                {/* Date, Time & Venue Box */}
                <div
                  className="rounded-xl p-3.5 space-y-1.5 text-xs sm:text-[13px]"
                  style={{
                    backgroundColor: theme.isDark ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.68)',
                    border: `1.5px solid ${theme.border}`,
                    fontFamily: '"Noto Sans Devanagari", sans-serif'
                  }}
                >
                  <div className="font-bold">📅 {eventDate}</div>
                  <div className="font-semibold" style={{ color: theme.textSecondary }}>
                    ⏰ {eventTime}
                  </div>
                  <div className="font-semibold pt-0.5">📍 {venue}</div>
                </div>

                {/* Host & Contact */}
                <div className="space-y-0.5 pt-2">
                  <p
                    className="text-xs sm:text-sm font-bold"
                    style={{ color: theme.textSecondary }}
                  >
                    {hostName}
                  </p>
                  {contactMobile && (
                    <p
                      className="text-[11px] font-mono opacity-90"
                      style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
                    >
                      संपर्क: {contactMobile}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2.5 no-print text-center">
            टीप: "HD PNG डाउनलोड" वर क्लिक केल्यास WhatsApp स्टेटस व ग्रुपवर पाठवण्यासाठी स्पष्ट रंगीत पत्रिका सेव्ह होईल.
          </p>
        </div>
      </div>
    </div>
  );
};
