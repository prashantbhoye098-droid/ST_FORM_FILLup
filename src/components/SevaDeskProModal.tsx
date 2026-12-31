import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Receipt,
  ClipboardList,
  Calculator,
  MessageSquareText,
  Plus,
  Trash2,
  Printer,
  Download,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  Briefcase,
  Search
} from 'lucide-react';

export type SevaDeskTab = 'ledger' | 'ratecard' | 'checklist' | 'calculators';

interface WorkEntry {
  id: string;
  date: string;
  customerName: string;
  mobile: string;
  service: string;
  amount: number;
  mode: 'UPI' | 'रोख' | 'बाकी';
  status: 'चालू' | 'पूर्ण';
  note?: string;
}

interface RateItem {
  id: string;
  name: string;
  price: string;
  note: string;
}

interface RateCardData {
  shopName: string;
  tagline: string;
  contactLine: string;
  footerNote: string;
  items: RateItem[];
}

interface ChecklistPreset {
  id: string;
  title: string;
  docs: string[];
}

const LEDGER_KEY = 'mauli_work_ledger_v1';
const RATECARD_KEY = 'mauli_rate_card_v1';

const DEFAULT_RATE_CARD: RateCardData = {
  shopName: 'डिजिटल सेवा केंद्र',
  tagline: 'सर्व शासकीय ऑनलाइन सेवा व डिजिटल प्रिंटिंग एकाच छताखाली',
  contactLine: '',
  footerNote: 'कृपया मूळ कागदपत्रे सोबत आणावीत. शासकीय शुल्क वेगळे असू शकते.',
  items: [
    { id: 'r1', name: 'आधार / पॅन स्मार्ट PVC कार्ड प्रिंट', price: '₹50', note: 'लॅमिनेटेड' },
    { id: 'r2', name: 'पासपोर्ट साईज फोटो (८ फोटो)', price: '₹50', note: 'तात्काळ प्रिंट' },
    { id: 'r3', name: 'नवीन पॅन कार्ड अर्ज (Form 49A)', price: '₹200', note: 'कागदपत्रांसह' },
    { id: 'r4', name: 'उत्पन्नाचा दाखला ऑनलाइन अर्ज', price: '₹100', note: 'प्रपत्र-अ सह' },
    { id: 'r5', name: 'जात प्रमाणपत्र (ST / OBC / SC / VJNT)', price: '₹150', note: 'स्कॅनिंगसह' },
    { id: 'r6', name: 'रहिवासी / डोमिसाईल दाखला अर्ज', price: '₹100', note: 'स्वघोषणापत्रासह' },
    { id: 'r7', name: 'A4 झेरॉक्स (काळा-पांढरा / रंगीत)', price: '₹2 / ₹10', note: 'प्रति पान' },
    { id: 'r8', name: 'दस्तऐवज लॅमिनेशन (A4 / ID)', price: '₹30 / ₹20', note: 'मजबूत शीट' },
    { id: 'r9', name: 'सरकारी / नोकरी ऑनलाइन फॉर्म भरणे', price: '₹100', note: 'अर्ज सादरीकरण' },
    { id: 'r10', name: 'PDF साईझ कमी / मर्ज / स्कॅनिंग', price: '₹20', note: 'प्रति काम' }
  ]
};

