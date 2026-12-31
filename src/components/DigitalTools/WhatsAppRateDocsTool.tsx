import React, { useMemo, useState } from 'react';
import { Check, Copy, MessageCircle, Send } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { scopedKey } from './workTrackerData';

interface ServiceTemplate {
  id: string;
  name: string;
  docs: string[];
  note: string;
}

/** Editable starting templates — operator can change every line before sending. */
const SERVICE_TEMPLATES: ServiceTemplate[] = [
  {
    id: 'caste',
    name: 'जात प्रमाणपत्र अर्ज',
    docs: ['आधार कार्ड', 'रेशन कार्ड / वीज बिल', 'शाळा सोडल्याचा दाखला (LC)', 'वडिलांचा जात दाखला (असल्यास)', 'पासपोर्ट फोटो'],
    note: 'सर्व कागदपत्रांच्या झेरॉक्स प्रती सोबत आणा.'
  },
  {
    id: 'income',
    name: 'उत्पन्नाचा दाखला अर्ज',
    docs: ['आधार कार्ड', 'रेशन कार्ड', 'वडील/पालक यांचा उत्पन्न पुरावा', 'पासपोर्ट फोटो'],
    note: 'उत्पन्नाचा तपशील बरोबर सांगा, चुकीची माहिती दिल्यास अर्ज नाकारला जाऊ शकतो.'
  },
  {
    id: 'domicile',
    name: 'रहिवासी / डोमिसाईल दाखला',
    docs: ['आधार कार्ड', 'रेशन कार्ड', 'जन्म दाखला / शाळा सोडल्याचा दाखला', 'वीज बिल / घरपट्टी पावती', 'पासपोर्ट फोटो'],
    note: 'महाराष्ट्रात किमान १५ वर्षे वास्तव्याचा पुरावा लागतो.'
  },
  {
    id: 'pan',
    name: 'पॅन कार्ड अर्ज',
    docs: ['आधार कार्ड', 'पासपोर्ट फोटो (२)', 'सही / अंगठा', 'जन्मतारखेचा पुरावा'],
    note: 'आधारवर मोबाईल नंबर लिंक असावा.'
  },
  {
    id: 'scholarship',
    name: 'शिष्यवृत्ती फॉर्म (MahaDBT)',
    docs: ['आधार कार्ड', 'जात प्रमाणपत्र', 'उत्पन्नाचा दाखला', 'मागील वर्षाची गुणपत्रिका', 'बँक पासबुक (आधार लिंक)', 'फी पावती', 'पासपोर्ट फोटो'],
    note: 'बँक खाते आधारशी लिंक व DBT साठी सक्रिय असावे.'
  },
  {
    id: 'ladki-bahin',
    name: 'लाडकी बहीण योजना अर्ज',
    docs: ['आधार कार्ड', 'रेशन कार्ड', 'बँक पासबुक', 'पासपोर्ट फोटो', 'हमीपत्र'],
    note: 'बँक खाते आधारशी लिंक असावे.'
  },
  {
    id: 'pm-kisan',
    name: 'PM-Kisan नोंदणी / e-KYC',
    docs: ['आधार कार्ड', '७/१२ उतारा', 'बँक पासबुक', 'मोबाईल नंबर'],
    note: 'e-KYC साठी आधार लिंक मोबाईल सोबत आणा.'
  },
  {
    id: 'gharkul',
    name: 'घरकुल योजना अर्ज',
    docs: ['आधार कार्ड', 'रेशन कार्ड', 'उत्पन्नाचा दाखला', 'जागेचा पुरावा / ७/१२', 'बँक पासबुक', 'पासपोर्ट फोटो'],
    note: 'यादीत नाव असल्याची खात्री करून या.'
  },
  {
    id: 'ration',
    name: 'रेशन कार्ड अर्ज / नाव वाढ',
    docs: ['आधार कार्ड (सर्व सदस्य)', 'जुने रेशन कार्ड (असल्यास)', 'वीज बिल / भाडेकरार', 'पासपोर्ट फोटो'],
    note: 'सर्व सदस्यांचे आधार सोबत आणा.'
  },
  {
    id: 'voter',
    name: 'मतदान ओळखपत्र अर्ज',
    docs: ['आधार कार्ड', 'जन्मतारखेचा पुरावा', 'पत्त्याचा पुरावा', 'पासपोर्ट फोटो'],
    note: 'वय १८ वर्षे पूर्ण असावे.'
  },
  {
    id: 'photo-pvc',
    name: 'पासपोर्ट फोटो / PVC कार्ड',
    docs: ['स्पष्ट फोटो किंवा मूळ कार्ड (आधार/पॅन)'],
    note: 'फोटो WhatsApp वर आधी पाठवल्यास काम लवकर होईल.'
  },
  {
    id: 'custom',
    name: 'इतर सेवा (स्वतः लिहा)',
    docs: ['आधार कार्ड', 'पासपोर्ट फोटो'],
    note: ''
  }
];

