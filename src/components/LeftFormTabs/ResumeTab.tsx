import React from 'react';
import {
  ResumeData,
  ResumeBorderStyle,
  ResumeFontSize,
  RESUME_OBJECTIVE_PRESETS,
  INITIAL_RESUME_DATA,
} from '../../types/extraForms';
import {
  Camera,
  Trash2,
  Plus,
  RotateCcw,
  User,
  GraduationCap,
  Monitor,
  Trophy,
  Palette,
  FileSignature,
  Sparkles,
} from 'lucide-react';

interface ResumeTabProps {
  data: ResumeData;
  onChange: (updates: Partial<ResumeData>) => void;
}

const inputCls =
  'w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-slate-800 focus:ring-1 focus:ring-slate-800';
const labelCls = 'block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1';
const cardCls =
  'p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-3';

export const ResumeTab: React.FC<ResumeTabProps> = ({ data, onChange }) => {
  const handleFileUpload = (
    field: 'photoUrl' | 'signatureImageUrl',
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

  const handleClearAll = () => {
    if (window.confirm('रेझ्युमेमधील सर्व माहिती रिकामी (नवीन) करायची का?')) {
      const ts = Date.now();
      onChange({
        ...INITIAL_RESUME_DATA,
        educationRows: INITIAL_RESUME_DATA.educationRows.map((r, i) => ({
          ...r,
          id: `edu-${ts}-${i + 1}`,
        })),
      });
    }
  };

  const updateEduRow = (
    idx: number,
    key: 'degree' | 'board' | 'year' | 'percentage',
    val: string
  ) => {
    const next = data.educationRows.map((row, i) =>
      i === idx ? { ...row, [key]: val } : row
    );
    onChange({ educationRows: next });
  };

  const addEduRow = (presetDegree = '') => {
    if (data.educationRows.length >= 8) return;
    onChange({
      educationRows: [
        ...data.educationRows,
        {
          id: `edu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          degree: presetDegree,
          board: '',
          year: '',
          percentage: '',
        },
      ],
    });
  };

  const removeEduRow = (idx: number) => {
    if (data.educationRows.length <= 1) return;
    onChange({
      educationRows: data.educationRows.filter((_, i) => i !== idx),
    });
  };

  const updateComputerSkill = (idx: number, val: string) => {
    const next = [...data.computerSkills];
    next[idx] = val;
    onChange({ computerSkills: next });
  };

  const addComputerSkill = (defaultText = '') => {
    if (data.computerSkills.length >= 10) return;
    onChange({ computerSkills: [...data.computerSkills, defaultText] });
  };

  const removeComputerSkill = (idx: number) => {
    if (data.computerSkills.length <= 1) {
      onChange({ computerSkills: [''] });
      return;
    }
    onChange({
      computerSkills: data.computerSkills.filter((_, i) => i !== idx),
    });
  };

  return (
    <div className="space-y-4 font-devanagari">
      {/* Banner */}
      <div className="p-3.5 rounded-xl bg-gradient-to-r from-slate-900 to-indigo-950 text-white shadow-sm flex items-start justify-between gap-2">
        <div>
          <h2 className="font-black text-sm leading-tight">
            रेझ्युमे / बायोडाटा मेकर (A4 + फोटो)
          </h2>
          <p className="text-[11px] text-slate-300 mt-0.5">
            अर्जदाराची सर्व माहिती टाईप करा, पासपोर्ट फोटो जोडा आणि थेट स्वच्छ A4 PDF काढा
          </p>
        </div>
        <button
          type="button"
          onClick={handleClearAll}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[10px] font-bold whitespace-nowrap cursor-pointer shrink-0"
          title="नवीन रेझ्युमे सुरू करण्यासाठी सर्व रिकामे करा"
        >
          <RotateCcw className="w-3 h-3" />
          <span>क्लिअर करा</span>
        </button>
      </div>

      {/* 1. Design & Style Controls */}
      <div className={cardCls}>
        <h3 className="font-black text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
          <Palette className="w-3.5 h-3.5 text-indigo-600" />
          <span>शीर्षक व डिझाईन सेटिंग</span>
        </h3>

        <div className="grid grid-cols-3 gap-1.5">
          {['RESUME', 'BIO-DATA', 'CURRICULUM VITAE'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onChange({ title: t })}
              className={`py-1.5 px-1.5 rounded-lg border text-[10px] font-black cursor-pointer transition-colors ${
                data.title === t
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-amber-400 dark:text-slate-950 dark:border-amber-400'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className={labelCls}>बॉर्डर नमुना</label>
            <select
              value={data.borderStyle}
              onChange={(e) => onChange({ borderStyle: e.target.value as ResumeBorderStyle })}
              className={inputCls}
            >
              <option value="thick">जाड बॉर्डर (क्लासिक PDF)</option>
              <option value="double">डबल बॉर्डर</option>
              <option value="simple">साधी बॉर्डर</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>अक्षर आकार (Font Size)</label>
            <select
              value={data.fontSize}
              onChange={(e) => onChange({ fontSize: e.target.value as ResumeFontSize })}
              className={inputCls}
            >
              <option value="compact">लहान (Compact)</option>
              <option value="normal">मध्यम (Standard)</option>
              <option value="large">मोठा (Large)</option>
            </select>
          </div>
        </div>

        <div>
          <label className={labelCls}>बॉर्डर / शीर्षक रंग</label>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { color: '#000000', label: 'काळा (B&W)' },
              { color: '#1e3a8a', label: 'नेव्ही ब्लू' },
              { color: '#334155', label: 'स्लेट' },
              { color: '#7f1d1d', label: 'मरून' },
            ].map((c) => (
              <button
                key={c.color}
                type="button"
                onClick={() => onChange({ accentColor: c.color })}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                  data.accentColor === c.color
                    ? 'border-slate-900 bg-slate-100 text-slate-950 dark:bg-slate-800 dark:text-white dark:border-amber-400'
                    : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full border border-white/50 shrink-0"
                  style={{ backgroundColor: c.color }}
                />
                <span>{c.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Passport Photo Section */}
      <div className={cardCls}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-black text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <Camera className="w-3.5 h-3.5 text-emerald-600" />
            <span>पासपोर्ट फोटो सेक्शन (उजवीकडे वर)</span>
          </h3>
          <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={data.showPhotoBox}
              onChange={(e) => onChange({ showPhotoBox: e.target.checked })}
              className="accent-indigo-600"
            />
            <span>बॉक्स दाखवा</span>
          </label>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`w-[58px] h-[72px] shrink-0 border-2 border-dashed border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 overflow-hidden flex items-center justify-center ${
              data.photoShape === 'rounded' ? 'rounded-md' : ''
            }`}
          >
            {data.photoUrl ? (
              <img
                src={data.photoUrl}
                alt="Applicant"
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <Camera className="w-5 h-5 text-slate-400" />
            )}
          </div>

          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
                <Camera className="w-3.5 h-3.5" />
                <span>{data.photoUrl ? 'फोटो बदला' : 'फोटो अपलोड करा'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    handleFileUpload('photoUrl', e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
              {data.photoUrl && (
                <button
                  type="button"
                  onClick={() => onChange({ photoUrl: '' })}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>काढा</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 text-[11px] font-bold">
              <span className="text-slate-500">आकार:</span>
              <button
                type="button"
                onClick={() => onChange({ photoShape: 'rect' })}
                className={`px-2 py-0.5 rounded border cursor-pointer ${
                  data.photoShape === 'rect'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-300'
                }`}
              >
                चौकोनी
              </button>
              <button
                type="button"
                onClick={() => onChange({ photoShape: 'rounded' })}
                className={`px-2 py-0.5 rounded border cursor-pointer ${
                  data.photoShape === 'rounded'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-300'
                }`}
              >
                गोलाकार कडा
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Basic Contact Details */}
      <div className={cardCls}>
        <h3 className="font-black text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
          <User className="w-3.5 h-3.5 text-blue-600" />
          <span>१. अर्जदाराची मुख्य माहिती</span>
        </h3>
        <div>
          <label className={labelCls}>पूर्ण नाव (Full Name)</label>
          <input
            type="text"
            value={data.fullName}
            onChange={(e) => onChange({ fullName: e.target.value })}
            placeholder="उदा. Rajesh Mohan Patil"
            className={inputCls}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className={labelCls}>मोबाईल नंबर (Mobile No.)</label>
            <input
              type="text"
              value={data.mobile}
              onChange={(e) => onChange({ mobile: e.target.value })}
              placeholder="उदा. 9876543210"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>ईमेल आयडी (Email ID)</label>
            <input
              type="email"
              value={data.email}
              onChange={(e) => onChange({ email: e.target.value })}
              placeholder="उदा. example@gmail.com"
              className={inputCls}
            />
          </div>
        </div>
        <div>
          <label className={labelCls}>थोडक्यात पत्ता (ऐच्छिक - Header मध्ये)</label>
          <input
            type="text"
            value={data.address}
            onChange={(e) => onChange({ address: e.target.value })}
            placeholder="उदा. At Post _____, Tal. _____, Dist. _____"
            className={inputCls}
          />
        </div>
      </div>

      {/* 4. Career Objective */}
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-black text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>२. करिअर उद्दिष्ट (Career Objective)</span>
          </h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {RESUME_OBJECTIVE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onChange({ careerObjective: p.text })}
              className="px-2 py-1 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-bold cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
        <textarea
          rows={3}
          value={data.careerObjective}
          onChange={(e) => onChange({ careerObjective: e.target.value })}
          className={inputCls}
          placeholder="Career Objective येथे टाईप करा..."
        />
      </div>

      {/* 5. Academic Qualification Table */}
      <div className={cardCls}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-black text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
            <span>३. शैक्षणिक पात्रता तक्ता ({data.educationRows.length})</span>
          </h3>
          <button
            type="button"
            onClick={() => addEduRow('')}
            disabled={data.educationRows.length >= 8}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-3 h-3" />
            <span>ओळ जोडा</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {data.educationRows.map((row, idx) => (
            <div
              key={row.id || idx}
              className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-slate-600 dark:text-slate-300">
                  क्र. {idx + 1}
                </span>
                {data.educationRows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeEduRow(idx)}
                    className="text-rose-600 hover:text-rose-700 p-0.5 cursor-pointer"
                    title="ही ओळ काढा"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={row.degree}
                  onChange={(e) => updateEduRow(idx, 'degree', e.target.value)}
                  placeholder="इयत्ता / पदवी (उदा. SSC / HSC / B.Sc)"
                  className={inputCls}
                />
                <input
                  type="text"
                  value={row.board}
                  onChange={(e) => updateEduRow(idx, 'board', e.target.value)}
                  placeholder="बोर्ड / विद्यापीठ"
                  className={inputCls}
                />
                <input
                  type="text"
                  value={row.year}
                  onChange={(e) => updateEduRow(idx, 'year', e.target.value)}
                  placeholder="वर्ष (उदा. March-2020)"
                  className={inputCls}
                />
                <input
                  type="text"
                  value={row.percentage}
                  onChange={(e) => updateEduRow(idx, 'percentage', e.target.value)}
                  placeholder="टक्के / श्रेणी (उदा. 75.40%)"
                  className={inputCls}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 6. Computer Skills (with ON/OFF toggle) */}
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-black text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <Monitor className="w-3.5 h-3.5 text-teal-600" />
            <span>४. संगणक कौशल्य (Computer Skills)</span>
          </h3>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={data.showComputerSkills !== false}
                onChange={(e) => onChange({ showComputerSkills: e.target.checked })}
                className="accent-teal-600 w-3.5 h-3.5"
              />
              <span>{data.showComputerSkills !== false ? 'चालू (ON)' : 'बंद (OFF)'}</span>
            </label>
            {data.showComputerSkills !== false && (
              <button
                type="button"
                onClick={() => addComputerSkill('')}
                disabled={data.computerSkills.length >= 10}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3 h-3" />
                <span>जोडा</span>
              </button>
            )}
          </div>
        </div>

        {data.showComputerSkills !== false ? (
          <>
            <div className="flex flex-wrap gap-1">
              {['MS-CIT', 'Typing: Eng 30 wpm', 'Typing: Mar 30 wpm', 'MS-Office / Excel', 'Tally Prime'].map(
                (chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      const hasEmpty = data.computerSkills.findIndex((s) => !s.trim());
                      if (hasEmpty !== -1) {
                        updateComputerSkill(hasEmpty, chip);
                      } else {
                        addComputerSkill(chip);
                      }
                    }}
                    className="px-2 py-0.5 rounded bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-[10px] font-bold cursor-pointer"
                  >
                    + {chip}
                  </button>
                )
              )}
            </div>

            <div className="space-y-2">
              {data.computerSkills.map((skill, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={skill}
                    onChange={(e) => updateComputerSkill(idx, e.target.value)}
                    placeholder={`कौशल्य ${idx + 1} (उदा. MS-CIT)`}
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={() => removeComputerSkill(idx)}
                    className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer shrink-0"
                    title="काढा"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-700">
            संगणक कौशल्य विभाग सध्या रेझ्युमेमधून लपवला आहे. दाखवण्यासाठी वरील पर्याय <b>चालू (ON)</b> करा.
          </p>
        )}
      </div>

      {/* 7. Sport Skill & Extra Experience */}
      <div className={cardCls}>
        <h3 className="font-black text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
          <Trophy className="w-3.5 h-3.5 text-amber-600" />
          <span>५. क्रीडा कौशल्य व अनुभव (ऐच्छिक)</span>
        </h3>
        <div>
          <label className={labelCls}>खेळाचे नाव (Sport Skill)</label>
          <input
            type="text"
            value={data.sportSkillTitle}
            onChange={(e) => onChange({ sportSkillTitle: e.target.value })}
            placeholder="उदा. Volleyball / Kabaddi / Cricket"
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>प्रमाणपत्रे / स्तर (Sport Details)</label>
          <input
            type="text"
            value={data.sportSkillDetails}
            onChange={(e) => onChange({ sportSkillDetails: e.target.value })}
            placeholder="उदा. Taluka, District, State Level Certificates"
            className={inputCls}
          />
        </div>
        <div className="pt-1 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <input
            type="text"
            value={data.extraSkillsHeading}
            onChange={(e) => onChange({ extraSkillsHeading: e.target.value })}
            placeholder="शीर्षक (उदा. Experience / Strengths:-)"
            className={inputCls}
          />
          <textarea
            rows={2}
            value={data.extraSkillsText}
            onChange={(e) => onChange({ extraSkillsText: e.target.value })}
            placeholder="कामाचा अनुभव किंवा इतर कौशल्ये असल्यास येथे लिहा (रिकामे ठेवल्यास प्रिंटवर दिसणार नाही)"
            className={inputCls}
          />
        </div>
      </div>

      {/* 8. Personal Details */}
      <div className={cardCls}>
        <h3 className="font-black text-xs text-slate-800 dark:text-slate-100">
          ६. वैयक्तिक माहिती (Personal Details)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className={labelCls}>आईचे नाव (Mother Name)</label>
            <input
              type="text"
              value={data.motherName}
              onChange={(e) => onChange({ motherName: e.target.value })}
              className={inputCls}
              placeholder="Mother Name"
            />
          </div>
          <div>
            <label className={labelCls}>वडिलांचे नाव (Father Name)</label>
            <input
              type="text"
              value={data.fatherName}
              onChange={(e) => onChange({ fatherName: e.target.value })}
              className={inputCls}
              placeholder="Father Name"
            />
          </div>
          <div>
            <label className={labelCls}>जन्मतारीख (Date of Birth)</label>
            <input
              type="text"
              value={data.dob}
              onChange={(e) => onChange({ dob: e.target.value })}
              className={inputCls}
              placeholder="DD/MM/YYYY"
            />
          </div>
          <div>
            <label className={labelCls}>लिंग (Gender)</label>
            <select
              value={data.gender}
              onChange={(e) => onChange({ gender: e.target.value })}
              className={inputCls}
            >
              <option value="">निवडा</option>
              <option value="Male">Male (पुरुष)</option>
              <option value="Female">Female (स्त्री)</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>वैवाहिक स्थिती (Marital Status)</label>
            <select
              value={data.maritalStatus}
              onChange={(e) => onChange({ maritalStatus: e.target.value })}
              className={inputCls}
            >
              <option value="">निवडा</option>
              <option value="Unmarried">Unmarried (अविवाहित)</option>
              <option value="Married">Married (विवाहित)</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>राष्ट्रीयत्व (Nationality)</label>
            <input
              type="text"
              value={data.nationality}
              onChange={(e) => onChange({ nationality: e.target.value })}
              className={inputCls}
              placeholder="Indian"
            />
          </div>
          <div>
            <label className={labelCls}>धर्म (Religion)</label>
            <input
              type="text"
              value={data.religion}
              onChange={(e) => onChange({ religion: e.target.value })}
              className={inputCls}
              placeholder="उदा. Hindu / Buddhist / Muslim"
            />
          </div>
          <div>
            <label className={labelCls}>जात / प्रवर्ग (Caste)</label>
            <input
              type="text"
              value={data.caste}
              onChange={(e) => onChange({ caste: e.target.value })}
              className={inputCls}
              placeholder="उदा. ST / SC / OBC / Open"
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>भाषा (Languages Known)</label>
            <input
              type="text"
              value={data.languages}
              onChange={(e) => onChange({ languages: e.target.value })}
              className={inputCls}
              placeholder="उदा. Marathi, Hindi & English"
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>पत्ता (Address)</label>
            <input
              type="text"
              value={data.personalAddress}
              onChange={(e) => onChange({ personalAddress: e.target.value })}
              className={inputCls}
              placeholder="At Post _____, Tal. _____, Dist. _____, Pin - ______"
            />
          </div>
        </div>
      </div>

      {/* 9. Declaration, Date, Place & Signature */}
      <div className={cardCls}>
        <h3 className="font-black text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
          <FileSignature className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
          <span>७. प्रतिज्ञापत्र, दिनांक, ठिकाण व स्वाक्षरी</span>
        </h3>
        <div>
          <label className={labelCls}>Declaration मजकूर</label>
          <textarea
            rows={2}
            value={data.declarationText}
            onChange={(e) => onChange({ declarationText: e.target.value })}
            className={inputCls}
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className={labelCls}>दिनांक (Date)</label>
            <input
              type="text"
              value={data.date}
              onChange={(e) => onChange({ date: e.target.value })}
              className={inputCls}
              placeholder="DD/MM/YYYY"
            />
          </div>
          <div>
            <label className={labelCls}>ठिकाण (Place)</label>
            <input
              type="text"
              value={data.place}
              onChange={(e) => onChange({ place: e.target.value })}
              className={inputCls}
              placeholder="गाव / शहर"
            />
          </div>
        </div>
        <div>
          <label className={labelCls}>स्वाक्षरीखालील नाव (रिक्त ठेवल्यास पूर्ण नाव येईल)</label>
          <input
            type="text"
            value={data.signatureName}
            onChange={(e) => onChange({ signatureName: e.target.value })}
            className={inputCls}
            placeholder={data.fullName || 'अर्जदाराचे नाव'}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer">
            <FileSignature className="w-3.5 h-3.5" />
            <span>{data.signatureImageUrl ? 'स्वाक्षरी बदला' : 'स्वाक्षरी फोटो जोडा (ऐच्छिक)'}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                handleFileUpload('signatureImageUrl', e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          {data.signatureImageUrl && (
            <button
              type="button"
              onClick={() => onChange({ signatureImageUrl: '' })}
              className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
            >
              काढा
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