const CHECKLIST_PRESETS: ChecklistPreset[] = [
  {
    id: 'income',
    title: 'उत्पन्नाचा दाखला (प्रपत्र-अ)',
    docs: [
      'अर्जदाराचे आधार कार्ड',
      'रेशन कार्ड (पुढील व मागील पान)',
      'तलाठी यांचा उत्पन्न अहवाल / ७/१२ व ८-अ उतारा',
      'नोकरीत असल्यास फॉर्म १६ / पगार पावती',
      'अर्जदाराचा पासपोर्ट साईज फोटो'
    ]
  },
  {
    id: 'st_caste',
    title: 'अनुसूचित जमाती (ST) जात प्रमाणपत्र व वंशावळ',
    docs: [
      'अर्जदाराचा शाळा सोडल्याचा दाखला (LC) / बोनाफाईड',
      'वडील / आजोबांचा शाळा सोडल्याचा दाखला (१९५० पूर्वीचा पुरावा)',
      'रक्ताच्या नात्यातील जात वैधता प्रमाणपत्र (असल्यास)',
      '७/१२, ८-अ किंवा कोतवाल बुक नक्कल',
      'आधार कार्ड, रेशन कार्ड व नमुना ३ वंशावळ'
    ]
  },
  {
    id: 'obc_ncl',
    title: 'OBC / SC / VJNT जात दाखला व नॉन-क्रिमीलेअर',
    docs: [
      'अर्जदाराचा जन्म दाखला किंवा शाळा दाखला (LC)',
      'वडील / आजोबांचा जातीचा व वास्तव्याचा जुना पुरावा',
      'मागील सलग ३ वर्षांचे उत्पन्नाचे दाखले',
      'आधार कार्ड, रेशन कार्ड व फोटो'
    ]
  },
  {
    id: 'domicile',
    title: 'रहिवासी / अधिवास (Domicile) प्रमाणपत्र',
    docs: [
      'अर्जदाराचे आधार कार्ड व पासपोर्ट फोटो',
      'शाळा सोडल्याचा दाखला (LC) / जन्म दाखला',
      'मागील १५ वर्षांच्या वास्तव्याचा पुरावा (वीज बिल / रेशन कार्ड / ७/१२)',
      'स्वघोषणापत्र'
    ]
  },
  {
    id: 'pan',
    title: 'नवीन पॅन कार्ड व दुरुस्ती',
    docs: [
      'आधार कार्ड (नाव व जन्मतारीख अचूक असावी)',
      'जुन्या पॅन कार्डची प्रत (फक्त दुरुस्तीसाठी)',
      '२ रंगीत पासपोर्ट साईज फोटो',
      'काळ्या शाईने स्वाक्षरी'
    ]
  },
  {
    id: 'ladki_bahin',
    title: 'लाडकी बहीण योजना',
    docs: [
      'अर्जदार महिलेचे आधार कार्ड (बँक खात्याशी लिंक)',
      'रहिवासी दाखला किंवा जुने रेशन कार्ड / मतदान कार्ड',
      'पिवळे / केशरी रेशन कार्ड किंवा उत्पन्नाचा दाखला',
      'बँक पासबुक प्रत व फोटो'
    ]
  },
  {
    id: 'pm_kisan',
    title: 'PM-Kisan सन्मान निधी व e-KYC',
    docs: [
      'ताजा ७/१२ व ८-अ उतारा',
      'आधार कार्ड (मोबाईल नंबर लिंक असलेला)',
      'आधार-DBT लिंक असलेले बँक पासबुक',
      'रेशन कार्ड'
    ]
  },
  {
    id: 'mahadbt',
    title: 'MahaDBT शिष्यवृत्ती अर्ज',
    docs: [
      'आधार कार्ड व लिंक मोबाईल नंबर',
      'चालू वर्षाचा तहसीलदार उत्पन्नाचा दाखला',
      'जात प्रमाणपत्र, नॉन-क्रिमीलेअर (लागू असल्यास) व रहिवासी दाखला',
      'मागील गुणपत्रिका, प्रवेश व कॉलेज फी पावती',
      'बँक पासबुक प्रत'
    ]
  }
];

