import React, { useState, useEffect } from 'react';
import { Printer, Send, Copy, Check, Mail, Ticket, Trash2, Sparkles, CheckCircle2 } from 'lucide-react';

interface JobRecord {
  id: string;
  tokenNo: string;
  date: string;
  customerName: string;
  mobile: string;
  service: string;
  docsSubmitted: string[];
  totalAmount: number;
  advancePaid: number;
  deliveryDate: string;
  status: 'pending' | 'ready';
}

const STORAGE_KEY = 'mauli_envelope_token_v1';

const OFFICE_PRESETS = [
  { label: 'तहसीलदार कार्यालय', text: 'मा. तहसीलदार साहेब,\nतहसील कार्यालय,\nता. _________, जि. _________\nपिन कोड: _________' },
  { label: 'जिल्हाधिकारी कार्यालय', text: 'मा. जिल्हाधिकारी साहेब,\nजिल्हाधिकारी कार्यालय,\nजि. _________\nपिन कोड: _________' },
  { label: 'प्रांत / SDO कार्यालय', text: 'मा. उपविभागीय अधिकारी (प्रांत),\nउपविभागीय कार्यालय,\nता. _________, जि. _________' },
  { label: 'महावितरण (MSEDCL)', text: 'मा. कार्यकारी अभियंता,\nमहावितरण विभागीय कार्यालय,\nपत्ता: _________\nपिन कोड: _________' },
  { label: 'पोलीस स्टेशन', text: 'मा. पोलीस निरीक्षक साहेब,\nपोलीस स्टेशन _________\nता. _________, जि. _________' },
  { label: 'बँक शाखा व्यवस्थापक', text: 'मा. शाखा व्यवस्थापक,\nबँक नाव: _________\nशाखा: _________, पिन: _________' }
];

const DOC_CHECKLIST = [
  'आधार कार्ड प्रत',
  'पॅन कार्ड प्रत',
  '७/१२ व ८-अ उतारा',
  'जन्माचा दाखला / LC',
  'रेशन कार्ड प्रत',
  'जातीचा दाखला',
  'उत्पन्नाचा दाखला',
  'फोटो (२ नग)',
  'स्वाक्षरी / प्रतिज्ञापत्र',
  'जुने वीजबिल'
];

const todayIso = () => new Date().toISOString().slice(0, 10);

