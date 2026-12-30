import React from 'react';
import {
  ShoksandeshData,
  SHOKSANDESH_FONTS,
  ShoksandeshLayout,
  ShoksandeshBorder,
  ShoksandeshOrientation,
} from '../../types/extraForms';
import { Camera, Type, LayoutGrid, Plus, Trash2, Scissors, Palette, RectangleVertical, RectangleHorizontal } from 'lucide-react';
import { getTodayFormatted } from '../../constants/initialData';

interface ShoksandeshTabProps {
  data: ShoksandeshData;
  onChange: (updates: Partial<ShoksandeshData>) => void;
}

const inputCls =
  'w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-slate-700 focus:ring-1 focus:ring-slate-700';
const labelCls = 'block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1';

export const ShoksandeshTab: React.FC<ShoksandeshTabProps> = ({ data, onChange }) => {
  const handlePhotoUpload = (file?: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({ photoUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const updateMourner = (idx: number, val: string) => {
    const next = [...data.mourners];
    next[idx] = val;
    onChange({ mourners: next });
  };

  const addMourner = () => {
    if (data.mourners.length >= 12) return;
    onChange({ mourners: [...data.mourners, ''] });
  };

  const removeMourner = (idx: number) => {
    if (data.mourners.length <= 1) return;
    onChange({ mourners: data.mourners.filter((_, i) => i !== idx) });
  };

  return (
    <div className="space-y-4 font-devanagari">
      {/* Banner */}
      <div className="p-3.5 rounded-xl bg-gradient-to-r from-slate-800 to-slate-950 text-white shadow-sm">
        <h2 className="font-black text-sm leading-tight">शोकसंदेश पत्रिका मेकर (B&W A4 प्रिंट)</h2>
        <p className="text-[11px] text-slate-300 mt-0.5">
          स्टायलिश मराठी फॉन्ट, फोटो व एका A4 पानावर १ / २ / ४ / ६ पत्रिका कापण्याच्या रेषेसह
        </p>
      </div>

      {/* Layout & Print Controls */}
      <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-3">
        <h3 className="font-black text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
          <LayoutGrid className="w-3.5 h-3.5" />
          <span>पानाची दिशा (Page Mode) आणि पत्रिका संख्या</span>
        </h3>

        {/* Portrait / Landscape Switcher */}
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { id: 'portrait', label: 'उभे पान (Portrait)', sub: '210 × 297 mm', Icon: RectangleVertical },
              { id: 'landscape', label: 'आडवे पान (Landscape)', sub: '297 × 210 mm', Icon: RectangleHorizontal },
            ] as Array<{ id: ShoksandeshOrientation; label: string; sub: string; Icon: React.FC<{ className?: string }> }>
          ).map(({ id, label, sub, Icon }) => {
            const active = (data.orientation || 'portrait') === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange({ orientation: id })}
                className={`flex items-center justify-center gap-2 py-2 px-2 rounded-lg border-2 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-slate-900 dark:border-amber-400 bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <div className="leading-tight">
                  <div className="text-[11px] font-black">{label}</div>
                  <div className={`text-[9px] font-mono ${active ? 'opacity-85' : 'text-slate-500 dark:text-slate-400'}`}>
                    {sub}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-4 gap-2">
          {([1, 2, 4, 6] as ShoksandeshLayout[]).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onChange({ layout: n })}
              className={`py-2 px-1 rounded-lg border-2 text-xs font-black transition-all cursor-pointer ${
                data.layout === n
                  ? 'border-slate-900 dark:border-white bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-400'
              }`}
            >
              {n} पत्रिका
            </button>
          ))}
        </div>
        {(data.orientation || 'portrait') === 'landscape' && (data.layout === 2 || data.layout === 6) && (
          <p className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 rounded-lg px-2.5 py-1.5">
            {data.layout === 2
              ? 'आडव्या पानावर २ पत्रिका बाजू-बाजूला (2 × 1) बसतील.'
              : 'आडव्या पानावर ६ पत्रिका ३ × २ ग्रिडमध्ये छान बसतील.'}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-bold">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={data.showCutLines}
              onChange={(e) => onChange({ showCutLines: e.target.checked })}
              className="accent-slate-900"
            />
            <Scissors className="w-3.5 h-3.5" />
            <span>कापण्याच्या डॉटेड रेषा (Cut Guides)</span>
          </label>
        </div>

        {/* Border style */}
        <div className="space-y-1">
          <label className={labelCls}>
            <span className="inline-flex items-center gap-1">
              <Palette className="w-3 h-3" /> बॉर्डर नमुना
            </span>
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                ['double_ornate', 'दुहेरी पारंपारिक'],
                ['corner_frame', 'नक्षी कोपरा फ्रेम'],
                ['single', 'साधी ठळक रेषा'],
                ['simple', 'किमान चौकट'],
              ] as Array<[ShoksandeshBorder, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => onChange({ borderStyle: id })}
                className={`py-1.5 px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${
                  data.borderStyle === id
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-950'
                    : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stylish Devanagari Fonts */}
      <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5">
        <h3 className="font-black text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
          <Type className="w-3.5 h-3.5" />
          <span>स्टायलिश मराठी फॉन्ट (शीर्षक)</span>
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {SHOKSANDESH_FONTS.map((f) => (
            <button
              key={f.family}
              type="button"
              onClick={() => onChange({ headingFontFamily: f.family })}
              className={`p-2 rounded-lg border-2 text-left transition-all cursor-pointer ${
                data.headingFontFamily === f.family
                  ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800'
                  : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
              }`}
            >
              <div
                className="text-lg font-bold leading-tight text-slate-950 dark:text-white"
                style={{ fontFamily: `"${f.family}", sans-serif` }}
              >
                {f.sample}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5 truncate">{f.label}</div>
            </button>
          ))}
        </div>

        <label className={labelCls}>मजकुराचा फॉन्ट</label>
        <select
          className={inputCls}
          value={data.fontFamily}
          onChange={(e) => onChange({ fontFamily: e.target.value as ShoksandeshData['fontFamily'] })}
        >
          {SHOKSANDESH_FONTS.map((f) => (
            <option key={f.family} value={f.family}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      {/* Photo & B&W Adjustments */}
      <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <Camera className="w-3.5 h-3.5" />
            <span>फोटो (ऐच्छिक)</span>
          </h3>
          {data.photoUrl && (
            <button
              type="button"
              onClick={() => onChange({ photoUrl: '' })}
              className="text-[10px] font-bold text-red-600 underline cursor-pointer"
            >
              फोटो काढा
            </button>
          )}
        </div>
        <label className="block p-3 border-2 border-dashed border-slate-400 rounded-lg text-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
            {data.photoUrl ? 'फोटो बदलण्यासाठी क्लिक करा ✓' : 'कै. व्यक्तीचा फोटो अपलोड करा (ऐच्छिक)'}
          </span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
            फोटो अपलोड न केल्यास पत्रिकेत फोटोची चौकट दिसणार नाही
          </span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
          />
        </label>

        {data.photoUrl && (
          <>
            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={data.photoGrayscale}
                onChange={(e) => onChange({ photoGrayscale: e.target.checked })}
              />
              <span>फोटो Black & White (B&W प्रिंटसाठी स्पष्ट)</span>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[10px] font-bold text-slate-600 dark:text-slate-400">
                  <span>Contrast</span>
                  <span>{data.photoContrast}%</span>
                </div>
                <input
                  type="range"
                  min={70}
                  max={160}
                  value={data.photoContrast}
                  onChange={(e) => onChange({ photoContrast: Number(e.target.value) })}
                  className="w-full"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] font-bold text-slate-600 dark:text-slate-400">
                  <span>Brightness</span>
                  <span>{data.photoBrightness}%</span>
                </div>
                <input
                  type="range"
                  min={70}
                  max={150}
                  value={data.photoBrightness}
                  onChange={(e) => onChange({ photoBrightness: Number(e.target.value) })}
                  className="w-full"
                />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Text Content */}
      <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5">
        <h3 className="font-black text-xs text-slate-800 dark:text-slate-100">पत्रिकेतील मजकूर</h3>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelCls}>वरचे गाव</label>
            <input
              className={inputCls}
              value={data.topVillage}
              onChange={(e) => onChange({ topVillage: e.target.value })}
              placeholder="गावाचे नाव"
            />
          </div>
          <div className="col-span-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <label className="flex items-center gap-2 text-[11px] font-black text-slate-800 dark:text-slate-100 cursor-pointer">
              <input
                type="checkbox"
                checked={data.isAutoDateEnabled !== false}
                onChange={(e) => onChange({ isAutoDateEnabled: e.target.checked })}
                className="accent-slate-900"
              />
              <span>प्रिंट / डाउनलोड दिवसाची दिनांक आपोआप घ्या (दि. {getTodayFormatted()})</span>
            </label>
            {data.isAutoDateEnabled === false && (
              <div>
                <label className={labelCls}>इतर वरची दिनांक</label>
                <input
                  className={inputCls}
                  value={data.topDate}
                  onChange={(e) => onChange({ topDate: e.target.value })}
                  placeholder="दि. __/__/२०२६"
                />
              </div>
            )}
          </div>
        </div>

        <div>
          <label className={labelCls}>कै. यांचे पूर्ण नाव</label>
          <input
            className={inputCls}
            value={data.deceasedName}
            onChange={(e) => onChange({ deceasedName: e.target.value })}
            placeholder="उदा. कै. श्री. / सौ. ..."
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className={labelCls}>वार व दिनांक</label>
            <input
              className={inputCls}
              value={data.deathDayDate}
              onChange={(e) => onChange({ deathDayDate: e.target.value })}
              placeholder="सोमवार दि. ..."
            />
          </div>
          <div>
            <label className={labelCls}>वेळ</label>
            <input
              className={inputCls}
              value={data.deathTime}
              onChange={(e) => onChange({ deathTime: e.target.value })}
              placeholder="सकाळी / रात्री"
            />
          </div>
          <div>
            <label className={labelCls}>वय</label>
            <input
              className={inputCls}
              value={data.age}
              onChange={(e) => onChange({ age: e.target.value })}
              placeholder="वर्षे"
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>प्रार्थना ओळ</label>
          <textarea
            rows={2}
            className={inputCls}
            value={data.prayerLine}
            onChange={(e) => onChange({ prayerLine: e.target.value })}
          />
        </div>

        <div className="pt-1 border-t border-slate-200 dark:border-slate-700 space-y-2">
          <div>
            <label className={labelCls}>विधी शीर्षक (उदा. यांचा दशक्रिया विधी / उत्तरकार्य)</label>
            <input
              className={inputCls}
              value={data.ritualTitle}
              onChange={(e) => onChange({ ritualTitle: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>विधी वार व दिनांक</label>
              <input
                className={inputCls}
                value={data.ritualDayDate}
                onChange={(e) => onChange({ ritualDayDate: e.target.value })}
                placeholder="बुधवार दि. ..."
              />
            </div>
            <div>
              <label className={labelCls}>विधी वेळ</label>
              <input
                className={inputCls}
                value={data.ritualTime}
                onChange={(e) => onChange({ ritualTime: e.target.value })}
                placeholder="सकाळी ९:०० वाजता"
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>विधी ठिकाण</label>
            <input
              className={inputCls}
              value={data.ritualPlace}
              onChange={(e) => onChange({ ritualPlace: e.target.value })}
              placeholder="नदीकाठ / राहत्या घरी / गाव"
            />
          </div>
        </div>

        <div className="pt-1 border-t border-slate-200 dark:border-slate-700 space-y-2">
          <div className="flex items-center justify-between">
            <label className={labelCls}>आपले शोकाकुल (नावे यादी)</label>
            <button
              type="button"
              onClick={addMourner}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 text-white text-[10px] font-bold cursor-pointer"
            >
              <Plus className="w-3 h-3" /> जोडा
            </button>
          </div>
          <div className="space-y-1.5">
            {data.mourners.map((m, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <input
                  className={inputCls}
                  value={m}
                  onChange={(e) => updateMourner(i, e.target.value)}
                  placeholder={`नातेवाईक नाव ${i + 1}`}
                />
                {data.mourners.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeMourner(i)}
                    className="text-red-600 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div>
            <label className={labelCls}>समस्त परिवार ओळ</label>
            <input
              className={inputCls}
              value={data.familyGroupLine}
              onChange={(e) => onChange({ familyGroupLine: e.target.value })}
              placeholder="समस्त ____ परिवार"
            />
          </div>

          <div>
            <label className={labelCls}>अतिरिक्त सूचना ओळ (उदा. सर्व कार्य / भजन — ऐच्छिक)</label>
            <input
              className={inputCls}
              value={data.extraEventLine}
              onChange={(e) => onChange({ extraEventLine: e.target.value })}
              placeholder="ऐच्छिक"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className={labelCls}>तळ गाव</label>
              <input
                className={inputCls}
                value={data.footerVillage}
                onChange={(e) => onChange({ footerVillage: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>तालुका</label>
              <input
                className={inputCls}
                value={data.footerTaluka}
                onChange={(e) => onChange({ footerTaluka: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>जिल्हा</label>
              <input
                className={inputCls}
                value={data.footerDistrict}
                onChange={(e) => onChange({ footerDistrict: e.target.value })}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
