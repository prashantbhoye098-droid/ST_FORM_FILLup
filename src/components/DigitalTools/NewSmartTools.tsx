import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  BellRing, CalendarDays, Check, ClipboardList, Copy, Download,
  MessageCircle, Pencil, Plus, Printer, QrCode, Search, Trash2, Upload, X
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  CustomerWork, DeadlineReminder, WorkStatus, saveCustomerWorks, saveReminders,
  loadCustomerWorks, loadReminders, pendingOf, todayIso
} from './workTrackerData';

const inputCls = 'w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-base sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500';
const labelCls = 'block text-xs font-extrabold text-slate-600 dark:text-slate-300 mb-1';
const cardCls = 'rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm';
const money = (n: number) => `₹${Math.max(0, Math.round(n || 0)).toLocaleString('en-IN')}`;
const waDigits = (raw: string) => raw.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');

async function copyText(text: string, setDone: (v: boolean) => void) {
  try {
    await navigator.clipboard.writeText(text);
    setDone(true);
    window.setTimeout(() => setDone(false), 2000);
  } catch { setDone(false); }
}

/* ================= ग्राहक काम ट्रॅकर ================= */
const STATUS_META: { id: WorkStatus; mr: string; hi: string; en: string; cls: string }[] = [
  { id: 'new', mr: 'नवीन', hi: 'नया', en: 'New', cls: 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300' },
  { id: 'running', mr: 'चालू', hi: 'चालू', en: 'In progress', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' },
  { id: 'ready', mr: 'तयार', hi: 'तैयार', en: 'Ready', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' },
  { id: 'delivered', mr: 'दिले', hi: 'दिया गया', en: 'Delivered', cls: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200' }
];

export const CustomerWorkTrackerTool: React.FC = () => {
  const { lang } = useLanguage();
  const L = (mr: string, hi: string, en: string) => (lang === 'en' ? en : lang === 'hi' ? hi : mr);
  const statusLabel = (s: WorkStatus) => {
    const m = STATUS_META.find((x) => x.id === s) || STATUS_META[0];
    return lang === 'en' ? m.en : lang === 'hi' ? m.hi : m.mr;
  };

  const [works, setWorks] = useState<CustomerWork[]>(() => loadCustomerWorks());
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | WorkStatus>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [form, setForm] = useState({ customerName: '', mobile: '', service: '', totalAmount: '', advance: '', status: 'new' as WorkStatus, date: todayIso(), note: '' });

  useEffect(() => {
    saveCustomerWorks(works);
  }, [works]);

  const summary = useMemo(() => {
    const today = todayIso();
    const open = works.filter((w) => w.status !== 'delivered');
    return {
      pendingWorks: open.length,
      pendingAmount: open.reduce((s, w) => s + pendingOf(w), 0),
      ready: works.filter((w) => w.status === 'ready').length,
      today: works.filter((w) => w.date === today).length
    };
  }, [works]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return works.filter((w) => {
      if (filter !== 'all' && w.status !== filter) return false;
      if (!q) return true;
      return w.customerName.toLowerCase().includes(q) || w.service.toLowerCase().includes(q) || w.mobile.includes(q);
    });
  }, [works, search, filter]);

  const resetForm = () => {
    setEditingId(null);
    setForm({ customerName: '', mobile: '', service: '', totalAmount: '', advance: '', status: 'new', date: todayIso(), note: '' });
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerName.trim() || !form.service.trim()) return;
    const total = Math.max(0, Math.round(Number(form.totalAmount) || 0));
    const advance = Math.min(total, Math.max(0, Math.round(Number(form.advance) || 0)));
    const entry: CustomerWork = {
      id: editingId || `w_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      date: form.date || todayIso(),
      customerName: form.customerName.trim(),
      mobile: waDigits(form.mobile),
      service: form.service.trim(),
      totalAmount: total,
      advance,
      status: form.status,
      note: form.note.trim() || undefined
    };
    setWorks((prev) => (editingId ? prev.map((w) => (w.id === editingId ? entry : w)) : [entry, ...prev]));
    resetForm();
  };

  const startEdit = (w: CustomerWork) => {
    setEditingId(w.id);
    setForm({
      customerName: w.customerName, mobile: w.mobile, service: w.service,
      totalAmount: String(w.totalAmount || ''), advance: String(w.advance || ''),
      status: w.status, date: w.date, note: w.note || ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const statusMessage = (w: CustomerWork) => {
    const pending = pendingOf(w);
    const lines = [
      `🙏 नमस्कार ${w.customerName} जी,`,
      '',
      `📌 *काम:* ${w.service}`,
      `📍 *स्थिती:* ${statusLabel(w.status)}`,
      `💰 *एकूण:* ${money(w.totalAmount)} · *भरले:* ${money(w.advance)} · *बाकी:* ${money(pending)}`
    ];
    if (w.status === 'ready') lines.push('', '✅ तुमचे काम तयार आहे. कृपया केंद्रावर येऊन घेऊन जा.');
    else if (pending > 0) lines.push('', `कृपया बाकी ${money(pending)} भरून काम घेऊन जा.`);
    lines.push('', 'धन्यवाद! 🌸 — माऊली डिजिटल सेवा केंद्र');
    return lines.join('\n');
  };

  const printToken = (w: CustomerWork) => {
    const token = w.id.slice(-6).toUpperCase();
    const html = `<!doctype html><html lang="mr"><head><meta charset="utf-8"><title>टोकन ${token}</title>
      <style>body{font-family:Arial,sans-serif;padding:24px;color:#000}.slip{border:2px dashed #000;padding:20px;max-width:420px;margin:auto}h2{text-align:center;margin:0 0 4px}.c{text-align:center}table{width:100%;border-collapse:collapse;margin-top:12px}td{padding:6px 4px;border-bottom:1px solid #ccc;font-size:14px}.b{font-weight:700}</style></head>
      <body><div class="slip"><h2>माऊली डिजिटल सेवा केंद्र</h2><p class="c">ग्राहक काम टोकन · <b>${token}</b></p>
      <table>
      <tr><td class="b">दिनांक</td><td>${w.date}</td></tr>
      <tr><td class="b">ग्राहक</td><td>${w.customerName}</td></tr>
      <tr><td class="b">काम</td><td>${w.service}</td></tr>
      <tr><td class="b">एकूण</td><td>${money(w.totalAmount)}</td></tr>
      <tr><td class="b">भरले</td><td>${money(w.advance)}</td></tr>
      <tr><td class="b">बाकी</td><td><b>${money(pendingOf(w))}</b></td></tr>
      </table><p class="c">काम घेताना हे टोकन सोबत आणा. धन्यवाद!</p></div>
      <script>window.onload=function(){window.print()}</script></body></html>`;
    const win = window.open('', '_blank');
    if (win) { win.document.write(html); win.document.close(); }
  };

  const formPending = Math.max(0, (Number(form.totalAmount) || 0) - (Number(form.advance) || 0));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          [L('बाकी कामे', 'बाकी काम', 'Pending works'), String(summary.pendingWorks)],
          [L('बाकी रक्कम', 'बाकी रकम', 'Pending amount'), money(summary.pendingAmount)],
          [L('तयार कामे', 'तैयार काम', 'Ready works'), String(summary.ready)],
          [L('आजची कामे', 'आज के काम', "Today's works"), String(summary.today)]
        ].map(([label, value]) => (
          <div key={label} className={`${cardCls} !p-4`}>
            <p className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">{label}</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">{value}</p>
          </div>
        ))}
      </div>

      <form onSubmit={save} className={cardCls}>
        <h3 className="flex items-center gap-2 text-base font-black text-slate-900 dark:text-white mb-3">
          <ClipboardList className="w-5 h-5 text-orange-500" />
          {editingId ? L('काम बदला', 'काम बदलें', 'Edit work') : L('नवीन ग्राहक काम जोडा', 'नया ग्राहक काम जोड़ें', 'Add new customer work')}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div><label className={labelCls}>{L('ग्राहकाचे नाव *', 'ग्राहक का नाम *', 'Customer name *')}</label>
            <input required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className={inputCls} /></div>
          <div><label className={labelCls}>{L('मोबाईल (ऐच्छिक)', 'मोबाइल (वैकल्पिक)', 'Mobile (optional)')}</label>
            <input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} inputMode="tel" maxLength={13} className={inputCls} placeholder="10 अंकी" /></div>
          <div className="sm:col-span-2"><label className={labelCls}>{L('काम / सेवा *', 'काम / सेवा *', 'Work / service *')}</label>
            <input required value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value })} className={inputCls} placeholder={L('उदा. जात प्रमाणपत्र अर्ज', 'उदा. जाति प्रमाणपत्र आवेदन', 'e.g. Caste certificate application')} /></div>
          <div><label className={labelCls}>{L('एकूण रक्कम ₹', 'कुल रकम ₹', 'Total amount ₹')}</label>
            <input value={form.totalAmount} onChange={(e) => setForm({ ...form, totalAmount: e.target.value.replace(/[^\d]/g, '') })} inputMode="numeric" className={inputCls} /></div>
          <div><label className={labelCls}>{L('आगाऊ भरले ₹', 'अग्रिम दिया ₹', 'Advance paid ₹')}</label>
            <input value={form.advance} onChange={(e) => setForm({ ...form, advance: e.target.value.replace(/[^\d]/g, '') })} inputMode="numeric" className={inputCls} /></div>
          <div><label className={labelCls}>{L('स्थिती', 'स्थिति', 'Status')}</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as WorkStatus })} className={inputCls}>
              {STATUS_META.map((s) => <option key={s.id} value={s.id}>{statusLabel(s.id)}</option>)}
            </select></div>
          <div><label className={labelCls}>{L('दिनांक', 'दिनांक', 'Date')}</label>
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={inputCls} /></div>
        </div>
        <div className="flex flex-wrap items-center gap-3 mt-4">
          <span className="rounded-full bg-amber-100 dark:bg-amber-500/15 text-amber-900 dark:text-amber-300 px-3 py-1.5 text-xs font-black">
            {L('बाकी', 'बाकी', 'Pending')}: {money(formPending)}
          </span>
          <button type="submit" className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 text-white px-5 text-sm font-extrabold cursor-pointer">
            <Plus className="w-4 h-4" /> {editingId ? L('बदल सेव्ह करा', 'बदलाव सेव करें', 'Save changes') : L('काम जोडा', 'काम जोड़ें', 'Add work')}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm} className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-4 text-sm font-bold cursor-pointer">
              <X className="w-4 h-4" /> {L('रद्द', 'रद्द', 'Cancel')}
            </button>
          )}
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          {L('तुमचे कस्टमर फक्त तुमच्या स्वतःच्या लॉगिनमध्ये दिसतात — इतर लॉगिनला नाही. माहिती या डिव्हाइसवर तुमच्या लॉगिनशी जोडून राहते. आधार/PAN सारखी संवेदनशील कागदपत्रे किंवा नंबर इथे साठवू नका.',
            'आपके कस्टमर केवल आपके अपने लॉगिन में दिखते हैं — दूसरे लॉगिन को नहीं. जानकारी इस डिवाइस पर आपके लॉगिन से जुड़ी रहती है. आधार/PAN जैसे संवेदनशील दस्तावेज़ या नंबर यहां न रखें.',
            'Your customers are visible only in your own login — never in another login. Data stays on this device tied to your login. Do not store sensitive documents/numbers like Aadhaar/PAN here.')}
        </p>
      </form>

      <div className="flex flex-col sm:flex-row gap-3">
        <label className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={L('नाव, काम किंवा मोबाईल शोधा…', 'नाम, काम या मोबाइल खोजें…', 'Search name, work or mobile…')} className={`${inputCls} !pl-9`} />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {(['all', ...STATUS_META.map((s) => s.id)] as const).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)}
              className={`min-h-[44px] rounded-full px-4 text-xs font-extrabold cursor-pointer ${filter === f ? 'bg-slate-900 text-white dark:bg-orange-600' : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'}`}>
              {f === 'all' ? L('सर्व', 'सभी', 'All') : statusLabel(f)}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className={`${cardCls} text-center py-10 text-sm font-semibold text-slate-500 dark:text-slate-400`}>
          {L('अजून कामे नाहीत. वरून पहिले ग्राहक काम जोडा.', 'अभी काम नहीं है. ऊपर से पहला ग्राहक काम जोड़ें.', 'No works yet. Add your first customer work above.')}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {visible.map((w) => {
            const meta = STATUS_META.find((s) => s.id === w.status) || STATUS_META[0];
            const digits = waDigits(w.mobile);
            const msg = statusMessage(w);
            return (
              <article key={w.id} className={cardCls}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="font-black text-slate-900 dark:text-white truncate">{w.customerName}</h4>
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{w.service}</p>
                    <p className="text-[11px] font-bold text-slate-400 mt-0.5">{w.date}{w.mobile ? ` · ${w.mobile}` : ''} · {L('टोकन', 'टोकन', 'Token')} {w.id.slice(-6).toUpperCase()}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-black ${meta.cls}`}>{statusLabel(w.status)}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                  {[[L('एकूण', 'कुल', 'Total'), money(w.totalAmount)], [L('भरले', 'दिया', 'Paid'), money(w.advance)], [L('बाकी', 'बाकी', 'Pending'), money(pendingOf(w))]].map(([a, b]) => (
                    <div key={a} className="rounded-xl bg-slate-50 dark:bg-slate-800/70 py-2">
                      <p className="text-[10px] font-extrabold text-slate-500 dark:text-slate-400">{a}</p>
                      <p className="text-sm font-black text-slate-900 dark:text-white">{b}</p>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <select aria-label={L('स्थिती बदला', 'स्थिति बदलें', 'Change status')} value={w.status}
                    onChange={(e) => setWorks((prev) => prev.map((x) => (x.id === w.id ? { ...x, status: e.target.value as WorkStatus } : x)))}
                    className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs font-extrabold cursor-pointer">
                    {STATUS_META.map((s) => <option key={s.id} value={s.id}>{statusLabel(s.id)}</option>)}
                  </select>
                  <button type="button" onClick={() => void copyText(msg, (v) => setCopiedId(v ? w.id : null))}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white px-3 text-xs font-extrabold cursor-pointer">
                    {copiedId === w.id ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    {L('मेसेज कॉपी', 'संदेश कॉपी', 'Copy message')}
                  </button>
                  <a href={digits.length === 10 ? `https://wa.me/91${digits}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`}
                    target="_blank" rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3 text-xs font-extrabold">
                    <MessageCircle className="w-4 h-4" /> WhatsApp
                  </a>
                  <button type="button" onClick={() => printToken(w)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 text-xs font-extrabold cursor-pointer">
                    <Printer className="w-4 h-4" /> {L('टोकन प्रिंट', 'टोकन प्रिंट', 'Print token')}
                  </button>
                  <button type="button" onClick={() => startEdit(w)} aria-label={L('बदला', 'बदलें', 'Edit')}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 cursor-pointer">
                    <Pencil className="w-4 h-4" />
                  </button>
                  {confirmDeleteId === w.id ? (
                    <button type="button" onClick={() => { setWorks((prev) => prev.filter((x) => x.id !== w.id)); setConfirmDeleteId(null); }}
                      className="inline-flex min-h-[44px] items-center rounded-xl bg-red-600 text-white px-3 text-xs font-extrabold cursor-pointer">
                      {L('नक्की हटवा?', 'पक्का हटाएं?', 'Confirm delete?')}
                    </button>
                  ) : (
                    <button type="button" onClick={() => setConfirmDeleteId(w.id)} aria-label={L('हटवा', 'हटाएं', 'Delete')}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-red-200 text-red-600 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ================= Deadline / आठवण ================= */
export const DeadlineRemindersTool: React.FC = () => {
  const { lang } = useLanguage();
  const L = (mr: string, hi: string, en: string) => (lang === 'en' ? en : lang === 'hi' ? hi : mr);
  const [items, setItems] = useState<DeadlineReminder[]>(() => loadReminders());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', date: todayIso(), customerName: '', note: '' });

  useEffect(() => {
    saveReminders(items);
  }, [items]);

  const sorted = useMemo(() => [...items].sort((a, b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date)), [items]);
  const today = todayIso();
  const daysLeft = (date: string) => Math.round((new Date(`${date}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / 86400000);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.date) return;
    const entry: DeadlineReminder = {
      id: editingId || `r_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: form.title.trim(), date: form.date,
      customerName: form.customerName.trim() || undefined,
      note: form.note.trim() || undefined,
      done: editingId ? (items.find((i) => i.id === editingId)?.done ?? false) : false
    };
    setItems((prev) => (editingId ? prev.map((i) => (i.id === editingId ? entry : i)) : [entry, ...prev]));
    setEditingId(null);
    setForm({ title: '', date: todayIso(), customerName: '', note: '' });
  };

  return (
    <div className="space-y-4">
      <form onSubmit={save} className={cardCls}>
        <h3 className="flex items-center gap-2 text-base font-black text-slate-900 dark:text-white mb-3">
          <BellRing className="w-5 h-5 text-orange-500" />
          {editingId ? L('आठवण बदला', 'रिमाइंडर बदलें', 'Edit reminder') : L('नवीन Deadline / आठवण जोडा', 'नया Deadline / रिमाइंडर जोड़ें', 'Add deadline / reminder')}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="sm:col-span-2"><label className={labelCls}>{L('काम / योजना *', 'काम / योजना *', 'Work / scheme *')}</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputCls} placeholder={L('उदा. MahaDBT फॉर्म शेवटची तारीख', 'उदा. MahaDBT फॉर्म अंतिम तिथि', 'e.g. MahaDBT form last date')} /></div>
          <div><label className={labelCls}>{L('तारीख *', 'तिथि *', 'Date *')}</label>
            <input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={inputCls} /></div>
          <div><label className={labelCls}>{L('ग्राहक (ऐच्छिक)', 'ग्राहक (वैकल्पिक)', 'Customer (optional)')}</label>
            <input value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className={inputCls} /></div>
          <div className="sm:col-span-2 lg:col-span-4"><label className={labelCls}>{L('टीप (ऐच्छिक)', 'नोट (वैकल्पिक)', 'Note (optional)')}</label>
            <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className={inputCls} /></div>
        </div>
        <div className="flex gap-2 mt-4">
          <button type="submit" className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 text-white px-5 text-sm font-extrabold cursor-pointer">
            <Plus className="w-4 h-4" /> {editingId ? L('सेव्ह करा', 'सेव करें', 'Save') : L('आठवण जोडा', 'रिमाइंडर जोड़ें', 'Add reminder')}
          </button>
          {editingId && <button type="button" onClick={() => { setEditingId(null); setForm({ title: '', date: todayIso(), customerName: '', note: '' }); }} className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 px-4 text-sm font-bold cursor-pointer">{L('रद्द', 'रद्द', 'Cancel')}</button>}
        </div>
        <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">{L('आठवणी फक्त या डिव्हाइसवर राहतात; होम डॅशबोर्डवर जवळ आलेल्या आठवणी दिसतील.', 'रिमाइंडर केवल इस डिवाइस पर रहते हैं; होम डैशबोर्ड पर पास आए रिमाइंडर दिखेंगे.', 'Reminders stay on this device; due ones show on the home dashboard.')}</p>
      </form>

      {sorted.length === 0 ? (
        <div className={`${cardCls} text-center py-10 text-sm font-semibold text-slate-500 dark:text-slate-400`}>
          {L('अजून आठवणी नाहीत. योजना/फॉर्मची शेवटची तारीख इथे जोडा.', 'अभी रिमाइंडर नहीं है. योजना/फॉर्म की अंतिम तिथि यहां जोड़ें.', 'No reminders yet. Add a scheme/form last date here.')}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {sorted.map((item) => {
            const d = daysLeft(item.date);
            const tone = item.done
              ? 'border-slate-200 dark:border-slate-800 opacity-70'
              : d < 0 ? 'border-red-400 bg-red-50 dark:bg-red-950/30'
              : d <= 3 ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/30'
              : 'border-slate-200 dark:border-slate-800';
            const badge = item.done ? L('पूर्ण', 'पूर्ण', 'Done')
              : d < 0 ? `${L('उशीर', 'देरी', 'Overdue')} ${Math.abs(d)} ${L('दिवस', 'दिन', 'days')}`
              : d === 0 ? L('आजच!', 'आज ही!', 'Today!')
              : `${d} ${L('दिवस बाकी', 'दिन बाकी', 'days left')}`;
            return (
              <article key={item.id} className={`${cardCls} ${tone}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className={`font-black text-slate-900 dark:text-white ${item.done ? 'line-through' : ''}`}>{item.title}</h4>
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                      <CalendarDays className="w-4 h-4" /> {item.date}{item.customerName ? ` · ${item.customerName}` : ''}
                    </p>
                    {item.note && <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{item.note}</p>}
                  </div>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-black ${item.done ? 'bg-slate-200 text-slate-700' : d < 0 ? 'bg-red-600 text-white' : d <= 3 ? 'bg-amber-500 text-white' : 'bg-sky-100 text-sky-800'}`}>{badge}</span>
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  <button type="button" onClick={() => setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, done: !i.done } : i)))}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-3 text-xs font-extrabold cursor-pointer">
                    <Check className="w-4 h-4" /> {item.done ? L('पुन्हा उघडा', 'फिर खोलें', 'Reopen') : L('पूर्ण करा', 'पूर्ण करें', 'Mark done')}
                  </button>
                  <button type="button" onClick={() => { setEditingId(item.id); setForm({ title: item.title, date: item.date, customerName: item.customerName || '', note: item.note || '' }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 cursor-pointer" aria-label={L('बदला', 'बदलें', 'Edit')}>
                    <Pencil className="w-4 h-4" />
                  </button>
                  {confirmDeleteId === item.id ? (
                    <button type="button" onClick={() => { setItems((prev) => prev.filter((i) => i.id !== item.id)); setConfirmDeleteId(null); }}
                      className="min-h-[44px] rounded-xl bg-red-600 text-white px-3 text-xs font-extrabold cursor-pointer">{L('नक्की हटवा?', 'पक्का हटाएं?', 'Confirm delete?')}</button>
                  ) : (
                    <button type="button" onClick={() => setConfirmDeleteId(item.id)} className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-red-200 text-red-600 cursor-pointer" aria-label={L('हटवा', 'हटाएं', 'Delete')}>
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ================= Portal photo/signature presets ================= */
interface PortalPreset { id: string; name: string; kind: string; width: number; height: number; maxKb: number }
const PORTAL_PRESETS: PortalPreset[] = [
  { id: 'mahadbt-photo', name: 'MahaDBT — फोटो', kind: 'Photo', width: 200, height: 230, maxKb: 50 },
  { id: 'mahadbt-sign', name: 'MahaDBT — सही', kind: 'Signature', width: 200, height: 100, maxKb: 50 },
  { id: 'aaple-photo', name: 'Aaple Sarkar — फोटो', kind: 'Photo', width: 200, height: 230, maxKb: 100 },
  { id: 'aaple-sign', name: 'Aaple Sarkar — सही', kind: 'Signature', width: 200, height: 100, maxKb: 100 },
  { id: 'ssc-photo', name: 'SSC — फोटो', kind: 'Photo', width: 200, height: 230, maxKb: 50 },
  { id: 'ssc-sign', name: 'SSC — सही', kind: 'Signature', width: 140, height: 60, maxKb: 30 },
  { id: 'upsc-photo', name: 'UPSC — फोटो', kind: 'Photo', width: 350, height: 350, maxKb: 300 },
  { id: 'upsc-sign', name: 'UPSC — सही', kind: 'Signature', width: 350, height: 350, maxKb: 300 },
  { id: 'pan-photo', name: 'PAN — फोटो', kind: 'Photo', width: 276, height: 354, maxKb: 50 },
  { id: 'pan-sign', name: 'PAN — सही', kind: 'Signature', width: 354, height: 177, maxKb: 50 },
  { id: 'aadhaar-photo', name: 'Aadhaar / PVC — फोटो', kind: 'Photo', width: 413, height: 531, maxKb: 100 },
  { id: 'passport-photo', name: 'Passport Size — फोटो', kind: 'Photo', width: 413, height: 531, maxKb: 100 }
];

export const PortalPhotoPresetsTool: React.FC = () => {
  const { lang } = useLanguage();
  const L = (mr: string, hi: string, en: string) => (lang === 'en' ? en : lang === 'hi' ? hi : mr);
  const [presetId, setPresetId] = useState(PORTAL_PRESETS[0].id);
  const [width, setWidth] = useState(String(PORTAL_PRESETS[0].width));
  const [height, setHeight] = useState(String(PORTAL_PRESETS[0].height));
  const [maxKb, setMaxKb] = useState(String(PORTAL_PRESETS[0].maxKb));
  const [srcUrl, setSrcUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [result, setResult] = useState<{ url: string; kb: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const pickPreset = (id: string) => {
    const p = PORTAL_PRESETS.find((x) => x.id === id) || PORTAL_PRESETS[0];
    setPresetId(id);
    setWidth(String(p.width)); setHeight(String(p.height)); setMaxKb(String(p.maxKb));
    setResult(null);
  };

  const loadFile = (file?: File | null) => {
    if (!file) return;
    setFileName(file.name);
    setResult(null);
    const reader = new FileReader();
    reader.onload = () => setSrcUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const process = async () => {
    if (!srcUrl) return;
    setBusy(true);
    try {
      const w = Math.max(20, Math.round(Number(width) || 200));
      const h = Math.max(20, Math.round(Number(height) || 230));
      const targetBytes = Math.max(5, Number(maxKb) || 50) * 1024;
      const img = new Image();
      await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error('image')); img.src = srcUrl; });
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      let quality = 0.92;
      let blob: Blob | null = null;
      for (let i = 0; i < 14; i += 1) {
        blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
        if (!blob || blob.size <= targetBytes || quality <= 0.12) break;
        quality -= 0.07;
      }
      if (blob) setResult({ url: URL.createObjectURL(blob), kb: Math.max(1, Math.round(blob.size / 1024)) });
    } finally { setBusy(false); }
  };

  const preset = PORTAL_PRESETS.find((p) => p.id === presetId) || PORTAL_PRESETS[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className={cardCls}>
        <h3 className="text-base font-black text-slate-900 dark:text-white mb-1">{L('Portal फोटो / सही साईझ Presets', 'Portal फोटो / हस्ताक्षर साइज़ Presets', 'Portal photo / signature size presets')}</h3>
        <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 mb-3">
          {L('हे सामान्य वापरातील presets आहेत — अपलोड करण्यापूर्वी संबंधित portal वरची सध्याची अट तपासा. खाली आकार व KB स्वतः बदलताही येईल.',
            'ये सामान्य उपयोग के presets हैं — अपलोड से पहले संबंधित portal की वर्तमान शर्त जांचें. नीचे आकार व KB बदल भी सकते हैं.',
            'These are common presets — check the portal’s current requirement before uploading. Width/height/KB below are editable.')}
        </p>
        <div className="flex flex-wrap gap-1.5 mb-4">
          {PORTAL_PRESETS.map((p) => (
            <button key={p.id} type="button" onClick={() => pickPreset(p.id)}
              className={`min-h-[44px] rounded-full px-3.5 text-xs font-extrabold cursor-pointer ${presetId === p.id ? 'bg-orange-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700'}`}>
              {p.name} · {p.width}×{p.height} · {p.maxKb}KB
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div><label className={labelCls}>{L('रुंदी (px)', 'चौड़ाई (px)', 'Width (px)')}</label><input value={width} onChange={(e) => setWidth(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" className={inputCls} /></div>
          <div><label className={labelCls}>{L('उंची (px)', 'ऊंचाई (px)', 'Height (px)')}</label><input value={height} onChange={(e) => setHeight(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" className={inputCls} /></div>
          <div><label className={labelCls}>{L('जास्तीत जास्त KB', 'अधिकतम KB', 'Max KB')}</label><input value={maxKb} onChange={(e) => setMaxKb(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" className={inputCls} /></div>
        </div>
        <button type="button" disabled={!srcUrl || busy} onClick={() => void process()}
          className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 text-white text-sm font-extrabold disabled:opacity-40 cursor-pointer">
          {busy ? L('तयार होत आहे…', 'तैयार हो रहा है…', 'Processing…') : `${preset.name} — ${L('साईझ तयार करा', 'साइज़ तैयार करें', 'Resize now')}`}
        </button>
        {result && (
          <div className="mt-4 flex items-center gap-4">
            <img src={result.url} alt={preset.name} className="max-h-36 rounded-xl border border-slate-200 dark:border-slate-700 bg-white" />
            <div>
              <p className="text-sm font-black text-emerald-700 dark:text-emerald-400">{width}×{height}px · {result.kb} KB</p>
              <a href={result.url} download={`${preset.id}-${width}x${height}.jpg`}
                className="mt-2 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white px-4 text-xs font-extrabold">
                <Download className="w-4 h-4" /> JPG {L('डाउनलोड', 'डाउनलोड', 'Download')}
              </a>
            </div>
          </div>
        )}
      </div>

      <button type="button" onClick={() => fileRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); loadFile(e.dataTransfer.files?.[0]); }}
        className={`min-h-[320px] rounded-3xl border-2 border-dashed p-5 grid place-items-center text-center cursor-pointer transition-colors ${dragOver ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/30' : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900'}`}>
        {srcUrl ? (
          <span>
            <img src={srcUrl} alt={fileName} className="max-h-[380px] mx-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white" />
            <span className="block mt-3 text-xs font-extrabold text-slate-600 dark:text-slate-300">{fileName} · {L('बदलण्यासाठी click करा', 'बदलने के लिए click करें', 'Click to change')}</span>
          </span>
        ) : (
          <span>
            <Upload className="w-12 h-12 mx-auto text-orange-500" />
            <span className="block mt-3 text-lg font-black text-slate-900 dark:text-white">{L('फोटो / सही इथे अपलोड करा', 'फोटो / हस्ताक्षर यहां अपलोड करें', 'Upload photo / signature here')}</span>
            <span className="block mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">{L('या box वर click करा किंवा फाईल drag करून सोडा (JPG/PNG/WEBP)', 'इस box पर click करें या फाइल drag करके छोड़ें (JPG/PNG/WEBP)', 'Click this box or drag & drop a file (JPG/PNG/WEBP)')}</span>
          </span>
        )}
      </button>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => loadFile(e.target.files?.[0])} />
    </div>
  );
};

/* ================= Quick QR ================= */
export const QuickQrGeneratorTool: React.FC = () => {
  const { lang } = useLanguage();
  const L = (mr: string, hi: string, en: string) => (lang === 'en' ? en : lang === 'hi' ? hi : mr);
  const [mode, setMode] = useState<'text' | 'upi'>('text');
  const [text, setText] = useState('');
  const [upiId, setUpiId] = useState('');
  const [payee, setPayee] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [qrUrl, setQrUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const content = useMemo(() => {
    if (mode === 'text') return text.trim();
    if (!upiId.trim()) return '';
    const params = new URLSearchParams({ pa: upiId.trim(), cu: 'INR' });
    if (payee.trim()) params.set('pn', payee.trim());
    if (amount.trim()) params.set('am', amount.trim());
    if (note.trim()) params.set('tn', note.trim());
    return `upi://pay?${params.toString()}`;
  }, [mode, text, upiId, payee, amount, note]);

  useEffect(() => {
    let alive = true;
    if (!content) { setQrUrl(''); return; }
    QRCode.toDataURL(content, { width: 720, margin: 2, errorCorrectionLevel: 'M' })
      .then((url) => { if (alive) setQrUrl(url); })
      .catch(() => { if (alive) setQrUrl(''); });
    return () => { alive = false; };
  }, [content]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className={cardCls}>
        <h3 className="flex items-center gap-2 text-base font-black text-slate-900 dark:text-white mb-3">
          <QrCode className="w-5 h-5 text-orange-500" /> {L('झटपट QR जनरेटर', 'झटपट QR जनरेटर', 'Quick QR generator')}
        </h3>
        <div className="flex gap-2 mb-4">
          {([['text', L('मजकूर / लिंक', 'टेक्स्ट / लिंक', 'Text / link')], ['upi', 'UPI पेमेंट']] as const).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setMode(id)}
              className={`min-h-[44px] rounded-full px-4 text-xs font-extrabold cursor-pointer ${mode === id ? 'bg-orange-600 text-white' : 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700'}`}>
              {label}
            </button>
          ))}
        </div>
        {mode === 'text' ? (
          <div>
            <label className={labelCls}>{L('मजकूर, लिंक, मोबाईल किंवा WhatsApp लिंक', 'टेक्स्ट, लिंक, मोबाइल या WhatsApp लिंक', 'Text, link, mobile or WhatsApp link')}</label>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} className={inputCls} placeholder="https://mauliservices.in" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2"><label className={labelCls}>UPI ID *</label>
              <input value={upiId} onChange={(e) => setUpiId(e.target.value)} className={inputCls} placeholder="name@okhdfcbank" /></div>
            <div><label className={labelCls}>{L('नाव', 'नाम', 'Payee name')}</label>
              <input value={payee} onChange={(e) => setPayee(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>{L('रक्कम ₹ (ऐच्छिक)', 'रकम ₹ (वैकल्पिक)', 'Amount ₹ (optional)')}</label>
              <input value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} inputMode="decimal" className={inputCls} /></div>
            <div className="sm:col-span-2"><label className={labelCls}>{L('टीप (ऐच्छिक)', 'नोट (वैकल्पिक)', 'Note (optional)')}</label>
              <input value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} /></div>
          </div>
        )}
        {content && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <code className="flex-1 min-w-[180px] break-all rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300">{content}</code>
            <button type="button" onClick={() => void copyText(content, setCopied)} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 text-xs font-extrabold cursor-pointer">
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />} {L('कॉपी', 'कॉपी', 'Copy')}
            </button>
          </div>
        )}
      </div>
      <div className={`${cardCls} grid place-items-center text-center min-h-[320px]`}>
        {qrUrl ? (
          <div>
            <img src={qrUrl} alt="QR" className="w-64 h-64 max-w-full mx-auto rounded-2xl border border-slate-200 bg-white p-2" />
            <a href={qrUrl} download="mauliservices-qr.png" className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 text-white px-5 text-sm font-extrabold">
              <Download className="w-4 h-4" /> PNG {L('डाउनलोड', 'डाउनलोड', 'Download')}
            </a>
          </div>
        ) : (
          <div className="text-slate-400">
            <QrCode className="w-16 h-16 mx-auto" />
            <p className="mt-3 text-sm font-bold">{L('मजकूर किंवा UPI ID टाका, QR इथे तयार होईल.', 'टेक्स्ट या UPI ID लिखें, QR यहां बनेगा.', 'Enter text or a UPI ID and the QR will appear here.')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

