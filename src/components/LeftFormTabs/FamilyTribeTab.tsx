import React from 'react';
import { STFormData } from '../../types/form';

interface FamilyTribeTabProps {
  data: STFormData;
  onChange: (updates: Partial<STFormData>) => void;
}

type ObcCatValue =
  | 'अनुसूचित जाती (SC)'
  | 'बौद्ध धर्मांतरीत अनुसूचित जाती'
  | 'विमुक्त जाती (VJ)'
  | 'भटक्या जमाती (NT)'
  | 'इतर मागासवर्ग (OBC)'
  | 'विशेष मागासप्रवर्ग (SBC)';

const OBC_CATEGORIES: Array<{ value: ObcCatValue; label: string; short: string }> = [
  { value: 'अनुसूचित जाती (SC)', label: 'अनुसूचित जाती (SC)', short: 'SC' },
  { value: 'बौद्ध धर्मांतरीत अनुसूचित जाती', label: 'बौद्ध धर्मांतरीत अनुसूचित जाती', short: 'बौद्ध SC' },
  { value: 'विमुक्त जाती (VJ)', label: 'विमुक्त जाती (VJ)', short: 'VJ' },
  { value: 'भटक्या जमाती (NT)', label: 'भटक्या जमाती (NT)', short: 'NT' },
  { value: 'इतर मागासवर्ग (OBC)', label: 'इतर मागासवर्ग (OBC)', short: 'OBC' },
  { value: 'विशेष मागासप्रवर्ग (SBC)', label: 'विशेष मागासप्रवर्ग (SBC)', short: 'SBC' },
];

const CASTES_BY_CATEGORY: Record<string, string[]> = {
  'अनुसूचित जाती (SC)': [
    'महार', 'मांग', 'मातंग', 'चांभार', 'चर्मकार', 'ढोर', 'होलार', 'खटीक',
    'भंगी', 'मेहतर', 'वाल्मिकी', 'मांग-गारुडी', 'मोची', 'बाल्मिकी', 'रोहिदास', 'अरुंधति'
  ],
  'बौद्ध धर्मांतरीत अनुसूचित जाती': [
    'नव-बौद्ध', 'बौद्ध (महार)', 'बौद्ध', 'महार (बौद्ध धर्मांतरीत)'
  ],
  'विमुक्त जाती (VJ)': [
    'बंजारा', 'वंजारी', 'लमाण', 'बेरड', 'भामटा', 'राजपूत भामटा', 'कैकाडी', 'वडर',
    'रामोशी', 'पारधी', 'फासे पारधी', 'गवळी', 'पाथरवट', 'छप्परबंद', 'कंजारभाट', 'टाकणकार'
  ],
  'भटक्या जमाती (NT)': [
    'धनगर', 'गोसावी', 'बेलदार', 'भट', 'कोल्हाटी', 'नंदीवाले', 'गाडी लोहार', 'घिसाडी',
    'जोशी', 'गोंधळी', 'वासुदेव', 'मसनजोगी', 'गारुडी', 'कुडमुडे जोशी', 'रायरंद', 'भोई (भटक्या)'
  ],
  'इतर मागासवर्ग (OBC)': [
    'कुणबी', 'मराठा-कुणबी', 'कुणबी-मराठा', 'माळी', 'तेली', 'सुतार', 'न्हावी', 'नाभिक',
    'परीट', 'धोबी', 'कोळी', 'आगरी', 'सोनार', 'शिंपी', 'कुंभार', 'लोहार', 'गुरव', 'भोई',
    'वाणी', 'लिंगायत वाणी', 'भंडारी', 'तांबट', 'कासार', 'गवळी', 'कोष्टी', 'साळी', 'खाटीक'
  ],
  'विशेष मागासप्रवर्ग (SBC)': [
    'कोळी', 'विशेष मागास कोळी', 'गोवारी', 'हलबा कोष्टी', 'कोष्टी', 'साळी',
    'पद्मशाली', 'बारी', 'गाबित', 'धिवर', 'खाटिक (SBC)'
  ],
};

const RELIGION_OPTIONS = ['हिंदू', 'बौद्ध', 'मुस्लिम', 'ख्रिश्चन', 'जैन', 'शीख'];