const SHOP_NAME_KEY = 'mauli_wa_shop_name_v1';

export const WhatsAppRateDocsTool: React.FC = () => {
  const { lang } = useLanguage();
  const L = (mr: string, hi: string, en: string) => (lang === 'en' ? en : lang === 'hi' ? hi : mr);

  const [serviceId, setServiceId] = useState(SERVICE_TEMPLATES[0].id);
  const [serviceName, setServiceName] = useState(SERVICE_TEMPLATES[0].name);
  const [rate, setRate] = useState('');
  const [timeNeeded, setTimeNeeded] = useState('');
  const [docsText, setDocsText] = useState(SERVICE_TEMPLATES[0].docs.join('\n'));
  const [note, setNote] = useState(SERVICE_TEMPLATES[0].note);
  const [customerName, setCustomerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [shopName, setShopName] = useState(() => {
    try {
      return localStorage.getItem(scopedKey(SHOP_NAME_KEY)) || 'माऊली डिजिटल सेवा केंद्र';
    } catch {
      return 'माऊली डिजिटल सेवा केंद्र';
    }
  });
  const [copied, setCopied] = useState(false);

  const pickService = (id: string) => {
    const tpl = SERVICE_TEMPLATES.find((s) => s.id === id) || SERVICE_TEMPLATES[0];
    setServiceId(id);
    setServiceName(tpl.id === 'custom' ? '' : tpl.name);
    setDocsText(tpl.docs.join('\n'));
    setNote(tpl.note);
  };

  const updateShopName = (value: string) => {
    setShopName(value);
    try {
      localStorage.setItem(scopedKey(SHOP_NAME_KEY), value);
    } catch {
      // ignore storage restrictions
    }
  };

  const message = useMemo(() => {
    const docs = docsText
      .split('\n')
      .map((d) => d.trim())
      .filter(Boolean);
    const lines: string[] = [];
    lines.push(customerName.trim() ? `🙏 नमस्कार ${customerName.trim()} जी,` : '🙏 नमस्कार,');
    lines.push('');
    lines.push(`*${shopName.trim() || 'माऊली डिजिटल सेवा केंद्र'}* मध्ये आपले स्वागत आहे.`);
    lines.push('');
    lines.push(`📌 *सेवा:* ${serviceName.trim() || '—'}`);
    if (rate.trim()) lines.push(`💰 *दर:* ₹${rate.trim()}`);
    if (timeNeeded.trim()) lines.push(`⏱️ *लागणारा वेळ:* ${timeNeeded.trim()}`);
    if (docs.length > 0) {
      lines.push('');
      lines.push('📄 *आवश्यक कागदपत्रे:*');
      docs.forEach((d, i) => lines.push(`${i + 1}. ${d}`));
    }
    if (note.trim()) {
      lines.push('');
      lines.push(`ℹ️ ${note.trim()}`);
    }
    lines.push('');
    lines.push('कागदपत्रे घेऊन केंद्रावर या किंवा WhatsApp वर फोटो पाठवा. धन्यवाद! 🌸');
    return lines.join('\n');
  }, [customerName, shopName, serviceName, rate, timeNeeded, docsText, note]);

  const mobileDigits = mobile.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
  const mobileValid = mobileDigits.length === 0 || mobileDigits.length === 10;
  const waLink = mobileDigits.length === 10
    ? `https://wa.me/91${mobileDigits}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`;

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const inputCls =
    'w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-base sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500';
  const labelCls = 'block text-xs font-extrabold text-slate-600 dark:text-slate-300 mb-1';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Editor */}
      <div className="studio-control-panel rounded-3xl border border-emerald-200 dark:border-emerald-800/60 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4 shadow-sm">
        <div>
          <label className={labelCls} htmlFor="wa-service">{L('सेवा / फॉर्म निवडा', 'सेवा / फॉर्म चुनें', 'Choose service / form')}</label>
          <select id="wa-service" value={serviceId} onChange={(e) => pickService(e.target.value)} className={inputCls}>
            {SERVICE_TEMPLATES.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls} htmlFor="wa-service-name">{L('सेवेचे नाव (बदलता येईल)', 'सेवा का नाम (बदल सकते हैं)', 'Service name (editable)')}</label>
            <input id="wa-service-name" value={serviceName} onChange={(e) => setServiceName(e.target.value)} className={inputCls} placeholder={L('उदा. जात प्रमाणपत्र अर्ज', 'उदा. जाति प्रमाणपत्र आवेदन', 'e.g. Caste certificate application')} />
          </div>
          <div>
            <label className={labelCls} htmlFor="wa-rate">{L('दर ₹ (तुमचा दर टाका)', 'दर ₹ (अपना दर लिखें)', 'Rate ₹ (enter your rate)')}</label>
            <input id="wa-rate" value={rate} onChange={(e) => setRate(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" className={inputCls} placeholder="उदा. 150" />
          </div>
          <div>
            <label className={labelCls} htmlFor="wa-time">{L('लागणारा वेळ (ऐच्छिक)', 'लगने वाला समय (वैकल्पिक)', 'Time needed (optional)')}</label>
            <input id="wa-time" value={timeNeeded} onChange={(e) => setTimeNeeded(e.target.value)} className={inputCls} placeholder={L('उदा. २-३ दिवस', 'उदा. 2-3 दिन', 'e.g. 2-3 days')} />
          </div>
          <div>
            <label className={labelCls} htmlFor="wa-shop">{L('केंद्राचे नाव', 'केंद्र का नाम', 'Centre name')}</label>
            <input id="wa-shop" value={shopName} onChange={(e) => updateShopName(e.target.value)} className={inputCls} />
          </div>
        </div>

        <div>
          <label className={labelCls} htmlFor="wa-docs">{L('कागदपत्रे — प्रत्येक ओळीत एक (बदलता येईल)', 'दस्तावेज़ — हर लाइन में एक (बदल सकते हैं)', 'Documents — one per line (editable)')}</label>
          <textarea id="wa-docs" value={docsText} onChange={(e) => setDocsText(e.target.value)} rows={6} className={`${inputCls} leading-relaxed`} />
        </div>

        <div>
          <label className={labelCls} htmlFor="wa-note">{L('टीप (ऐच्छिक)', 'नोट (वैकल्पिक)', 'Note (optional)')}</label>
          <input id="wa-note" value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls} htmlFor="wa-customer">{L('ग्राहकाचे नाव (ऐच्छिक)', 'ग्राहक का नाम (वैकल्पिक)', 'Customer name (optional)')}</label>
            <input id="wa-customer" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls} htmlFor="wa-mobile">{L('ग्राहक WhatsApp नंबर (ऐच्छिक)', 'ग्राहक WhatsApp नंबर (वैकल्पिक)', 'Customer WhatsApp number (optional)')}</label>
            <input id="wa-mobile" value={mobile} onChange={(e) => setMobile(e.target.value)} inputMode="tel" className={inputCls} placeholder="10 अंकी नंबर" />
            {!mobileValid && (
              <p className="mt-1 text-xs font-bold text-red-600 dark:text-red-400">
                {L('कृपया बरोबर १० अंकी नंबर टाका.', 'कृपया सही 10 अंकों का नंबर लिखें.', 'Please enter a correct 10-digit number.')}
              </p>
            )}
          </div>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          {L(
            'नंबर साठवला जात नाही आणि मेसेज आपोआप पाठवला जात नाही — WhatsApp उघडल्यावर तुम्हीच Send दाबायचे आहे.',
            'नंबर सेव नहीं होता और संदेश अपने-आप नहीं जाता — WhatsApp खुलने पर आपको ही Send दबाना है.',
            'The number is not stored and nothing is sent automatically — you press Send in WhatsApp yourself.'
          )}
        </p>
      </div>

      {/* Preview */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-[#e7f0e4] dark:bg-slate-950 p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
          <MessageCircle className="w-5 h-5" />
          <h3 className="text-sm font-black">{L('WhatsApp मेसेज प्रिव्ह्यू', 'WhatsApp संदेश प्रीव्यू', 'WhatsApp message preview')}</h3>
        </div>
        <div className="flex-1 rounded-2xl rounded-tl-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-4">
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800 dark:text-slate-100">{message}</pre>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={copyMessage}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border-2 border-emerald-600 text-emerald-700 dark:text-emerald-300 font-black text-sm hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
          >
            {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
            {copied ? L('कॉपी झाले!', 'कॉपी हो गया!', 'Copied!') : L('मेसेज कॉपी करा', 'संदेश कॉपी करें', 'Copy message')}
          </button>
          <a
            href={mobileValid ? waLink : undefined}
            target="_blank"
            rel="noreferrer"
            aria-disabled={!mobileValid}
            className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-500 text-white font-black text-sm shadow-lg shadow-emerald-600/25 ${mobileValid ? 'hover:from-emerald-500 hover:to-green-400' : 'opacity-50 pointer-events-none'}`}
          >
            <Send className="w-5 h-5" />
            {mobileDigits.length === 10
              ? L('ग्राहकाला WhatsApp करा', 'ग्राहक को WhatsApp करें', 'WhatsApp the customer')
              : L('WhatsApp वर शेअर करा', 'WhatsApp पर शेयर करें', 'Share on WhatsApp')}
          </a>
        </div>
      </div>
    </div>
  );
};
