import React, { useMemo, useRef, useState } from 'react';
import { STFormData, SelfDeclarationType } from '../../types/form';
import { SignaturesPhotoTab } from './SignaturesPhotoTab';
import { ImageCropModal } from '../ImageCropModal';
import {
  FileCheck,
  Search,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Users,
  MapPin,
  Info,
  X,
  Upload,
  Crop,
  Trash2,
  PenTool,
  Camera
} from 'lucide-react';

interface SelfDeclarationsTabProps {
  data: STFormData;
  onChange: (updates: Partial<STFormData>) => void;
}

export const SELF_DECLARATION_TYPES: SelfDeclarationType[] = [
  'रहिवास प्रमाणपत्र',
  'विधवा असल्याचा दाखला',
  'परितक्त्या असल्याचा दाखला',
  'विभक्त कुटुंबाचा दाखला',
  'नोकरी व्यवसायासाठी ना-हरकत प्रमाणपत्र',
  'बेरोजगार प्रमाणपत्र',
  'हयातीचा दाखला',
  'शौचालय दाखला',
  'नळ जोडणीसाठी अनुमती प्रमाणपत्र',
  'चारित्र्याचा दाखला',
  'विजेच्या जोडणीसाठी ना-हरकत प्रमाणपत्र',
  'जिल्हा परिषद फंडातून कृषी साहित्य खरेदी',
  'राष्ट्रीय बायोगॅस व खत व्यवस्थापन कार्यक्रम',
  'बचत गटांना खेळते भाग भांडवल बँक मार्फत कर्ज पुरवठा',
  'कोणत्याही योजनेचा लाभ न घेतल्याचे प्रमाणपत्र',
  'निराधार योजनेसाठी वयाचा दाखला',
  'कोणत्याही योजनेचा लाभ न घेतल्याचे स्वयंघोषणापत्र (आरटीएस-२०१९)',
  'स्वयं-साक्षांकनासाठी स्वयंघोषणापत्र (प्रपत्र-ब)'
];

const CERT_META: Record<
  SelfDeclarationType,
  { subtitle: string; note: string; suggestedRelation?: 'पुरुष' | 'स्त्री' | 'पत्नी' }
