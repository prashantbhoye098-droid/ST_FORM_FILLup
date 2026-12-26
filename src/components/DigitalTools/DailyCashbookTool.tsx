import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Plus,
  TrendingUp,
  TrendingDown,
  Wallet,
  Users,
  Download,
  Upload,
  Printer,
  Trash2,
  Check,
  Search,
  Send,
  Copy,
  MessageCircle,
  Sparkles,
  CheckCircle2,
  IndianRupee
} from 'lucide-react';

type TxType = 'income' | 'expense';
type PayMode = 'cash' | 'upi' | 'credit';
type RangeFilter = 'today' | 'week' | 'month' | 'all';
type WaTemplateKind = 'polite' | 'urgent' | 'receipt';

interface CashbookEntry {
  id: string;
  date: string; // YYYY-MM-DD
  time: string;
  type: TxType;
  category: string;
  description: string;
  customerName: string;
  mobile: string;
  amount: number;
  mode: PayMode;
}

interface UdharPayment {
  id: string;
  date: string;
  amount: number;
  mode: 'cash' | 'upi';
}

interface UdharRecord {
  id: string;
  customerName: string;
  mobile: string;
  service: string;
  totalAmount: number;
  paidAmount: number;
  date: string;
  dueDate: string;
  notes: string;
  payments: UdharPayment[];
}

const STORAGE_KEY = 'mauli_daily_cashbook_v1';

const INCOME_PRESETS = [
  { label: 'झेरॉक्स / प्रिंट', amt: 20 },
  { label: 'लॅमिनेशन', amt: 30 },
  { label: 'पासपोर्ट फोटो', amt: 60 },
  { label: 'PVC कार्ड', amt: 50 },
  { label: 'ऑनलाईन फॉर्म', amt: 100 },
  { label: 'पॅन कार्ड', amt: 200 },
  { label: 'दाखला / अर्ज', amt: 150 },
  { label: 'स्कॅन / PDF', amt: 30 }
];

const EXPENSE_PRESETS = [
  { label: 'A4 पेपर बंडल', amt: 260 },
  { label: 'शाई / टोनर', amt: 450 },
  { label: 'वीजबिल', amt: 1200 },
  { label: 'चहा / नाष्टा', amt: 50 },
  { label: 'इंटरनेट रिचार्ज', amt: 500 },
  { label: 'दुकान भाडे', amt: 4000 }
];