function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function readLedger(): WorkEntry[] {
  try {
    const raw = localStorage.getItem(LEDGER_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readRateCard(): RateCardData {
  try {
    const raw = localStorage.getItem(RATECARD_KEY);
    if (!raw) return DEFAULT_RATE_CARD;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.items)) return { ...DEFAULT_RATE_CARD, ...parsed };
  } catch {
    // ignore
  }
  return DEFAULT_RATE_CARD;
}

function cleanPhoneForWa(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

interface SevaDeskProModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: SevaDeskTab;
}

export const SevaDeskProModal: React.FC<SevaDeskProModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'ledger'
}) => {
  const [activeTab, setActiveTab] = useState<SevaDeskTab>(initialTab);

  // Ledger state
  const [entries, setEntries] = useState<WorkEntry[]>(() => readLedger());
  const [newCustomer, setNewCustomer] = useState('');
  const [newMobile, setNewMobile] = useState('');
  const [newService, setNewService] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newMode, setNewMode] = useState<'UPI' | 'रोख' | 'बाकी'>('UPI');
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'today' | 'pending' | 'done'>('all');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [printTarget, setPrintTarget] = useState<
    { type: 'receipt'; entry: WorkEntry } | { type: 'ratecard' } | { type: 'checklist' } | null
  >(null);

  // Rate card state
  const [rateCard, setRateCard] = useState<RateCardData>(() => readRateCard());
  const [rateSavedMsg, setRateSavedMsg] = useState('');

  // Checklist state
  const [selectedChecklistId, setSelectedChecklistId] = useState<string>(CHECKLIST_PRESETS[0].id);
  const [waMobile, setWaMobile] = useState('');
  const [checklistCenter, setChecklistCenter] = useState('mauliservices.in');
  const [copiedChecklist, setCopiedChecklist] = useState(false);

  // Calculator state
  const [birthDate, setBirthDate] = useState('2000-01-01');
  const [asOfDate, setAsOfDate] = useState(todayIso());
  const [landValue, setLandValue] = useState('1');
  const [landUnit, setLandUnit] = useState<'hectare' | 'acre' | 'guntha' | 'sqft' | 'sqm'>('acre');

  useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    try {
      localStorage.setItem(LEDGER_KEY, JSON.stringify(entries));
    } catch {
      // ignore
    }
  }, [entries]);

  const stats = useMemo(() => {
    const today = todayIso();
    let todayIncome = 0;
    let totalReceived = 0;
    let totalPending = 0;
    let openCount = 0;
    for (const e of entries) {
      if (e.mode === 'बाकी') {
        totalPending += e.amount;
      } else {
        totalReceived += e.amount;
        if (e.date === today) todayIncome += e.amount;
      }
      if (e.status === 'चालू') openCount += 1;
    }
    return { todayIncome, totalReceived, totalPending, openCount, totalCount: entries.length };
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const today = todayIso();
    const q = ledgerSearch.trim().toLowerCase();
    return entries.filter((e) => {
      if (ledgerFilter === 'today' && e.date !== today) return false;
      if (ledgerFilter === 'pending' && e.mode !== 'बाकी') return false;
      if (ledgerFilter === 'done' && e.status !== 'पूर्ण') return false;
      if (q) {
        return (
          e.customerName.toLowerCase().includes(q) ||
          e.service.toLowerCase().includes(q) ||
          e.mobile.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [entries, ledgerFilter, ledgerSearch]);

  const activeChecklist = useMemo(
    () => CHECKLIST_PRESETS.find((c) => c.id === selectedChecklistId) || CHECKLIST_PRESETS[0],
    [selectedChecklistId]
  );

  const checklistMessage = useMemo(() => {
    const lines = [
      `नमस्कार,`,
      `*${activeChecklist.title}* साठी लागणारी आवश्यक कागदपत्रे:`,
      '',
      ...activeChecklist.docs.map((doc, i) => `${i + 1}. ${doc}`),
      '',
      `कृपया वरील मूळ कागदपत्रे व झेरॉक्स सोबत आणावीत.`,
      checklistCenter.trim() ? `— ${checklistCenter.trim()}` : ''
    ].filter((l) => l !== '');
    return lines.join('\n');
  }, [activeChecklist, checklistCenter]);

  const exactAge = useMemo(() => {
    const dob = new Date(birthDate);
    const ref = new Date(asOfDate);
    if (Number.isNaN(dob.getTime()) || Number.isNaN(ref.getTime()) || dob > ref) return null;
    let years = ref.getFullYear() - dob.getFullYear();
    let months = ref.getMonth() - dob.getMonth();
    let days = ref.getDate() - dob.getDate();
    if (days < 0) {
      months -= 1;
      const prevMonthEnd = new Date(ref.getFullYear(), ref.getMonth(), 0).getDate();
      days += prevMonthEnd;
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    const totalDays = Math.floor((ref.getTime() - dob.getTime()) / (1000 * 60 * 60 * 24));
    const nextBday = new Date(ref.getFullYear(), dob.getMonth(), dob.getDate());
    if (nextBday < ref) nextBday.setFullYear(ref.getFullYear() + 1);
    const daysToNext = Math.ceil((nextBday.getTime() - ref.getTime()) / (1000 * 60 * 60 * 24));
    return { years, months, days, totalDays, daysToNext };
  }, [birthDate, asOfDate]);

  const landConverted = useMemo(() => {
    const n = Math.max(0, Number(landValue) || 0);
    // Convert everything through square meters (1 acre = 4046.8564224 sqm, 1 hectare = 10000 sqm, 1 guntha = 101.17141056 sqm)
    const factors: Record<typeof landUnit, number> = {
      hectare: 10000,
      acre: 4046.8564224,
      guntha: 101.17141056,
      sqft: 0.09290304,
      sqm: 1
    };
    const sqm = n * factors[landUnit];
    return {
      hectare: sqm / 10000,
      acre: sqm / 4046.8564224,
      guntha: sqm / 101.17141056,
      sqft: sqm / 0.09290304,
      sqm
    };
  }, [landValue, landUnit]);

  if (!isOpen) return null;

  const triggerPrint = (target: { type: 'receipt'; entry: WorkEntry } | { type: 'ratecard' } | { type: 'checklist' }) => {
    setPrintTarget(target);
    document.body.classList.add('printing-seva-desk');
    const cleanup = () => {
      document.body.classList.remove('printing-seva-desk');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.setTimeout(() => {
      window.print();
      window.setTimeout(cleanup, 1200);
    }, 150);
  };

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomer.trim() || !newService.trim()) return;
    const amt = Math.max(0, Math.round(Number(newAmount) || 0));
    const entry: WorkEntry = {
      id: `w_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      date: todayIso(),
      customerName: newCustomer.trim(),
      mobile: newMobile.trim(),
      service: newService.trim(),
      amount: amt,
      mode: newMode,
      status: newMode === 'बाकी' ? 'चालू' : 'पूर्ण'
    };
    setEntries((prev) => [entry, ...prev]);
    setNewCustomer('');
    setNewMobile('');
    setNewService('');
    setNewAmount('');
  };

  const toggleEntryMode = (id: string) => {
    setEntries((prev) =>
      prev.map((e) => {
        if (e.id !== id) return e;
        const nextMode: WorkEntry['mode'] =
          e.mode === 'बाकी' ? 'UPI' : e.mode === 'UPI' ? 'रोख' : 'बाकी';
        return { ...e, mode: nextMode, status: nextMode === 'बाकी' ? 'चालू' : 'पूर्ण' };
      })
    );
  };

  const toggleEntryStatus = (id: string) => {
    setEntries((prev) =>
      prev.map((e) => (e.id === id ? { ...e, status: e.status === 'पूर्ण' ? 'चालू' : 'पूर्ण' } : e))
    );
  };

  const exportLedgerCsv = () => {
    const header = ['दिनांक', 'ग्राहक नाव', 'मोबाईल', 'काम/सेवा', 'रक्कम (₹)', 'पेमेंट प्रकार', 'स्थिती'];
    const rows = entries.map((e) => [
      e.date,
      `"${e.customerName.replace(/"/g, '""')}"`,
      e.mobile,
      `"${e.service.replace(/"/g, '""')}"`,
      String(e.amount),
      e.mode,
      e.status
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mauliservices-register-${todayIso()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveRateCard = () => {
    try {
      localStorage.setItem(RATECARD_KEY, JSON.stringify(rateCard));
      setRateSavedMsg('दरपत्रक सेव्ह झाले!');
      window.setTimeout(() => setRateSavedMsg(''), 2500);
    } catch {
      // ignore
    }
  };

  const addRateItem = () => {
    setRateCard((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { id: `r_${Date.now()}`, name: 'नवीन सेवा', price: '₹50', note: '' }
      ]
    }));
  };

  const copyChecklist = async () => {
    try {
      await navigator.clipboard.writeText(checklistMessage);
      setCopiedChecklist(true);
      window.setTimeout(() => setCopiedChecklist(false), 2000);
    } catch {
      // ignore
    }
  };

  const waHref = (() => {
    const phone = cleanPhoneForWa(waMobile);
    const base = phone ? `https://wa.me/${phone}` : 'https://wa.me/';
    return `${base}?text=${encodeURIComponent(checklistMessage)}`;
  })();

  const printNode = (() => {
    if (!printTarget) return null;
    if (printTarget.type === 'receipt') {
      const e = printTarget.entry;
      return (
        <div className="p-8 bg-white text-black max-w-[148mm] mx-auto border-2 border-black space-y-5 font-sans">
          <div className="text-center border-b-2 border-black pb-3 space-y-1">
            <h2 className="text-xl font-black">{rateCard.shopName || 'mauliservices.in'}</h2>
            {rateCard.contactLine && <p className="text-xs">{rateCard.contactLine}</p>}
            <p className="text-xs font-bold uppercase tracking-wider pt-1">ग्राहक सेवा पावती</p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div><span className="font-bold">पावती क्र.:</span> {e.id.slice(-6).toUpperCase()}</div>
            <div className="text-right"><span className="font-bold">दिनांक:</span> {e.date}</div>
            <div><span className="font-bold">ग्राहकाचे नाव:</span> {e.customerName}</div>
            <div className="text-right"><span className="font-bold">मोबाईल:</span> {e.mobile || '—'}</div>
          </div>
          <table className="w-full border-collapse border border-black text-xs">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-black px-3 py-2 text-left">कामाचा तपशील</th>
                <th className="border border-black px-3 py-2 text-center w-24">स्थिती</th>
                <th className="border border-black px-3 py-2 text-right w-24">रक्कम (₹)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-black px-3 py-3 font-semibold">{e.service}</td>
                <td className="border border-black px-3 py-3 text-center">{e.mode}</td>
                <td className="border border-black px-3 py-3 text-right font-black">₹{e.amount}</td>
              </tr>
            </tbody>
          </table>
          <div className="flex items-end justify-between text-xs pt-6">
            <div>आभारी आहोत!</div>
            <div className="text-center">
              <div className="w-36 border-b border-black mb-1" />
              <div className="font-bold">स्वाक्षरी / शिक्का</div>
            </div>
          </div>
        </div>
      );
    }

    if (printTarget.type === 'checklist') {
      return (
        <div className="a4-page p-10 bg-white text-black mx-auto border-4 border-slate-900 space-y-6">
          <div className="text-center border-b-4 border-slate-900 pb-4 space-y-1.5">
            <h2 className="text-2xl font-black text-slate-900">{checklistCenter.trim() || 'mauliservices.in'}</h2>
            <div className="text-sm font-black uppercase tracking-widest pt-1">आवश्यक कागदपत्रे चेकलिस्ट</div>
            <p className="text-base font-bold">{activeChecklist.title}</p>
          </div>
          <ol className="space-y-3 text-base font-semibold list-none">
            {activeChecklist.docs.map((doc, i) => (
              <li key={doc} className="flex gap-3 border-b border-slate-200 pb-2">
                <span className="w-6 h-6 shrink-0 border-2 border-slate-900 rounded-sm" />
                <span>{i + 1}. {doc}</span>
              </li>
            ))}
          </ol>
          <p className="text-xs font-semibold text-slate-700 pt-2 border-t border-slate-300">
            * कृपया वरील मूळ कागदपत्रे व झेरॉक्स प्रती सोबत आणावीत.
          </p>
        </div>
      );
    }

    return (
      <div className="a4-page p-10 bg-white text-black mx-auto border-4 border-slate-900 space-y-6">
        <div className="text-center border-b-4 border-slate-900 pb-4 space-y-1.5">
          <h2 className="text-3xl font-black text-slate-900">{rateCard.shopName || 'डिजिटल सेवा केंद्र'}</h2>
          {rateCard.tagline && <p className="text-sm font-semibold text-slate-700">{rateCard.tagline}</p>}
          {rateCard.contactLine && <p className="text-xs font-bold text-slate-800">{rateCard.contactLine}</p>}
          <div className="text-sm font-black uppercase tracking-widest pt-2">सेवा दरपत्रक (Rate Card)</div>
        </div>

        <table className="w-full border-collapse border-2 border-slate-900 text-sm">
          <thead>
            <tr className="bg-slate-900 text-white">
              <th className="border border-slate-900 px-3 py-2.5 text-center w-12">अ.क्र.</th>
              <th className="border border-slate-900 px-4 py-2.5 text-left">सेवेचे नाव</th>
              <th className="border border-slate-900 px-3 py-2.5 text-center w-32">तपशील</th>
              <th className="border border-slate-900 px-4 py-2.5 text-right w-28">शुल्क</th>
            </tr>
          </thead>
          <tbody>
            {rateCard.items.map((item, idx) => (
              <tr key={item.id} className={idx % 2 === 1 ? 'bg-slate-50' : ''}>
                <td className="border border-slate-900 px-3 py-2.5 text-center font-bold">{idx + 1}</td>
                <td className="border border-slate-900 px-4 py-2.5 font-bold">{item.name}</td>
                <td className="border border-slate-900 px-3 py-2.5 text-center text-xs">{item.note || '—'}</td>
                <td className="border border-slate-900 px-4 py-2.5 text-right font-black text-base">{item.price}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {rateCard.footerNote && (
          <p className="text-xs text-center font-semibold text-slate-700 pt-2 border-t border-slate-300">
            * {rateCard.footerNote}
          </p>
        )}
      </div>
    );
  })();

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-xs p-2 sm:p-4 no-print">
        <div className="bg-white dark:bg-slate-950 rounded-2xl shadow-2xl w-full max-w-6xl h-[92vh] flex flex-col border border-slate-200 dark:border-slate-800 overflow-hidden studio-stage-enter">
          {/* Header */}
          <div className="brand-hero text-white px-4 sm:px-6 py-4 flex items-center justify-between gap-3 shrink-0 border-b border-white/10">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                <Briefcase className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[10.5px] font-semibold text-amber-300/90 flex items-center gap-1.5">
                  <span>mauliservices.in</span>
                  <span aria-hidden="true">·</span>
                  <span>केंद्र स्मार्ट स्टुडिओ</span>
                </div>
                <h2 className="font-editorial text-base sm:text-xl font-bold text-white truncate">
                  सेवा डेस्क प्रो — हिशोब, दरपत्रक, चेकलिस्ट व कॅल्क्युलेटर
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              aria-label="बंद करा"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Feature Tabs */}
          <div className="px-4 sm:px-6 py-2.5 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto shrink-0">
            {(
              [
                { id: 'ledger', label: 'काम रजिस्टर व पावती', icon: Receipt },
                { id: 'ratecard', label: 'दरपत्रक पोस्टर (Print)', icon: ClipboardList },
                { id: 'checklist', label: 'कागदपत्र चेकलिस्ट व WhatsApp', icon: MessageSquareText },
                { id: 'calculators', label: 'वय व शेतजमीन कॅल्क्युलेटर', icon: Calculator }
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                    isActive
                      ? 'brand-btn'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Workspace */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50/70 dark:bg-slate-950">
            {/* TAB 1: WORK LEDGER & RECEIPT PRINTER */}
            {activeTab === 'ledger' && (
              <div className="max-w-5xl mx-auto space-y-5">
                {/* Summary KPIs */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">आजची कमाई</div>
                    <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                      ₹{stats.todayIncome}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">एकूण जमा रक्कम</div>
                    <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
                      ₹{stats.totalReceived}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">एकूण येणे बाकी</div>
                    <div className="text-xl sm:text-2xl font-black text-rose-600 dark:text-rose-400 tabular-nums mt-0.5">
                      ₹{stats.totalPending}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">एकूण नोंदी / चालू कामे</div>
                    <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {stats.totalCount} <span className="text-sm font-semibold text-amber-600">({stats.openCount})</span>
                    </div>
                  </div>
                </div>

                {/* Add Entry Form */}
                <form
                  onSubmit={handleAddEntry}
                  className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end"
                >
                  <div className="lg:col-span-3">
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">ग्राहकाचे नाव *</label>
                    <input
                      type="text"
                      required
                      value={newCustomer}
                      onChange={(e) => setNewCustomer(e.target.value)}
                      placeholder="उदा. संदीप पाटील"
                      className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="lg:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">मोबाईल</label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={newMobile}
                      onChange={(e) => setNewMobile(e.target.value.replace(/\D/g, ''))}
                      placeholder="१० अंकी"
                      className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="lg:col-span-3">
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">काम / सेवा *</label>
                    <input
                      type="text"
                      required
                      value={newService}
                      onChange={(e) => setNewService(e.target.value)}
                      placeholder="उदा. PVC आधार, उत्पन्न दाखला"
                      className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="lg:col-span-1">
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">रक्कम ₹</label>
                    <input
                      type="number"
                      min={0}
                      value={newAmount}
                      onChange={(e) => setNewAmount(e.target.value)}
                      placeholder="100"
                      className="w-full px-2.5 py-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="lg:col-span-1">
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">स्थिती</label>
                    <select
                      value={newMode}
                      onChange={(e) => setNewMode(e.target.value as WorkEntry['mode'])}
                      className="w-full px-2 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                    >
                      <option value="UPI">UPI</option>
                      <option value="रोख">रोख</option>
                      <option value="बाकी">बाकी</option>
                    </select>
                  </div>
                  <div className="lg:col-span-2">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg brand-btn text-xs font-extrabold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>नोंद जोडा</span>
                    </button>
                  </div>
                </form>

                {/* Filter + Search + CSV */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        ['all', 'सर्व'],
                        ['today', 'आजची कामे'],
                        ['pending', 'बाकी रक्कम'],
                        ['done', 'पूर्ण']
                      ] as const
                    ).map(([k, lbl]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setLedgerFilter(k)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          ledgerFilter === k
                            ? 'bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        type="text"
                        value={ledgerSearch}
                        onChange={(e) => setLedgerSearch(e.target.value)}
                        placeholder="नाव / सेवा शोधा..."
                        className="pl-8 pr-3 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white w-44"
                      />
                    </div>
                    {entries.length > 0 && (
                      <button
                        type="button"
                        onClick={exportLedgerCsv}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Excel (CSV)</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Entries Table */}
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
                  {filteredEntries.length === 0 ? (
                    <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                      कोणतीही नोंद सापडली नाही. वरून तुमची पहिली ग्राहक नोंद जोडा.
                    </div>
                  ) : (
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="px-4 py-3 font-bold">दिनांक</th>
                          <th className="px-4 py-3 font-bold">ग्राहक</th>
                          <th className="px-4 py-3 font-bold">काम / सेवा</th>
                          <th className="px-4 py-3 font-bold text-right">रक्कम</th>
                          <th className="px-4 py-3 font-bold text-center">पेमेंट</th>
                          <th className="px-4 py-3 font-bold text-center">स्थिती</th>
                          <th className="px-4 py-3 font-bold text-right">क्रिया</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filteredEntries.map((entry) => (
                          <tr key={entry.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                            <td className="px-4 py-3 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              {entry.date}
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-bold text-slate-900 dark:text-white">{entry.customerName}</div>
                              {entry.mobile && (
                                <div className="text-[10.5px] font-mono text-slate-500 dark:text-slate-400">{entry.mobile}</div>
                              )}
                            </td>
                            <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-200">{entry.service}</td>
                            <td className="px-4 py-3 text-right font-black tabular-nums text-slate-900 dark:text-white">
                              ₹{entry.amount}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <button
                                type="button"
                                onClick={() => toggleEntryMode(entry.id)}
                                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                                  entry.mode === 'बाकी'
                                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                    : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                }`}
                                title="बदलण्यासाठी क्लिक करा"
                              >
                                {entry.mode}
                              </button>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <button
                                type="button"
                                onClick={() => toggleEntryStatus(entry.id)}
                                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                                  entry.status === 'पूर्ण'
                                    ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                                    : 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                }`}
                              >
                                {entry.status}
                              </button>
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => triggerPrint({ type: 'receipt', entry })}
                                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-amber-100 dark:bg-slate-800 dark:hover:bg-amber-950 text-slate-700 dark:text-slate-200 cursor-pointer"
                                  title="पावती प्रिंट करा"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                </button>
                                {confirmDeleteId === entry.id ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEntries((prev) => prev.filter((x) => x.id !== entry.id));
                                      setConfirmDeleteId(null);
                                    }}
                                    className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[10.5px] font-bold cursor-pointer"
                                  >
                                    हटवा?
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(entry.id)}
                                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 dark:bg-slate-800 dark:hover:bg-rose-950 text-slate-500 hover:text-rose-600 cursor-pointer"
                                    title="नोंद हटवा"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  सर्व ग्राहक हिशोब नोंदी फक्त तुमच्या या ब्राउझरमध्ये सुरक्षित साठवल्या जातात.
                </p>
              </div>
            )}

            {/* TAB 2: SHOP RATE CARD POSTER BUILDER */}
            {activeTab === 'ratecard' && (
              <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-5 space-y-4">
                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">दरपत्रक माहिती</h3>
                      {rateSavedMsg && (
                        <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {rateSavedMsg}
                        </span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={rateCard.shopName}
                      onChange={(e) => setRateCard({ ...rateCard, shopName: e.target.value })}
                      placeholder="केंद्राचे नाव"
                      className="w-full px-3 py-2 text-xs font-bold rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                    <input
                      type="text"
                      value={rateCard.tagline}
                      onChange={(e) => setRateCard({ ...rateCard, tagline: e.target.value })}
                      placeholder="ओळ / टॅगलाईन"
                      className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                    <input
                      type="text"
                      value={rateCard.contactLine}
                      onChange={(e) => setRateCard({ ...rateCard, contactLine: e.target.value })}
                      placeholder="पत्ता / मोबाईल (ऐच्छिक)"
                      className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                        सेवा व शुल्क यादी ({rateCard.items.length})
                      </h3>
                      <button
                        type="button"
                        onClick={addRateItem}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg brand-btn text-[11px] font-bold cursor-pointer"
                      >
                        <Plus className="w-3 h-3" /> सेवा जोडा
                      </button>
                    </div>
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {rateCard.items.map((item) => (
                        <div key={item.id} className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) =>
                              setRateCard({
                                ...rateCard,
                                items: rateCard.items.map((x) =>
                                  x.id === item.id ? { ...x, name: e.target.value } : x
                                )
                              })
                            }
                            className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                          />
                          <input
                            type="text"
                            value={item.price}
                            onChange={(e) =>
                              setRateCard({
                                ...rateCard,
                                items: rateCard.items.map((x) =>
                                  x.id === item.id ? { ...x, price: e.target.value } : x
                                )
                              })
                            }
                            className="w-20 px-2 py-1.5 text-xs font-bold text-right rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setRateCard({
                                ...rateCard,
                                items: rateCard.items.filter((x) => x.id !== item.id)
                              })
                            }
                            className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={saveRateCard}
                        className="flex-1 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-black text-white text-xs font-bold cursor-pointer"
                      >
                        सेव्ह करा
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerPrint({ type: 'ratecard' })}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>A4 दरपत्रक प्रिंट</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Live Poster Preview */}
                <div className="lg:col-span-7 studio-dot-grid rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-6">
                  <div className="bg-white text-black rounded-sm border-4 border-slate-900 p-6 sm:p-8 shadow-xl space-y-5">
                    <div className="text-center border-b-2 border-slate-900 pb-3 space-y-1">
                      <h3 className="text-2xl font-black text-slate-900">{rateCard.shopName || 'डिजिटल सेवा केंद्र'}</h3>
                      {rateCard.tagline && <p className="text-xs font-semibold text-slate-600">{rateCard.tagline}</p>}
                      {rateCard.contactLine && <p className="text-[11px] font-bold text-slate-800">{rateCard.contactLine}</p>}
                      <div className="text-xs font-black uppercase tracking-widest pt-1 text-slate-800">सेवा दरपत्रक</div>
                    </div>
                    <table className="w-full border-collapse border border-slate-900 text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-slate-900 text-white">
                          <th className="border border-slate-900 px-2.5 py-2 w-10">#</th>
                          <th className="border border-slate-900 px-3 py-2 text-left">सेवेचे नाव</th>
                          <th className="border border-slate-900 px-3 py-2 text-right w-24">दर</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rateCard.items.map((item, idx) => (
                          <tr key={item.id} className={idx % 2 === 1 ? 'bg-slate-50' : ''}>
                            <td className="border border-slate-900 px-2.5 py-2 text-center font-bold tabular-nums">{idx + 1}</td>
                            <td className="border border-slate-900 px-3 py-2 font-bold">{item.name}</td>
                            <td className="border border-slate-900 px-3 py-2 text-right font-black tabular-nums">{item.price}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {rateCard.footerNote && (
                      <p className="text-[11px] text-center font-medium text-slate-600">* {rateCard.footerNote}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: INSTANT DOCUMENT CHECKLIST & WHATSAPP */}
            {activeTab === 'checklist' && (
              <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-5">
                <div className="md:col-span-5 space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 px-1 pb-1">
                    दाखला / योजना निवडा
                  </div>
                  {CHECKLIST_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSelectedChecklistId(preset.id)}
                      className={`w-full text-left px-3.5 py-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                        selectedChecklistId === preset.id
                          ? 'brand-btn'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-amber-400'
                      }`}
                    >
                      {preset.title}
                    </button>
                  ))}
                </div>

                <div className="md:col-span-7 space-y-4">
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                    <h3 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
                      {activeChecklist.title}
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                          ग्राहकाचा WhatsApp नंबर (ऐच्छिक)
                        </label>
                        <input
                          type="tel"
                          maxLength={10}
                          value={waMobile}
                          onChange={(e) => setWaMobile(e.target.value.replace(/\D/g, ''))}
                          placeholder="१० अंकी नंबर"
                          className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                          तुमच्या केंद्राचे नाव
                        </label>
                        <input
                          type="text"
                          value={checklistCenter}
                          onChange={(e) => setChecklistCenter(e.target.value)}
                          placeholder="mauliservices.in"
                          className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/80 whitespace-pre-line text-xs leading-relaxed text-slate-900 dark:text-emerald-100">
                      {checklistMessage}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => void copyChecklist()}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-black text-white text-xs font-bold cursor-pointer"
                      >
                        {copiedChecklist ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                        <span>{copiedChecklist ? 'कॉपी झाले!' : 'मेसेज कॉपी करा'}</span>
                      </button>
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>WhatsApp वर पाठवा</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => triggerPrint({ type: 'checklist' })}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-extrabold cursor-pointer"
                      >
                        <Printer className="w-4 h-4" />
                        <span>चेकलिस्ट प्रिंट करा</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: AGE & LAND AREA CALCULATORS */}
            {activeTab === 'calculators' && (
              <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Exact Age Calculator */}
                <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div>
                    <h3 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
                      अचूक वयोमान कॅल्क्युलेटर (Age Calculator)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      पोलीस / MPSC / नोकरी अर्जासाठी अचूक वर्षे, महिने व दिवस काढा.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">जन्मतारीख</label>
                      <input
                        type="date"
                        value={birthDate}
                        onChange={(e) => setBirthDate(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">आजची / अर्ज दिनांक</label>
                      <input
                        type="date"
                        value={asOfDate}
                        onChange={(e) => setAsOfDate(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                  {exactAge ? (
                    <div className="grid grid-cols-3 gap-2.5 pt-2">
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
                        <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">{exactAge.years}</div>
                        <div className="text-[11px] font-semibold text-slate-500">वर्षे</div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
                        <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">{exactAge.months}</div>
                        <div className="text-[11px] font-semibold text-slate-500">महिने</div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
                        <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">{exactAge.days}</div>
                        <div className="text-[11px] font-semibold text-slate-500">दिवस</div>
                      </div>
                      <div className="col-span-3 pt-2 text-xs text-slate-600 dark:text-slate-300 flex flex-wrap justify-between gap-2 tabular-nums">
                        <span>एकूण दिवस: <b>{exactAge.totalDays.toLocaleString('en-IN')}</b></span>
                        <span>पुढचा वाढदिवस: <b>{exactAge.daysToNext} दिवसांत</b></span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-rose-600 font-semibold">कृपया वैध जन्मतारीख निवडा.</div>
                  )}
                </div>

                {/* Maharashtra Land Area Converter */}
                <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div>
                    <h3 className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
                      शेतजमीन क्षेत्रफळ कन्व्हर्टर (७/१२)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      हेक्टर, एकर, गुंठा (आर), चौ.फूट व चौ.मीटरमध्ये तात्काळ रूपांतर.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">मोजमाप अंक</label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={landValue}
                        onChange={(e) => setLandValue(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-mono font-bold rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">एकक (Unit)</label>
                      <select
                        value={landUnit}
                        onChange={(e) => setLandUnit(e.target.value as typeof landUnit)}
                        className="w-full px-3 py-2 text-xs font-bold rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                      >
                        <option value="hectare">हेक्टर (Hectare)</option>
                        <option value="acre">एकर (Acre)</option>
                        <option value="guntha">गुंठा / आर (Guntha)</option>
                        <option value="sqft">चौरस फूट (Sq. Ft.)</option>
                        <option value="sqm">चौरस मीटर (Sq. M.)</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 pt-2 text-xs tabular-nums">
                    {[
                      ['हेक्टर', landConverted.hectare.toFixed(4)],
                      ['एकर', landConverted.acre.toFixed(4)],
                      ['गुंठा (आर)', landConverted.guntha.toFixed(2)],
                      ['चौरस फूट', Math.round(landConverted.sqft).toLocaleString('en-IN')],
                      ['चौरस मीटर', landConverted.sqm.toFixed(2)]
                    ].map(([lbl, val]) => (
                      <div
                        key={lbl}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                      >
                        <span className="text-slate-600 dark:text-slate-400 font-semibold">{lbl}</span>
                        <span className="font-black text-slate-900 dark:text-white font-mono">{val}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Isolated Print Portal for Receipts & Rate Cards */}
      {printTarget &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="seva-print-portal">
            <div className="print-sheet">{printNode}</div>
          </div>,
          document.body
        )}
    </>
  );
};
