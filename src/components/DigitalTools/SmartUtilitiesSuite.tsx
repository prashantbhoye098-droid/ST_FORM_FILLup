import React, { useMemo, useRef, useState } from 'react';
import {
  Calculator,
  CheckSquare,
  Keyboard,
  Copy,
  Check,
  Download,
  ShieldCheck,
  ShieldAlert,
  FileText,
  Mic,
  MicOff,
} from 'lucide-react';

// ============================
// 1. SMART CALCULATORS (Age, Land Units, Interest/EMI)
// ============================
type CalcTab = 'age' | 'land' | 'interest';

export const SmartCalculatorsTool: React.FC = () => {
  const [tab, setTab] = useState<CalcTab>('age');

  // Age Calculator
  const [dob, setDob] = useState('2000-01-01');
  const [asOf, setAsOf] = useState(() => new Date().toISOString().slice(0, 10));

  const ageResult = useMemo(() => {
    const start = new Date(dob);
    const end = new Date(asOf);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) return null;
    let years = end.getFullYear() - start.getFullYear();
    let months = end.getMonth() - start.getMonth();
    let days = end.getDate() - start.getDate();
    if (days < 0) {
      months -= 1;
      days += new Date(end.getFullYear(), end.getMonth(), 0).getDate();
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    const totalDays = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    const totalMonths = years * 12 + months;
    return { years, months, days, totalDays, totalMonths };
  }, [dob, asOf]);

  // Land Unit Converter (Maharashtra standard)
  const [landValue, setLandValue] = useState('1');
  const [landUnit, setLandUnit] = useState<'guntha' | 'acre' | 'hectare' | 'sqft' | 'sqm' | 'bigha'>('guntha');

  const landConversions = useMemo(() => {
    const v = parseFloat(landValue);
    if (!Number.isFinite(v) || v < 0) return null;
    // Base unit: square feet (1 Guntha = 1089 sq.ft, 1 Acre = 40 Guntha = 43560 sq.ft, 1 Hectare = 107639.104 sq.ft)
    const toSqFt: Record<typeof landUnit, number> = {
      sqft: 1,
      sqm: 10.7639104,
      guntha: 1089,
      acre: 43560,
      hectare: 107639.104,
      bigha: 27225, // Maharashtra standard (~25 Guntha)
    };
    const sqFt = v * toSqFt[landUnit];
    return {
      guntha: sqFt / 1089,
      acre: sqFt / 43560,
      hectare: sqFt / 107639.104,
      sqft: sqFt,
      sqm: sqFt / 10.7639104,
      bigha: sqFt / 27225,
    };
  }, [landValue, landUnit]);

  // Interest / EMI Calculator
  const [principal, setPrincipal] = useState('100000');
  const [rate, setRate] = useState('10');
  const [durationMonths, setDurationMonths] = useState('12');
  const [interestType, setInterestType] = useState<'simple' | 'compound' | 'emi'>('simple');

  const interestResult = useMemo(() => {
    const P = parseFloat(principal) || 0;
    const R = parseFloat(rate) || 0;
    const M = parseFloat(durationMonths) || 0;
    const Y = M / 12;
    if (P <= 0 || M <= 0) return null;
    if (interestType === 'simple') {
      const interest = (P * R * Y) / 100;
      return { interest, total: P + interest, emi: (P + interest) / M };
    }
    if (interestType === 'compound') {
      const total = P * Math.pow(1 + R / 100, Y);
      return { interest: total - P, total, emi: total / M };
    }
    const rMonthly = R / 12 / 100;
    if (rMonthly === 0) return { interest: 0, total: P, emi: P / M };
    const emi = (P * rMonthly * Math.pow(1 + rMonthly, M)) / (Math.pow(1 + rMonthly, M) - 1);
    const total = emi * M;
    return { interest: total - P, total, emi };
  }, [principal, rate, durationMonths, interestType]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-5">
      <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-600 to-indigo-600 text-white flex items-center justify-center shrink-0">
          <Calculator className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            स्मार्ट कॅल्क्युलेटर्स (वय · जमीन क्षेत्र · व्याज/EMI)
          </h2>
          <p className="text-xs text-slate-500">
            सरकारी परीक्षा वय पात्रता, गुंठे-एकर-हेक्टर रूपांतरण व कर्ज व्याज हिशोब — १००% ऑफलाईन
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'age', label: 'वय व जन्मतारीख कॅल्क्युलेटर' },
          { id: 'land', label: 'जमीन क्षेत्र (गुंठे ↔ एकर ↔ हेक्टर)' },
          { id: 'interest', label: 'व्याज व हप्ता (EMI) कॅल्क्युलेटर' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as CalcTab)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              tab === t.id ? 'bg-sky-600 text-white border-sky-600' : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'age' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs">
              <span className="font-bold text-slate-700">जन्मतारीख (Date of Birth)</span>
              <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm" />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-bold text-slate-700">ज्या तारखेपर्यंत मोजायचे</span>
              <input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm" />
            </label>
          </div>
          {ageResult ? (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { label: 'वर्षे', value: ageResult.years },
                { label: 'महिने', value: ageResult.months },
                { label: 'दिवस', value: ageResult.days },
                { label: 'एकूण महिने', value: ageResult.totalMonths },
                { label: 'एकूण दिवस', value: ageResult.totalDays.toLocaleString('en-IN') },
              ].map((b) => (
                <div key={b.label} className="p-4 rounded-xl bg-sky-50 border border-sky-200 text-center">
                  <div className="text-2xl font-black text-sky-900 tabular-nums">{b.value}</div>
                  <div className="text-xs font-semibold text-sky-700 mt-0.5">{b.label}</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-red-600 font-semibold">कृपया वैध जन्मतारीख निवडा.</p>
          )}
        </div>
      )}

      {tab === 'land' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs">
              <span className="font-bold text-slate-700">जमीन मोजमाप (संख्या)</span>
              <input type="number" min={0} step="any" value={landValue} onChange={(e) => setLandValue(e.target.value)} className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm font-mono" />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-bold text-slate-700">एकक निवडा</span>
              <select value={landUnit} onChange={(e) => setLandUnit(e.target.value as typeof landUnit)} className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm">
                <option value="guntha">गुंठे / आर (Guntha)</option>
                <option value="acre">एकर (Acre)</option>
                <option value="hectare">हेक्टर (Hectare)</option>
                <option value="bigha">बिघा (Bigha - महाराष्ट्र)</option>
                <option value="sqft">चौरस फूट (Sq.Ft)</option>
                <option value="sqm">चौरस मीटर (Sq.M)</option>
              </select>
            </label>
          </div>
          {landConversions && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { label: 'गुंठे / आर (Guntha)', val: landConversions.guntha.toFixed(4) },
                { label: 'एकर (Acre)', val: landConversions.acre.toFixed(4) },
                { label: 'हेक्टर (Hectare)', val: landConversions.hectare.toFixed(4) },
                { label: 'बिघा (Bigha)', val: landConversions.bigha.toFixed(4) },
                { label: 'चौरस फूट (Sq.Ft)', val: landConversions.sqft.toFixed(2) },
                { label: 'चौरस मीटर (Sq.M)', val: landConversions.sqm.toFixed(2) },
              ].map((c) => (
                <div key={c.label} className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-xl font-black font-mono text-emerald-900 tabular-nums">{c.val}</div>
                  <div className="text-xs font-semibold text-emerald-700 mt-0.5">{c.label}</div>
                </div>
              ))}
            </div>
          )}
          <p className="text-[11px] text-slate-500">टीप: १ एकर = ४० गुंठे = ४३,५६० चौ.फूट; १ हेक्टर = २.४७१ एकर = ९८.८४ आर; १ गुंठा = १,०८९ चौ.फूट.</p>
        </div>
      )}

      {tab === 'interest' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'simple', label: 'सरळव्याज (Simple)' },
              { id: 'compound', label: 'चक्रवाढ व्याज (Compound)' },
              { id: 'emi', label: 'बँक कर्ज EMI' },
            ].map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => setInterestType(it.id as typeof interestType)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  interestType === it.id ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {it.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-bold text-slate-700">मुद्दल रक्कम (₹)</span>
              <input type="number" value={principal} onChange={(e) => setPrincipal(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">वार्षिक व्याज दर (%)</span>
              <input type="number" step="0.1" value={rate} onChange={(e) => setRate(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">कालावधी (महिने)</span>
              <input type="number" value={durationMonths} onChange={(e) => setDurationMonths(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-mono" />
            </label>
          </div>
          {interestResult && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                <div className="text-2xl font-black font-mono text-amber-900">₹ {interestResult.interest.toFixed(2)}</div>
                <div className="text-xs font-semibold text-amber-700">एकूण व्याज</div>
              </div>
              <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200">
                <div className="text-2xl font-black font-mono text-indigo-900">₹ {interestResult.emi.toFixed(2)}</div>
                <div className="text-xs font-semibold text-indigo-700">मासिक हप्ता (EMI)</div>
              </div>
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-2xl font-black font-mono text-emerald-900">₹ {interestResult.total.toFixed(2)}</div>
                <div className="text-xs font-semibold text-emerald-700">एकूण देय रक्कम</div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ============================
// 2. FORM PRE-CHECKLIST & FORMAT VALIDATOR
// ============================
const CHECKLISTS: Record<string, { title: string; docs: string[] }> = {
  domicile: {
    title: 'रहिवासी दाखला (Domicile)',
    docs: ['आधार कार्ड', 'रेशन कार्ड / वीज बिल', 'शाळा सोडल्याचा दाखला (LC) / जन्म दाखला', 'मागील १५ वर्षांचा वास्तव्याचा पुरावा', 'पासपोर्ट साईज फोटो', 'स्वयंघोषणापत्र'],
  },
  income: {
    title: 'उत्पन्नाचा दाखला (Income)',
    docs: ['आधार कार्ड व रेशन कार्ड', 'तलाठी उत्पन्न अहवाल', 'पगार स्लिप / फॉर्म १६ (नोकरी असल्यास)', 'प्रपत्र-अ ३ वर्षांचे घोषणापत्र', 'पासपोर्ट फोटो'],
  },
  caste_st: {
    title: 'ST जात प्रमाणपत्र व वंशावळ',
    docs: ['अर्जदाराचा शाळा दाखला (LC)', 'वडील / आजोबांचा ६ सप्टेंबर १९५० पूर्वीचा पुरावा', 'नमुना ३ वंशावळ शपथपत्र', 'महसुली पुरावा (७/१२ / कोतवाल नक्कल)', 'नातेवाईकाचा जात वैधता पुरावा (असल्यास)'],
  },
  ews_ncl: {
    title: 'EWS / नॉन-क्रिमीलेअर (NCL)',
    docs: ['मागील ३ वर्षांचा उत्पन्नाचा दाखला', 'जात दाखला (NCL साठी)', 'रेशन कार्ड व आधार कार्ड', 'शेतजमीन ७/१२ व ८-अ (EWS साठी)', 'स्वयंघोषणापत्र'],
  },
  pan: {
    title: 'नवीन पॅन कार्ड (Form 49A)',
    docs: ['आधार कार्ड (नाव व जन्मतारीख अचूक)', '२ ताजे रंगीत फोटो (3.5×2.5 cm)', 'काळ्या शाईतील स्वाक्षरी', 'मोबाईल नंबर व ईमेल आयडी'],
  },
};

export const FormChecklistValidatorTool: React.FC = () => {
  const [selectedKey, setSelectedKey] = useState('domicile');
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  // Validators
  const [panVal, setPanVal] = useState('');
  const [aadhaarVal, setAadhaarVal] = useState('');
  const [ifscVal, setIfscVal] = useState('');
  const [mobileVal, setMobileVal] = useState('');
  const [pinVal, setPinVal] = useState('');

  const list = CHECKLISTS[selectedKey];
  const doneCount = list.docs.filter((d) => checked[`${selectedKey}:${d}`]).length;

  const validators = [
    { label: 'PAN नंबर', val: panVal, set: setPanVal, placeholder: 'ABCDE1234F', ok: /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(panVal.trim().toUpperCase()), hint: '५ अक्षरे + ४ अंक + १ अक्षर' },
    { label: 'आधार नंबर', val: aadhaarVal, set: setAadhaarVal, placeholder: '1234 5678 9012', ok: /^[2-9][0-9]{11}$/.test(aadhaarVal.replace(/\s/g, '')), hint: '१२ अंक (२ ते ९ ने सुरू होणारे)' },
    { label: 'IFSC कोड', val: ifscVal, set: setIfscVal, placeholder: 'SBIN0001234', ok: /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscVal.trim().toUpperCase()), hint: '४ अक्षरे + 0 + ६ अक्षरे/अंक' },
    { label: 'मोबाईल नंबर', val: mobileVal, set: setMobileVal, placeholder: '9876543210', ok: /^[6-9][0-9]{9}$/.test(mobileVal.replace(/\D/g, '')), hint: '१० अंक (६ ते ९ ने सुरू होणारे)' },
    { label: 'पिनकोड', val: pinVal, set: setPinVal, placeholder: '411001', ok: /^[1-9][0-9]{5}$/.test(pinVal.replace(/\D/g, '')), hint: '६ अंक' },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-6">
      <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-600 to-green-600 text-white flex items-center justify-center shrink-0">
          <CheckSquare className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            कागदपत्र चेकलिस्ट व फॉर्म फॉरमॅट तपासणी
          </h2>
          <p className="text-xs text-slate-500">
            अर्ज सबमिट करण्यापूर्वी कागदपत्रांची खात्री करा आणि PAN / आधार / IFSC / मोबाईल फॉरमॅट तपासा
          </p>
        </div>
      </div>

      {/* Checklist */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {Object.entries(CHECKLISTS).map(([k, v]) => (
            <button
              key={k}
              type="button"
              onClick={() => setSelectedKey(k)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                selectedKey === k ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              {v.title}
            </button>
          ))}
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">{list.title} — आवश्यक कागदपत्रे</span>
            <span className="font-bold tabular-nums text-emerald-700">{doneCount} / {list.docs.length} तयार</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {list.docs.map((doc) => {
              const key = `${selectedKey}:${doc}`;
              const isDone = Boolean(checked[key]);
              return (
                <label
                  key={doc}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                    isDone ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold' : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isDone}
                    onChange={(e) => setChecked((prev) => ({ ...prev, [key]: e.target.checked }))}
                  />
                  <span>{doc}</span>
                </label>
              );
            })}
          </div>
        </div>
      </div>

      {/* Format Validators */}
      <div className="space-y-3 border-t border-slate-200 pt-5">
        <h3 className="text-sm font-bold text-slate-900">त्वरित फॉरमॅट तपासणी (Validator)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {validators.map((v) => {
            const hasInput = v.val.trim().length > 0;
            return (
              <div key={v.label} className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">{v.label}</span>
                  {hasInput && (
                    v.ok ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                        <ShieldCheck className="w-3.5 h-3.5" /> अचूक
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-red-600 font-bold text-[11px]">
                        <ShieldAlert className="w-3.5 h-3.5" /> चुकीचा
                      </span>
                    )
                  )}
                </div>
                <input
                  value={v.val}
                  onChange={(e) => v.set(e.target.value)}
                  placeholder={v.placeholder}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono uppercase text-xs"
                />
                <div className="text-[11px] text-slate-500">{v.hint}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ============================
// 3. MARATHI PHONETIC TYPING HELPER (Offline)
// ============================
const WORD_MAP: Record<string, string> = {
  namaskar: 'नमस्कार',
  prati: 'प्रति',
  saheb: 'साहेब',
  tahasildar: 'तहसीलदार',
  talathi: 'तलाठी',
  sarpanch: 'सरपंच',
  gramsevak: 'ग्रामसेवक',
  vishay: 'विषय',
  mahoday: 'महोदय',
  arjadar: 'अर्जदार',
  nav: 'नाव',
  patta: 'पत्ता',
  gav: 'गाव',
  taluka: 'तालुका',
  jilha: 'जिल्हा',
  dinank: 'दिनांक',
  thikana: 'ठिकाण',
  sahi: 'स्वाक्षरी',
  swakshari: 'स्वाक्षरी',
  dakhala: 'दाखला',
  dakhla: 'दाखला',
  utpanna: 'उत्पन्न',
  rahivasi: 'रहिवासी',
  jat: 'जात',
  pramanpatra: 'प्रमाणपत्र',
  swaghoshna: 'स्वयंघोषणापत्र',
  shapathpatra: 'शपथपत्र',
  vanshaval: 'वंशावळ',
  dhanyavad: 'धन्यवाद',
  aapla: 'आपला',
  aapli: 'आपली',
  vishwasu: 'विश्वासू',
  savinay: 'सविनय',
  vinanti: 'विनंती',
  maharashtra: 'महाराष्ट्र',
  shasan: 'शासन',
  sarkar: 'सरकार',
  kendra: 'केंद्र',
  seva: 'सेवा',
  mauli: 'माऊली',
  bharat: 'भारत',
  aadhar: 'आधार',
  pan: 'पॅन',
  ration: 'रेशन',
  bank: 'बँक',
  khate: 'खाते',
  shikshan: 'शिक्षण',
  shishyavrutti: 'शिष्यवृत्ती',
  naukri: 'नोकरी',
  shetkari: 'शेतकरी',
  pikvima: 'पिकविमा',
  kutumb: 'कुटुंब',
  varshik: 'वार्षिक',
  karj: 'कर्ज',
  mi: 'मी',
  majhe: 'माझे',
  majha: 'माझा',
  aani: 'आणि',
  ani: 'आणि',
  aahe: 'आहे',
  ahe: 'आहे',
  nahi: 'नाही',
  sathi: 'साठी',
  yanchya: 'यांच्या',
  karita: 'करिता',
  krupa: 'कृपा',
  krupaya: 'कृपया',
  deun: 'देऊन',
  dyave: 'द्यावे',
  hi: 'ही',
  ho: 'हो',
  te: 'ते',
  va: 'व',
  ki: 'की',
};

const QUICK_PHRASES = [
  'मा. तहसीलदार साहेब,',
  'विषय: उत्पन्नाचा दाखला मिळणेबाबत.',
  'महोदय, सविनय सादर करण्यात येते की,',
  'वरील दिलेली माहिती माझ्या माहिती व समजुतीनुसार पूर्णपणे सत्य व अचूक आहे.',
  'तरी कृपया आवश्यक ती कार्यवाही व्हावी, ही नम्र विनंती.',
  'आपला विश्वासू,',
  'अर्जदाराची स्वाक्षरी',
];

function romanWordToDevanagari(word: string): string {
  const lower = word.toLowerCase();
  if (WORD_MAP[lower]) return WORD_MAP[lower];
  // Simple fallback consonant/vowel transliteration
  const pairs: Array<[RegExp, string]> = [
    [/chh/gi, 'छ'], [/ksh/gi, 'क्ष'], [/gny/gi, 'ज्ञ'], [/dny/gi, 'ज्ञ'],
    [/sh/gi, 'श'], [/ch/gi, 'च'], [/kh/gi, 'ख'], [/gh/gi, 'घ'],
    [/th/gi, 'थ'], [/dh/gi, 'ध'], [/ph/gi, 'फ'], [/bh/gi, 'भ'],
    [/jh/gi, 'झ'], [/nh/gi, 'ण'],
    [/aa/gi, 'ा'], [/ee/gi, 'ी'], [/ii/gi, 'ी'], [/oo/gi, 'ू'], [/uu/gi, 'ू'],
    [/ai/gi, 'ै'], [/au/gi, 'ौ'],
    [/k/gi, 'क'], [/g/gi, 'ग'], [/j/gi, 'ज'], [/t/gi, 'त'], [/d/gi, 'द'],
    [/n/gi, 'न'], [/p/gi, 'प'], [/f/gi, 'फ'], [/b/gi, 'ब'], [/m/gi, 'म'],
    [/y/gi, 'य'], [/r/gi, 'र'], [/l/gi, 'ल'], [/v/gi, 'व'], [/w/gi, 'व'],
    [/s/gi, 'स'], [/h/gi, 'ह'],
    [/a/gi, ''], [/i/gi, 'ि'], [/u/gi, 'ु'], [/e/gi, 'े'], [/o/gi, 'ो'],
  ];
  let out = word;
  for (const [re, rep] of pairs) out = out.replace(re, rep);
  return out;
}

export const MarathiTypingTool: React.FC = () => {
  const [roman, setRoman] = useState('');
  const [marathi, setMarathi] = useState('');
  const [copied, setCopied] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceMsg, setVoiceMsg] = useState('');
  const recognitionRef = useRef<any>(null);

  const toggleVoice = () => {
    const SpeechRecognitionCtor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      setVoiceMsg('या ब्राउझरमध्ये Voice Typing उपलब्ध नाही. Chrome मध्ये प्रयत्न करा किंवा खाली टाईप करा.');
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const recognition = new SpeechRecognitionCtor();
    recognition.lang = 'mr-IN';
    recognition.interimResults = false;
    recognition.continuous = true;
    recognition.onresult = (event: any) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) transcript += event.results[i][0].transcript;
      }
      if (transcript.trim()) {
        setMarathi((prev) => (prev ? `${prev} ${transcript.trim()}` : transcript.trim()));
      }
    };
    recognition.onerror = () => {
      setListening(false);
      setVoiceMsg('Voice Typing थांबले. माईक परवानगी तपासा किंवा टाईप करा.');
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setVoiceMsg('');
    recognition.start();
    setListening(true);
  };

  const convertRoman = (src: string) => {
    setRoman(src);
    const converted = src.replace(/[A-Za-z]+/g, (w) => romanWordToDevanagari(w));
    setMarathi(converted);
  };

  const handleCopy = async () => {
    if (!marathi) return;
    try {
      await navigator.clipboard.writeText(marathi);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const downloadFile = (ext: 'txt' | 'doc') => {
    if (!marathi) return;
    const isDoc = ext === 'doc';
    const content = isDoc
      ? `<!doctype html><html lang="mr"><head><meta charset="utf-8"><style>body{font-family:"Noto Sans Devanagari",Arial,sans-serif;font-size:12pt;line-height:1.7;padding:24px;white-space:pre-wrap;}</style></head><body>${marathi.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</body></html>`
      : marathi;
    const blob = new Blob([content], { type: isDoc ? 'application/msword;charset=utf-8' : 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `marathi-typing.${ext}`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-5">
      <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 text-white flex items-center justify-center shrink-0">
          <Keyboard className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            मराठी टायपिंग पॅड (इंग्रजी → मराठी)
          </h2>
          <p className="text-xs text-slate-500">
            इंग्रजीमध्ये टाईप करा (उदा. <span className="font-mono">namaskar saheb dakhala sathi vinanti</span>) आणि थेट मराठीत कॉपी / Word डाउनलोड करा
          </p>
        </div>
      </div>

      {/* Voice typing (browser speech recognition, optional) */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={toggleVoice}
          className={`inline-flex min-h-[48px] items-center gap-2 px-5 rounded-xl text-sm font-extrabold text-white cursor-pointer ${listening ? 'bg-red-600 hover:bg-red-500 animate-pulse' : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500'}`}
        >
          {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          {listening ? 'ऐकत आहे… थांबवण्यासाठी दाबा' : '🎤 मराठी Voice Typing सुरू करा'}
        </button>
        <span className="text-[11px] font-semibold text-slate-500">बोला, मजकूर थेट मराठी युनिकोडमध्ये खाली येईल. (Chrome मध्ये उत्तम चालते)</span>
        {voiceMsg && <span className="text-[11px] font-bold text-red-600">{voiceMsg}</span>}
      </div>

      {/* Quick Govt Phrases */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-bold text-slate-600">नेहमी लागणारी शासकीय वाक्ये (१-क्लिकमध्ये जोडा):</div>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_PHRASES.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setMarathi((prev) => (prev ? `${prev}\n${p}` : p))}
              className="px-2.5 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200 text-xs font-medium cursor-pointer"
            >
              + {p.slice(0, 32)}{p.length > 32 ? '…' : ''}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700">येथे इंग्रजीत टाईप करा (Manglish / Roman)</label>
          <textarea
            rows={8}
            value={roman}
            onChange={(e) => convertRoman(e.target.value)}
            placeholder="उदा. prati ma. tahasildar saheb, vishay utpanna dakhala sathi savinay vinanti..."
            className="w-full p-3.5 text-sm border border-slate-300 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700">मराठी युनिकोड मजकूर (संपादनीय)</label>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={handleCopy} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold cursor-pointer">
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'कॉपी' : 'कॉपी'}</span>
              </button>
              <button type="button" onClick={() => downloadFile('txt')} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold cursor-pointer">
                <Download className="w-3.5 h-3.5" /> .TXT
              </button>
              <button type="button" onClick={() => downloadFile('doc')} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 text-[11px] font-bold cursor-pointer">
                <FileText className="w-3.5 h-3.5" /> Word
              </button>
            </div>
          </div>
          <textarea
            rows={8}
            value={marathi}
            onChange={(e) => setMarathi(e.target.value)}
            placeholder="तुमचा मराठी मजकूर येथे तयार होईल..."
            className="w-full p-3.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>
    </div>
  );
};
