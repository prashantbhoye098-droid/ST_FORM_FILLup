import React, { useMemo, useRef, useState } from 'react';
import { FileSignature, Printer, FileText, RotateCcw } from 'lucide-react';

type DraftKind = 'domicile' | 'ews' | 'ncl' | 'rent' | 'farmer';

interface DraftFields {
  applicantName: string;
  fatherOrHusband: string;
  age: string;
  mobile: string;
  aadhaarLast4: string;
  village: string;
  taluka: string;
  district: string;
  pinCode: string;
  date: string;
  place: string;
  // Domicile / NCL / EWS specific
  yearsResiding: string;
  annualIncome: string;
  incomeYear1: string;
  incomeYear2: string;
  incomeYear3: string;
  casteName: string;
  purpose: string;
  // Rent agreement specific
  ownerName: string;
  ownerAddress: string;
  propertyAddress: string;
  monthlyRent: string;
  deposit: string;
  durationMonths: string;
  startDate: string;
  // Farmer specific
  farmerSubtype: 'pikvima' | 'satbara' | 'varas' | 'hamipatra';
  gatNumber: string;
  landArea: string;
  cropName: string;
  bankName: string;
  deceasedName: string;
  heirsList: string;
}

const todayIso = () => new Date().toISOString().slice(0, 10);
const fmtDate = (iso: string) => {
  if (!iso || !iso.includes('-')) return iso || '____/____/२०__';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

const DEFAULT_FIELDS: DraftFields = {
  applicantName: '',
  fatherOrHusband: '',
  age: '32',
  mobile: '',
  aadhaarLast4: '',
  village: '',
  taluka: '',
  district: '',
  pinCode: '',
  date: todayIso(),
  place: '',
  yearsResiding: '15',
  annualIncome: '1,20,000',
  incomeYear1: '1,10,000',
  incomeYear2: '1,15,000',
  incomeYear3: '1,20,000',
  casteName: '',
  purpose: 'शैक्षणिक व शासकीय योजनांसाठी',
  ownerName: '',
  ownerAddress: '',
  propertyAddress: '',
  monthlyRent: '5,000',
  deposit: '15,000',
  durationMonths: '11',
  startDate: todayIso(),
  farmerSubtype: 'pikvima',
  gatNumber: '',
  landArea: '',
  cropName: 'सोयाबीन / कापूस',
  bankName: '',
  deceasedName: '',
  heirsList: '',
};

const DRAFT_TABS: Array<{ id: DraftKind; label: string; badge: string }> = [
  { id: 'domicile', label: 'रहिवासी दाखला (Domicile)', badge: 'नमुना' },
  { id: 'ews', label: 'EWS घोषणापत्र', badge: '१०% आरक्षण' },
  { id: 'ncl', label: 'नॉन-क्रिमीलेअर (NCL)', badge: '३ वर्षे उत्पन्न' },
  { id: 'rent', label: 'भाडेकरार मसुदा', badge: '११ महिने' },
  { id: 'farmer', label: 'शेतकरी स्वयंघोषणापत्र', badge: '७/१२ · पिकविमा · वारस' },
];

export const GovDraftSuiteTool: React.FC = () => {
  const [draftKind, setDraftKind] = useState<DraftKind>('domicile');
  const [f, setF] = useState<DraftFields>(DEFAULT_FIELDS);
  const previewRef = useRef<HTMLDivElement>(null);

  const set = <K extends keyof DraftFields>(key: K, value: DraftFields[K]) => {
    setF((prev) => ({ ...prev, [key]: value }));
  };

  const val = (v: string, fallback = '____________________') => v.trim() || fallback;

  const docTitle = useMemo(() => {
    if (draftKind === 'domicile') return 'रहिवासी दाखल्यासाठी स्वयंघोषणापत्र (Domicile Self-Declaration)';
    if (draftKind === 'ews') return 'आर्थिकदृष्ट्या दुर्बल घटक (EWS) स्वयंघोषणापत्र';
    if (draftKind === 'ncl') return 'नॉन-क्रिमीलेअर (Non-Creamy Layer) स्वयंघोषणापत्र';
    if (draftKind === 'rent') return 'निवासी भाडेकरारनामा (Rent Agreement Draft)';
    const map = {
      pikvima: 'पिकविमा / नैसर्गिक आपत्ती स्वयंघोषणापत्र',
      satbara: '७/१२ व शेतजमीन मालकी स्वयंघोषणापत्र',
      varas: 'वारस नोंद (Varas Nond) स्वयंघोषणापत्र',
      hamipatra: 'बँक / शासकीय शेतकरी हमीपत्र',
    };
    return map[f.farmerSubtype];
  }, [draftKind, f.farmerSubtype]);

  const handlePrintPdf = () => {
    const html = previewRef.current?.innerHTML;
    if (!html) return;
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) {
      iframe.remove();
      return;
    }
    doc.open();
    doc.write(`<!doctype html><html lang="mr"><head><meta charset="utf-8"><title>${docTitle}</title>
      <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700&display=swap" rel="stylesheet">
      <style>
        @page { size: A4; margin: 16mm; }
        body { font-family: "Noto Sans Devanagari", sans-serif; color: #0f172a; line-height: 1.75; font-size: 13px; margin: 0; }
        h1 { font-size: 18px; text-align: center; margin: 0 0 6px; font-weight: 800; }
        h2 { font-size: 13px; text-align: center; margin: 0 0 18px; font-weight: 600; color: #334155; }
        p { margin: 0 0 12px; text-align: justify; }
        table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 12px; }
        th, td { border: 1px solid #334155; padding: 6px 8px; text-align: left; }
        th { background: #f1f5f9; }
        .sig-row { display: flex; justify-content: space-between; margin-top: 42px; }
        .box { border: 1.5px solid #0f172a; padding: 14px; border-radius: 4px; margin-bottom: 14px; }
        .right { text-align: right; }
        .bold { font-weight: 700; }
      </style></head><body>${html}</body></html>`);
    doc.close();
    window.setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      window.setTimeout(() => iframe.remove(), 1200);
    }, 350);
  };

  const handleDownloadWord = () => {
    const html = previewRef.current?.innerHTML;
    if (!html) return;
    const blob = new Blob(
      [
        `<!doctype html><html lang="mr"><head><meta charset="utf-8"><style>
          body{font-family:"Noto Sans Devanagari",Arial,sans-serif;line-height:1.7;font-size:12pt;padding:24px;}
          h1{text-align:center;font-size:16pt;} h2{text-align:center;font-size:11pt;color:#444;}
          table{width:100%;border-collapse:collapse;margin:12px 0;} th,td{border:1px solid #222;padding:6px;}
        </style></head><body>${html}</body></html>`,
      ],
      { type: 'application/msword;charset=utf-8' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mauliservices-${draftKind}-draft.doc`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white flex items-center justify-center shrink-0">
            <FileSignature className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              तयार सरकारी फॉर्म्स व मसुदे जनरेटर
            </h2>
            <p className="text-xs text-slate-500">
              रहिवासी (Domicile), EWS, नॉन-क्रिमीलेअर, भाडेकरार व शेतकरी स्वयंघोषणापत्रे — थेट A4 PDF / Word
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setF(DEFAULT_FIELDS)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>रीसेट</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadWord}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Word (.doc)</span>
          </button>
          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>A4 PDF / प्रिंट</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {DRAFT_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setDraftKind(t.id)}
            className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              draftKind === t.id
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Form Inputs */}
        <div className="xl:col-span-5 space-y-3 bg-slate-50 border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-800 border-b border-slate-200 pb-2">
            मसुद्यासाठी माहिती भरा
          </div>

          {draftKind === 'farmer' && (
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'pikvima', label: 'पिकविमा घोषणापत्र' },
                { id: 'satbara', label: '७/१२ मालकी घोषणा' },
                { id: 'varas', label: 'वारस नोंद घोषणा' },
                { id: 'hamipatra', label: 'बँक / शासकीय हमीपत्र' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => set('farmerSubtype', s.id as DraftFields['farmerSubtype'])}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                    f.farmerSubtype === s.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <label className="sm:col-span-2 space-y-1">
              <span className="font-semibold text-slate-700">
                {draftKind === 'rent' ? 'भाडेकरूचे पूर्ण नाव' : 'अर्जदाराचे पूर्ण नाव'}
              </span>
              <input
                value={f.applicantName}
                onChange={(e) => set('applicantName', e.target.value)}
                placeholder="उदा. श्री. राजेंद्र महादेव पाटील"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">वडील / पतीचे नाव</span>
              <input
                value={f.fatherOrHusband}
                onChange={(e) => set('fatherOrHusband', e.target.value)}
                placeholder="महादेव पाटील"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">वय (वर्षे)</span>
              <input
                value={f.age}
                onChange={(e) => set('age', e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">गाव / शहर</span>
              <input
                value={f.village}
                onChange={(e) => set('village', e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">तालुका</span>
              <input
                value={f.taluka}
                onChange={(e) => set('taluka', e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">जिल्हा</span>
              <input
                value={f.district}
                onChange={(e) => set('district', e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">पिनकोड</span>
              <input
                value={f.pinCode}
                onChange={(e) => set('pinCode', e.target.value)}
                maxLength={6}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">मोबाईल नंबर</span>
              <input
                value={f.mobile}
                onChange={(e) => set('mobile', e.target.value)}
                maxLength={10}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">आधार शेवटचे ४ अंक</span>
              <input
                value={f.aadhaarLast4}
                onChange={(e) => set('aadhaarLast4', e.target.value)}
                maxLength={4}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
              />
            </label>

            {draftKind === 'domicile' && (
              <>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">वास्तव्य कालावधी (वर्षे)</span>
                  <input
                    value={f.yearsResiding}
                    onChange={(e) => set('yearsResiding', e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">दाखल्याचे कारण</span>
                  <input
                    value={f.purpose}
                    onChange={(e) => set('purpose', e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  />
                </label>
              </>
            )}

            {(draftKind === 'ews' || draftKind === 'ncl') && (
              <>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">जात / प्रवर्ग</span>
                  <input
                    value={f.casteName}
                    onChange={(e) => set('casteName', e.target.value)}
                    placeholder={draftKind === 'ews' ? 'मराठा / खुला प्रवर्ग' : 'कुणबी / OBC'}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">उत्पन्न वर्ष १ (₹)</span>
                  <input
                    value={f.incomeYear1}
                    onChange={(e) => set('incomeYear1', e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">उत्पन्न वर्ष २ (₹)</span>
                  <input
                    value={f.incomeYear2}
                    onChange={(e) => set('incomeYear2', e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">उत्पन्न वर्ष ३ (₹)</span>
                  <input
                    value={f.incomeYear3}
                    onChange={(e) => set('incomeYear3', e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  />
                </label>
              </>
            )}

            {draftKind === 'rent' && (
              <>
                <label className="sm:col-span-2 space-y-1">
                  <span className="font-semibold text-slate-700">घरमालकाचे पूर्ण नाव</span>
                  <input
                    value={f.ownerName}
                    onChange={(e) => set('ownerName', e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="sm:col-span-2 space-y-1">
                  <span className="font-semibold text-slate-700">भाड्याच्या जागेचा पूर्ण पत्ता</span>
                  <input
                    value={f.propertyAddress}
                    onChange={(e) => set('propertyAddress', e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">मासिक भाडे (₹)</span>
                  <input
                    value={f.monthlyRent}
                    onChange={(e) => set('monthlyRent', e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">अनामत रक्कम / डिपॉझिट (₹)</span>
                  <input
                    value={f.deposit}
                    onChange={(e) => set('deposit', e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">कालावधी (महिने)</span>
                  <input
                    value={f.durationMonths}
                    onChange={(e) => set('durationMonths', e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">करार सुरू दिनांक</span>
                  <input
                    type="date"
                    value={f.startDate}
                    onChange={(e) => set('startDate', e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  />
                </label>
              </>
            )}

            {draftKind === 'farmer' && (
              <>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">गट / सर्वे नंबर</span>
                  <input
                    value={f.gatNumber}
                    onChange={(e) => set('gatNumber', e.target.value)}
                    placeholder="उदा. १४२/२"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">क्षेत्र (हेक्टर / गुंठे)</span>
                  <input
                    value={f.landArea}
                    onChange={(e) => set('landArea', e.target.value)}
                    placeholder="उदा. १ हे. २० आर"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  />
                </label>
                {f.farmerSubtype === 'pikvima' && (
                  <label className="sm:col-span-2 space-y-1">
                    <span className="font-semibold text-slate-700">पीक व नुकसान तपशील</span>
                    <input
                      value={f.cropName}
                      onChange={(e) => set('cropName', e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                    />
                  </label>
                )}
                {f.farmerSubtype === 'hamipatra' && (
                  <label className="sm:col-span-2 space-y-1">
                    <span className="font-semibold text-slate-700">बँक / संस्था नाव</span>
                    <input
                      value={f.bankName}
                      onChange={(e) => set('bankName', e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                    />
                  </label>
                )}
                {f.farmerSubtype === 'varas' && (
                  <>
                    <label className="sm:col-span-2 space-y-1">
                      <span className="font-semibold text-slate-700">मयत खातेदाराचे नाव</span>
                      <input
                        value={f.deceasedName}
                        onChange={(e) => set('deceasedName', e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                      />
                    </label>
                    <label className="sm:col-span-2 space-y-1">
                      <span className="font-semibold text-slate-700">वारसांची नावे (प्रत्येक ओळीवर एक)</span>
                      <textarea
                        rows={3}
                        value={f.heirsList}
                        onChange={(e) => set('heirsList', e.target.value)}
                        placeholder={'१. पत्नी - ...\n२. मुलगा - ...'}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                      />
                    </label>
                  </>
                )}
              </>
            )}

            <label className="space-y-1">
              <span className="font-semibold text-slate-700">ठिकाण</span>
              <input
                value={f.place}
                onChange={(e) => set('place', e.target.value)}
                placeholder={f.village || 'गाव'}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">दिनांक</span>
              <input
                type="date"
                value={f.date}
                onChange={(e) => set('date', e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
              />
            </label>
          </div>
        </div>

        {/* Live A4 Preview */}
        <div className="xl:col-span-7 bg-slate-100 rounded-2xl border border-slate-200 p-4 overflow-x-auto">
          <div
            ref={previewRef}
            className="bg-white text-slate-900 mx-auto max-w-[680px] min-h-[760px] shadow-md border border-slate-300 p-7 sm:p-10 text-[13px] leading-relaxed"
          >
            <h1 className="text-lg font-extrabold text-center mb-1">{docTitle}</h1>
            <h2 className="text-xs font-semibold text-center text-slate-600 mb-6">
              (महाराष्ट्र शासन मान्यताप्राप्त स्वयंघोषणापत्र नमुना मसुदा)
            </h2>

            {draftKind === 'domicile' && (
              <>
                <p>
                  मी, <strong>{val(f.applicantName)}</strong>, वडील/पती <strong>{val(f.fatherOrHusband)}</strong>,
                  वय <strong>{val(f.age, '___')}</strong> वर्षे, राहणार मु.पो. <strong>{val(f.village)}</strong>,
                  ता. <strong>{val(f.taluka)}</strong>, जि. <strong>{val(f.district)}</strong>,
                  पिनकोड <strong>{val(f.pinCode, '______')}</strong>, मोबाईल क्र. <strong>{val(f.mobile, '__________')}</strong>,
                  आधार क्र. XXXX-XXXX-<strong>{val(f.aadhaarLast4, '____')}</strong> याद्वारे सत्य प्रतिज्ञेवर स्वयंघोषणा करतो/करते की:
                </p>
                <p>
                  १. मी व माझे कुटुंब महाराष्ट्र राज्यातील वरील पत्त्यावर मागील किमान <strong>{val(f.yearsResiding, '१५')}</strong> वर्षांपासून
                  कायमस्वरूपी वास्तव्य करीत आहोत.
                </p>
                <p>
                  २. मला सदर रहिवासी / अधिवास दाखला (Domicile Certificate) <strong>{val(f.purpose)}</strong> या कारणासाठी आवश्यक आहे.
                </p>
                <p>
                  ३. या अर्जासोबत जोडलेली सर्व कागदपत्रे व मी दिलेली माहिती माझ्या माहिती व समजुतीनुसार पूर्णपणे सत्य व अचूक आहे. ती खोटी आढळल्यास मी भारतीय न्याय संहितेनुसार कायदेशीर कारवाईस पात्र राहीन, याची मला पूर्ण जाणीव आहे.
                </p>
              </>
            )}

            {draftKind === 'ews' && (
              <>
                <p>
                  मी, <strong>{val(f.applicantName)}</strong>, वडील/पती <strong>{val(f.fatherOrHusband)}</strong>,
                  जात/प्रवर्ग <strong>{val(f.casteName, 'खुला प्रवर्ग')}</strong>, वय <strong>{val(f.age, '___')}</strong> वर्षे,
                  राहणार मु.पो. <strong>{val(f.village)}</strong>, ता. <strong>{val(f.taluka)}</strong>,
                  जि. <strong>{val(f.district)}</strong>, आधार क्र. XXXX-XXXX-<strong>{val(f.aadhaarLast4, '____')}</strong>
                  याद्वारे खालीलप्रमाणे घोषित करतो/करते की:
                </p>
                <p>
                  १. मी व माझे कुटुंब अनुसूचित जाती (SC), अनुसूचित जमाती (ST) किंवा इतर मागास प्रवर्गाच्या (OBC/VJNT/SBC) आरक्षणाच्या कक्षेत येत नाही.
                </p>
                <p>
                  २. माझ्या कुटुंबाचे मागील ३ आर्थिक वर्षांतील सर्व स्त्रोतांचे एकत्रित वार्षिक उत्पन्न रुपये ८,००,०००/- (आठ लाख) पेक्षा कमी आहे:
                </p>
                <table className="w-full border-collapse my-4 text-xs">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-700 p-2">अ.क्र.</th>
                      <th className="border border-slate-700 p-2">आर्थिक वर्ष</th>
                      <th className="border border-slate-700 p-2">एकत्रित वार्षिक उत्पन्न (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td className="border border-slate-700 p-2">१</td><td className="border border-slate-700 p-2">मागील तिसरे वर्ष</td><td className="border border-slate-700 p-2">₹ {val(f.incomeYear1, '_______')}</td></tr>
                    <tr><td className="border border-slate-700 p-2">२</td><td className="border border-slate-700 p-2">मागील दुसरे वर्ष</td><td className="border border-slate-700 p-2">₹ {val(f.incomeYear2, '_______')}</td></tr>
                    <tr><td className="border border-slate-700 p-2">३</td><td className="border border-slate-700 p-2">लगतचे मागील वर्ष</td><td className="border border-slate-700 p-2">₹ {val(f.incomeYear3, '_______')}</td></tr>
                  </tbody>
                </table>
                <p>
                  ३. माझ्या कुटुंबाकडे ५ एकर किंवा त्यापेक्षा जास्त शेतजमीन, १,००० चौ.फूट किंवा त्यापेक्षा जास्त निवासी फ्लॅट, तसेच अधिसूचित महानगरपालिका हद्दीत १०० चौ.यार्ड किंवा इतरत्र २०० चौ.यार्ड पेक्षा जास्त निवासी भूखंड नाही.
                </p>
              </>
            )}

            {draftKind === 'ncl' && (
              <>
                <p>
                  मी, <strong>{val(f.applicantName)}</strong>, वडील/पती <strong>{val(f.fatherOrHusband)}</strong>,
                  जात/प्रवर्ग <strong>{val(f.casteName, 'OBC / VJNT / SBC')}</strong>, राहणार <strong>{val(f.village)}</strong>,
                  ता. <strong>{val(f.taluka)}</strong>, जि. <strong>{val(f.district)}</strong> याद्वारे सत्य प्रतिज्ञेवर घोषित करतो/करते की:
                </p>
                <p>
                  १. मी महाराष्ट्र शासन मान्य मागास प्रवर्गातील सदस्य असून माझे कुटुंब ‘उन्नत व प्रगत गटात’ (Creamy Layer) मोडत नाही.
                </p>
                <p>२. माझ्या कुटुंबाचे मागील सलग ३ आर्थिक वर्षांतील वार्षिक उत्पन्न खालीलप्रमाणे आहे:</p>
                <table className="w-full border-collapse my-4 text-xs">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-700 p-2">आर्थिक वर्ष</th>
                      <th className="border border-slate-700 p-2">वार्षिक उत्पन्न (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td className="border border-slate-700 p-2">वर्ष १</td><td className="border border-slate-700 p-2">₹ {val(f.incomeYear1, '_______')}</td></tr>
                    <tr><td className="border border-slate-700 p-2">वर्ष २</td><td className="border border-slate-700 p-2">₹ {val(f.incomeYear2, '_______')}</td></tr>
                    <tr><td className="border border-slate-700 p-2">वर्ष ३</td><td className="border border-slate-700 p-2">₹ {val(f.incomeYear3, '_______')}</td></tr>
                  </tbody>
                </table>
                <p>
                  ३. वरील तिन्ही वर्षांचे माझे कुटुंबाचे उत्पन्न रुपये ८,००,०००/- (रुपये आठ लाख फक्त) पेक्षा कमी आहे. दिलेली माहिती खोटी आढळल्यास प्रमाणपत्र रद्द होऊन कायदेशीर कारवाईस मी पात्र राहीन.
                </p>
              </>
            )}

            {draftKind === 'rent' && (
              <>
                <p>
                  हा निवासी भाडेकरारनामा आज दिनांक <strong>{fmtDate(f.startDate)}</strong> रोजी खालील दोन पक्षांमध्ये निष्पादित करण्यात येत आहे:
                </p>
                <p>
                  <strong>प्रथम पक्ष (घरमालक):</strong> श्री./सौ. <strong>{val(f.ownerName)}</strong>,
                  रा. <strong>{val(f.village)}</strong>, ता. <strong>{val(f.taluka)}</strong>, जि. <strong>{val(f.district)}</strong>.
                </p>
                <p>
                  <strong>द्वितीय पक्ष (भाडेकरू):</strong> श्री./सौ. <strong>{val(f.applicantName)}</strong>,
                  वडील/पती <strong>{val(f.fatherOrHusband)}</strong>, वय <strong>{val(f.age, '___')}</strong> वर्षे,
                  आधार क्र. XXXX-XXXX-<strong>{val(f.aadhaarLast4, '____')}</strong>, मो. <strong>{val(f.mobile, '__________')}</strong>.
                </p>
                <p>
                  <strong>मिळकतीचा पत्ता:</strong> {val(f.propertyAddress || `${f.village}, ता. ${f.taluka}, जि. ${f.district}`)}
                </p>
                <p><strong>प्रमुख अटी व शर्ती:</strong></p>
                <p>१. हा करार <strong>{val(f.durationMonths, '११')}</strong> महिन्यांच्या कालावधीसाठी (दि. {fmtDate(f.startDate)} पासून) वैध राहील.</p>
                <p>२. मासिक भाडे रुपये <strong>{val(f.monthlyRent, '_____')}/-</strong> दरमहा ५ तारखेपूर्वी अदा करावयाचे राहील.</p>
                <p>३. परतावा अनामत रक्कम (Deposit) रुपये <strong>{val(f.deposit, '______')}/-</strong> जागा सुस्थितीत परत करताना वीजबिल/थकबाकी वजा करून परत केली जाईल.</p>
                <p>४. भाडेकरू सदर जागेचा वापर केवळ निवासी कामासाठी करतील व कोणतेही बेकायदेशीर कृत्य करणार नाहीत. दोन्ही पक्षांना १ महिना पूर्वसूचना देऊन करार समाप्त करता येईल.</p>
                <div className="flex justify-between mt-12 pt-4 text-xs">
                  <div>
                    <div className="font-bold">घरमालकाची स्वाक्षरी</div>
                    <div className="mt-1">({val(f.ownerName, 'नाव')})</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold">भाडेकरूची स्वाक्षरी</div>
                    <div className="mt-1">({val(f.applicantName, 'नाव')})</div>
                  </div>
                </div>
              </>
            )}

            {draftKind === 'farmer' && (
              <>
                <p>
                  मी, <strong>{val(f.applicantName)}</strong>, वडील/पती <strong>{val(f.fatherOrHusband)}</strong>,
                  वय <strong>{val(f.age, '___')}</strong> वर्षे, रा. <strong>{val(f.village)}</strong>,
                  ता. <strong>{val(f.taluka)}</strong>, जि. <strong>{val(f.district)}</strong>,
                  मो. <strong>{val(f.mobile, '__________')}</strong>, आधार क्र. XXXX-XXXX-<strong>{val(f.aadhaarLast4, '____')}</strong>
                  याद्वारे खालीलप्रमाणे स्वयंघोषणा करतो/करते की:
                </p>
                <p>
                  मौजे <strong>{val(f.village)}</strong> येथील शेतजमीन गट / सर्वे नं. <strong>{val(f.gatNumber, '____')}</strong>,
                  क्षेत्र <strong>{val(f.landArea, '____')}</strong> ही जमीन माझ्या / आमच्या कायदेशीर कब्जात व वहिवाटीत आहे.
                </p>
                {f.farmerSubtype === 'pikvima' && (
                  <p>
                    सदर क्षेत्रावर चालू हंगामात <strong>{val(f.cropName)}</strong> या पिकाची पेरणी केलेली असून अतिवृष्टी / नैसर्गिक आपत्तीमुळे पिकाचे नुकसान झाले आहे. याबाबत दिलेली माहिती व फोटो सत्य आहेत.
                  </p>
                )}
                {f.farmerSubtype === 'satbara' && (
                  <p>
                    माझ्या नावे असलेला ७/१२ उतारा व ८-अ अद्ययावत असून सदर जमिनीवर कोणताही अनधिकृत बोजा किंवा दावा प्रलंबित नाही. ही माहिती मी शासकीय अर्जासाठी देत आहे.
                  </p>
                )}
                {f.farmerSubtype === 'varas' && (
                  <>
                    <p>
                      मयत खातेदार श्री./सौ. <strong>{val(f.deceasedName)}</strong> यांचे निधन झाले असून त्यांचे कायदेशीर वारस खालीलप्रमाणे आहेत (याव्यतिरिक्त इतर कोणीही वारस नाही):
                    </p>
                    <div className="border border-slate-700 p-3 my-3 whitespace-pre-wrap text-xs">
                      {f.heirsList.trim() || '१. ___________________\n२. ___________________\n३. ___________________'}
                    </div>
                  </>
                )}
                {f.farmerSubtype === 'hamipatra' && (
                  <p>
                    मी <strong>{val(f.bankName, 'संबंधित बँक / शासकीय कार्यालय')}</strong> यांना हमी देतो/देते की सदर योजनेतील सर्व अटी व शर्तींचे मी पालन करीन. कोणतीही माहिती खोटी आढळल्यास मिळालेला लाभ व्याजासह परत करण्यास मी बांधील राहीन.
                  </p>
                )}
              </>
            )}

            {draftKind !== 'rent' && (
              <div className="flex justify-between items-end mt-14 text-xs">
                <div className="space-y-1">
                  <div><strong>ठिकाण:</strong> {val(f.place || f.village, '____________')}</div>
                  <div><strong>दिनांक:</strong> {fmtDate(f.date)}</div>
                </div>
                <div className="text-center">
                  <div className="border-t border-slate-700 pt-1.5 px-6 font-bold">
                    अर्जदाराची स्वाक्षरी
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    ({val(f.applicantName, 'पूर्ण नाव')})
                  </div>
                </div>
              </div>
            )}

            <div className="mt-10 pt-3 border-t border-dashed border-slate-300 text-[10px] text-slate-400 text-center">
              MAULISERVICES.IN द्वारे तयार केलेला नमुना मसुदा — सबमिट करण्यापूर्वी सर्व माहितीची खात्री करा.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