export const FamilyTribeTab: React.FC<FamilyTribeTabProps> = ({ data, onChange }) => {
  const isObcMode = data.activeFormCategory === 'OBC_SC_CASTE';
  const activeObcCat =
    data.casteCategory === 'अनुसूचित जमाती (ST)' ? 'इतर मागासवर्ग (OBC)' : data.casteCategory;
  const casteSuggestions = CASTES_BY_CATEGORY[activeObcCat] || CASTES_BY_CATEGORY['इतर मागासवर्ग (OBC)'];

  return (
    <div className="space-y-4 text-xs">
      {/* 2. वडिलांचे तपशील */}
      <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-3">
        <div className="font-bold text-sm text-slate-800 border-b pb-1 border-slate-200">
          २. वडिलांची माहिती (Father Details)
        </div>

        <div>
          <label className="font-bold text-slate-800 block mb-1">
            २(क) वडिलांचे पूर्ण नाव *
          </label>
          <input
            type="text"
            value={data.fatherName}
            onChange={(e) => {
              const val = e.target.value;
              onChange({
                fatherName: val,
                fatherNameAsGuardian: val,
                vanshaval: { ...data.vanshaval, father: val }
              });
            }}
            placeholder="उदा. वडिलांचे पूर्ण नाव"
            className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 font-semibold"
          />
        </div>

        <div>
          <label className="font-bold text-slate-800 block mb-1">
            वडिलांचा पूर्ण पत्ता
          </label>
          <input
            type="text"
            value={data.fatherAddress}
            onChange={(e) => onChange({ fatherAddress: e.target.value })}
            placeholder="उदा. मु. पो. ..., ता. ..., जि. ..."
            className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
          />
        </div>

        <div className="flex items-center gap-4">
          <label className="font-semibold text-slate-700">वडील हयात आहेत का?</label>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1 cursor-pointer">
              <input
                type="radio"
                name="isFatherAlive"
                checked={data.isFatherAlive}
                onChange={() => onChange({ isFatherAlive: true })}
                className="text-indigo-600"
              />
              <span>होय (हयात आहेत)</span>
            </label>
            <label className="flex items-center gap-1 cursor-pointer">
              <input
                type="radio"
                name="isFatherAlive"
                checked={!data.isFatherAlive}
                onChange={() => onChange({ isFatherAlive: false })}
                className="text-indigo-600"
              />
              <span>नाही (हयात नाहीत)</span>
            </label>
          </div>
        </div>

        {!data.isFatherAlive && (
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              जर ते हयात नसतील तर, त्यांचा शेवटच्या निवासाचा पत्ता
            </label>
            <input
              type="text"
              value={data.fatherLastResidenceIfDeceased || ''}
              onChange={(e) => onChange({ fatherLastResidenceIfDeceased: e.target.value })}
              placeholder="उदा. मु. पो. ..., ता. ..."
              className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              २(ख) वडिलांचा सध्याचा व्यवसाय
            </label>
            <input
              list="father-occ-list"
              value={data.fatherCurrentOccupation}
              onChange={(e) => onChange({ fatherCurrentOccupation: e.target.value })}
              placeholder="उदा. शेती / मजुरी / नोकरी"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
            />
            <datalist id="father-occ-list">
              <option value="शेती" />
              <option value="मजुरी" />
              <option value="नोकरी" />
              <option value="व्यवसाय" />
              <option value="शिक्षण" />
            </datalist>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              २(ग) वडिलांचा वंशपरंपरागत व्यवसाय
            </label>
            <input
              list="father-trad-occ-list"
              value={data.fatherTraditionalOccupation}
              onChange={(e) => onChange({ fatherTraditionalOccupation: e.target.value })}
              placeholder="उदा. शेती / कारागिरी / व्यापार"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
            />
            <datalist id="father-trad-occ-list">
              <option value="शेती" />
              <option value="मजुरी" />
              <option value="कारागिरी" />
              <option value="व्यापार" />
              <option value="नोकरी" />
            </datalist>
          </div>
        </div>
      </div>

      {/* 3. जात / प्रवर्ग व भाषा */}
      {isObcMode ? (
        <div className="border border-indigo-200 rounded-lg p-3 bg-indigo-50/40 space-y-3">
          <div className="font-bold text-sm text-indigo-950 border-b pb-1 border-indigo-200">
            ३. प्रवर्ग, जात, पोट-जात व भाषा (SC / बौद्ध SC / VJ / NT / OBC / SBC)
          </div>

          {/* Category Picker */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-800 block">
              प्रवर्ग निवडा (अर्जातील मुख्य प्रवर्ग) *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {OBC_CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => {
                    const updates: Partial<STFormData> = { casteCategory: cat.value };
                    if (
                      cat.value === 'बौद्ध धर्मांतरीत अनुसूचित जाती' &&
                      (!data.applicantReligion || data.applicantReligion === 'हिंदू')
                    ) {
                      updates.applicantReligion = 'बौद्ध';
                    }
                    onChange(updates);
                  }}
                  className={`px-2 py-1.5 rounded-md text-[10.5px] font-bold border text-left transition-colors cursor-pointer ${
                    activeObcCat === cat.value
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-white text-slate-800 border-slate-300 hover:bg-indigo-50'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 pt-1 text-[11px] font-semibold text-indigo-900 cursor-pointer">
              <input
                type="checkbox"
                checked={data.strikeUnusedCategories ?? false}
                onChange={(e) => onChange({ strikeUnusedCategories: e.target.checked })}
                className="rounded accent-indigo-600"
              />
              <span>अर्जावर लागू नसलेले इतर प्रवर्ग आपोआप खोडून दाखवा (Auto Strikethrough)</span>
            </label>
          </div>

          {/* Beneficiary For (माझ्यासाठी / मुलगा / मुलगी) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="font-bold text-slate-800 block mb-1">
                प्रमाणपत्र कोणासाठी हवे? (नमुना १)
              </label>
              <select
                value={data.beneficiaryFor || 'स्वतःसाठी'}
                onChange={(e) =>
                  onChange({
                    beneficiaryFor: e.target.value as 'स्वतःसाठी' | 'मुलासाठी' | 'मुलीसाठी',
                  })
                }
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white font-semibold text-slate-900"
              >
                <option value="स्वतःसाठी">माझ्यासाठी (स्वतः)</option>
                <option value="मुलासाठी">माझा मुलगा</option>
                <option value="मुलीसाठी">माझी मुलगी</option>
              </select>
            </div>
            {(data.beneficiaryFor === 'मुलासाठी' || data.beneficiaryFor === 'मुलीसाठी') && (
              <div>
                <label className="font-bold text-slate-800 block mb-1">
                  ४(क) लाभार्थी मुलगा / मुलीचे पूर्ण नाव
                </label>
                <input
                  type="text"
                  value={data.beneficiaryName || ''}
                  onChange={(e) => onChange({ beneficiaryName: e.target.value })}
                  placeholder="ज्या व्यक्तीला प्रमाणपत्र पाहिजे त्याचे नाव"
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white text-slate-900 font-semibold"
                />
              </div>
            )}
          </div>

          {/* Caste & Sub-caste */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-800 block mb-1">
                ३(क)(एक) जातीचे नाव * (लिहा किंवा निवडा)
              </label>
              <input
                type="text"
                list="obc-all-castes-list"
                value={data.tribeName}
                onChange={(e) => onChange({ tribeName: e.target.value })}
                placeholder="कोणतीही जात स्वतः टाईप करा..."
                className="w-full px-3 py-2 border border-indigo-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 font-bold"
              />
              <datalist id="obc-all-castes-list">
                {Array.from(new Set(Object.values(CASTES_BY_CATEGORY).flat())).map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <p className="text-[10px] text-slate-500 mt-1">
                यादीतून निवडा किंवा यादीत नाव नसल्यास थेट वरच्या बॉक्समध्ये कोणतीही जात टाईप करा.
              </p>
              <div className="flex gap-1 flex-wrap mt-1.5 max-h-24 overflow-y-auto pr-0.5">
                {casteSuggestions.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => onChange({ tribeName: c })}
                    className={`text-[10px] px-1.5 py-0.5 rounded-sm border cursor-pointer ${
                      data.tribeName === c
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-indigo-50'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div>
                <label className="font-bold text-slate-800 block mb-1">
                  ३(क)(दोन) पोट-जात (Sub-Caste)
                </label>
                <input
                  type="text"
                  value={data.subTribe}
                  onChange={(e) => onChange({ subTribe: e.target.value })}
                  placeholder="उदा. पोट-जातीचे नाव (असल्यास)"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">
                  धर्म (नमुना २ साठी) *
                </label>
                <input
                  list="religion-list"
                  value={data.applicantReligion}
                  onChange={(e) => onChange({ applicantReligion: e.target.value })}
                  placeholder="उदा. हिंदू / बौद्ध / मुस्लिम"
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white text-slate-900 font-semibold"
                />
                <datalist id="religion-list">
                  {RELIGION_OPTIONS.map((rel) => (
                    <option key={rel} value={rel} />
                  ))}
                </datalist>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                ३(ख)(एक) मातृभाषा (Mother Tongue)
              </label>
              <input
                list="mother-tongue-list"
                value={data.motherTongue}
                onChange={(e) => onChange({ motherTongue: e.target.value })}
                placeholder="उदा. मराठी"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white text-slate-900"
              />
              <datalist id="mother-tongue-list">
                <option value="मराठी" />
                <option value="हिंदी" />
                <option value="उर्दू" />
                <option value="गुजराती" />
                <option value="कन्नड" />
                <option value="तेलुगू" />
              </datalist>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                ३(ख)(दोन) बोली / पोटभाषा (Spoken Dialect)
              </label>
              <input
                list="dialect-list"
                value={data.spokenDialect}
                onChange={(e) => onChange({ spokenDialect: e.target.value })}
                placeholder="उदा. मराठी / अहिराणी / वऱ्हाडी"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white text-slate-900"
              />
              <datalist id="dialect-list">
                <option value="मराठी" />
                <option value="अहिराणी" />
                <option value="वऱ्हाडी" />
                <option value="कोकणी" />
                <option value="मालवणी" />
                <option value="हिंदी" />
                <option value="उर्दू" />
              </datalist>
            </div>
          </div>
        </div>
      ) : (
        <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-3">
          <div className="font-bold text-sm text-slate-800 border-b pb-1 border-slate-200">
            ३. अनुसूचित जमातीचे नाव व भाषा (Tribe &amp; Language)
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-800 block mb-1">
                ३(अ)(१) अनुसूचित जमातीचे नाव *
              </label>
              <input
                type="text"
                value={data.tribeName}
                onChange={(e) => onChange({ tribeName: e.target.value })}
                placeholder="उदा. कोकणा / कोकणी / भिल्ल / महादेव कोळी"
                className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 font-bold"
              />
              <div className="flex gap-1.5 flex-wrap mt-1">
                {['कोकणा', 'कोकणी', 'भिल्ल', 'महादेव कोळी', 'वारली', 'कातकरी'].map((t) => (
                  <button
                    type="button"
                    key={t}
                    onClick={() => onChange({ tribeName: t })}
                    className={`text-[10px] px-2 py-0.5 rounded-sm border ${
                      data.tribeName === t
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="font-bold text-slate-800 block mb-1">
                ३(अ)(२) पोट-जमात (Sub-Tribe)
              </label>
              <input
                type="text"
                value={data.subTribe}
                onChange={(e) => onChange({ subTribe: e.target.value })}
                placeholder="उदा. कोकणी"
                className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                ३(ब)(१) मातृभाषा (Mother Tongue)
              </label>
              <select
                value={data.motherTongue}
                onChange={(e) => onChange({ motherTongue: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
              >
                <option value="मराठी">मराठी</option>
                <option value="हिंदी">हिंदी</option>
                <option value="इंग्लिश">इंग्लिश</option>
                <option value="कोकणी">कोकणी</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                ३(ब)(२) बोलीभाषा (Spoken Dialect)
              </label>
              <select
                value={data.spokenDialect}
                onChange={(e) => onChange({ spokenDialect: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
              >
                <option value="कोकणी">कोकणी</option>
                <option value="मराठी">मराठी</option>
                <option value="डांगी">डांगी</option>
                <option value="अहिराणी">अहिराणी</option>
                <option value="भिल्ली">भिल्ली</option>
                <option value="हिंदी">हिंदी</option>
                <option value="इंग्लिश">इंग्लिश</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* 4. मूळ गाव व अधिसूचना पूर्व वास्तव्य */}
      <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-3">
        <div className="font-bold text-sm text-slate-800 border-b pb-1 border-slate-200">
          {isObcMode
            ? '४. व्यक्तीचे मूळ गाव / शहर, तहसील, जिल्हा व राज्य'
            : '४. मूळ गाव व १९५० वास्तव्याची माहिती'}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <label className="font-bold text-slate-800 block mb-1">मूळ गाव / शहर</label>
            <input
              type="text"
              value={data.originalVillage}
              onChange={(e) => onChange({ originalVillage: e.target.value })}
              placeholder="उदा. गावाचे नाव"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 font-medium"
            />
          </div>

          <div>
            <label className="font-bold text-slate-800 block mb-1">मूळ तहसील / तालुका</label>
            <input
              type="text"
              value={data.originalTaluka}
              onChange={(e) => onChange({ originalTaluka: e.target.value })}
              placeholder="उदा. तालुक्याचे नाव"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
            />
          </div>

          <div>
            <label className="font-bold text-slate-800 block mb-1">मूळ जिल्हा</label>
            <input
              type="text"
              value={data.originalDistrict}
              onChange={(e) => onChange({ originalDistrict: e.target.value })}
              placeholder="उदा. जिल्ह्याचे नाव"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
            />
          </div>
        </div>

        {isObcMode ? (
          <div>
            <label className="font-semibold text-slate-800 block mb-1">
              राज्य (नमुना २ व नमुना ३ साठी)
            </label>
            <input
              type="text"
              value={data.stateName || 'महाराष्ट्र'}
              onChange={(e) => onChange({ stateName: e.target.value })}
              placeholder="महाराष्ट्र"
              className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
            />
          </div>
        ) : (
          <div>
            <label className="font-semibold text-slate-800 block mb-1">
              ६ सप्टेंबर १९५० रोजी कुटुंब राहत होते ते ठिकाण :
            </label>
            <input
              type="text"
              value={data.residence1950Place}
              onChange={(e) => onChange({ residence1950Place: e.target.value })}
              placeholder="उदा. मु. पो. ..., ता. ..., जि. ..."
              className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
            />
          </div>
        )}
      </div>
    </div>
  );
};