> = {
  'रहिवास प्रमाणपत्र': {
    subtitle: 'कायमस्वरूपी रहिवाशाचा दाखला',
    note: 'अर्जदाराचे पूर्ण नाव, वडील/पतीचे नाव, अचूक गाव/तालुका/जिल्हा व आधार क्रमांक तपासून भरा.'
  },
  'विधवा असल्याचा दाखला': {
    subtitle: 'संजय गांधी / इतर शासकीय योजनेसाठी',
    note: 'टीप: येथे नातेसंबंध "पत्नी" निवडा आणि वर पतीचे पूर्ण नाव भरा.',
    suggestedRelation: 'पत्नी'
  },
  'परितक्त्या असल्याचा दाखला': {
    subtitle: 'महिला आर्थिक सहाय्य / योजनेसाठी',
    note: 'टीप: नातेसंबंध "पत्नी" किंवा "मुलगी" अचूक निवडून संबंधित नाव व पत्ता भरा.',
    suggestedRelation: 'पत्नी'
  },
  'विभक्त कुटुंबाचा दाखला': {
    subtitle: 'वेगळे रेशनकार्ड / घरकुल योजनेसाठी',
    note: 'अर्जदाराचे व कुटुंबप्रमुखाचे नाव, वय व संपूर्ण पत्ता स्पष्टपणे लिहा.'
  },
  'नोकरी व्यवसायासाठी ना-हरकत प्रमाणपत्र': {
    subtitle: 'NOC / परवाना व रोजगारासाठी',
    note: 'व्यवसाय रकान्यात अर्जदाराचा सध्याचा व्यवसाय किंवा नोकरी नमूद करा.'
  },
  'बेरोजगार प्रमाणपत्र': {
    subtitle: 'रोजगार / शासकीय योजनेसाठी',
    note: 'व्यवसाय रकान्यात "बेरोजगार" किंवा "शिक्षण" अचूक नमूद करा.'
  },
  'हयातीचा दाखला': {
    subtitle: 'पेन्शन व वार्षिक पडताळणीसाठी',
    note: 'अर्जदाराचे आधार कार्ड व वय अचूक तपासून आजचा दिनांक सेट करा.'
  },
  'शौचालय दाखला': {
    subtitle: 'ग्रामपंचायत / स्वच्छ भारत योजनेसाठी',
    note: 'अर्जदाराचा गाव/मु.पो. व आधार क्रमांक अचूक असल्याची खात्री करा.'
  },
  'नळ जोडणीसाठी अनुमती प्रमाणपत्र': {
    subtitle: 'ग्रामपंचायत पाणी पुरवठा जोडणी',
    note: 'ज्या घरासाठी नळ जोडणी हवी आहे त्या अर्जदाराचा पत्ता स्पष्टपणे भरा.'
  },
  'चारित्र्याचा दाखला': {
    subtitle: 'नोकरी, भरती किंवा शासकीय कामासाठी',
    note: 'अर्जदाराचे पूर्ण नाव व रहिवास पत्ता आधार कार्डनुसारच भरा.'
  },
  'विजेच्या जोडणीसाठी ना-हरकत प्रमाणपत्र': {
    subtitle: 'महावितरण (MSEB) मीटर जोडणी NOC',
    note: 'नवीन वीज जोडणीसाठी अर्जदाराचा गाव, तालुका व जिल्हा अचूक नोंदवा.'
  },
  'जिल्हा परिषद फंडातून कृषी साहित्य खरेदी': {
    subtitle: 'शेती औजारे / कृषी अनुदान योजना',
    note: 'व्यवसाय रकान्यात "शेती" लिहून अर्जदाराचा संपूर्ण पत्ता भरा.'
  },
  'राष्ट्रीय बायोगॅस व खत व्यवस्थापन कार्यक्रम': {
    subtitle: 'बायोगॅस संयंत्र अनुदानासाठी',
    note: 'व्यवसाय रकान्यात "शेती" व पत्ता अचूक लिहून पुढे स्वाक्षरी जोडा.'
  },
  'बचत गटांना खेळते भाग भांडवल बँक मार्फत कर्ज पुरवठा': {
    subtitle: 'महिला बचत गट बँक कर्ज प्रक्रिया',
    note: 'बचत गटातील संबंधित अर्जदार/पदाधिकारी यांचे नाव व आधार क्रमांक भरा.'
  },
  'कोणत्याही योजनेचा लाभ न घेतल्याचे प्रमाणपत्र': {
    subtitle: 'लाभ न घेतल्याचे हमीपत्र',
    note: 'यापूर्वी कोणत्याही शासकीय योजनेचा लाभ घेतला नसल्याची खात्री करून माहिती भरा.'
  },
  'निराधार योजनेसाठी वयाचा दाखला': {
    subtitle: 'श्रावणबाळ / वृद्धापकाळ पेन्शन योजना',
    note: 'लाभार्थ्याचे अचूक वय व आधार क्रमांक भरणे अत्यंत आवश्यक आहे.'
  },
  'कोणत्याही योजनेचा लाभ न घेतल्याचे स्वयंघोषणापत्र (आरटीएस-२०१९)': {
    subtitle: 'शासन निर्णय आरटीएस-२०१८/प्र.क्र.१७४/आस्था.५, दि. १३ फेब्रु २०१९',
    note: 'गाव, तालुका, जिल्हा व आधार क्रमांक अचूक भरून फोटो/स्वाक्षरी जोडा.'
  },
  'स्वयं-साक्षांकनासाठी स्वयंघोषणापत्र (प्रपत्र-ब)': {
    subtitle: 'शासन निर्णय प्रसुधा १६१४/३४५/प्र.क्र.७१/१८-अ (Self-Attestation)',
    note: 'दस्तऐवजांच्या सत्यप्रती स्वयं-साक्षांकित करण्यासाठी अधिकृत प्रपत्र-ब.'
  }
};