export const EnvelopeTokenPrinterTool: React.FC = () => {
  const [tab, setTab] = useState<'envelope' | 'token'>('token');

  // Envelope State
  const [envSize, setEnvSize] = useState<'dl' | 'a5' | 'a4-2'>('a4-2');
  const [toAddress, setToAddress] = useState<string>(OFFICE_PRESETS[0].text);
  const [fromAddress, setFromAddress] = useState<string>('माऊली डिजिटल सेवा केंद्र\nमु. पो. _________, ता. _________\nमो. _________');
  const [subjectLine, setSubjectLine] = useState<string>('');
  const [speedPostTag, setSpeedPostTag] = useState<boolean>(false);

  // Token / Job Slip State
  const [shopName, setShopName] = useState<string>('माऊली डिजिटल सेवा केंद्र');
  const [shopPhone, setShopPhone] = useState<string>('');
  const [nextNum, setNextNum] = useState<number>(101);
  const [jobs, setJobs] = useState<JobRecord[]>([]);

  const [customerName, setCustomerName] = useState<string>('');
  const [mobile, setMobile] = useState<string>('');
  const [service, setService] = useState<string>('जातीचा दाखला ऑनलाईन अर्ज');
  const [selectedDocs, setSelectedDocs] = useState<string[]>(['आधार कार्ड प्रत', 'फोटो (२ नग)']);
  const [totalAmount, setTotalAmount] = useState<string>('250');
  const [advancePaid, setAdvancePaid] = useState<string>('100');
  const [deliveryDate, setDeliveryDate] = useState<string>('');
  const [activeSlip, setActiveSlip] = useState<JobRecord | null>(null);
  const [copiedKey, setCopiedKey] = useState<string>('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.nextNum === 'number') setNextNum(parsed.nextNum);
        if (Array.isArray(parsed.jobs)) setJobs(parsed.jobs);
        if (typeof parsed.shopName === 'string') setShopName(parsed.shopName);
        if (typeof parsed.shopPhone === 'string') setShopPhone(parsed.shopPhone);
        if (typeof parsed.fromAddress === 'string') setFromAddress(parsed.fromAddress);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ nextNum, jobs, shopName, shopPhone, fromAddress })
      );
    } catch {
      // ignore storage errors
    }
  }, [nextNum, jobs, shopName, shopPhone, fromAddress]);

  const toggleDoc = (doc: string) => {
    setSelectedDocs((prev) =>
      prev.includes(doc) ? prev.filter((x) => x !== doc) : [...prev, doc]
    );
  };

  const handleCreateToken = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) return;
    const total = Math.max(0, Number(totalAmount) || 0);
    const adv = Math.min(total, Math.max(0, Number(advancePaid) || 0));

    const record: JobRecord = {
      id: `job-${Date.now()}`,
      tokenNo: `T-${nextNum}`,
      date: todayIso(),
      customerName: customerName.trim(),
      mobile: mobile.replace(/\D/g, '').slice(-10),
      service: service.trim() || 'ऑनलाईन सेवा',
      docsSubmitted: [...selectedDocs],
      totalAmount: total,
      advancePaid: adv,
      deliveryDate,
      status: 'pending'
    };

    setJobs((prev) => [record, ...prev]);
    setNextNum((n) => n + 1);
    setActiveSlip(record);
    setCustomerName('');
    setMobile('');
  };

  const buildWaMessage = (job: JobRecord, kind: 'accepted' | 'ready') => {
    const rem = Math.max(0, job.totalAmount - job.advancePaid);
    if (kind === 'ready') {
      return `🎉 नमस्कार ${job.customerName} जी,\n\n*${shopName}* मधून आनंदाची बातमी!\n\n✅ तुमचे काम पूर्ण झाले आहे:\n• टोकन क्र.: *${job.tokenNo}*\n• सेवा: ${job.service}\n• जमा केलेली कागदपत्रे: ${job.docsSubmitted.join(', ') || 'तपशील पावतीवर'}\n• येणे बाकी रक्कम: *₹${rem}*\n\nकृपया तुमची मूळ पावती/टोकन घेऊन कागदपत्रे घेऊन जा.${shopPhone ? `\n📞 संपर्क: ${shopPhone}` : ''}\n\nधन्यवाद! 🙏`;
    }
    return `🙏 नमस्कार ${job.customerName} जी,\n\n*${shopName}* मध्ये आपले काम नोंदवले गेले आहे.\n\n🎫 *जॉब टोकन पावती*\n• टोकन क्र.: *${job.tokenNo}*\n• दिनांक: ${job.date}\n• सेवा: ${job.service}\n• जमा कागदपत्रे: ${job.docsSubmitted.join(', ') || '—'}\n• एकूण शुल्क: ₹${job.totalAmount}\n• आगाऊ जमा: ₹${job.advancePaid}\n• बाकी रक्कम: *₹${rem}*${job.deliveryDate ? `\n• अंदाजे देण्याची तारीख: ${job.deliveryDate}` : ''}\n\nकाम पूर्ण झाल्यावर तुम्हाला याच WhatsApp नंबरवर कळवले जाईल. धन्यवाद! 🌸`;
  };

  const copyText = (text: string, key: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 2200);
  };

  const previewSlip = activeSlip || jobs[0] || {
    id: 'sample',
    tokenNo: `T-${nextNum}`,
    date: todayIso(),
    customerName: customerName || 'ग्राहकाचे नाव',
    mobile: mobile || '98XXXXXXXX',
    service: service || 'जातीचा दाखला अर्ज',
    docsSubmitted: selectedDocs,
    totalAmount: Number(totalAmount) || 0,
    advancePaid: Number(advancePaid) || 0,
    deliveryDate,
    status: 'pending' as const
  };

  const renderSingleSlip = (slip: JobRecord, copyLabel: string) => {
    const rem = Math.max(0, slip.totalAmount - slip.advancePaid);
    return (
      <div className="border-2 border-slate-900 rounded-xl p-4 bg-white text-slate-900 space-y-2.5 text-xs">
        <div className="flex items-start justify-between border-b-2 border-slate-900 pb-2">
          <div>
            <div className="font-extrabold text-sm">{shopName}</div>
            {shopPhone && <div className="text-[11px] text-slate-600">मो.: {shopPhone}</div>}
          </div>
          <div className="text-right">
            <div className="inline-block px-2.5 py-0.5 rounded bg-slate-900 text-white font-extrabold text-sm tabular-nums">
              {slip.tokenNo}
            </div>
            <div className="text-[10px] font-bold text-slate-600 mt-0.5">{copyLabel}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1">
          <div><strong>नाव:</strong> {slip.customerName}</div>
          <div><strong>दिनांक:</strong> {slip.date}</div>
          <div><strong>मोबाईल:</strong> {slip.mobile || '—'}</div>
          <div><strong>डिलिव्हरी:</strong> {slip.deliveryDate || 'कळविण्यात येईल'}</div>
          <div className="col-span-2"><strong>काम / सेवा:</strong> {slip.service}</div>
        </div>
        <div className="bg-slate-50 border border-slate-300 rounded-lg p-2">
          <div className="font-bold text-[11px] mb-0.5">जमा घेतलेली कागदपत्रे:</div>
          <div className="text-[11px] leading-snug">
            {slip.docsSubmitted.length > 0 ? slip.docsSubmitted.join(' · ') : 'कोणतीही नोंद नाही'}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center border-t border-slate-300 pt-2 tabular-nums">
          <div className="bg-slate-50 rounded p-1.5">
            <div className="text-[10px] text-slate-500">एकूण शुल्क</div>
            <div className="font-extrabold">₹{slip.totalAmount}</div>
          </div>
          <div className="bg-emerald-50 rounded p-1.5">
            <div className="text-[10px] text-emerald-700">आगाऊ जमा</div>
            <div className="font-extrabold text-emerald-800">₹{slip.advancePaid}</div>
          </div>
          <div className="bg-amber-50 rounded p-1.5">
            <div className="text-[10px] text-amber-700">येणे बाकी</div>
            <div className="font-extrabold text-amber-800">₹{rem}</div>
          </div>
        </div>
        <div className="flex items-end justify-between pt-3 text-[10px] text-slate-600">
          <span>कृपया कागदपत्रे घेताना ही पावती सोबत आणा.</span>
          <span className="border-t border-slate-500 px-3 pt-0.5 font-bold">सही / शिक्का</span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="no-print bg-gradient-to-r from-cyan-900 via-sky-900 to-slate-900 text-white rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-400/20 text-xs font-semibold text-cyan-200">
            <Sparkles className="w-3.5 h-3.5" />
            <span>कागदपत्रे हरवू देऊ नका · स्मार्ट टोकन व पाकीट प्रिंटर</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            टपाल पाकीट लेबल व ग्राहक टोकन / जॉब स्लिप
          </h2>
          <p className="text-xs sm:text-sm text-cyan-100/90 max-w-2xl">
            एकाच A4 वर ग्राहक + दुकानदार अशा २ टोकन पावत्या (कापण्याच्या रेषेसह) प्रिंट करा, कामाची WhatsApp पावती पाठवा किंवा सरकारी टपालासाठी सुंदर मराठी पाकीट लेबल तयार करा!
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-extrabold cursor-pointer shrink-0"
        >
          <Printer className="w-4 h-4" />
          <span>{tab === 'token' ? '२-स्लिप A4 प्रिंट' : 'पाकीट लेबल प्रिंट'}</span>
        </button>
      </div>

      {/* Mode Switch */}
      <div className="no-print inline-flex bg-slate-200/80 dark:bg-slate-800 p-1 rounded-xl gap-1">
        <button
          type="button"
          onClick={() => setTab('token')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
            tab === 'token'
              ? 'bg-white dark:bg-slate-900 text-cyan-700 dark:text-cyan-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <Ticket className="w-4 h-4" />
          <span>१. टोकन व जॉब स्लिप</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('envelope')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
            tab === 'envelope'
              ? 'bg-white dark:bg-slate-900 text-cyan-700 dark:text-cyan-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <Mail className="w-4 h-4" />
          <span>२. टपाल पाकीट लेबल</span>
        </button>
      </div>

      {/* TAB 1: TOKEN & JOB SLIP */}
      {tab === 'token' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Form */}
          <form
            onSubmit={handleCreateToken}
            className="no-print xl:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3.5 shadow-sm"
          >
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">दुकानाचे नाव</label>
                <input
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">संपर्क मोबाईल</label>
                <input
                  type="tel"
                  value={shopPhone}
                  onChange={(e) => setShopPhone(e.target.value)}
                  placeholder="दुकान नंबर"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-900 dark:text-white">नवीन ग्राहक टोकन</span>
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-100 text-cyan-800 text-xs font-extrabold tabular-nums">
                पुढील क्र.: T-{nextNum}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="ग्राहकाचे नाव *"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
              />
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="WhatsApp क्र."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <input
              type="text"
              value={service}
              onChange={(e) => setService(e.target.value)}
              placeholder="कामाचा तपशील (उदा. जातीचा दाखला)"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
            />

            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400">जमा घेतलेली कागदपत्रे:</div>
              <div className="flex flex-wrap gap-1.5">
                {DOC_CHECKLIST.map((doc) => (
                  <button
                    key={doc}
                    type="button"
                    onClick={() => toggleDoc(doc)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      selectedDocs.includes(doc)
                        ? 'bg-cyan-600 text-white border-cyan-600'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {selectedDocs.includes(doc) ? '✔ ' : '+ '}
                    {doc}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">एकूण ₹</label>
                <input
                  type="number"
                  min={0}
                  value={totalAmount}
                  onChange={(e) => setTotalAmount(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">आगाऊ जमा ₹</label>
                <input
                  type="number"
                  min={0}
                  value={advancePaid}
                  onChange={(e) => setAdvancePaid(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">देण्याची तारीख</label>
                <input
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-extrabold cursor-pointer"
            >
              टोकन तयार करा (T-{nextNum})
            </button>

            {/* Recent Jobs List */}
            {jobs.length > 0 && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 max-h-72 overflow-y-auto">
                <div className="text-xs font-bold text-slate-600 dark:text-slate-300">अलीकडील टोकन ({jobs.length})</div>
                {jobs.map((j) => (
                  <div
                    key={j.id}
                    onClick={() => setActiveSlip(j)}
                    className={`p-2.5 rounded-xl border text-xs cursor-pointer flex items-center justify-between gap-2 ${
                      activeSlip?.id === j.id
                        ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/30'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-extrabold text-slate-900 dark:text-white truncate">
                        {j.tokenNo} · {j.customerName}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{j.service}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setJobs((prev) =>
                            prev.map((x) =>
                              x.id === j.id ? { ...x, status: x.status === 'ready' ? 'pending' : 'ready' } : x
                            )
                          );
                        }}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                          j.status === 'ready' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {j.status === 'ready' ? 'पूर्ण ✅' : 'चालू'}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setJobs((prev) => prev.filter((x) => x.id !== j.id));
                          if (activeSlip?.id === j.id) setActiveSlip(null);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </form>

          {/* 2-Slips-per-A4 Print Preview + WhatsApp */}
          <div className="xl:col-span-7 space-y-4">
            {/* WhatsApp Quick Buttons */}
            <div className="no-print bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                रेडीमेड WhatsApp संदेश ({previewSlip.tokenNo}):
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={`https://wa.me/${
                    previewSlip.mobile.length === 10 ? `91${previewSlip.mobile}` : ''
                  }?text=${encodeURIComponent(buildWaMessage(previewSlip, 'accepted'))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>टोकन पावती पाठवा</span>
                </a>
                <a
                  href={`https://wa.me/${
                    previewSlip.mobile.length === 10 ? `91${previewSlip.mobile}` : ''
                  }?text=${encodeURIComponent(buildWaMessage(previewSlip, 'ready'))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>काम पूर्ण मेसेज</span>
                </a>
                <button
                  type="button"
                  onClick={() => copyText(buildWaMessage(previewSlip, 'accepted'), 'tok')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-bold cursor-pointer"
                >
                  {copiedKey === 'tok' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'tok' ? 'कॉपी!' : 'कॉपी'}</span>
                </button>
              </div>
            </div>

            {/* Printable Dual Copy Sheet */}
            <div className="bg-white rounded-2xl border border-slate-300 shadow-lg print:shadow-none print:border-0 p-5 space-y-6">
              {renderSingleSlip(previewSlip, 'ग्राहक प्रत (Customer Copy)')}
              <div className="border-t-2 border-dashed border-slate-400 text-center relative">
                <span className="bg-white px-3 text-[10px] font-bold text-slate-500 -top-2 relative">
                  ✂ येथे कापा (Cut Here)
                </span>
              </div>
              {renderSingleSlip(previewSlip, 'दुकानदार प्रत (Office / File Copy)')}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ENVELOPE LABEL PRINTER */}
      {tab === 'envelope' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="no-print xl:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200">पाकीट आकार</label>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { id: 'a4-2', label: 'A4 वर २ लेबल्स' },
                  { id: 'dl', label: 'DL पाकीट' },
                  { id: 'a5', label: 'A5 मोठे पाकीट' }
                ] as const).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setEnvSize(s.id)}
                    className={`py-2 px-2 rounded-xl border text-xs font-bold cursor-pointer ${
                      envSize === s.id
                        ? 'bg-cyan-600 text-white border-cyan-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200">तयार शासकीय पत्ता (प्रति)</label>
              <div className="flex flex-wrap gap-1.5">
                {OFFICE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setToAddress(p.text)}
                    className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-cyan-100 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">प्रति (To — मिळवणारे)</label>
              <textarea
                rows={4}
                value={toAddress}
                onChange={(e) => setToAddress(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">प्रेषक (From — पाठवणारे)</label>
              <textarea
                rows={3}
                value={fromAddress}
                onChange={(e) => setFromAddress(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <input
              type="text"
              value={subjectLine}
              onChange={(e) => setSubjectLine(e.target.value)}
              placeholder="ऐच्छिक ओळ (उदा. RTI अर्ज / अर्ज क्र. 123)"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            />

            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={speedPostTag}
                onChange={(e) => setSpeedPostTag(e.target.checked)}
                className="accent-cyan-600"
              />
              <span>वर "SPEED POST / नोंदणीकृत टपाल" पट्टी दाखवा</span>
            </label>
          </div>

          <div className="xl:col-span-7 space-y-5">
            {(envSize === 'a4-2' ? [0, 1] : [0]).map((idx) => (
              <div
                key={idx}
                className={`bg-white text-slate-900 border-2 border-slate-900 rounded-xl p-6 shadow-md print:shadow-none ${
                  envSize === 'a5' ? 'min-h-[145mm]' : 'min-h-[96mm]'
                } flex flex-col justify-between`}
                style={{ fontFamily: `'Noto Sans Devanagari', 'Mukta', sans-serif` }}
              >
                <div className="flex items-start justify-between gap-4 border-b border-dashed border-slate-300 pb-2">
                  <div>
                    {speedPostTag && (
                      <span className="inline-block px-2.5 py-0.5 border-2 border-slate-900 text-[11px] font-extrabold tracking-wide">
                        SPEED POST / नोंदणीकृत टपाल
                      </span>
                    )}
                    {subjectLine && <div className="text-xs font-bold text-slate-700 mt-1">{subjectLine}</div>}
                  </div>
                  <div className="border border-slate-400 border-dashed px-3 py-2 text-[10px] text-slate-400 font-semibold">
                    तिकीट जागा
                  </div>
                </div>

                <div className="my-4 pl-6">
                  <div className="text-xs font-extrabold uppercase text-slate-500 mb-1">प्रति (To):</div>
                  <div className="text-base sm:text-lg font-extrabold whitespace-pre-wrap leading-relaxed">
                    {toAddress}
                  </div>
                </div>

                <div className="border-t-2 border-slate-800 pt-3 flex items-end justify-between">
                  <div>
                    <div className="text-[11px] font-extrabold text-slate-500">प्रेषक (From):</div>
                    <div className="text-xs font-semibold whitespace-pre-wrap leading-snug">{fromAddress}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
