import React, { useEffect, useRef, useState } from 'react';
import {
  Receipt,
  LayoutList,
  Plus,
  Trash2,
  Printer,
  Download,
  History,
  Check,
} from 'lucide-react';

interface BillItem {
  id: string;
  desc: string;
  qty: number;
  rate: number;
}

interface SavedBill {
  invoiceNo: string;
  date: string;
  customerName: string;
  total: number;
}

const BILL_HISTORY_KEY = 'mauli_bill_history_v1';

export const BillReceiptMakerTool: React.FC = () => {
  const [shopName, setShopName] = useState('माऊली डिजिटल सेवा केंद्र');
  const [shopAddress, setShopAddress] = useState('मुख्य बाजारपेठ, महाराष्ट्र');
  const [shopPhone, setShopPhone] = useState('');
  const [upiId, setUpiId] = useState('');
  const [gstNo, setGstNo] = useState('');
  const [invoiceNo, setInvoiceNo] = useState(() => `MS-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`);
  const [billDate, setBillDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [customerName, setCustomerName] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const [gstEnabled, setGstEnabled] = useState(false);
  const [gstPercent, setGstPercent] = useState(18);
  const [discount, setDiscount] = useState(0);
  const [paymentMode, setPaymentMode] = useState<'UPI' | 'रोख (Cash)' | 'कार्ड'>('UPI');
  const [items, setItems] = useState<BillItem[]>([
    { id: '1', desc: 'ऑनलाईन फॉर्म भरणे व प्रिंट', qty: 1, rate: 100 },
    { id: '2', desc: 'पासपोर्ट फोटो सेट (८ फोटो)', qty: 1, rate: 50 },
  ]);
  const [history, setHistory] = useState<SavedBill[]>(() => {
    try {
      const raw = localStorage.getItem(BILL_HISTORY_KEY);
      return raw ? (JSON.parse(raw) as SavedBill[]) : [];
    } catch {
      return [];
    }
  });
  const [savedFlag, setSavedFlag] = useState(false);
  const receiptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(BILL_HISTORY_KEY, JSON.stringify(history.slice(0, 30)));
    } catch {
      // ignore storage quota errors
    }
  }, [history]);

  const subtotal = items.reduce((s, it) => s + Math.max(0, it.qty) * Math.max(0, it.rate), 0);
  const taxable = Math.max(0, subtotal - Math.max(0, discount));
  const gstAmount = gstEnabled ? (taxable * gstPercent) / 100 : 0;
  const grandTotal = Math.round((taxable + gstAmount) * 100) / 100;

  const addItem = () =>
    setItems((prev) => [...prev, { id: String(Date.now()), desc: '', qty: 1, rate: 0 }]);

  const updateItem = (id: string, patch: Partial<BillItem>) =>
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));

  const removeItem = (id: string) =>
    setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));

  const saveToHistory = () => {
    const entry: SavedBill = {
      invoiceNo,
      date: billDate,
      customerName: customerName.trim() || 'रोख ग्राहक',
      total: grandTotal,
    };
    setHistory((prev) => [entry, ...prev.filter((h) => h.invoiceNo !== invoiceNo)].slice(0, 30));
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 1800);
  };

  const handlePrint = () => {
    const html = receiptRef.current?.innerHTML;
    if (!html) return;
    saveToHistory();
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) return;
    doc.open();
    doc.write(`<!doctype html><html lang="mr"><head><meta charset="utf-8"><title>Bill-${invoiceNo}</title>
      <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700;800&display=swap" rel="stylesheet">
      <style>
        @page { size: A4; margin: 14mm; }
        body { font-family: "Noto Sans Devanagari", sans-serif; color: #0f172a; margin: 0; font-size: 12px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #cbd5e1; padding: 7px 9px; }
        th { background: #0f172a; color: #fff; text-align: left; }
        .text-right { text-align: right; }
        .text-center { text-align: center; }
        .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 12px; }
        .totals { width: 260px; margin-left: auto; margin-top: 12px; }
        .grand { font-size: 16px; font-weight: 800; background: #f1f5f9; }
      </style></head><body>${html}</body></html>`);
    doc.close();
    window.setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      window.setTimeout(() => iframe.remove(), 1200);
    }, 350);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shrink-0">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              ग्राहक बिल / पावती मेकर (GST / Non-GST PDF)
            </h2>
            <p className="text-xs text-slate-500">
              सेवा केंद्र, सायबर कॅफे व दुकानांसाठी व्यावसायिक बिल पावती तयार करून प्रिंट / PDF करा
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={saveToHistory}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer"
          >
            {savedFlag ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <History className="w-3.5 h-3.5" />}
            <span>{savedFlag ? 'सेव्ह झाले' : 'नोंद सेव्ह'}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>बिल PDF / प्रिंट</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Controls */}
        <div className="xl:col-span-6 space-y-4 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="font-bold text-slate-800">दुकान व ग्राहकाची माहिती</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input value={shopName} onChange={(e) => setShopName(e.target.value)} placeholder="दुकानाचे नाव" className="px-3 py-2 bg-white border border-slate-300 rounded-lg font-semibold" />
              <input value={shopPhone} onChange={(e) => setShopPhone(e.target.value)} placeholder="दुकान मोबाईल नं." className="px-3 py-2 bg-white border border-slate-300 rounded-lg" />
              <input value={shopAddress} onChange={(e) => setShopAddress(e.target.value)} placeholder="दुकानाचा पत्ता" className="sm:col-span-2 px-3 py-2 bg-white border border-slate-300 rounded-lg" />
              <input value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} placeholder="बिल क्र." className="px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono" />
              <input type="date" value={billDate} onChange={(e) => setBillDate(e.target.value)} className="px-3 py-2 bg-white border border-slate-300 rounded-lg" />
              <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="ग्राहकाचे नाव" className="px-3 py-2 bg-white border border-slate-300 rounded-lg" />
              <input value={customerMobile} onChange={(e) => setCustomerMobile(e.target.value)} placeholder="ग्राहक मोबाईल" className="px-3 py-2 bg-white border border-slate-300 rounded-lg" />
              <input value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="UPI ID (पर्यायी)" className="px-3 py-2 bg-white border border-slate-300 rounded-lg" />
              <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value as 'UPI' | 'रोख (Cash)' | 'कार्ड')} className="px-3 py-2 bg-white border border-slate-300 rounded-lg">
                <option value="UPI">UPI पेमेंट</option>
                <option value="रोख (Cash)">रोख (Cash)</option>
                <option value="कार्ड">कार्ड / ऑनलाइन</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                <input type="checkbox" checked={gstEnabled} onChange={(e) => setGstEnabled(e.target.checked)} />
                <span>GST लागू करा</span>
              </label>
              {gstEnabled && (
                <>
                  <input value={gstNo} onChange={(e) => setGstNo(e.target.value)} placeholder="GSTIN नंबर" className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono uppercase w-40" />
                  <select value={gstPercent} onChange={(e) => setGstPercent(Number(e.target.value))} className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg">
                    <option value={5}>5% GST</option>
                    <option value={12}>12% GST</option>
                    <option value={18}>18% GST</option>
                    <option value={28}>28% GST</option>
                  </select>
                </>
              )}
              <label className="inline-flex items-center gap-1.5 ml-auto">
                <span className="font-semibold text-slate-600">सूट (₹):</span>
                <input
                  type="number"
                  min={0}
                  value={discount}
                  onChange={(e) => setDiscount(Number(e.target.value) || 0)}
                  className="w-20 px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-right font-mono"
                />
              </label>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800">सेवा / वस्तूंची यादी</span>
              <button type="button" onClick={addItem} className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-600 text-white rounded-lg text-[11px] font-bold cursor-pointer">
                <Plus className="w-3 h-3" /> सेवा जोडा
              </button>
            </div>
            {items.map((it) => (
              <div key={it.id} className="grid grid-cols-12 gap-1.5 items-center">
                <input
                  value={it.desc}
                  onChange={(e) => updateItem(it.id, { desc: e.target.value })}
                  placeholder="सेवेचे नाव (उदा. PVC कार्ड प्रिंट)"
                  className="col-span-6 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                />
                <input
                  type="number"
                  min={1}
                  value={it.qty}
                  onChange={(e) => updateItem(it.id, { qty: Number(e.target.value) || 0 })}
                  className="col-span-2 px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-center font-mono"
                />
                <input
                  type="number"
                  min={0}
                  value={it.rate}
                  onChange={(e) => updateItem(it.id, { rate: Number(e.target.value) || 0 })}
                  className="col-span-3 px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-right font-mono"
                />
                <button type="button" onClick={() => removeItem(it.id)} className="col-span-1 p-1.5 text-slate-400 hover:text-red-600 cursor-pointer flex justify-center">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {history.length > 0 && (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-1.5">
              <div className="text-[11px] font-bold text-slate-600">अलीकडील बिले ({history.length})</div>
              <div className="max-h-28 overflow-y-auto divide-y divide-slate-200">
                {history.slice(0, 8).map((h) => (
                  <div key={h.invoiceNo} className="flex items-center justify-between py-1 text-[11px]">
                    <span className="font-mono text-slate-500">{h.invoiceNo}</span>
                    <span className="font-semibold text-slate-800 truncate px-2">{h.customerName}</span>
                    <span className="font-bold font-mono text-emerald-700">₹{h.total.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Live Receipt Preview */}
        <div className="xl:col-span-6 bg-slate-100 rounded-2xl border border-slate-200 p-4 overflow-x-auto">
          <div ref={receiptRef} className="bg-white border border-slate-300 shadow-sm p-6 text-xs text-slate-900 space-y-4">
            <div className="header flex justify-between items-start border-b-2 border-slate-900 pb-3">
              <div>
                <div className="text-lg font-extrabold text-slate-900">{shopName || 'दुकान नाव'}</div>
                <div className="text-[11px] text-slate-600">{shopAddress}</div>
                {shopPhone && <div className="text-[11px] text-slate-600">मो.: {shopPhone}</div>}
                {gstEnabled && gstNo && <div className="text-[11px] font-mono font-bold mt-0.5">GSTIN: {gstNo}</div>}
              </div>
              <div className="text-right">
                <div className="text-sm font-black uppercase tracking-wide text-indigo-700">
                  {gstEnabled ? 'TAX INVOICE' : 'सेवा पावती / BILL'}
                </div>
                <div className="font-mono text-[11px] mt-1">बिल क्र.: <strong>{invoiceNo}</strong></div>
                <div className="text-[11px]">दिनांक: <strong>{billDate}</strong></div>
              </div>
            </div>

            <div className="flex justify-between text-[11px] bg-slate-50 p-2.5 rounded border border-slate-200">
              <div>
                <strong>ग्राहक:</strong> {customerName.trim() || 'रोख ग्राहक'}
                {customerMobile && <span className="ml-2 font-mono">({customerMobile})</span>}
              </div>
              <div><strong>पेमेंट पद्धत:</strong> {paymentMode}</div>
            </div>

            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="border border-slate-700 p-2 text-center w-10">अ.क्र.</th>
                  <th className="border border-slate-700 p-2 text-left">सेवेचे / वस्तूचे वर्णन</th>
                  <th className="border border-slate-700 p-2 text-center w-14">नग</th>
                  <th className="border border-slate-700 p-2 text-right w-20">दर (₹)</th>
                  <th className="border border-slate-700 p-2 text-right w-24">रक्कम (₹)</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it, idx) => (
                  <tr key={it.id}>
                    <td className="border border-slate-300 p-2 text-center">{idx + 1}</td>
                    <td className="border border-slate-300 p-2">{it.desc || '-'}</td>
                    <td className="border border-slate-300 p-2 text-center font-mono">{it.qty}</td>
                    <td className="border border-slate-300 p-2 text-right font-mono">{it.rate.toFixed(2)}</td>
                    <td className="border border-slate-300 p-2 text-right font-mono font-semibold">
                      {(it.qty * it.rate).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="totals ml-auto w-64 space-y-1 text-xs">
              <div className="flex justify-between"><span>उप-एकूण:</span><span className="font-mono">₹{subtotal.toFixed(2)}</span></div>
              {discount > 0 && <div className="flex justify-between text-emerald-700"><span>सूट:</span><span className="font-mono">- ₹{discount.toFixed(2)}</span></div>}
              {gstEnabled && <div className="flex justify-between"><span>GST ({gstPercent}%):</span><span className="font-mono">₹{gstAmount.toFixed(2)}</span></div>}
              <div className="grand flex justify-between border-t-2 border-slate-900 pt-2 text-base font-extrabold">
                <span>एकूण देय:</span>
                <span className="font-mono">₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>

            <div className="pt-8 flex justify-between items-end text-[11px] border-t border-dashed border-slate-300">
              <div className="text-slate-600">
                {upiId && <div><strong>UPI ID:</strong> {upiId}</div>}
                <div>धन्यवाद! पुन्हा अवश्य भेट द्या.</div>
              </div>
              <div className="text-center">
                <div className="border-t border-slate-700 px-5 pt-1 font-bold">अधिकृत स्वाक्षरी</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface RateRow {
  id: string;
  service: string;
  rate: string;
}

const RATE_THEMES = [
  { id: 'indigo', label: 'रॉयल इंडिगो', header: '#1e1b4b', accent: '#f59e0b', tint: '#eef2ff' },
  { id: 'emerald', label: 'हिरवा सेवा', header: '#064e3b', accent: '#fbbf24', tint: '#ecfdf5' },
  { id: 'maroon', label: 'लाल / केशरी', header: '#7f1d1d', accent: '#fbbf24', tint: '#fef2f2' },
  { id: 'slate', label: 'क्लासिक डार्क', header: '#0f172a', accent: '#38bdf8', tint: '#f1f5f9' },
];

export const RateCardMakerTool: React.FC = () => {
  const [title, setTitle] = useState('माऊली डिजिटल सेवा केंद्र');
  const [subtitle, setSubtitle] = useState('आमच्याकडे सर्व ऑनलाईन सरकारी व डिजिटल सेवा उपलब्ध');
  const [footer, setFooter] = useState('वेळ: स. ९:०० ते रा. ८:०० | संपर्क: 98XXXXXXXX');
  const [themeId, setThemeId] = useState('indigo');
  const [rows, setRows] = useState<RateRow[]>([
    { id: '1', service: 'ब्लॅक अँड व्हाइट झेरॉक्स / प्रिंट (प्रति पान)', rate: '₹ 5' },
    { id: '2', service: 'रंगीत (Colour) प्रिंट आउट (A4)', rate: '₹ 15' },
    { id: '3', service: 'पासपोर्ट फोटो (८ फोटो सेट)', rate: '₹ 50' },
    { id: '4', service: 'आधार / पॅन PVC स्मार्ट कार्ड प्रिंट', rate: '₹ 60' },
    { id: '5', service: 'लॅमिनेशन (A4 / ओळखपत्र)', rate: '₹ 20 / ₹ 30' },
    { id: '6', service: 'जात / उत्पन्न / रहिवासी दाखला अर्ज', rate: '₹ 100' },
    { id: '7', service: 'नवीन पॅन कार्ड (PAN) अर्ज', rate: '₹ 180' },
    { id: '8', service: 'नोकरी / शिष्यवृत्ती ऑनलाईन फॉर्म', rate: '₹ 80' },
  ]);
  const [downloading, setDownloading] = useState(false);

  const theme = RATE_THEMES.find((t) => t.id === themeId) || RATE_THEMES[0];

  const addRow = () => setRows((p) => [...p, { id: String(Date.now()), service: '', rate: '₹ ' }]);
  const updateRow = (id: string, patch: Partial<RateRow>) =>
    setRows((p) => p.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const removeRow = (id: string) => setRows((p) => (p.length > 1 ? p.filter((r) => r.id !== id) : p));

  const downloadPosterPng = async () => {
    setDownloading(true);
    try {
      await document.fonts.ready;
      const W = 1240;
      const rowH = 74;
      const H = Math.max(1754, 460 + rows.length * rowH + 170);
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);

      // Outer border
      ctx.strokeStyle = theme.header;
      ctx.lineWidth = 14;
      ctx.strokeRect(24, 24, W - 48, H - 48);

      // Header band
      ctx.fillStyle = theme.header;
      ctx.fillRect(42, 42, W - 84, 250);
      ctx.fillStyle = theme.accent;
      ctx.fillRect(42, 282, W - 84, 14);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 58px "Noto Sans Devanagari", sans-serif';
      ctx.fillText(title, W / 2, 145, W - 150);

      ctx.fillStyle = theme.accent;
      ctx.font = '700 32px "Noto Sans Devanagari", sans-serif';
      ctx.fillText('✦ सेवा दरपत्रक (RATE CARD) ✦', W / 2, 206);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '500 24px "Noto Sans Devanagari", sans-serif';
      ctx.fillText(subtitle, W / 2, 256, W - 160);

      // Table Header
      let y = 340;
      ctx.fillStyle = theme.header;
      ctx.fillRect(80, y, W - 160, 62);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 28px "Noto Sans Devanagari", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('अ.क्र.', 105, y + 41);
      ctx.fillText('सेवेचे नाव', 210, y + 41);
      ctx.textAlign = 'right';
      ctx.fillText('दर (₹)', W - 115, y + 41);
      y += 62;

      rows.forEach((r, idx) => {
        ctx.fillStyle = idx % 2 === 0 ? theme.tint : '#ffffff';
        ctx.fillRect(80, y, W - 160, rowH);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.strokeRect(80, y, W - 160, rowH);

        ctx.fillStyle = '#0f172a';
        ctx.font = '700 27px "Noto Sans Devanagari", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${idx + 1}.`, 110, y + 47);
        ctx.font = '600 27px "Noto Sans Devanagari", sans-serif';
        ctx.fillText(r.service || '-', 210, y + 47, W - 470);
        ctx.fillStyle = theme.header;
        ctx.font = '800 30px "Noto Sans Devanagari", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(r.rate || '-', W - 115, y + 47);
        y += rowH;
      });

      // Footer strip
      const fy = H - 140;
      ctx.fillStyle = theme.header;
      ctx.fillRect(42, fy, W - 84, 96);
      ctx.fillStyle = theme.accent;
      ctx.font = '700 28px "Noto Sans Devanagari", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(footer, W / 2, fy + 58, W - 140);

      const link = document.createElement('a');
      link.download = 'mauliservices-rate-card.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-rose-600 to-pink-600 text-white flex items-center justify-center shrink-0">
            <LayoutList className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              सेवा दरपत्रक पोस्टर मेकर (Shop Rate Card)
            </h2>
            <p className="text-xs text-slate-500">
              दुकानात लावण्यासाठी A4 हाय-रेझोल्युशन मराठी दरपत्रक PNG पोस्टर तयार करा
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={downloading}
          onClick={downloadPosterPng}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>{downloading ? 'बनवत आहे...' : 'A4 दरपत्रक PNG डाउनलोड'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-6 space-y-3 text-xs">
          <div className="flex flex-wrap gap-2">
            {RATE_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setThemeId(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-bold cursor-pointer ${
                  themeId === t.id ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: t.header }} />
                <span>{t.label}</span>
              </button>
            ))}
          </div>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="दुकानाचे नाव" className="w-full px-3 py-2 border border-slate-300 rounded-lg font-bold" />
          <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="उपशीर्षक" className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          <input value={footer} onChange={(e) => setFooter(e.target.value)} placeholder="वेळ व मोबाईल नंबर" className="w-full px-3 py-2 border border-slate-300 rounded-lg" />

          <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div className="flex justify-between items-center">
              <span className="font-bold text-slate-800">सेवा व दर ({rows.length})</span>
              <button type="button" onClick={addRow} className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-900 text-white rounded-lg text-[11px] font-bold cursor-pointer">
                <Plus className="w-3 h-3" /> नवीन सेवा
              </button>
            </div>
            {rows.map((r) => (
              <div key={r.id} className="flex gap-1.5 items-center">
                <input value={r.service} onChange={(e) => updateRow(r.id, { service: e.target.value })} placeholder="सेवा" className="flex-1 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg" />
                <input value={r.rate} onChange={(e) => updateRow(r.id, { rate: e.target.value })} placeholder="₹" className="w-28 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-right" />
                <button type="button" onClick={() => removeRow(r.id)} className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-6 bg-slate-100 rounded-2xl p-4 border border-slate-200">
          <div className="bg-white shadow-md mx-auto max-w-[460px] overflow-hidden border-4" style={{ borderColor: theme.header }}>
            <div className="p-5 text-center text-white" style={{ backgroundColor: theme.header }}>
              <div className="text-lg font-extrabold">{title}</div>
              <div className="text-xs font-bold mt-1" style={{ color: theme.accent }}>
                ✦ सेवा दरपत्रक (RATE CARD) ✦
              </div>
              <div className="text-[11px] text-slate-200 mt-1">{subtitle}</div>
            </div>
            <div className="h-1.5" style={{ backgroundColor: theme.accent }} />
            <div className="p-3 space-y-1">
              {rows.map((r, i) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded text-xs border border-slate-200"
                  style={{ backgroundColor: i % 2 === 0 ? theme.tint : '#ffffff' }}
                >
                  <span className="font-semibold text-slate-800">{i + 1}. {r.service || '-'}</span>
                  <span className="font-extrabold shrink-0" style={{ color: theme.header }}>{r.rate}</span>
                </div>
              ))}
            </div>
            <div className="p-3 text-center text-xs font-bold" style={{ backgroundColor: theme.header, color: theme.accent }}>
              {footer}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
