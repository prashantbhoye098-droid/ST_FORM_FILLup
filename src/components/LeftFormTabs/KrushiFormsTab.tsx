import React, { useState } from 'react';
import {
  KrushiFormData,
  KrushiFormType,
  KRUSHI_FORM_LIST,
  KrushiCoOwner,
  BirsaFarmerRow,
  getCoOwnerPagination,
  getPikVimaPagination,
  INITIAL_KRUSHI_DATA,
} from '../../types/extraForms';
import { Sprout, FileText, Plus, Trash2, Users, Tractor, MapPin, RotateCcw } from 'lucide-react';
import { getTodayFormatted } from '../../constants/initialData';

interface KrushiFormsTabProps {
  data: KrushiFormData;
  onChange: (updates: Partial<KrushiFormData>) => void;
  onJumpToPage?: (page: number) => void;
}

const inputCls =
  'w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600';
const labelCls = 'block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1';

export const KrushiFormsTab: React.FC<KrushiFormsTabProps> = ({
  data,
  onChange,
  onJumpToPage,
}) => {
  const [mode, setMode] = useState<'select' | 'fill'>('select');
  const [showCoBulk, setShowCoBulk] = useState(false);
  const [coBulkText, setCoBulkText] = useState('');
  const [showPikBulk, setShowPikBulk] = useState(false);
  const [pikBulkText, setPikBulkText] = useState('');
  const [confirmAction, setConfirmAction] = useState<'form' | 'co_all' | 'pik_all' | null>(null);

  const activeMeta = KRUSHI_FORM_LIST.find((f) => f.id === data.formType) || KRUSHI_FORM_LIST[0];

  const handleSelectForm = (formType: KrushiFormType) => {
    onChange({ formType });
    onJumpToPage?.(1);
    setMode('fill');
  };

  const addCoOwner = (count: number = 1) => {
    const base = Date.now();
    const added: KrushiCoOwner[] = Array.from({ length: count }, (_, i) => ({
      id: `co-${base}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      name: '',
      age: '',
      address: '',
    }));
    onChange({ coOwners: [...data.coOwners, ...added] });
  };

  const handleBulkPasteCoOwners = () => {
    const lines = coBulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    const base = Date.now();
    const parsed: KrushiCoOwner[] = lines.map((line, i) => {
      // Supports "Name", "Name, Age", or "Name, Age, Address"
      const parts = line.split(/[,\t|]+/).map((p) => p.trim());
      return {
        id: `co-${base}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        name: parts[0] || '',
        age: parts[1] || '',
        address: parts.slice(2).join(', ') || '',
      };
    });
    const existingNonEmpty = data.coOwners.filter(
      (r) => r.name.trim() || r.age.trim() || r.address.trim()
    );
    onChange({ coOwners: [...existingNonEmpty, ...parsed] });
    setCoBulkText('');
    setShowCoBulk(false);
  };

  const updateCoOwner = (id: string, patch: Partial<KrushiCoOwner>) => {
    onChange({
      coOwners: data.coOwners.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    });
  };

  const removeCoOwner = (id: string) => {
    if (data.coOwners.length <= 1) return;
    onChange({ coOwners: data.coOwners.filter((row) => row.id !== id) });
  };

  const updateBirsaFarmer = (id: string, patch: Partial<BirsaFarmerRow>) => {
    onChange({
      birsaFarmers: data.birsaFarmers.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    });
  };

  const addBirsaFarmer = () => {
    if (data.birsaFarmers.length >= 6) return;
    onChange({
      birsaFarmers: [
        ...data.birsaFarmers,
        {
          id: `bf-${Date.now()}`,
          name: '',
          village: data.village,
          taluka: data.taluka,
          district: data.district,
          area: '',
          gatNo: '',
          surveyNo: '',
          bankAccount: '',
        },
      ],
    });
  };

  const removeBirsaFarmer = (id: string) => {
    if (data.birsaFarmers.length <= 1) return;
    onChange({ birsaFarmers: data.birsaFarmers.filter((r) => r.id !== id) });
  };

  const updatePikVimaMember = (index: number, value: string) => {
    const next = [...data.pikVimaMembers];
    next[index] = value;
    onChange({ pikVimaMembers: next });
  };

  const addPikVimaMember = (count: number = 1) => {
    const added = Array.from({ length: count }, () => '');
    onChange({ pikVimaMembers: [...data.pikVimaMembers, ...added] });
  };

  const handleBulkPastePikVima = () => {
    const lines = pikBulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    const existingNonEmpty = data.pikVimaMembers.filter((m) => m.trim());
    onChange({ pikVimaMembers: [...existingNonEmpty, ...lines] });
    setPikBulkText('');
    setShowPikBulk(false);
  };

  const removePikVimaMember = (index: number) => {
    if (data.pikVimaMembers.length <= 1) return;
    onChange({ pikVimaMembers: data.pikVimaMembers.filter((_, i) => i !== index) });
  };

  const resetCoOwnersToDefault = () => {
    const base = Date.now();
    onChange({
      coOwners: [
        { id: `co-${base}-1`, name: '', age: '', address: '' },
        { id: `co-${base}-2`, name: '', age: '', address: '' },
        { id: `co-${base}-3`, name: '', age: '', address: '' },
        { id: `co-${base}-4`, name: '', age: '', address: '' },
      ],
    });
    setShowCoBulk(false);
    setCoBulkText('');
    setConfirmAction(null);
    onJumpToPage?.(1);
  };

  const clearAllCoOwners = () => {
    onChange({
      coOwners: [{ id: `co-${Date.now()}-1`, name: '', age: '', address: '' }],
    });
    setShowCoBulk(false);
    setCoBulkText('');
    setConfirmAction(null);
    onJumpToPage?.(1);
  };

  const resetPikVimaToDefault = () => {
    onChange({ pikVimaMembers: ['', '', '', '', ''] });
    setShowPikBulk(false);
    setPikBulkText('');
    setConfirmAction(null);
    onJumpToPage?.(1);
  };

  const clearAllPikVima = () => {
    onChange({ pikVimaMembers: [''] });
    setShowPikBulk(false);
    setPikBulkText('');
    setConfirmAction(null);
    onJumpToPage?.(1);
  };

  const resetEntireFormToDefault = () => {
    const base = Date.now();
    onChange({
      ...INITIAL_KRUSHI_DATA,
      formType: data.formType,
      coOwners: INITIAL_KRUSHI_DATA.coOwners.map((c, idx) => ({
        ...c,
        id: `co-${base}-${idx + 1}`,
      })),
      birsaFarmers: INITIAL_KRUSHI_DATA.birsaFarmers.map((b, idx) => ({
        ...b,
        id: `bf-${base}-${idx + 1}`,
      })),
      pikVimaMembers: [...INITIAL_KRUSHI_DATA.pikVimaMembers],
    });
    setShowCoBulk(false);
    setCoBulkText('');
    setShowPikBulk(false);
    setPikBulkText('');
    setConfirmAction(null);
    onJumpToPage?.(1);
  };

  return (
    <div className="space-y-4 font-devanagari">
      {/* Banner */}
      <div className="p-3.5 rounded-xl bg-gradient-to-r from-emerald-700 to-green-800 text-white shadow-sm space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sprout className="w-5 h-5 text-lime-300 shrink-0" />
            <div>
              <h2 className="font-black text-sm leading-tight">कृषी विभाग — हमीपत्र व संमतीपत्र संच</h2>
              <p className="text-[11px] text-emerald-100">
                गाव, तालुका, जिल्हा, गट क्रमांक व सर्व्हे नं. तुम्ही हवे तसे बदला
              </p>
            </div>
          </div>

          {confirmAction !== 'form' && (
            <button
              type="button"
              onClick={() => setConfirmAction('form')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-white text-[10.5px] font-black shrink-0 cursor-pointer"
              title="संपूर्ण फॉर्म मूळ कोऱ्या रूपात आणा"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              मूळ रूपात आणा
            </button>
          )}
        </div>

        {confirmAction === 'form' && (
          <div className="p-2 rounded-lg bg-red-950/70 border border-red-300/60 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-red-100">
              या फॉर्मची सर्व माहिती व यादी रिकामी करून मूळ रूपात आणायची का?
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={resetEntireFormToDefault}
                className="px-2.5 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white font-black text-[10.5px] cursor-pointer"
              >
                होय, मूळ रूपात आणा
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-2.5 py-1 rounded-md bg-white/20 hover:bg-white/30 text-white font-bold text-[10.5px] cursor-pointer"
              >
                रद्द करा
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mode Switch */}
      <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
        <button
          type="button"
          onClick={() => setMode('select')}
          className={`py-2 px-3 rounded-lg text-xs font-black transition-all cursor-pointer ${
            mode === 'select'
              ? 'bg-emerald-700 text-white shadow-xs'
              : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
          }`}
        >
          १. फॉर्म निवडा ({KRUSHI_FORM_LIST.length})
        </button>
        <button
          type="button"
          onClick={() => setMode('fill')}
          className={`py-2 px-3 rounded-lg text-xs font-black transition-all cursor-pointer ${
            mode === 'fill'
              ? 'bg-emerald-700 text-white shadow-xs'
              : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
          }`}
        >
          २. माहिती भरा
        </button>
      </div>

      {mode === 'select' ? (
        <div className="space-y-2">
          {KRUSHI_FORM_LIST.map((item) => {
            const active = item.id === data.formType;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectForm(item.id)}
                className={`w-full text-left p-3 rounded-xl border-2 transition-all cursor-pointer flex items-start justify-between gap-2 ${
                  active
                    ? 'border-emerald-600 bg-emerald-50/90 dark:bg-emerald-950/40 shadow-xs'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-400'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-black text-xs text-slate-900 dark:text-slate-100 leading-snug">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                    {item.subtitle}
                  </div>
                </div>
                <span className="shrink-0 text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-200">
                  {item.pages} {item.pages === 1 ? 'पान' : 'पाने'}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Active form chip */}
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
            <div className="text-[11px] font-black text-emerald-950 dark:text-emerald-200 flex items-center gap-1.5 min-w-0">
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{activeMeta.title}</span>
            </div>
            <button
              type="button"
              onClick={() => setMode('select')}
              className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 underline shrink-0 cursor-pointer"
            >
              बदला
            </button>
          </div>

          {/* Common Applicant & Location Details */}
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-3">
            <h3 className="font-black text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              <span>अर्जदार व गाव / तालुका / जिल्हा</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="sm:col-span-2 grid grid-cols-12 gap-2">
                <div className="col-span-8 sm:col-span-9">
                  <label className={labelCls}>अर्जदार / लिहून देणार / घेणार यांचे पूर्ण नाव</label>
                  <input
                    className={inputCls}
                    value={data.applicantName}
                    onChange={(e) => onChange({ applicantName: e.target.value })}
                    placeholder="उदा. श्री. / श्रीमती ..."
                  />
                </div>
                <div className="col-span-4 sm:col-span-3">
                  <label className={labelCls}>वय (Age) *</label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    className={inputCls}
                    value={data.applicantAge || ''}
                    onChange={(e) => onChange({ applicantAge: e.target.value })}
                    placeholder="उदा. ३५"
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>मौजे / गाव</label>
                <input
                  className={inputCls}
                  value={data.village}
                  onChange={(e) => onChange({ village: e.target.value })}
                  placeholder="गावाचे नाव"
                />
              </div>
              <div>
                <label className={labelCls}>पोस्ट (मु. पो.)</label>
                <input
                  className={inputCls}
                  value={data.postOffice}
                  onChange={(e) => onChange({ postOffice: e.target.value })}
                  placeholder="पोस्टाचे नाव"
                />
              </div>
              <div>
                <label className={labelCls}>तालुका</label>
                <input
                  className={inputCls}
                  value={data.taluka}
                  onChange={(e) => onChange({ taluka: e.target.value })}
                  placeholder="तालुक्याचे नाव"
                />
              </div>
              <div>
                <label className={labelCls}>जिल्हा</label>
                <input
                  className={inputCls}
                  value={data.district}
                  onChange={(e) => onChange({ district: e.target.value })}
                  placeholder="जिल्ह्याचे नाव"
                />
              </div>

              <div className="sm:col-span-2">
                <label className={labelCls}>कार्यालयाचे ठिकाण (उदा. तालुका मुख्यालय)</label>
                <input
                  className={inputCls}
                  value={data.officePlace}
                  onChange={(e) => onChange({ officePlace: e.target.value })}
                  placeholder="मा. तालुका कृषी अधिकारी कार्यालय, ..."
                />
              </div>

              <div className="sm:col-span-2 p-2.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2">
                <div className="text-[11px] font-black text-emerald-950 dark:text-emerald-200">
                  लिहून घेणार :- कृषी विभाग, (तालुका किंवा जिल्हा निवडा व नाव टाका)
                </div>
                <div className="grid grid-cols-12 gap-2">
                  <div className="col-span-5">
                    <label className={labelCls}>निवडा</label>
                    <select
                      className={inputCls}
                      value={data.receiverType || 'taluka'}
                      onChange={(e) =>
                        onChange({ receiverType: e.target.value as 'taluka' | 'district' })
                      }
                    >
                      <option value="taluka">तालुका</option>
                      <option value="district">जिल्हा</option>
                    </select>
                  </div>
                  <div className="col-span-7">
                    <label className={labelCls}>
                      {data.receiverType === 'district' ? 'जिल्ह्याचे नाव' : 'तालुक्याचे नाव'}
                    </label>
                    <input
                      className={inputCls}
                      value={data.receiverName ?? data.receiverCustomText ?? ''}
                      onChange={(e) =>
                        onChange({
                          receiverName: e.target.value,
                          receiverCustomText: '',
                        })
                      }
                      placeholder={
                        data.receiverType === 'district' ? 'जिल्ह्याचे नाव टाका' : 'तालुक्याचे नाव टाका'
                      }
                    />
                  </div>
                </div>
                <div className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">
                  फॉर्मवर दिसणारे: लिहून घेणार :- कृषी विभाग,{' '}
                  <b>{data.receiverType === 'district' ? 'जिल्हा' : 'तालुका'}</b>{' '}
                  {(data.receiverName ?? data.receiverCustomText)?.trim() || '________'}
                </div>
              </div>
              <div>
                <label className={labelCls}>मोबाईल क्रमांक</label>
                <input
                  className={inputCls}
                  value={data.mobile}
                  onChange={(e) => onChange({ mobile: e.target.value })}
                  placeholder="१० अंकी मोबाईल क्र."
                  maxLength={12}
                />
              </div>

              <div>
                <label className={labelCls}>ठिकाण</label>
                <input
                  className={inputCls}
                  value={data.place}
                  onChange={(e) => onChange({ place: e.target.value })}
                  placeholder="ठिकाणाचे नाव"
                />
              </div>
              <div className="sm:col-span-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                <label className="flex items-center gap-2 text-[11px] font-black text-slate-800 dark:text-slate-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.isAutoDateEnabled !== false}
                    onChange={(e) => onChange({ isAutoDateEnabled: e.target.checked })}
                    className="accent-emerald-700"
                  />
                  <span>प्रिंट / डाउनलोड दिवसाची दिनांक आपोआप घ्या ({getTodayFormatted()})</span>
                </label>
                {data.isAutoDateEnabled === false && (
                  <div>
                    <label className={labelCls}>इतर दिनांक (ऐच्छिक)</label>
                    <input
                      className={inputCls}
                      value={data.date}
                      onChange={(e) => onChange({ date: e.target.value })}
                      placeholder="DD/MM/YYYY"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Land Details */}
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-3">
            <h3 className="font-black text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <Tractor className="w-3.5 h-3.5 text-emerald-600" />
              <span>शेतजमीन व गट / सर्व्हे तपशील</span>
            </h3>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>गट क्रमांक</label>
                <input
                  className={inputCls}
                  value={data.gatNumber}
                  onChange={(e) => onChange({ gatNumber: e.target.value })}
                  placeholder="उदा. १२३"
                />
              </div>
              <div>
                <label className={labelCls}>सर्व्हे / भूमापन क्र.</label>
                <input
                  className={inputCls}
                  value={data.surveyNumber}
                  onChange={(e) => onChange({ surveyNumber: e.target.value })}
                  placeholder="उदा. ४५/१"
                />
              </div>
              <div>
                <label className={labelCls}>खाते क्रमांक</label>
                <input
                  className={inputCls}
                  value={data.khataNumber}
                  onChange={(e) => onChange({ khataNumber: e.target.value })}
                  placeholder="खाते क्र."
                />
              </div>
              <div>
                <label className={labelCls}>एकूण क्षेत्र (हे. आर.)</label>
                <input
                  className={inputCls}
                  value={data.areaHectare}
                  onChange={(e) => onChange({ areaHectare: e.target.value })}
                  placeholder="उदा. १.२० हे."
                />
              </div>
              <div>
                <label className={labelCls}>आर्थिक वर्ष / सन</label>
                <input
                  className={inputCls}
                  value={data.financialYear}
                  onChange={(e) => onChange({ financialYear: e.target.value })}
                  placeholder="२०२५-२६"
                />
              </div>
              {data.formType === 'change_component_affidavit' && (
                <>
                  <div>
                    <label className={labelCls}>पोट खराबा क्षेत्र</label>
                    <input
                      className={inputCls}
                      value={data.potKharaba}
                      onChange={(e) => onChange({ potKharaba: e.target.value })}
                      placeholder="०.०० हे."
                    />
                  </div>
                  <div>
                    <label className={labelCls}>आकार (रुपये पैसे)</label>
                    <input
                      className={inputCls}
                      value={data.assessment}
                      onChange={(e) => onChange({ assessment: e.target.value })}
                      placeholder="उदा. २.५०"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Conditional Fields per Form Type */}
          {(data.formType === 'tractor_hamipatr' || data.formType === 'joint_tractor_hamipatr') && (
            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <h3 className="font-black text-xs text-slate-800 dark:text-slate-100">
                ट्रॅक्टर व औजार तपशील
              </h3>
              <div>
                <label className={labelCls}>औजार / ट्रॅक्टरचे नाव (निवड झालेली बाब)</label>
                <input
                  className={inputCls}
                  value={data.componentName}
                  onChange={(e) => onChange({ componentName: e.target.value })}
                  placeholder="उदा. रोटाव्हेटर / ब्लोअर / पलटी नांगर / ट्रॅक्टर"
                />
              </div>
              {data.formType === 'tractor_hamipatr' ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className={labelCls}>मागील मिळालेले अनुदान (रुपये)</label>
                    <input
                      className={inputCls}
                      value={data.subsidyAmount}
                      onChange={(e) => onChange({ subsidyAmount: e.target.value })}
                      placeholder="उदा. ० किंवा रक्कम"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>मागील वर्ष (२०२ - २०२)</label>
                    <input
                      className={inputCls}
                      value={data.prevYearRange}
                      onChange={(e) => onChange({ prevYearRange: e.target.value })}
                      placeholder="२०२५ - २०२६"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className={labelCls}>ट्रॅक्टर नोंदणी क्रमांक (असल्यास)</label>
                  <input
                    className={inputCls}
                    value={data.tractorNumber}
                    onChange={(e) => onChange({ tractorNumber: e.target.value })}
                    placeholder="उदा. MH-XX-XX-XXXX"
                  />
                </div>
              )}
            </div>
          )}

          {data.formType === 'change_component_affidavit' && (
            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <h3 className="font-black text-xs text-slate-800 dark:text-slate-100">
                घटक बदलाचा तपशील
              </h3>
              <div>
                <label className={labelCls}>योजनेचे नाव</label>
                <input
                  className={inputCls}
                  value={data.schemeName}
                  onChange={(e) => onChange({ schemeName: e.target.value })}
                  placeholder="उदा. कृषी यांत्रिकीकरण उपअभियान"
                />
              </div>
              <div>
                <label className={labelCls}>निवड झालेला जुना घटक</label>
                <input
                  className={inputCls}
                  value={data.oldComponentName}
                  onChange={(e) => onChange({ oldComponentName: e.target.value })}
                  placeholder="मंजूर घटकाचे नाव"
                />
              </div>
              <div>
                <label className={labelCls}>गरजेनुसार हवा असलेला नवीन घटक</label>
                <input
                  className={inputCls}
                  value={data.newComponentName}
                  onChange={(e) => onChange({ newComponentName: e.target.value })}
                  placeholder="बदलून घ्यायच्या घटकाचे नाव"
                />
              </div>
            </div>
          )}

          {data.formType === 'onion_storage_bundle' && (
            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <h3 className="font-black text-xs text-slate-800 dark:text-slate-100">
                कांदाचाळ क्षमता व क्षेत्र (प्रपत्र-२ व ३)
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>कांदाचाळ क्षमता (मे. टन)</label>
                  <input
                    className={inputCls}
                    value={data.onionCapacityMT}
                    onChange={(e) => onChange({ onionCapacityMT: e.target.value })}
                    placeholder="उदा. २५ मे.टन"
                  />
                </div>
                <div>
                  <label className={labelCls}>कांदा पिकाखालील क्षेत्र (हे.)</label>
                  <input
                    className={inputCls}
                    value={data.onionAreaHectare}
                    onChange={(e) => onChange({ onionAreaHectare: e.target.value })}
                    placeholder="उदा. १.५० हे."
                  />
                </div>
              </div>
            </div>
          )}

          {data.formType === 'coowner_consent' && (() => {
            const pg = getCoOwnerPagination(data.coOwners.length);
            return (
            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-black text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-emerald-600" />
                    <span>संमतीपत्र लिहून देणारे सहकब्जेदार ({data.coOwners.length} नावे)</span>
                  </h3>
                  <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                    अमर्यादित (50+) नावे जोडा • आपोआप {pg.totalPages} A4 पाने तयार होतील
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => addCoOwner(1)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> १ जोडा
                  </button>
                  <button
                    type="button"
                    onClick={() => addCoOwner(10)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> १० जोडा
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCoBulk((v) => !v)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-black cursor-pointer"
                  >
                    पेस्ट (50+)
                  </button>
                </div>
              </div>

              {/* Restore Original / Delete All Row Controls */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                {confirmAction === 'co_all' ? (
                  <>
                    <span className="text-[10.5px] font-bold text-red-700 dark:text-red-300">
                      सर्व {data.coOwners.length} सहखातेदारांची नावे हटवायची का?
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={clearAllCoOwners}
                        className="px-2 py-1 rounded bg-red-600 hover:bg-red-700 text-white text-[10px] font-black cursor-pointer"
                      >
                        होय, सर्व हटवा
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAction(null)}
                        className="px-2 py-1 rounded bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-[10px] font-bold cursor-pointer"
                      >
                        नाही
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                      यादी व्यवस्थापन:
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={resetCoOwnersToDefault}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 text-slate-800 dark:text-slate-100 text-[10px] font-bold cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> मूळ रूपात (४ ओळी)
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAction('co_all')}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 hover:bg-red-100 text-red-700 dark:text-red-300 text-[10px] font-black cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> सर्व हटवा
                      </button>
                    </div>
                  </>
                )}
              </div>

              {showCoBulk && (
                <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 space-y-2">
                  <div className="text-[10px] font-bold text-amber-950 dark:text-amber-200 leading-snug">
                    प्रत्येक ओळीवर एक नाव पेस्ट करा (उदा. <b>रमेश पाटील</b> किंवा <b>रमेश पाटील, ४५, नाशिक</b>) — ५०+ नावे एकाच वेळी जोडली जातील:
                  </div>
                  <textarea
                    rows={4}
                    className={`${inputCls} font-medium`}
                    value={coBulkText}
                    onChange={(e) => setCoBulkText(e.target.value)}
                    placeholder={'रमेश गणपत पाटील, ४५, नाशिक\nसुरेश गणपत पाटील, ४२, नाशिक\n...'}
                  />
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setShowCoBulk(false);
                        setCoBulkText('');
                      }}
                      className="px-2.5 py-1 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-[10px] font-bold cursor-pointer"
                    >
                      रद्द करा
                    </button>
                    <button
                      type="button"
                      onClick={handleBulkPasteCoOwners}
                      className="px-3 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black cursor-pointer"
                    >
                      सर्व नावे यादीत जोडा
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className={labelCls}>संमती देण्याचे प्रयोजन / योजना</label>
                <input
                  className={inputCls}
                  value={data.consentPurposeScheme}
                  onChange={(e) => onChange({ consentPurposeScheme: e.target.value })}
                  placeholder="उदा. सूक्ष्म सिंचन / विहीर / कांदाचाळ / महाडीबीटी योजना"
                />
              </div>
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {data.coOwners.map((row, idx) => (
                  <div
                    key={row.id}
                    className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black text-slate-600 dark:text-slate-300">
                        सहखातेदार क्र. {idx + 1}
                      </span>
                      {data.coOwners.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeCoOwner(row.id)}
                          className="text-red-600 hover:text-red-700 p-0.5 cursor-pointer"
                          title="काढा"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-12 gap-1.5">
                      <input
                        className={`${inputCls} col-span-6`}
                        placeholder="पूर्ण नाव"
                        value={row.name}
                        onChange={(e) => updateCoOwner(row.id, { name: e.target.value })}
                      />
                      <input
                        className={`${inputCls} col-span-2`}
                        placeholder="वय"
                        value={row.age}
                        onChange={(e) => updateCoOwner(row.id, { age: e.target.value })}
                      />
                      <input
                        className={`${inputCls} col-span-4`}
                        placeholder="पत्ता / गाव"
                        value={row.address}
                        onChange={(e) => updateCoOwner(row.id, { address: e.target.value })}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            );
          })()}

          {data.formType === 'birsa_munda_bundle' && (
            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-black text-xs text-slate-800 dark:text-slate-100">
                  बिरसा मुंडा योजना तपशील व गट शेतकरी
                </h3>
                <button
                  type="button"
                  onClick={addBirsaFarmer}
                  disabled={data.birsaFarmers.length >= 6}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-600 text-white text-[10px] font-black cursor-pointer disabled:opacity-40"
                >
                  <Plus className="w-3 h-3" /> शेतकरी जोडा
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>लाभार्थी जात / जमात</label>
                  <input
                    className={inputCls}
                    value={data.birsaCaste}
                    onChange={(e) => onChange({ birsaCaste: e.target.value })}
                    placeholder="उदा. अनुसूचित जमाती"
                  />
                </div>
                <div>
                  <label className={labelCls}>लाभाचा घटक</label>
                  <input
                    className={inputCls}
                    value={data.birsaSchemeComponent}
                    onChange={(e) => onChange({ birsaSchemeComponent: e.target.value })}
                    placeholder="विहीर / पाईपलाईन / पंप"
                  />
                </div>
              </div>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {data.birsaFarmers.map((row, idx) => (
                  <div
                    key={row.id}
                    className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black">शेतकरी {idx + 1} (परिशिष्ट-६)</span>
                      {data.birsaFarmers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeBirsaFarmer(row.id)}
                          className="text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <input
                      className={inputCls}
                      placeholder="शेतकऱ्याचे पूर्ण नाव"
                      value={row.name}
                      onChange={(e) => updateBirsaFarmer(row.id, { name: e.target.value })}
                    />
                    <div className="grid grid-cols-3 gap-1.5">
                      <input
                        className={inputCls}
                        placeholder="गट क्र."
                        value={row.gatNo}
                        onChange={(e) => updateBirsaFarmer(row.id, { gatNo: e.target.value })}
                      />
                      <input
                        className={inputCls}
                        placeholder="क्षेत्र (हे.)"
                        value={row.area}
                        onChange={(e) => updateBirsaFarmer(row.id, { area: e.target.value })}
                      />
                      <input
                        className={inputCls}
                        placeholder="बँक खाते क्र."
                        value={row.bankAccount}
                        onChange={(e) => updateBirsaFarmer(row.id, { bankAccount: e.target.value })}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.formType === 'pik_vima_consent' && (() => {
            const pg = getPikVimaPagination(data.pikVimaMembers.length);
            return (
            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-black text-xs text-slate-800 dark:text-slate-100">
                    पीक विमा व सहखातेदार नावे ({data.pikVimaMembers.length} नावे)
                  </h3>
                  <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                    अमर्यादित (50+) नावे जोडा • आपोआप {pg.totalPages} A4 पाने तयार होतील
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => addPikVimaMember(1)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> १ जोडा
                  </button>
                  <button
                    type="button"
                    onClick={() => addPikVimaMember(10)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> १० जोडा
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPikBulk((v) => !v)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-black cursor-pointer"
                  >
                    पेस्ट (50+)
                  </button>
                </div>
              </div>

              {/* Restore Original / Delete All Row Controls */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                {confirmAction === 'pik_all' ? (
                  <>
                    <span className="text-[10.5px] font-bold text-red-700 dark:text-red-300">
                      सर्व {data.pikVimaMembers.length} सहखातेदारांची नावे हटवायची का?
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={clearAllPikVima}
                        className="px-2 py-1 rounded bg-red-600 hover:bg-red-700 text-white text-[10px] font-black cursor-pointer"
                      >
                        होय, सर्व हटवा
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAction(null)}
                        className="px-2 py-1 rounded bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-[10px] font-bold cursor-pointer"
                      >
                        नाही
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                      यादी व्यवस्थापन:
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={resetPikVimaToDefault}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 text-slate-800 dark:text-slate-100 text-[10px] font-bold cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> मूळ रूपात (५ ओळी)
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAction('pik_all')}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 hover:bg-red-100 text-red-700 dark:text-red-300 text-[10px] font-black cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> सर्व हटवा
                      </button>
                    </div>
                  </>
                )}
              </div>

              {showPikBulk && (
                <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 space-y-2">
                  <div className="text-[10px] font-bold text-amber-950 dark:text-amber-200 leading-snug">
                    प्रत्येक ओळीवर एक सहखातेदाराचे नाव पेस्ट करा (५०+ नावे एकाच वेळी जोडता येतील):
                  </div>
                  <textarea
                    rows={4}
                    className={`${inputCls} font-medium`}
                    value={pikBulkText}
                    onChange={(e) => setPikBulkText(e.target.value)}
                    placeholder={'रमेश गणपत पाटील\nसुरेश गणपत पाटील\n...'}
                  />
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setShowPikBulk(false);
                        setPikBulkText('');
                      }}
                      className="px-2.5 py-1 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-[10px] font-bold cursor-pointer"
                    >
                      रद्द करा
                    </button>
                    <button
                      type="button"
                      onClick={handleBulkPastePikVima}
                      className="px-3 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black cursor-pointer"
                    >
                      सर्व नावे यादीत जोडा
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>हंगाम</label>
                  <input
                    className={inputCls}
                    value={data.pikVimaSeason}
                    onChange={(e) => onChange({ pikVimaSeason: e.target.value })}
                    placeholder="उदा. खरीप २०२६"
                  />
                </div>
                <div>
                  <label className={labelCls}>पीक</label>
                  <input
                    className={inputCls}
                    value={data.pikVimaCrop}
                    onChange={(e) => onChange({ pikVimaCrop: e.target.value })}
                    placeholder="उदा. कांदा / मका / कापूस"
                  />
                </div>
              </div>
              <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                {data.pikVimaMembers.map((name, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold w-6 text-slate-500 shrink-0">{idx + 1}.</span>
                    <input
                      className={inputCls}
                      placeholder={`सहखातेदार ${idx + 1} यांचे नाव`}
                      value={name}
                      onChange={(e) => updatePikVimaMember(idx, e.target.value)}
                    />
                    {data.pikVimaMembers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePikVimaMember(idx)}
                        className="text-red-600 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
            );
          })()}

          {/* Witnesses (used by most forms) */}
          {data.formType !== 'joint_tractor_hamipatr' && (
            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <h3 className="font-black text-xs text-slate-800 dark:text-slate-100">
                साक्षीदार तपशील (ऐच्छिक)
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <input
                  className={inputCls}
                  placeholder="साक्षीदार १ नाव"
                  value={data.witness1Name}
                  onChange={(e) => onChange({ witness1Name: e.target.value })}
                />
                <input
                  className={inputCls}
                  placeholder="साक्षीदार १ पत्ता/गाव"
                  value={data.witness1Address}
                  onChange={(e) => onChange({ witness1Address: e.target.value })}
                />
                <input
                  className={inputCls}
                  placeholder="साक्षीदार २ नाव"
                  value={data.witness2Name}
                  onChange={(e) => onChange({ witness2Name: e.target.value })}
                />
                <input
                  className={inputCls}
                  placeholder="साक्षीदार २ पत्ता/गाव"
                  value={data.witness2Address}
                  onChange={(e) => onChange({ witness2Address: e.target.value })}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