export const SelfDeclarationsTab: React.FC<SelfDeclarationsTabProps> = ({ data, onChange }) => {
  const [sectionMode, setSectionMode] = useState<'select' | 'details'>('select');
  const [searchQuery, setSearchQuery] = useState('');
  const [photoCropSrc, setPhotoCropSrc] = useState<string | null>(null);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const selectedCert: SelfDeclarationType =
    data.activeSelfDeclarationType || 'रहिवास प्रमाणपत्र';

  const handlePhotoFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoCropSrc(reader.result as string);
    reader.readAsDataURL(file);
  };
  const selectedIndex = Math.max(0, SELF_DECLARATION_TYPES.indexOf(selectedCert));
  const selectedMeta = CERT_META[selectedCert] || {
    subtitle: 'महाराष्ट्र शासन आरटीएस-२०१८',
    note: 'सर्व माहिती अचूक तपासून भरा.'
  };

  const filteredCerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SELF_DECLARATION_TYPES.map((name, idx) => ({ name, idx }));
    return SELF_DECLARATION_TYPES.map((name, idx) => ({ name, idx })).filter(
      ({ name }) =>
        name.toLowerCase().includes(q) ||
        (CERT_META[name]?.subtitle || '').toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const handleSelectCertificate = (certName: SelfDeclarationType) => {
    const meta = CERT_META[certName];
    const updates: Partial<STFormData> = { activeSelfDeclarationType: certName };
    if (meta?.suggestedRelation) {
      updates.gender = meta.suggestedRelation as any;
    }
    onChange(updates);
  };

  const isDetailsComplete = Boolean(
    (data.applicantName || '').trim() && (data.fatherName || '').trim()
  );

  return (
    <div className="space-y-4 text-xs">
      {/* Intro Banner */}
      <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl text-emerald-950 leading-relaxed shadow-2xs">
        <span className="font-black">महाराष्ट्र शासन (आरटीएस-२०१८) स्वयं घोषणापत्र:</span>{' '}
        खालील २ स्वतंत्र पर्यायांचा वापर करून आधी दाखला निवडा आणि त्यानंतर माहिती भरा.
      </div>

      {/* TWO DEDICATED SPECIAL OPTIONS: Select Certificate vs Fill Info */}
      <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100 rounded-xl border border-slate-200">
        <button
          type="button"
          onClick={() => setSectionMode('select')}
          className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg font-black text-xs transition-all cursor-pointer ${
            sectionMode === 'select'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-indigo-50 border border-slate-200'
          }`}
        >
          <FileCheck className="w-4 h-4 shrink-0" />
          <span>१. दाखला निवडा</span>
        </button>

        <button
          type="button"
          onClick={() => setSectionMode('details')}
          className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg font-black text-xs transition-all cursor-pointer ${
            sectionMode === 'details'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-indigo-50 border border-slate-200'
          }`}
        >
          <Users className="w-4 h-4 shrink-0" />
          <span>२. माहिती भरा</span>
          {isDetailsComplete && (
            <CheckCircle2
              className={`w-3.5 h-3.5 shrink-0 ${
                sectionMode === 'details' ? 'text-emerald-300' : 'text-emerald-600'
              }`}
            />
          )}
        </button>
      </div>

      {/* OPTION 1: SPECIAL CERTIFICATE SELECTOR */}
      {sectionMode === 'select' ? (
        <div className="space-y-3">
          {/* Active selection summary */}
          <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-bold text-indigo-700 uppercase">सध्या निवडलेला दाखला</div>
              <div className="text-xs font-black text-indigo-950 truncate">
                {selectedIndex + 1}. {selectedCert}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSectionMode('details')}
              className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[11px] cursor-pointer shadow-2xs"
            >
              <span>माहिती भरा</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Search box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="दाखला शोधा... (उदा. रहिवास, विधवा, शौचालय, नळ, वीज)"
              className="w-full pl-9 pr-8 py-2.5 border border-slate-300 rounded-xl bg-white text-slate-900 font-semibold text-xs focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="शोध साफ करा"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Count header */}
          <div className="flex items-center justify-between px-1 text-[11px] font-bold text-slate-600">
            <span>एकूण उपलब्ध दाखले ({filteredCerts.length} / {SELF_DECLARATION_TYPES.length})</span>
            <span className="text-indigo-600">निवडण्यासाठी क्लिक करा</span>
          </div>

          {/* Full Dedicated Certificate List */}
          <div className="grid grid-cols-1 gap-2 max-h-[420px] overflow-y-auto pr-1">
            {filteredCerts.map(({ name, idx }) => {
              const isSelected = selectedCert === name;
              const meta = CERT_META[name];
              return (
                <button
                  type="button"
                  key={name}
                  onClick={() => handleSelectCertificate(name)}
                  className={`text-left p-3 rounded-xl border-2 transition-all flex items-start justify-between gap-2.5 cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-white text-slate-900 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-md text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5 ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-black text-xs leading-snug">{name}</div>
                      {meta?.subtitle && (
                        <div
                          className={`text-[10px] mt-0.5 font-medium ${
                            isSelected ? 'text-indigo-100' : 'text-slate-500'
                          }`}
                        >
                          {meta.subtitle}
                        </div>
                      )}
                    </div>
                  </div>
                  {isSelected && (
                    <CheckCircle2 className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                  )}
                </button>
              );
            })}

            {filteredCerts.length === 0 && (
              <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-xl border border-slate-200 font-bold">
                "{searchQuery}" साठी कोणताही दाखला सापडला नाही.
              </div>
            )}
          </div>

          {/* Primary Next Step CTA */}
          <button
            type="button"
            onClick={() => setSectionMode('details')}
            className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>पुढे या दाखल्याची माहिती भरा</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        /* OPTION 2: SPECIAL INFORMATION ENTRY FORM */
        <div className="space-y-4">
          {/* Selected Certificate Banner + Switch Button */}
          <div className="p-3 rounded-xl bg-indigo-900 text-white flex items-center justify-between gap-2 shadow-xs">
            <div className="min-w-0">
              <div className="text-[10px] font-bold text-amber-300">
                निवडलेला दाखला ({selectedIndex + 1} / {SELF_DECLARATION_TYPES.length})
              </div>
              <div className="font-black text-xs sm:text-sm truncate">{selectedCert}</div>
            </div>
            <button
              type="button"
              onClick={() => setSectionMode('select')}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-bold text-[11px] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>दाखला बदला</span>
            </button>
          </div>

          {/* Certificate-Specific Guidance */}
          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-2">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span className="text-[11px] font-semibold leading-relaxed">{selectedMeta.note}</span>
          </div>

          {/* Applicant & Father's / Husband's Name Input */}
          <div className="border-2 border-indigo-200 rounded-xl p-3.5 bg-indigo-50/35 space-y-3 shadow-xs">
            <div className="flex items-center gap-2 border-b border-indigo-200 pb-2">
              <Users className="w-4 h-4 text-indigo-700" />
              <span className="font-black text-indigo-950 text-xs">
                अर्जदार व वडिलांचे / पतीचे तपशील
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-800 mb-1">
                अर्जदाराचे संपूर्ण नाव (Applicant Full Name) *
              </label>
              <input
                type="text"
                value={data.applicantName || ''}
                onChange={(e) => onChange({ applicantName: e.target.value })}
                placeholder="उदा. अर्जदाराचे पूर्ण नाव"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold text-slate-900"
              />
            </div>

            <div className="bg-amber-50 p-2.5 rounded-lg border border-amber-300">
              <label className="block text-[11px] font-black text-amber-950 mb-1 flex items-center gap-1">
                <span className="text-red-600 font-bold">*</span>
                <span>
                  {(data.gender as string) === 'पत्नी'
                    ? 'पतीचे संपूर्ण नाव (Husband Name):'
                    : 'वडिलांचे / पतीचे नाव (Father / Husband Name):'}
                </span>
              </label>
              <input
                type="text"
                value={data.fatherName || ''}
                onChange={(e) => onChange({ fatherName: e.target.value })}
                placeholder={
                  (data.gender as string) === 'पत्नी' ? 'उदा. पतीचे पूर्ण नाव' : 'उदा. वडिलांचे / पतीचे पूर्ण नाव'
                }
                className="w-full px-3 py-2 border border-amber-400 rounded-lg bg-white font-bold text-slate-900 shadow-2xs focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-800 mb-1">
                  नाते संबंध (Relation)
                </label>
                <select
                  value={data.gender || 'पुरुष'}
                  onChange={(e) => onChange({ gender: e.target.value as any })}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white font-bold text-slate-800"
                >
                  <option value="पुरुष">मुलगा (Son)</option>
                  <option value="स्त्री">मुलगी (Daughter)</option>
                  <option value="पत्नी">पत्नी (Wife)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-800 mb-1">
                  वय (Age)
                </label>
                <input
                  type="number"
                  value={data.age || ''}
                  onChange={(e) => onChange({ age: Number(e.target.value) })}
                  placeholder="उदा. २५"
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white font-bold text-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-800 mb-1">
                व्यवसाय (Occupation)
              </label>
              <input
                type="text"
                value={data.applicantCurrentOccupation || ''}
                onChange={(e) => onChange({ applicantCurrentOccupation: e.target.value })}
                placeholder="उदा. शेती / शिक्षण / नोकरी / बेरोजगार"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-900"
              />
            </div>
          </div>

          {/* Address & Aadhaar */}
          <div className="border border-slate-200 rounded-xl p-3 bg-slate-50 space-y-2.5">
            <label className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-600" />
              <span>पत्ता व आधार क्रमांक</span>
            </label>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-700 mb-0.5">गाव / मु. पो.</label>
                <input
                  type="text"
                  value={data.village || ''}
                  onChange={(e) => onChange({ village: e.target.value })}
                  placeholder="गाव"
                  className="w-full px-2 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-700 mb-0.5">तालुका</label>
                <input
                  type="text"
                  value={data.taluka || ''}
                  onChange={(e) => onChange({ taluka: e.target.value })}
                  placeholder="तालुका"
                  className="w-full px-2 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-700 mb-0.5">जिल्हा</label>
                <input
                  type="text"
                  value={data.district || ''}
                  onChange={(e) => onChange({ district: e.target.value })}
                  placeholder="जिल्हा"
                  className="w-full px-2 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-800 mb-1">
                आधार कार्ड क्रमांक (Aadhaar No. - असल्यास)
              </label>
              <input
                type="text"
                value={data.aadhaarNumber || ''}
                onChange={(e) => onChange({ aadhaarNumber: e.target.value })}
                placeholder="उदा. ४५८७ ९६३२ १५४१"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono text-xs tracking-wider"
              />
            </div>
          </div>

          {/* Place & Date */}
          <div className="border border-slate-200 rounded-xl p-3 bg-slate-50 grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-800 mb-1">ठिकाण</label>
              <input
                type="text"
                value={data.declarationPlace || ''}
                onChange={(e) => onChange({ declarationPlace: e.target.value })}
                placeholder="उदा. बागलाण"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-800 mb-1">दिनांक</label>
              <input
                type="text"
                value={data.customDate || ''}
                onChange={(e) => onChange({ customDate: e.target.value })}
                placeholder="उदा. ०३/११/२०२६"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white font-mono text-xs"
              />
            </div>
          </div>

          {/* Photo & Signatures integrated directly inside Fill Info */}
          <div className="border border-indigo-200 rounded-xl p-3 bg-indigo-50/40 space-y-3">
            <div className="flex items-center gap-1.5 font-black text-indigo-950 text-xs">
              <PenTool className="w-4 h-4 text-indigo-600" />
              <span>स्वाक्षरी व फोटो (अर्जदार फोटो व सही)</span>
            </div>

            {/* Applicant Photo Upload with Auto-Crop & Drag-Drop */}
            <div className="border border-slate-200 rounded-lg p-3 bg-white space-y-2">
              <div className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-amber-600" />
                <span>अर्जदाराचा पासपोर्ट फोटो (ऐच्छिक)</span>
              </div>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingPhoto(true);
                }}
                onDragLeave={() => setIsDraggingPhoto(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingPhoto(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) handlePhotoFile(f);
                }}
                className={`flex items-center gap-3 p-2 rounded-lg border-2 border-dashed transition-colors ${
                  isDraggingPhoto
                    ? 'border-amber-500 bg-amber-50'
                    : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                {data.applicantPhotoUrl ? (
                  <div className="relative w-16 h-20 rounded border border-slate-300 bg-white overflow-hidden shrink-0">
                    <img
                      src={data.applicantPhotoUrl}
                      alt="Applicant Photo"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => onChange({ applicantPhotoUrl: '' })}
                      className="absolute top-0.5 right-0.5 bg-red-600 text-white rounded-full p-0.5 shadow-sm hover:bg-red-700"
                      title="काढा"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <div className="w-16 h-20 rounded border border-dashed border-slate-300 bg-white flex items-center justify-center text-[10px] text-slate-400 text-center shrink-0 px-1">
                    फोटो नाही
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) handlePhotoFile(f);
                    }}
                  />
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold rounded-md cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      फोटो अपलोड
                    </button>
                    {data.applicantPhotoUrl && (
                      <button
                        type="button"
                        onClick={() => setPhotoCropSrc(data.applicantPhotoUrl)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-100 border border-amber-300 hover:bg-amber-200 text-amber-950 font-bold rounded-md cursor-pointer"
                      >
                        <Crop className="w-3.5 h-3.5" />
                        क्रॉप
                      </button>
                    )}
                  </div>
                  <span className="text-[9.5px] text-slate-500">
                    अपलोड करताच क्रॉप टूल उघडेल • ड्रॅग-अँड-ड्रॉप सपोर्ट
                  </span>
                </div>
              </div>
            </div>

            {/* Embedded Signatures Section (Applicant, Father/Guardian, Witness) */}
            <SignaturesPhotoTab data={data} onChange={onChange} />
          </div>

          <button
            type="button"
            onClick={() => setSectionMode('select')}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>दुसरा दाखला निवडा</span>
          </button>
        </div>
      )}

      {/* Photo Crop Modal */}
      <ImageCropModal
        isOpen={photoCropSrc !== null}
        imageSrc={photoCropSrc || ''}
        mode="photo"
        title="अर्जदाराचा फोटो क्रॉप करा"
        onConfirm={(croppedUrl) => onChange({ applicantPhotoUrl: croppedUrl })}
        onSkip={(originalUrl) => onChange({ applicantPhotoUrl: originalUrl })}
        onClose={() => setPhotoCropSrc(null)}
      />
    </div>
  );
};