const todayIso = () => new Date().toISOString().slice(0, 10);
const nowTime = () =>
  new Date().toLocaleTimeString('mr-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

export const DailyCashbookTool: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'ledger' | 'udhar'>('ledger');
  const [shopName, setShopName] = useState<string>('माऊली डिजिटल सेवा केंद्र');
  const [shopUpi, setShopUpi] = useState<string>('');
  const [entries, setEntries] = useState<CashbookEntry[]>([]);
  const [udhars, setUdhars] = useState<UdharRecord[]>([]);
  const [rangeFilter, setRangeFilter] = useState<RangeFilter>('today');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [toast, setToast] = useState<string>('');

  // New Entry Form
  const [txType, setTxType] = useState<TxType>('income');
  const [category, setCategory] = useState<string>('ऑनलाईन फॉर्म');
  const [description, setDescription] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [mobile, setMobile] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [mode, setMode] = useState<PayMode>('upi');
  const [date, setDate] = useState<string>(todayIso());

  // New Udhar Form
  const [uName, setUName] = useState<string>('');
  const [uMobile, setUMobile] = useState<string>('');
  const [uService, setUService] = useState<string>('');
  const [uTotal, setUTotal] = useState<string>('');
  const [uPaid, setUPaid] = useState<string>('');
  const [uDue, setUDue] = useState<string>('');
  const [uNotes, setUNotes] = useState<string>('');
  const [udharFilter, setUdharFilter] = useState<'pending' | 'settled' | 'all'>('pending');
  const [payModalId, setPayModalId] = useState<string | null>(null);
  const [payInputAmt, setPayInputAmt] = useState<string>('');
  const [payInputMode, setPayInputMode] = useState<'cash' | 'upi'>('upi');
  const [waModalRecord, setWaModalRecord] = useState<UdharRecord | null>(null);
  const [waKind, setWaKind] = useState<WaTemplateKind>('polite');
  const [copiedKey, setCopiedKey] = useState<string>('');

  const restoreInputRef = useRef<HTMLInputElement>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  // Load saved state
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.entries)) setEntries(parsed.entries);
        if (Array.isArray(parsed.udhars)) setUdhars(parsed.udhars);
        if (typeof parsed.shopName === 'string') setShopName(parsed.shopName);
        if (typeof parsed.shopUpi === 'string') setShopUpi(parsed.shopUpi);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Persist state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ entries, udhars, shopName, shopUpi }));
    } catch {
      // ignore storage errors
    }
  }, [entries, udhars, shopName, shopUpi]);

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) return;

    const newEntry: CashbookEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: date || todayIso(),
      time: nowTime(),
      type: txType,
      category: category.trim() || (txType === 'income' ? 'सेवा उत्पन्न' : 'दुकान खर्च'),
      description: description.trim(),
      customerName: customerName.trim(),
      mobile: mobile.replace(/\D/g, '').slice(-10),
      amount: Math.round(num * 100) / 100,
      mode
    };

    setEntries((prev) => [newEntry, ...prev]);

    // Automatically mirror Credit income into Udhar Khata!
    if (txType === 'income' && mode === 'credit' && customerName.trim()) {
      const newUdhar: UdharRecord = {
        id: `u-${Date.now()}`,
        customerName: customerName.trim(),
        mobile: mobile.replace(/\D/g, '').slice(-10),
        service: description.trim() || category.trim() || 'ऑनलाईन सेवा',
        totalAmount: Math.round(num),
        paidAmount: 0,
        date: date || todayIso(),
        dueDate: '',
        notes: 'कॅशबुकमधून जोडलेली उधारी',
        payments: []
      };
      setUdhars((prev) => [newUdhar, ...prev]);
      notify('नोंद जमा झाली आणि उधारी वहीत आपोआप जोडली गेली!');
    } else {
      notify(txType === 'income' ? 'जमा नोंद यशस्वीरित्या सेव्ह झाली!' : 'खर्च नोंद यशस्वीरित्या सेव्ह झाली!');
    }

    setDescription('');
    setCustomerName('');
    setMobile('');
    setAmount('');
  };

  const handleAddUdhar = (e: React.FormEvent) => {
    e.preventDefault();
    const total = Number(uTotal);
    const paid = Math.max(0, Number(uPaid) || 0);
    if (!uName.trim() || !Number.isFinite(total) || total <= 0) return;

    const record: UdharRecord = {
      id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      customerName: uName.trim(),
      mobile: uMobile.replace(/\D/g, '').slice(-10),
      service: uService.trim() || 'सायबर कॅफे सेवा',
      totalAmount: Math.round(total),
      paidAmount: Math.min(Math.round(total), Math.round(paid)),
      date: todayIso(),
      dueDate: uDue,
      notes: uNotes.trim(),
      payments:
        paid > 0
          ? [{ id: `p-${Date.now()}`, date: todayIso(), amount: Math.round(paid), mode: 'cash' }]
          : []
    };
    setUdhars((prev) => [record, ...prev]);
    setUName('');
    setUMobile('');
    setUService('');
    setUTotal('');
    setUPaid('');
    setUDue('');
    setUNotes('');
    notify('ग्राहकाची उधारी वहीत नोंद झाली!');
  };

  const handleRecordPayment = (rec: UdharRecord) => {
    const val = Number(payInputAmt);
    if (!Number.isFinite(val) || val <= 0) return;
    const remaining = Math.max(0, rec.totalAmount - rec.paidAmount);
    const addAmt = Math.min(remaining, Math.round(val));
    if (addAmt <= 0) return;

    setUdhars((prev) =>
      prev.map((item) =>
        item.id === rec.id
          ? {
              ...item,
              paidAmount: item.paidAmount + addAmt,
              payments: [
                ...item.payments,
                { id: `p-${Date.now()}`, date: todayIso(), amount: addAmt, mode: payInputMode }
              ]
            }
          : item
      )
    );

    // Also add collected amount into Daily Cashbook income
    setEntries((prev) => [
      {
        id: `${Date.now()}-col`,
        date: todayIso(),
        time: nowTime(),
        type: 'income',
        category: 'उधारी वसुली',
        description: `${rec.service} (बाकी रक्कम जमा)`,
        customerName: rec.customerName,
        mobile: rec.mobile,
        amount: addAmt,
        mode: payInputMode
      },
      ...prev
    ]);

    setPayModalId(null);
    setPayInputAmt('');
    notify(`₹${addAmt} जमा झाले व आजच्या कॅशबुकमध्ये जोडले गेले!`);
  };

  const filteredEntries = useMemo(() => {
    const now = new Date();
    const today = todayIso();
    const weekAgo = new Date(now);
    weekAgo.setDate(now.getDate() - 6);
    const weekIso = weekAgo.toISOString().slice(0, 10);
    const monthPrefix = today.slice(0, 7);
    const q = searchQuery.trim().toLowerCase();

    return entries.filter((e) => {
      if (rangeFilter === 'today' && e.date !== today) return false;
      if (rangeFilter === 'week' && e.date < weekIso) return false;
      if (rangeFilter === 'month' && !e.date.startsWith(monthPrefix)) return false;
      if (!q) return true;
      return (
        e.category.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.customerName.toLowerCase().includes(q) ||
        e.mobile.includes(q)
      );
    });
  }, [entries, rangeFilter, searchQuery]);

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    let cashIn = 0;
    let upiIn = 0;
    let creditIn = 0;

    filteredEntries.forEach((e) => {
      if (e.type === 'income') {
        income += e.amount;
        if (e.mode === 'cash') cashIn += e.amount;
        else if (e.mode === 'upi') upiIn += e.amount;
        else creditIn += e.amount;
      } else {
        expense += e.amount;
      }
    });

    const totalUdharPending = udhars.reduce((acc, u) => acc + Math.max(0, u.totalAmount - u.paidAmount), 0);
    return {
      income,
      expense,
      profit: income - expense,
      cashIn,
      upiIn,
      creditIn,
      totalUdharPending
    };
  }, [filteredEntries, udhars]);

  const filteredUdhars = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return udhars.filter((u) => {
      const rem = u.totalAmount - u.paidAmount;
      if (udharFilter === 'pending' && rem <= 0) return false;
      if (udharFilter === 'settled' && rem > 0) return false;
      if (!q) return true;
      return (
        u.customerName.toLowerCase().includes(q) ||
        u.service.toLowerCase().includes(q) ||
        u.mobile.includes(q)
      );
    });
  }, [udhars, udharFilter, searchQuery]);

  const buildWaMessage = (rec: UdharRecord, kind: WaTemplateKind) => {
    const rem = Math.max(0, rec.totalAmount - rec.paidAmount);
    const upiLine = shopUpi.trim() ? `\n💳 UPI ID: ${shopUpi.trim()}` : '';
    if (kind === 'receipt') {
      return `🙏 नमस्कार ${rec.customerName} जी,\n\n*${shopName}* येथे आपले मनापासून स्वागत आहे!\n\n✅ *पेमेंट पोचपावती*\n• काम / सेवा: ${rec.service}\n• एकूण रक्कम: ₹${rec.totalAmount}\n• आजपर्यंत जमा: ₹${rec.paidAmount}\n• बाकी रक्कम: ₹${rem}${rem === 0 ? ' (पूर्ण जमा ✅)' : ''}\n• दिनांक: ${todayIso()}\n\nआपल्या विश्वासाबद्दल धन्यवाद! पुन्हा भेट द्या. 🌸`;
    }
    if (kind === 'urgent') {
      return `नमस्कार ${rec.customerName} जी,\n\n*${shopName}* कडून आपली महत्त्वाची आठवण.\n\nतुमच्या *${rec.service}* या कामाची *₹${rem}* ही रक्कम अद्याप प्रलंबित आहे (एकूण: ₹${rec.totalAmount}, जमा: ₹${rec.paidAmount})${rec.dueDate ? `, देय तारीख: ${rec.dueDate}` : ''}.\n\nकृपया शक्य तितक्या लवकर ही रक्कम जमा करून सहकार्य करावे.${upiLine}\n\nपेमेंट केल्यानंतर स्क्रीनशॉट पाठवा. धन्यवाद! 🙏`;
    }
    return `🙏 नमस्कार ${rec.customerName} जी,\n\n*${shopName}* मधून आपणास नम्र आठवण.\n\nआपल्या *${rec.service}* कामाचे *₹${rem}* बाकी आहेत (एकूण: ₹${rec.totalAmount}, जमा: ₹${rec.paidAmount}).\nसवडीनुसार दुकानात येऊन किंवा ऑनलाईन पेमेंट करून सहकार्य करावे.${upiLine}\n\nकाही शंका असल्यास कृपया याच नंबरवर कळवा. धन्यवाद! 😊`;
  };

  const buildDaySummaryWa = () => {
    const label =
      rangeFilter === 'today' ? 'आजचा' : rangeFilter === 'week' ? 'या आठवड्याचा' : rangeFilter === 'month' ? 'या महिन्याचा' : 'एकूण';
    return `📊 *${shopName} — ${label} हिशोब*\nदिनांक: ${todayIso()}\n\n💰 एकूण उत्पन्न: ₹${summary.income}\n  • रोख (Cash): ₹${summary.cashIn}\n  • ऑनलाईन (UPI): ₹${summary.upiIn}\n  • उधारी (Credit): ₹${summary.creditIn}\n\n💸 एकूण खर्च: ₹${summary.expense}\n📈 *निव्वळ नफा: ₹${summary.profit}*\n\n📒 एकूण येणे बाकी (उधारी वही): ₹${summary.totalUdharPending}`;
  };

  const exportCsv = () => {
    const header = ['दिनांक', 'वेळ', 'प्रकार', 'प्रवर्ग', 'तपशील', 'ग्राहक', 'मोबाईल', 'पद्धत', 'रक्कम'];
    const rows = entries.map((e) => [
      e.date,
      e.time,
      e.type === 'income' ? 'जमा' : 'खर्च',
      e.category,
      e.description.replace(/,/g, ' '),
      e.customerName.replace(/,/g, ' '),
      e.mobile,
      e.mode.toUpperCase(),
      e.amount
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mauli_cashbook_${todayIso()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('Excel / CSV फाईल डाउनलोड झाली!');
  };

  const exportJsonBackup = () => {
    const payload = JSON.stringify({ shopName, shopUpi, entries, udhars, exportedAt: new Date().toISOString() }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mauli_cashbook_backup_${todayIso()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('संपूर्ण बॅकअप JSON फाईल सेव्ह झाली!');
  };

  const handleRestoreJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (Array.isArray(parsed.entries)) setEntries(parsed.entries);
        if (Array.isArray(parsed.udhars)) setUdhars(parsed.udhars);
        if (typeof parsed.shopName === 'string') setShopName(parsed.shopName);
        if (typeof parsed.shopUpi === 'string') setShopUpi(parsed.shopUpi);
        notify('बॅकअप यशस्वीरित्या रिस्टोअर झाला!');
      } catch {
        notify('चुकीची बॅकअप फाईल — कृपया वैध JSON निवडा.');
      }
    };
    reader.readAsText(file);
  };

  const copyText = (text: string, key: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 2200);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="no-print bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-md">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-400/20 text-xs font-semibold text-emerald-200">
            <Sparkles className="w-3.5 h-3.5" />
            <span>स्मार्ट कॅशबुक + उधारी वही + रेडीमेड WhatsApp मेसेज</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            दैनिक कॅशबुक व ग्राहक उधारी खातेवही
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100/90 max-w-2xl">
            रोख (Cash), UPI आणि उधारी (Credit) चा अचूक रोजचा हिशोब ठेवा. डेटा तुमच्या ब्राउझरमध्ये सुरक्षितपणे सेव्ह राहतो — कधीही Excel/CSV, PDF प्रिंट किंवा JSON बॅकअप घ्या!
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Excel / CSV</span>
          </button>
          <button
            type="button"
            onClick={exportJsonBackup}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>बॅकअप</span>
          </button>
          <button
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>रिस्टोअर</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>रिपोर्ट प्रिंट</span>
          </button>
          <input
            ref={restoreInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleRestoreJson(f);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-bold flex items-center gap-2 border border-emerald-500/40">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Shop Settings Strip */}
      <div className="no-print bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
        <div>
          <label className="block text-[10px] font-bold text-slate-500 mb-0.5">दुकानाचे नाव (WhatsApp व रिपोर्टवर दिसेल)</label>
          <input
            type="text"
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-500 mb-0.5">UPI ID (उधारी आठवण मेसेजसाठी ऐच्छिक)</label>
          <input
            type="text"
            value={shopUpi}
            onChange={(e) => setShopUpi(e.target.value)}
            placeholder="उदा. 9876543210@ybl"
            className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
          />
        </div>
        <div className="flex items-end gap-2">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(buildDaySummaryWa())}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>हिशोब WhatsApp करा</span>
          </a>
          <button
            type="button"
            onClick={() => copyText(buildDaySummaryWa(), 'summary')}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            title="हिशोब कॉपी करा"
          >
            {copiedKey === 'summary' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 p-4">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-700 dark:text-emerald-400">
            <span>एकूण उत्पन्न (जमा)</span>
            <TrendingUp className="w-4 h-4" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
            ₹{summary.income.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
            रोख ₹{summary.cashIn} · UPI ₹{summary.upiIn} · उधार ₹{summary.creditIn}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-900/60 p-4">
          <div className="flex items-center justify-between text-xs font-bold text-rose-700 dark:text-rose-400">
            <span>एकूण खर्च (नावे)</span>
            <TrendingDown className="w-4 h-4" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
            ₹{summary.expense.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">निवडलेल्या कालावधीतील</div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-blue-200 dark:border-blue-900/60 p-4">
          <div className="flex items-center justify-between text-xs font-bold text-blue-700 dark:text-blue-400">
            <span>निव्वळ नफा / शिल्लक</span>
            <Wallet className="w-4 h-4" />
          </div>
          <div className={`text-2xl font-extrabold mt-1 tabular-nums ${summary.profit >= 0 ? 'text-blue-700 dark:text-blue-400' : 'text-rose-600'}`}>
            ₹{summary.profit.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">उत्पन्न − खर्च</div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-200 dark:border-amber-900/60 p-4">
          <div className="flex items-center justify-between text-xs font-bold text-amber-700 dark:text-amber-400">
            <span>एकूण येणे बाकी (उधारी)</span>
            <Users className="w-4 h-4" />
          </div>
          <div className="text-2xl font-extrabold text-amber-700 dark:text-amber-400 mt-1 tabular-nums">
            ₹{summary.totalUdharPending.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {udhars.filter((u) => u.totalAmount - u.paidAmount > 0).length} ग्राहक बाकी
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-slate-200/80 dark:bg-slate-800 p-1 rounded-xl gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('ledger')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
              activeTab === 'ledger'
                ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            १. दैनिक उत्पन्न / खर्च वही
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('udhar')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
              activeTab === 'udhar'
                ? 'bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            २. ग्राहक उधारी खातेवही ({udhars.filter((u) => u.totalAmount - u.paidAmount > 0).length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="नाव, सेवा किंवा मोबाईल शोधा..."
              className="pl-8 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white w-52"
            />
          </div>
          {activeTab === 'ledger' && (
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-900">
              {([
                { id: 'today', label: 'आज' },
                { id: 'week', label: '७ दिवस' },
                { id: 'month', label: 'महिना' },
                { id: 'all', label: 'सर्व' }
              ] as Array<{ id: RangeFilter; label: string }>).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setRangeFilter(f.id)}
                  className={`px-3 py-2 text-xs font-bold cursor-pointer ${
                    rangeFilter === f.id
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* TAB 1: DAILY LEDGER */}
      {activeTab === 'ledger' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Quick Entry Form */}
          <form
            onSubmit={handleAddEntry}
            className="no-print lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm"
          >
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setTxType('income');
                  setCategory('ऑनलाईन फॉर्म');
                }}
                className={`py-2.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                  txType === 'income'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                + उत्पन्न (जमा)
              </button>
              <button
                type="button"
                onClick={() => {
                  setTxType('expense');
                  setCategory('A4 पेपर बंडल');
                  if (mode === 'credit') setMode('cash');
                }}
                className={`py-2.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                  txType === 'expense'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                − खर्च (नावे)
              </button>
            </div>

            {/* Quick Presets */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-500">झटपट निवडा:</div>
              <div className="flex flex-wrap gap-1.5">
                {(txType === 'income' ? INCOME_PRESETS : EXPENSE_PRESETS).map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setCategory(p.label);
                      setAmount(String(p.amt));
                    }}
                    className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    {p.label} ₹{p.amt}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">रक्कम (₹) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-extrabold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">दिनांक</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">प्रवर्ग / काम</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">पेमेंट पद्धत</label>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { id: 'cash', label: 'रोख' },
                  { id: 'upi', label: 'UPI' },
                  ...(txType === 'income' ? [{ id: 'credit', label: 'उधारी' }] : [])
                ] as Array<{ id: PayMode; label: string }>).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                      mode === m.id
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  ग्राहकाचे नाव {mode === 'credit' && '*'}
                </label>
                <input
                  type="text"
                  required={mode === 'credit'}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="नाव (ऐच्छिक)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">मोबाईल क्र.</label>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="१० अंकी"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">अधिक तपशील / नोट</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="उदा. जातीचा दाखला + स्कॅन"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              className={`w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-white text-xs font-extrabold shadow-sm cursor-pointer ${
                txType === 'income' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>{txType === 'income' ? 'जमा नोंद सेव्ह करा' : 'खर्च नोंद सेव्ह करा'}</span>
            </button>
          </form>

          {/* Entries Table */}
          <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="font-bold text-sm text-slate-900 dark:text-white">
                {shopName} — व्यवहार यादी ({filteredEntries.length})
              </div>
            </div>
            {filteredEntries.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">
                या कालावधीत कोणतीही नोंद नाही. डावीकडील फॉर्ममधून पहिली जमा किंवा खर्च नोंद जोडा!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold">
                    <tr>
                      <th className="px-3.5 py-2.5">दिनांक</th>
                      <th className="px-3.5 py-2.5">काम / तपशील</th>
                      <th className="px-3.5 py-2.5">ग्राहक</th>
                      <th className="px-3.5 py-2.5">पद्धत</th>
                      <th className="px-3.5 py-2.5 text-right">रक्कम</th>
                      <th className="no-print px-3.5 py-2.5 text-right">क्रिया</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredEntries.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-3.5 py-2.5 whitespace-nowrap">
                          <div className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">{item.date}</div>
                          <div className="text-[10px] text-slate-400">{item.time}</div>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <div className="font-bold text-slate-900 dark:text-white">{item.category}</div>
                          {item.description && <div className="text-[11px] text-slate-500">{item.description}</div>}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <div className="text-slate-800 dark:text-slate-200">{item.customerName || '—'}</div>
                          {item.mobile && <div className="text-[10px] text-slate-400 tabular-nums">{item.mobile}</div>}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              item.mode === 'upi'
                                ? 'bg-blue-100 text-blue-800'
                                : item.mode === 'credit'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {item.mode === 'upi' ? 'UPI' : item.mode === 'credit' ? 'उधारी' : 'रोख'}
                          </span>
                        </td>
                        <td
                          className={`px-3.5 py-2.5 text-right font-extrabold tabular-nums whitespace-nowrap ${
                            item.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {item.type === 'income' ? '+' : '−'}₹{item.amount.toLocaleString('en-IN')}
                        </td>
                        <td className="no-print px-3.5 py-2.5 text-right whitespace-nowrap">
                          {confirmDeleteId === item.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEntries((prev) => prev.filter((x) => x.id !== item.id));
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-1 rounded-md bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                              >
                                हटवा
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded-md bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer"
                              >
                                रद्द
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: UDHAR KHATA */}
      {activeTab === 'udhar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add Udhar Form */}
          <form
            onSubmit={handleAddUdhar}
            className="no-print lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3.5 shadow-sm"
          >
            <h3 className="font-extrabold text-sm text-amber-800 dark:text-amber-300">
              + नवीन ग्राहक उधारी नोंदवा
            </h3>
            <input
              type="text"
              required
              value={uName}
              onChange={(e) => setUName(e.target.value)}
              placeholder="ग्राहकाचे पूर्ण नाव *"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            />
            <input
              type="tel"
              value={uMobile}
              onChange={(e) => setUMobile(e.target.value)}
              placeholder="WhatsApp मोबाईल क्र. (१० अंकी)"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={uService}
              onChange={(e) => setUService(e.target.value)}
              placeholder="कामाचा तपशील (उदा. पॅन कार्ड, ७/१२)"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                required
                min={1}
                value={uTotal}
                onChange={(e) => setUTotal(e.target.value)}
                placeholder="एकूण ₹ *"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
              />
              <input
                type="number"
                min={0}
                value={uPaid}
                onChange={(e) => setUPaid(e.target.value)}
                placeholder="आगाऊ जमा ₹"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">देय तारीख (ऐच्छिक)</label>
              <input
                type="date"
                value={uDue}
                onChange={(e) => setUDue(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <input
              type="text"
              value={uNotes}
              onChange={(e) => setUNotes(e.target.value)}
              placeholder="टीप (ऐच्छिक)"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold cursor-pointer"
            >
              उधारी वहीत जोडा
            </button>
          </form>

          {/* Udhar List */}
          <div className="lg:col-span-8 space-y-3">
            <div className="no-print flex items-center gap-2">
              {([
                { id: 'pending', label: 'बाकी असलेले' },
                { id: 'settled', label: 'पूर्ण जमा' },
                { id: 'all', label: 'सर्व' }
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setUdharFilter(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                    udharFilter === t.id
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {filteredUdhars.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center text-xs text-slate-500">
                या विभागात कोणतीही उधारी नोंद नाही.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredUdhars.map((rec) => {
                  const rem = Math.max(0, rec.totalAmount - rec.paidAmount);
                  const isPaid = rem === 0;
                  return (
                    <div
                      key={rec.id}
                      className={`bg-white dark:bg-slate-900 rounded-2xl border p-4 space-y-3 ${
                        isPaid ? 'border-emerald-200 dark:border-emerald-900/50' : 'border-amber-200 dark:border-amber-900/50'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-sm text-slate-900 dark:text-white">{rec.customerName}</span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {isPaid ? 'पूर्ण जमा ✅' : `बाकी ₹${rem}`}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {rec.service} · {rec.date} {rec.mobile ? `· मो. ${rec.mobile}` : ''}
                            {rec.dueDate ? ` · देय: ${rec.dueDate}` : ''}
                          </div>
                        </div>
                        <div className="text-right tabular-nums">
                          <div className="text-xs text-slate-500">एकूण ₹{rec.totalAmount} · जमा ₹{rec.paidAmount}</div>
                          <div className={`text-base font-extrabold ${isPaid ? 'text-emerald-600' : 'text-amber-700'}`}>
                            {isPaid ? '₹0 बाकी' : `₹${rem} बाकी`}
                          </div>
                        </div>
                      </div>

                      <div className="no-print flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        {!isPaid && (
                          <button
                            type="button"
                            onClick={() => {
                              setPayModalId(payModalId === rec.id ? null : rec.id);
                              setPayInputAmt(String(rem));
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                          >
                            <IndianRupee className="w-3.5 h-3.5" />
                            <span>+ रक्कम जमा करा</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setWaModalRecord(rec);
                            setWaKind(isPaid ? 'receipt' : 'polite');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-xs font-bold cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>रेडीमेड WhatsApp मेसेज</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setUdhars((prev) => prev.filter((x) => x.id !== rec.id))}
                          className="ml-auto p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="नोंद हटवा"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Inline Partial Payment Form */}
                      {payModalId === rec.id && (
                        <div className="no-print bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl p-3 flex flex-wrap items-center gap-2">
                          <input
                            type="number"
                            min={1}
                            max={rem}
                            value={payInputAmt}
                            onChange={(e) => setPayInputAmt(e.target.value)}
                            className="w-28 px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                          />
                          <select
                            value={payInputMode}
                            onChange={(e) => setPayInputMode(e.target.value as 'cash' | 'upi')}
                            className="px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                          >
                            <option value="upi">UPI</option>
                            <option value="cash">रोख</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => handleRecordPayment(rec)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                          >
                            सेव्ह करा
                          </button>
                          <button
                            type="button"
                            onClick={() => setPayModalId(null)}
                            className="px-2.5 py-1.5 rounded-lg bg-white text-slate-600 text-xs font-semibold cursor-pointer"
                          >
                            रद्द
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Ready-made WhatsApp Message Modal */}
      {waModalRecord && (
        <div className="no-print fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                WhatsApp मेसेज निवडा ({waModalRecord.customerName})
              </h3>
              <button
                type="button"
                onClick={() => setWaModalRecord(null)}
                className="text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                बंद करा ✕
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {([
                { id: 'polite', label: 'नम्र आठवण' },
                { id: 'urgent', label: 'तातडीची आठवण' },
                { id: 'receipt', label: 'पोचपावती' }
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setWaKind(t.id)}
                  className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    waKind === t.id
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <textarea
              readOnly
              rows={9}
              value={buildWaMessage(waModalRecord, waKind)}
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white leading-relaxed"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => copyText(buildWaMessage(waModalRecord, waKind), 'modal')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                {copiedKey === 'modal' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>{copiedKey === 'modal' ? 'कॉपी झाले!' : 'कॉपी करा'}</span>
              </button>
              <a
                href={`https://wa.me/${
                  waModalRecord.mobile.length === 10 ? `91${waModalRecord.mobile}` : ''
                }?text=${encodeURIComponent(buildWaMessage(waModalRecord, waKind))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-extrabold"
              >
                <Send className="w-4 h-4" />
                <span>WhatsApp वर पाठवा</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
