import React, { useState } from 'react';
import {
  GharkulFormData,
  GharkulFormType,
  GHARKUL_FORM_LIST,
} from '../../types/extraForms';
import { Home, MapPin, Banknote, Camera, Users, Trash2, Plus } from 'lucide-react';
import { getTodayFormatted } from '../../constants/initialData';

interface GharkulFormsTabProps {
  data: GharkulFormData;
  onChange: (updates: Partial<GharkulFormData>) => void;
  onJumpToPage?: (page: number) => void;
}

const inputCls =
  'w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-amber-600 focus:ring-1 focus:ring-amber-600';
const labelCls = 'block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1';

export const GharkulFormsTab: React.FC<GharkulFormsTabProps> = ({
  data,
  onChange,
  onJumpToPage,
}) => {
  const [mode, setMode] = useState<'select' | 'fill'>('select');

  const handleSelect = (formType: GharkulFormType) => {
    onChange({
      formType,
      schemeName:
        formType === 'shabari_12page' ? 'शबरी आदिवासी घरकुल योजना' : 'रमाई / शबरी आवास योजना',
    });
    onJumpToPage?.(1);
    setMode('fill');
  };

  const handlePhotoUpload = (
    field: 'toiletPhotoUrl' | 'houseFrontPhotoUrl' | 'familyPhotoUrl',
    file?: File | null
  ) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({ [field]: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const updateRationMember = (id: string, field: 'name' | 'prevBenefit' | 'remark', val: string) => {
    onChange({
      rationMembers: data.rationMembers.map((r) => (r.id === id ? { ...r, [field]: val } : r)),
    });
  };

  const addRationMember = () => {
    if (data.rationMembers.length >= 12) return;
    onChange({
      rationMembers: [
        ...data.rationMembers,
        { id: `rm-${Date.now()}`, name: '', prevBenefit: 'नाही', remark: '' },
      ],
    });
  };

  const removeRationMember = (id: string) => {
    if (data.rationMembers.length <= 1) return;
    onChange({ rationMembers: data.rationMembers.filter((r) => r.id !== id) });
  };

  return (
    <div className="space-y-4 font-devanagari">
      {/* Banner */}
      <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-600 to-orange-700 text-white shadow-sm">
        <div className="flex items-center gap-2">
          <Home className="w-5 h-5 text-amber-100 shrink-0" />
          <div>
            <h2 className="font-black text-sm leading-tight">घरकुल व ग्रामपंचायत योजना संच</h2>
            <p className="text-[11px] text-amber-100">
              रमाई घरकुल पूर्णत्व (५ पाने) व शबरी संपूर्ण प्रस्ताव (१२ पाने)
            </p>
          </div>
        </div>
      </div>

      {/* Mode Switch */}
      <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
        <button
          type="button"
          onClick={() => setMode('select')}
          className={`py-2 px-3 rounded-lg text-xs font-black transition-all cursor-pointer ${
            mode === 'select'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'text-slate-700 dark:text-slate-300'
          }`}
        >
          १. संच निवडा
        </button>
        <button
          type="button"
          onClick={() => setMode('fill')}
          className={`py-2 px-3 rounded-lg text-xs font-black transition-all cursor-pointer ${
            mode === 'fill'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'text-slate-700 dark:text-slate-300'
          }`}
        >
          २. माहिती व फोटो भरा
        </button>
      </div>

      {mode === 'select' ? (
        <div className="space-y-2.5">
          {GHARKUL_FORM_LIST.map((item) => {
            const active = data.formType === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full text-left p-3.5 rounded-xl border-2 transition-all cursor-pointer flex items-start justify-between gap-2 ${
                  active
                    ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/30 shadow-xs'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-amber-400'
                }`}
              >
                <div>
                  <div className="font-black text-xs text-slate-900 dark:text-slate-100">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                    {item.subtitle}
                  </div>
                </div>
                <span className="shrink-0 text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200">
                  {item.pages} पाने
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Common Info */}
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5">
            <h3 className="font-black text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-amber-600" />
              <span>लाभार्थी व गाव / ग्रामपंचायत तपशील</span>
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2">
                <label className={labelCls}>योजनेचे नाव</label>
                <input
                  className={inputCls}
                  value={data.schemeName}
                  onChange={(e) => onChange({ schemeName: e.target.value })}
                />
              </div>
              <div className="col-span-2">
                <label className={labelCls}>लाभार्थ्याचे पूर्ण नाव</label>
                <input
                  className={inputCls}
                  value={data.beneficiaryName}
                  onChange={(e) => onChange({ beneficiaryName: e.target.value })}
                  placeholder="पूर्ण नाव"
                />
              </div>
              <div>
                <label className={labelCls}>ग्रामपंचायत</label>
                <input
                  className={inputCls}
                  value={data.gramPanchayat}
                  onChange={(e) => onChange({ gramPanchayat: e.target.value })}
                  placeholder="ग्रामपंचायत नाव"
                />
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
                <label className={labelCls}>तालुका</label>
                <input
                  className={inputCls}
                  value={data.taluka}
                  onChange={(e) => onChange({ taluka: e.target.value })}
                  placeholder="तालुका"
                />
              </div>
              <div>
                <label className={labelCls}>जिल्हा</label>
                <input
                  className={inputCls}
                  value={data.district}
                  onChange={(e) => onChange({ district: e.target.value })}
                  placeholder="जिल्हा"
                />
              </div>
              <div>
                <label className={labelCls}>मंजुरी वर्ष</label>
                <input
                  className={inputCls}
                  value={data.sanctionYear}
                  onChange={(e) => onChange({ sanctionYear: e.target.value })}
                  placeholder="२०२५-२६"
                />
              </div>
              <div>
                <label className={labelCls}>नोंदणी / मंजुरी क्र.</label>
                <input
                  className={inputCls}
                  value={data.regNumber}
                  onChange={(e) => onChange({ regNumber: e.target.value })}
                  placeholder="असल्यास"
                />
              </div>
              <div>
                <label className={labelCls}>मोबाईल क्र.</label>
                <input
                  className={inputCls}
                  value={data.mobile}
                  onChange={(e) => onChange({ mobile: e.target.value })}
                />
              </div>
              <div className="col-span-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                <label className="flex items-center gap-2 text-[11px] font-black text-slate-800 dark:text-slate-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.isAutoDateEnabled !== false}
                    onChange={(e) => onChange({ isAutoDateEnabled: e.target.checked })}
                    className="accent-amber-600"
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

          {data.formType === 'ramai_5page' ? (
            <>
              <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <h3 className="font-black text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <Banknote className="w-3.5 h-3.5 text-amber-600" />
                  <span>बांधकाम क्षेत्र व मूल्यांकन तपशील</span>
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={labelCls}>एकूण क्षेत्रफळ (चौ.फूट)</label>
                    <input
                      className={inputCls}
                      value={data.houseAreaSqft}
                      onChange={(e) => onChange({ houseAreaSqft: e.target.value })}
                      placeholder="किमान २६९.००"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>एकूण मूल्यांकन (₹)</label>
                    <input
                      className={inputCls}
                      value={data.valuationAmount}
                      onChange={(e) => onChange({ valuationAmount: e.target.value })}
                      placeholder="रक्कम"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>अंतिम हप्ता रक्कम (₹)</label>
                    <input
                      className={inputCls}
                      value={data.lastInstallmentAmount}
                      onChange={(e) => onChange({ lastInstallmentAmount: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>शौचालय स्थिती</label>
                    <input
                      className={inputCls}
                      value={data.toiletStatus}
                      onChange={(e) => onChange({ toiletStatus: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>बँकेचे नाव</label>
                    <input
                      className={inputCls}
                      value={data.bankName}
                      onChange={(e) => onChange({ bankName: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>बँक खाते क्र.</label>
                    <input
                      className={inputCls}
                      value={data.bankAccount}
                      onChange={(e) => onChange({ bankAccount: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <h3 className="font-black text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-amber-600" />
                  <span>पान ५ चे फोटो जोडा (ऐच्छिक)</span>
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block p-2.5 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg text-center cursor-pointer hover:border-amber-500">
                    <span className="text-[11px] font-bold block">शौचालय फोटो</span>
                    <span className="text-[10px] text-slate-500">
                      {data.toiletPhotoUrl ? 'जोडला ✓' : 'निवडा'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handlePhotoUpload('toiletPhotoUrl', e.target.files?.[0])}
                    />
                  </label>
                  <label className="block p-2.5 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg text-center cursor-pointer hover:border-amber-500">
                    <span className="text-[11px] font-bold block">घरकुल दर्शनी फोटो</span>
                    <span className="text-[10px] text-slate-500">
                      {data.houseFrontPhotoUrl ? 'जोडला ✓' : 'निवडा'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handlePhotoUpload('houseFrontPhotoUrl', e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <h3 className="font-black text-xs text-slate-800 dark:text-slate-100">
                  शबरी अर्ज व दाखले तपशील
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={labelCls}>जन्मतारीख</label>
                    <input
                      className={inputCls}
                      value={data.dob}
                      onChange={(e) => onChange({ dob: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>वय</label>
                    <input
                      className={inputCls}
                      value={data.age}
                      onChange={(e) => onChange({ age: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>जात / जमात</label>
                    <input
                      className={inputCls}
                      value={data.caste}
                      onChange={(e) => onChange({ caste: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>वार्षिक उत्पन्न (₹)</label>
                    <input
                      className={inputCls}
                      value={data.annualIncome}
                      onChange={(e) => onChange({ annualIncome: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>बीपीएल क्र. / गुणांक</label>
                    <input
                      className={inputCls}
                      value={data.bplCardNo}
                      onChange={(e) => onChange({ bplCardNo: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>रेशनकार्ड क्रमांक</label>
                    <input
                      className={inputCls}
                      value={data.rationCardNo}
                      onChange={(e) => onChange({ rationCardNo: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>रहिवास वर्षे</label>
                    <input
                      className={inputCls}
                      value={data.yearsLiving}
                      onChange={(e) => onChange({ yearsLiving: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>प्राधान्यक्रम यादी क्र.</label>
                    <input
                      className={inputCls}
                      value={data.prioritySerialNo}
                      onChange={(e) => onChange({ prioritySerialNo: e.target.value })}
                    />
                  </div>
                </div>
                <label className="block p-2.5 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg text-center cursor-pointer hover:border-amber-500">
                  <span className="text-[11px] font-bold">
                    कुटुंबासमवेत कच्च्या घराचा फोटो (पान ९) — {data.familyPhotoUrl ? 'जोडला ✓' : 'निवडा'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handlePhotoUpload('familyPhotoUrl', e.target.files?.[0])}
                  />
                </label>
              </div>

              <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-black text-xs flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-amber-600" />
                    <span>रेशनकार्ड कुटुंब सदस्य (पान ११)</span>
                  </h3>
                  <button
                    type="button"
                    onClick={addRationMember}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-600 text-white text-[10px] font-black cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> जोडा
                  </button>
                </div>
                <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                  {data.rationMembers.map((m, idx) => (
                    <div key={m.id} className="grid grid-cols-12 gap-1 items-center">
                      <span className="col-span-1 text-[10px] font-bold text-center">{idx + 1}</span>
                      <input
                        className={`${inputCls} col-span-6 py-1.5`}
                        placeholder="सदस्याचे नाव"
                        value={m.name}
                        onChange={(e) => updateRationMember(m.id, 'name', e.target.value)}
                      />
                      <input
                        className={`${inputCls} col-span-4 py-1.5`}
                        placeholder="पूर्वी लाभ? नाही"
                        value={m.prevBenefit}
                        onChange={(e) => updateRationMember(m.id, 'prevBenefit', e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => removeRationMember(m.id)}
                        className="col-span-1 text-red-600 flex justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
