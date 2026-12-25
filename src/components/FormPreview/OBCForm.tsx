import React from 'react';
import { STFormData } from '../../types/form';
import { getTodayFormatted } from '../../constants/initialData';
import { VanshavalTreeDiagram } from './VanshavalTreeDiagram';
import { NameDiscrepancyClause } from './NameDiscrepancyClause';
import { AapleSarkarLogo } from './AapleSarkarLogo';
import { WatermarkOverlay } from '../WatermarkOverlay';

interface OBCFormProps {
  data: STFormData;
  pageNumber: number; // 1 to 7
  onUpdate?: (updates: Partial<STFormData>) => void;
}

type OBCCategoryKey =
  | 'अनुसूचित जाती (SC)'
  | 'बौद्ध धर्मांतरीत अनुसूचित जाती'
  | 'विमुक्त जाती (VJ)'
  | 'भटक्या जमाती (NT)'
  | 'इतर मागासवर्ग (OBC)'
  | 'विशेष मागासप्रवर्ग (SBC)';

const OFFICIAL_CATEGORIES: { key: OBCCategoryKey; label: string; short: string }[] = [
  { key: 'अनुसूचित जाती (SC)', label: 'अनुसूचित जाती', short: 'SC' },
  { key: 'बौद्ध धर्मांतरीत अनुसूचित जाती', label: 'बौद्ध धर्मांतरीत अनुसूचित जाती', short: 'बौद्ध SC' },
  { key: 'विमुक्त जाती (VJ)', label: 'विमुक्त जाती', short: 'VJ' },
  { key: 'भटक्या जमाती (NT)', label: 'भटक्या जमाती', short: 'NT' },
  { key: 'इतर मागासवर्ग (OBC)', label: 'इतर मागासवर्ग', short: 'OBC' },
  { key: 'विशेष मागासप्रवर्ग (SBC)', label: 'विशेष मागासप्रवर्ग', short: 'SBC' },
];

const isValidObcCategory = (cat: string): cat is OBCCategoryKey =>
  OFFICIAL_CATEGORIES.some((c) => c.key === cat);

const resolveOther = (primary?: string, other?: string, fallback = '—') => {
  if (!primary) return fallback;
  if (primary === 'इतर' && other?.trim()) return other.trim();
  return primary;
};

interface CategoryListProps {
  selected: string;
  strikeUnused?: boolean;
  includeBuddhist?: boolean;
  separator?: 'slash' | 'comma';
  lastConnector?: 'किंवा' | '/';
}

const CategoryList: React.FC<CategoryListProps> = ({
  selected,
  strikeUnused = false,
  includeBuddhist = true,
  separator = 'slash',
  lastConnector = '/',
}) => {
  const items = includeBuddhist
    ? OFFICIAL_CATEGORIES
    : OFFICIAL_CATEGORIES.filter((c) => c.key !== 'बौद्ध धर्मांतरीत अनुसूचित जाती');

  const hasValidSelection = isValidObcCategory(selected);
  const shouldStrike = Boolean(strikeUnused && hasValidSelection);

  return (
    <>
      {items.map((item, idx) => {
        const isSelected = hasValidSelection && selected === item.key;
        const isLast = idx === items.length - 1;
        const isBeforeLast = idx === items.length - 2;

        let sep = '';
        if (!isLast) {
          if (isBeforeLast && lastConnector === 'किंवा') {
            sep = ' किंवा ';
          } else {
            sep = separator === 'comma' ? ', ' : '/';
          }
        }

        return (
          <React.Fragment key={item.key}>
            <span
              className={
                isSelected
                  ? 'font-bold text-black'
                  : shouldStrike
                  ? 'line-through decoration-slate-700 decoration-1 text-slate-600'
                  : ''
              }
            >
              {item.label}
            </span>
            {sep}
          </React.Fragment>
        );
      })}
    </>
  );
};

interface BeneficiaryForProps {
  value?: STFormData['beneficiaryFor'];
  strikeUnused?: boolean;
}

const BeneficiaryForText: React.FC<BeneficiaryForProps> = ({ value, strikeUnused }) => {
  const opts: { key: NonNullable<STFormData['beneficiaryFor']>; label: string }[] = [
    { key: 'स्वतःसाठी', label: 'माझ्यासाठी' },
    { key: 'मुलासाठी', label: 'माझा मुलगा' },
    { key: 'मुलीसाठी', label: 'माझी मुलगी' },
  ];
  const hasSelection = Boolean(value);
  const shouldStrike = Boolean(strikeUnused && hasSelection);

  return (
    <>
      {opts.map((opt, idx) => {
        const isSelected = value === opt.key;
        return (
          <React.Fragment key={opt.key}>
            <span
              className={
                isSelected
                  ? 'font-bold text-black'
                  : shouldStrike
                  ? 'line-through decoration-slate-700 decoration-1 text-slate-600'
                  : ''
              }
            >
              {opt.label}
            </span>
            {idx < opts.length - 1 ? '/ ' : ''}
          </React.Fragment>
        );
      })}
    </>
  );
};

const PageBoxNumber: React.FC<{ num: number }> = ({ num }) => (
  <div className="flex justify-end mb-2">
    <span className="inline-flex items-center justify-center w-6 h-6 border border-slate-900 text-xs font-bold text-black leading-none">
      {num}
    </span>
  </div>
);

const DottedLineValue: React.FC<{ value?: string; minHeightClass?: string; bold?: boolean }> = ({
  value,
  minHeightClass = 'min-h-[20px]',
  bold = false,
}) => (
  <div
    className={`border-b border-dotted border-slate-900 pb-0.5 leading-snug text-black break-words ${minHeightClass} ${
      bold ? 'font-bold' : 'font-medium'
    }`}
  >
    {value?.trim() || '\u00A0'}
  </div>
);

export const OBCForm: React.FC<OBCFormProps> = ({ data, pageNumber }) => {
  const displayDate = data.isAutoDateEnabled
    ? getTodayFormatted()
    : data.customDate || getTodayFormatted();

  const isMinor = Number(data.age) > 0 && Number(data.age) < 18;
  const applicantSig = isMinor ? data.fatherSignatureUrl : data.applicantSignatureUrl;
  const signatoryName = isMinor
    ? `${data.fatherNameAsGuardian || data.fatherName || 'पालक'} (अज्ञान अर्जदाराचे पालक)`
    : data.applicantName || '';

  const relationWord = data.gender === 'स्त्री' ? 'यांची मुलगी' : 'यांचा मुलगा';
  const stateDisplay = data.stateName?.trim() || 'महाराष्ट्र';
  const strikeUnused = Boolean(data.strikeUnusedCategories);

  const applicantCurrOcc = resolveOther(
    data.applicantCurrentOccupation,
    data.applicantCurrentOccupationOther,
    ''
  );
  const applicantTradOcc = resolveOther(
    data.applicantTraditionalOccupation,
    data.applicantTraditionalOccupationOther,
    ''
  );
  const fatherCurrOcc = resolveOther(
    data.fatherCurrentOccupation,
    data.fatherCurrentOccupationOther,
    ''
  );
  const fatherTradOcc = resolveOther(
    data.fatherTraditionalOccupation,
    data.fatherTraditionalOccupationOther,
    ''
  );
  const motherTongueDisplay = resolveOther(data.motherTongue, data.motherTongueOther, '');
  const spokenDialectDisplay = resolveOther(data.spokenDialect, data.spokenDialectOther, '');

  const selectedCatObj = OFFICIAL_CATEGORIES.find((c) => c.key === data.casteCategory);
  const stDefaultTribes = ['कोकणा', 'कोकणी', 'भिल्ल', 'महादेव कोळी', 'वारली', 'कातकरी'];
  const sanitizedCaste = (() => {
    const raw = data.tribeName?.trim() || '';
    if (!selectedCatObj && stDefaultTribes.includes(raw)) return '';
    return raw;
  })();
  const categoryDisplayForItem3 = (() => {
    const caste = sanitizedCaste;
    if (caste && selectedCatObj && !caste.includes(selectedCatObj.label) && !caste.includes(selectedCatObj.short)) {
      return `${caste} (${selectedCatObj.label})`;
    }
    if (caste) return caste;
    if (selectedCatObj) return selectedCatObj.label;
    return '';
  })();

  const beneficiaryFullName =
    data.beneficiaryFor === 'मुलासाठी' || data.beneficiaryFor === 'मुलीसाठी'
      ? data.beneficiaryName?.trim() || data.applicantName?.trim() || ''
      : data.applicantName?.trim() || '';

  const watermarkElement = (
    <WatermarkOverlay
      text={data.watermarkText}
      subText={data.watermarkSubText}
      color={data.watermarkColor}
      opacity={data.watermarkOpacity}
      fontSize={data.watermarkFontSize}
      rotation={data.watermarkRotation}
      enabled={data.watermarkEnabled}
      isRemoved={data.isWatermarkRemoved}
    />
  );

  // ==================== PAGE 1: नमुना १ (पृष्ठ 1) ====================
  if (pageNumber === 1) {
    return (
      <div className="a4-page p-8 sm:p-10 text-[12.5px] leading-relaxed relative flex flex-col justify-between border border-slate-300 print:border-none print:shadow-none print:p-0 print:m-0 bg-white overflow-hidden print:overflow-visible">
        {watermarkElement}
        <div className="relative z-10">
          {/* Top bar: Center Logo (left) & Boxed Page 1 (right) */}
          <div className="flex justify-between items-start mb-1">
            <div className="flex items-center gap-2 max-w-[65%]">
              {data.centerLogoUrl ? (
                <img
                  src={data.centerLogoUrl}
                  alt="Logo"
                  className="w-12 h-12 object-contain shrink-0"
                />
              ) : data.asskLogoOption === 'official_assk' ? (
                <AapleSarkarLogo className="h-12" showSubtitle={false} />
              ) : data.asskLogoOption === 'custom_uploaded' && data.customAsskLogoUrl ? (
                <img
                  src={data.customAsskLogoUrl}
                  alt="Custom Logo"
                  className="h-12 object-contain shrink-0"
                />
              ) : null}
              {(data.centerName || data.centerAddress) && (
                <div className="leading-tight">
                  {data.centerName && (
                    <div className="font-bold text-slate-900 text-[12px]">{data.centerName}</div>
                  )}
                  {data.centerAddress && (
                    <div className="text-[10.5px] text-slate-700">{data.centerAddress}</div>
                  )}
                </div>
              )}
            </div>

            <span className="inline-flex items-center justify-center w-6 h-6 border border-slate-900 text-xs font-bold text-black leading-none shrink-0">
              1
            </span>
          </div>

          {/* Official Form Title */}
          <div className="text-center text-black mb-4 mt-1">
            <div className="text-[16px] font-bold leading-snug">नमुना १</div>
            <div className="text-[13px] font-bold leading-snug">[ नियम ४ (१)]</div>
            <div className="text-[13.5px] font-bold leading-snug mt-2 px-2">
              अनुसूचित जाती/बौद्ध धर्मांतरीत अनुसूचित जाती/विमुक्त जाती/भटक्या जमाती/
              <br />
              इतर मागासवर्ग किंवा विशेष मागासप्रवर्ग जाती प्रमाणपत्र मिळवण्यासाठी अर्जाचा नमुना.
            </div>
          </div>

          {/* Addressee & Photo Box */}
          <div className="flex justify-between items-start my-3 gap-4">
            <div className="text-[13px] leading-relaxed pt-2">
              <div className="font-semibold">प्रति,</div>
              <div className="font-semibold">उपविभागीय अधिकारी,</div>
              <div className="font-semibold">
                {data.subDivisionalOffice || data.taluka || 'बागलाण'}
              </div>
            </div>

            <div className="w-[106px] h-[132px] border border-slate-900 bg-white flex flex-col items-center justify-center p-1 text-center shrink-0">
              {data.applicantPhotoUrl ? (
                <img
                  src={data.applicantPhotoUrl}
                  alt="Applicant"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-900 text-[12px] leading-snug font-medium">
                  <span>पासपोर्ट</span>
                  <span>आकाराचे</span>
                  <span>रंगीत</span>
                  <span>छायाचित्र</span>
                </div>
              )}
            </div>
          </div>

          {/* Subject Line (exact official wording) */}
          <div className="my-4 pl-10 sm:pl-16 pr-2 text-[12.5px] leading-relaxed text-black">
            <span className="font-bold">विषय :- </span>
            <span className="font-bold">
              <CategoryList
                selected={data.casteCategory}
                strikeUnused={strikeUnused}
                includeBuddhist={true}
                separator="slash"
                lastConnector="/"
              />{' '}
              जाती प्रमाणपत्र मिळवण्याबाबत अर्ज (लागू नसेल ते खोडावे).
            </span>
          </div>

          {/* Salutation & Intro */}
          <div className="text-[12.5px] leading-[1.9] text-justify text-black mb-4">
            <div className="mb-1">महोदय,</div>
            <p className="indent-8">
              मी खाली सही करणार{' '}
              <span className="inline-block min-w-[190px] border-b border-dotted border-slate-900 px-1 text-center font-bold">
                {data.applicantName || '\u00A0'}
              </span>{' '}
              विनंती करतो की, मला{' '}
              <BeneficiaryForText value={data.beneficiaryFor} strikeUnused={strikeUnused} />{' '}
              यांच्याकरिता{' '}
              <CategoryList
                selected={data.casteCategory}
                strikeUnused={strikeUnused}
                includeBuddhist={true}
                separator="slash"
                lastConnector="किंवा"
              />{' '}
              (लागू नसेल ते खोडावे) जाती प्रमाणपत्र मिळावे. माझ्या दाव्याच्या पुष्ट्यर्थ मी खालीलप्रमाणे माहिती व दस्तऐवज सादर करीत आहे :-
            </p>
          </div>

          {/* Item 1 */}
          <div className="space-y-4 text-[12.5px] text-black mt-5">
            <div className="grid grid-cols-12 gap-2 items-baseline">
              <div className="col-span-5 flex gap-3">
                <span className="w-5 shrink-0 font-bold">१.</span>
                <span className="w-7 shrink-0">(क)</span>
                <span>अर्जदाराचे संपूर्ण नाव</span>
              </div>
              <div className="col-span-7 flex gap-2 items-baseline">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue value={data.applicantName} bold />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-baseline">
              <div className="col-span-5 flex gap-3">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(ख)</span>
                <span>सध्याचा पत्ता</span>
              </div>
              <div className="col-span-7 flex gap-2 items-baseline">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue value={data.currentAddress} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-baseline">
              <div className="col-span-5 flex gap-3">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(ग)</span>
                <span>गांव / शहर</span>
              </div>
              <div className="col-span-7 flex gap-2 items-baseline">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue value={data.village} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-baseline">
              <div className="col-span-5 flex gap-3">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(घ)</span>
                <span>तहसिल व जिल्हा</span>
              </div>
              <div className="col-span-7 flex gap-2 items-baseline">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue
                    value={
                      data.taluka || data.district
                        ? `ता. ${data.taluka || '______'}, जि. ${data.district || '______'}`
                        : ''
                    }
                    bold
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-baseline">
              <div className="col-span-5 flex gap-3">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(च)</span>
                <span>टपाल कार्यालयाचे नाव</span>
              </div>
              <div className="col-span-7 flex gap-2 items-baseline">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue value={data.postOffice} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-baseline">
              <div className="col-span-5 flex gap-3">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(छ)</span>
                <span>सध्याचा व्यवसाय</span>
              </div>
              <div className="col-span-7 flex gap-2 items-baseline">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue value={applicantCurrOcc} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-baseline">
              <div className="col-span-5 flex gap-3">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(ज)</span>
                <span>वंशपरंपरागत व्यवसाय</span>
              </div>
              <div className="col-span-7 flex gap-2 items-baseline">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue value={applicantTradOcc} />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-right text-[10px] text-slate-500 pt-2 border-t border-slate-200 mt-4 print:hidden">
          नमुना १ (पृष्ठ १ / ५)
        </div>
      </div>
    );
  }

  // ==================== PAGE 2: नमुना १ (पृष्ठ 2) ====================
  if (pageNumber === 2) {
    const fatherFullInfo = (() => {
      const parts: string[] = [];
      if (data.fatherName?.trim()) parts.push(data.fatherName.trim());
      if (data.fatherAddress?.trim()) parts.push(data.fatherAddress.trim());
      if (!data.isFatherAlive && data.fatherLastResidenceIfDeceased?.trim()) {
        parts.push(`(शेवटच्या निवासाचा पत्ता: ${data.fatherLastResidenceIfDeceased.trim()})`);
      }
      return parts.join(', ');
    })();

    const origPlaceDisplay = [
      data.originalVillage?.trim(),
      data.originalTaluka?.trim() ? `ता. ${data.originalTaluka.trim()}` : '',
      data.originalDistrict?.trim() ? `जि. ${data.originalDistrict.trim()}` : '',
    ]
      .filter(Boolean)
      .join(', ');

    const primarySchoolDisplay = [
      data.primarySchoolName?.trim(),
      data.primarySchoolVillageTalukaDist?.trim(),
    ]
      .filter(Boolean)
      .join(', ');

    return (
      <div className="a4-page p-8 sm:p-10 text-[12.5px] leading-relaxed relative flex flex-col justify-between border border-slate-300 print:border-none print:shadow-none print:p-0 print:m-0 bg-white overflow-hidden print:overflow-visible">
        {watermarkElement}
        <div className="relative z-10">
          <PageBoxNumber num={2} />

          <div className="space-y-3 text-[12px] text-black mt-2">
            {/* Item 2 */}
            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0 font-bold">२.</span>
                <span className="w-7 shrink-0">(क)</span>
                <span>
                  वडिलांचे संपूर्ण नाव व पूर्ण पत्ता (जर ते हयात नसतील तर, त्याचा शेवटच्या निवासाचा पत्ता)
                </span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-0.5">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue value={fatherFullInfo} bold minHeightClass="min-h-[36px]" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-baseline">
              <div className="col-span-6 flex gap-2">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(ख)</span>
                <span>सध्याचा व्यवसाय</span>
              </div>
              <div className="col-span-6 flex gap-2 items-baseline">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue value={fatherCurrOcc} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-baseline">
              <div className="col-span-6 flex gap-2">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(ग)</span>
                <span>वंशपरंपरागत व्यवसाय</span>
              </div>
              <div className="col-span-6 flex gap-2 items-baseline">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue value={fatherTradOcc} />
                </div>
              </div>
            </div>

            {/* Item 3 */}
            <div className="grid grid-cols-12 gap-2 items-start pt-2">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0 font-bold">३.</span>
                <span className="w-7 shrink-0">(क)</span>
                <span>
                  (एक){' '}
                  <CategoryList
                    selected={data.casteCategory}
                    strikeUnused={strikeUnused}
                    includeBuddhist={false}
                    separator="comma"
                    lastConnector="किंवा"
                  />{' '}
                  याचे नाव
                </span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-0.5">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue value={categoryDisplayForItem3} bold minHeightClass="min-h-[36px]" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-baseline">
              <div className="col-span-6 flex gap-2">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0" />
                <span>(दोन) पोट-जात</span>
              </div>
              <div className="col-span-6 flex gap-2 items-baseline">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue value={data.subTribe} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-baseline">
              <div className="col-span-6 flex gap-2">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(ख)</span>
                <span>(एक) मातृभाषा</span>
              </div>
              <div className="col-span-6 flex gap-2 items-baseline">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue value={motherTongueDisplay} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-baseline">
              <div className="col-span-6 flex gap-2">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0" />
                <span>(दोन) बोली / पोटभाषा</span>
              </div>
              <div className="col-span-6 flex gap-2 items-baseline">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue value={spokenDialectDisplay} />
                </div>
              </div>
            </div>

            {/* Item 4 */}
            <div className="pt-2 flex gap-2 font-bold text-black">
              <span className="w-5 shrink-0">४.</span>
              <span>ज्या व्यक्तीला प्रमाणपत्र पाहिजे असेल त्या व्यक्तीची माहिती -</span>
            </div>

            <div className="grid grid-cols-12 gap-2 items-baseline">
              <div className="col-span-6 flex gap-2">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(क)</span>
                <span>संपूर्ण नाव</span>
              </div>
              <div className="col-span-6 flex gap-2 items-baseline">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue value={beneficiaryFullName} bold />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(ख)</span>
                <span>व्यक्तीचे मूळ गाव / शहर (ठिकाण), तहसील / जिल्हा</span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-0.5">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue value={origPlaceDisplay} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(ग)</span>
                <span>
                  जर ती व्यक्ती आपल्या मूळ गावाव्यतिरिक्त अन्य गावी राहात असेल तर, त्या गावाचे नाव (सर्व साधारण निवासाचे ठिकाण)
                </span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-0.5">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue
                    value={
                      data.livingInOtherVillage
                        ? data.otherVillageName || ''
                        : 'मूळ गावातच वास्तव्यास'
                    }
                    minHeightClass="min-h-[34px]"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-baseline">
              <div className="col-span-6 flex gap-2">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(घ)</span>
                <span>मूळ गाव / शहर सोडल्याचे वर्ष</span>
              </div>
              <div className="col-span-6 flex gap-2 items-baseline">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue
                    value={data.livingInOtherVillage ? data.yearLeftOriginalVillage : 'लागू नाही'}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(ड)</span>
                <span>मूळ गाव / शहर सोडण्याची कारणे (जसे शिक्षण, नोकरी इत्यादी)</span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-0.5">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue
                    value={
                      data.livingInOtherVillage
                        ? data.reasonLeftOriginalVillage || ''
                        : 'लागू नाही'
                    }
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(च)</span>
                <span>सध्याच्या गावात/शहरात राहण्याची कारणे (जसे शिक्षण, नोकरी इत्यादी)</span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-0.5">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue value={data.reasonLivingCurrentVillage || 'कायमस्वरूपी वास्तव्य / शिक्षण'} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-baseline">
              <div className="col-span-6 flex gap-2">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(छ)</span>
                <span>जन्मठिकाण</span>
              </div>
              <div className="col-span-6 flex gap-2 items-baseline">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue
                    value={
                      data.birthPlace ||
                      (data.village ? `${data.village}, ता. ${data.taluka}, जि. ${data.district}` : '')
                    }
                    bold
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(ज)</span>
                <span>त्याने / तिने प्राथमिक शिक्षण घेतलेल्या शाळेचे नाव, गाव / शहर, तहसील, जिल्हा</span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-0.5">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue value={primarySchoolDisplay} minHeightClass="min-h-[32px]" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-right text-[10px] text-slate-500 pt-2 border-t border-slate-200 mt-3 print:hidden">
          नमुना १ (पृष्ठ २ / ५)
        </div>
      </div>
    );
  }

  // ==================== PAGE 3: नमुना १ (पृष्ठ 3) ====================
  if (pageNumber === 3) {
    const secondarySchoolDisplay = [
      data.secondarySchoolName?.trim(),
      data.secondarySchoolVillageTalukaDist?.trim(),
    ]
      .filter(Boolean)
      .join(', ');

    return (
      <div className="a4-page p-8 sm:p-10 text-[12.5px] leading-relaxed relative flex flex-col justify-between border border-slate-300 print:border-none print:shadow-none print:p-0 print:m-0 bg-white overflow-hidden print:overflow-visible">
        {watermarkElement}
        <div className="relative z-10">
          <PageBoxNumber num={3} />

          <div className="space-y-4 text-[12.5px] text-black mt-2">
            {/* 4(झ) */}
            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(झ)</span>
                <span>
                  त्याने / तिने शिक्षण घेतलेल्या माध्यमिक शाळेचे / महाविद्यालयाचे नाव,गाव/शहर,तहसील,जिल्हा
                </span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-0.5">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue value={secondarySchoolDisplay} minHeightClass="min-h-[42px]" bold />
                </div>
              </div>
            </div>

            {/* Item 5 */}
            <div className="grid grid-cols-12 gap-2 items-start pt-2">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0 font-bold">५.</span>
                <span>
                  <CategoryList
                    selected={data.casteCategory}
                    strikeUnused={strikeUnused}
                    includeBuddhist={true}
                    separator="comma"
                    lastConnector="किंवा"
                  />{' '}
                  यामधील असल्याबद्दलच्या त्या व्यक्तीच्या दाव्याच्या पुष्ट्यर्थ पुरावा -
                </span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-0.5">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue
                    value={data.obcClaimEvidenceSummary}
                    minHeightClass="min-h-[58px]"
                  />
                </div>
              </div>
            </div>

            {/* Item 6 */}
            <div className="pt-2 flex gap-2 font-bold text-black">
              <span className="w-5 shrink-0">६.</span>
              <span className="w-7 shrink-0">(१)</span>
              <span>प्राथमिक माहिती -</span>
            </div>

            {/* 6(1)(क)(एक) */}
            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(क)</span>
                <span>(एक) अर्जदार, त्याचे वडील किंवा नातेवाईक यांच्याबाबतचा जन्म नोंदवहीतील उतारा.</span>
              </div>
              <div className="col-span-6 flex gap-2 items-center pt-1">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1 border-b border-dotted border-slate-900 pb-0.5 font-bold px-2">
                  {data.proofBirthRegister}
                </div>
              </div>
            </div>

            {/* 6(1)(क)(दोन) */}
            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0" />
                <span>
                  (दोन) उपलब्ध असल्यास अर्जदार किंवा त्याचे वडील किंवा आजोबा यांचा प्राथमिक शाळा प्रवेश नोंदवहीतील उतारा
                </span>
              </div>
              <div className="col-span-6 flex gap-2 items-center pt-1">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1 border-b border-dotted border-slate-900 pb-0.5 font-bold px-2">
                  {data.proofSchoolAdmissionRegister}
                </div>
              </div>
            </div>

            {/* 6(1)(क)(तीन) */}
            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0" />
                <span>(तीन) अर्जदाराचा किंवा त्याच्या वडिलांचा प्राथमिक शाळा सोडल्याचा दाखला</span>
              </div>
              <div className="col-span-6 flex gap-2 items-center pt-1">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1 border-b border-dotted border-slate-900 pb-0.5 font-bold px-2">
                  {data.proofSchoolLeavingCert}
                </div>
              </div>
            </div>

            {/* 6(1)(ख) */}
            <div className="grid grid-cols-12 gap-2 items-start pt-1">
              <div className="col-span-6 flex gap-2 leading-relaxed">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(ख)</span>
                <span>
                  <CategoryList
                    selected={data.casteCategory}
                    strikeUnused={strikeUnused}
                    includeBuddhist={false}
                    separator="slash"
                    lastConnector="/"
                  />{' '}
                  यांच्याबाबतचा पुरावा (लागू नसेल ते खोडावे) आणि अशा{' '}
                  <CategoryList
                    selected={data.casteCategory}
                    strikeUnused={strikeUnused}
                    includeBuddhist={false}
                    separator="slash"
                    lastConnector="/"
                  />{' '}
                  (लागू नसेल ते खोडावे) या अधिसूचित केल्याच्या दिनांकापूर्वीच्या सर्वसाधारण निवासाच्या ठिकाणाबाबतचा लेखी पुरावा.
                </span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-1">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <div className="border-b border-dotted border-slate-900 pb-0.5 font-bold px-2">
                    {data.proof1950Residence}
                  </div>
                  {data.proof1950Residence === 'होय' && data.residence1950Place?.trim() && (
                    <div className="text-[11px] text-slate-800 mt-1 px-2 border-b border-dotted border-slate-700 pb-0.5">
                      {data.residence1950Place}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-right text-[10px] text-slate-500 pt-2 border-t border-slate-200 mt-4 print:hidden">
          नमुना १ (पृष्ठ ३ / ५)
        </div>
      </div>
    );
  }

  // ==================== PAGE 4: नमुना १ (पृष्ठ 4) ====================
  if (pageNumber === 4) {
    return (
      <div className="a4-page p-8 sm:p-10 text-[12.5px] leading-relaxed relative flex flex-col justify-between border border-slate-300 print:border-none print:shadow-none print:p-0 print:m-0 bg-white overflow-hidden print:overflow-visible">
        {watermarkElement}
        <div className="relative z-10">
          <PageBoxNumber num={4} />

          <div className="space-y-3.5 text-[12px] text-black mt-2">
            {/* 6(1)(ग) */}
            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(ग)</span>
                <span>
                  अर्जदाराचे वडील किंवा नातेवाईक शासकीय सेवेत अथवा अन्य कोणत्याही सेवेत असतील त्याबाबतीत, त्याच्या सेवापुस्तकातील{' '}
                  <CategoryList
                    selected={data.casteCategory}
                    strikeUnused={strikeUnused}
                    includeBuddhist={true}
                    separator="slash"
                    lastConnector="/"
                  />{' '}
                  (लागू नसेल ते खोडावे) याचा उल्लेख असलेला उतारा.
                </span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-1">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1 border-b border-dotted border-slate-900 pb-0.5 font-bold px-2">
                  {data.proofServiceBookRecord}
                </div>
              </div>
            </div>

            {/* 6(1)(घ) */}
            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(घ)</span>
                <span>
                  पडताळणी समितीने दिलेले, अर्जदाराच्या वडिलांचे किंवा नातेवाईकांचे वैधता प्रमाणपत्र असल्यास त्याची सत्यप्रत.
                </span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-1">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1 border-b border-dotted border-slate-900 pb-0.5 font-bold px-2">
                  {data.proofScrutinyValidityCert}
                </div>
              </div>
            </div>

            {/* 6(1)(ड) */}
            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(ड)</span>
                <span>महसुली अभिलेख किंवा ग्रामपंचायत अभिलेख, असल्यास त्याची प्रत.</span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-1">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1 border-b border-dotted border-slate-900 pb-0.5 font-bold px-2">
                  {data.proofRevenueGramPanchayatRecord}
                </div>
              </div>
            </div>

            {/* 6(1)(च) */}
            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(च)</span>
                <span>इतर संबंधित लेखी पुरावा असल्यास</span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-0.5">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1 border-b border-dotted border-slate-900 pb-0.5 font-bold px-2">
                  {data.proofOtherWrittenEvidence}
                </div>
              </div>
            </div>

            {/* 6(2) अतिरिक्त माहिती */}
            <div className="pt-2 flex gap-2 font-bold text-black">
              <span className="w-5 shrink-0" />
              <span className="w-7 shrink-0">(२)</span>
              <span>अतिरिक्त माहिती -</span>
            </div>

            {/* 6(2)(क) */}
            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(क)</span>
                <span>अर्जदाराचे नातेवाईक राहात असतील अशा पाच गावांची नावे..</span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-0.5">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue value={data.relativeVillages} minHeightClass="min-h-[36px]" />
                </div>
              </div>
            </div>

            {/* 6(2)(ख) */}
            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(ख)</span>
                <span>
                  <CategoryList
                    selected={data.casteCategory}
                    strikeUnused={strikeUnused}
                    includeBuddhist={false}
                    separator="slash"
                    lastConnector="/"
                  />{' '}
                  (लागू नसेल ते खोडावे) यांच्या देवतांची आणि देव / देवींची नावे.
                </span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-0.5">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue value={data.deityNames} minHeightClass="min-h-[42px]" />
                </div>
              </div>
            </div>

            {/* 6(2)(ग) */}
            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0" />
                <span className="w-7 shrink-0">(ग)</span>
                <span>
                  दुसऱ्या धर्मामध्ये धर्मांतरित झालेल्या व्यक्तीच्या बाबतीत धर्मांतराअगोदर ती ज्या देवांची व देवींची पूजा करीत असे त्यांची नावे.
                </span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-0.5">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue
                    value={data.convertedDeityNames || 'लागू नाही'}
                    minHeightClass="min-h-[36px]"
                  />
                </div>
              </div>
            </div>

            {/* Item 7 */}
            <div className="grid grid-cols-12 gap-2 items-start pt-1">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0 font-bold">७.</span>
                <span>अर्जदाराच्या वडिलांचे / आजोबांचे मूळ गाव / शहर, तहसील व जिल्हा.</span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-0.5">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <DottedLineValue
                    value={
                      data.fatherAncestorOriginalVillage ||
                      (data.originalVillage
                        ? `${data.originalVillage}, ता. ${data.originalTaluka || data.taluka}, जि. ${data.originalDistrict || data.district}`
                        : '')
                    }
                    minHeightClass="min-h-[32px]"
                  />
                </div>
              </div>
            </div>

            {/* Item 8 */}
            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-snug">
                <span className="w-5 shrink-0 font-bold">८.</span>
                <span>असल्यास, अर्जदाराच्या मूळ गाव/ शहराबद्दलचा पुरावा.</span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-0.5">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1 border-b border-dotted border-slate-900 pb-0.5 font-bold px-2">
                  {data.hasOriginalVillageProof}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-right text-[10px] text-slate-500 pt-2 border-t border-slate-200 mt-4 print:hidden">
          नमुना १ (पृष्ठ ४ / ५)
        </div>
      </div>
    );
  }

  // ==================== PAGE 5: नमुना १ (पृष्ठ 5) ====================
  if (pageNumber === 5) {
    return (
      <div className="a4-page p-8 sm:p-10 text-[12.5px] leading-relaxed relative flex flex-col justify-between border border-slate-300 print:border-none print:shadow-none print:p-0 print:m-0 bg-white overflow-hidden print:overflow-visible">
        {watermarkElement}
        <div className="relative z-10">
          <PageBoxNumber num={5} />

          <div className="space-y-4 text-[12px] text-black mt-2">
            {/* Item 9(क) */}
            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-relaxed">
                <span className="w-5 shrink-0 font-bold">९.</span>
                <span className="w-6 shrink-0">क)</span>
                <span>
                  अर्जदाराचे वडील किंवा नातेवाईक यांना{' '}
                  <CategoryList
                    selected={data.casteCategory}
                    strikeUnused={strikeUnused}
                    includeBuddhist={true}
                    separator="slash"
                    lastConnector="/"
                  />{' '}
                  (लागू नसेल ते खोडावे) प्रमाणपत्र मिळाले आहे किंवा कसे अथवा त्यांना जाती जमातीच्या आधारावर सरकारी सुविधांचा लाभ मिळालेला आहे किंवा कसे.
                </span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-1">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1 border-b border-dotted border-slate-900 pb-0.5 font-bold px-2">
                  {data.hasGovtBenefitsOrCert}
                </div>
              </div>
            </div>

            {/* Item 9(ख) */}
            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-relaxed">
                <span className="w-5 shrink-0" />
                <span className="w-6 shrink-0">(ख)</span>
                <span>या सोबत नमुना-२ व नमुना-३ मधील शपथपत्र जोडावे.</span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-0.5">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1 border-b border-dotted border-slate-900 pb-0.5 font-bold px-2">
                  {data.affidavitFormA1Attached}
                </div>
              </div>
            </div>

            {/* Item 10(क) */}
            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-relaxed">
                <span className="w-5 shrink-0 font-bold">१०.</span>
                <span className="w-6 shrink-0">(क)</span>
                <span>
                  अर्जदाराने{' '}
                  <CategoryList
                    selected={data.casteCategory}
                    strikeUnused={strikeUnused}
                    includeBuddhist={true}
                    separator="slash"
                    lastConnector="/"
                  />{' '}
                  (लागू नसेल ते खोडावे) प्रमाणपत्रासाठी सक्षम प्राधिकाऱ्याकडे महाराष्ट्र राज्यातील अथवा इतर राज्यातील सक्षम प्राधिकाऱ्याकडे पूर्वी अर्ज केलेला आहे किंवा कसे, अर्ज केलेला असेल तर कोणाकडे व केव्हा.
                </span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-1">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <div className="border-b border-dotted border-slate-900 pb-0.5 font-bold px-2">
                    {data.hasPreviousApplication}
                  </div>
                  {data.hasPreviousApplication === 'होय' && data.previousApplicationDetails?.trim() && (
                    <div className="text-[11px] text-slate-900 mt-1 px-2 border-b border-dotted border-slate-700 pb-0.5">
                      {data.previousApplicationDetails}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Item 10(ख) */}
            <div className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-6 flex gap-2 leading-relaxed">
                <span className="w-5 shrink-0" />
                <span className="w-6 shrink-0">(ख)</span>
                <span>
                  अर्जदाराच्या वडिलांना किंवा नातेवाईकांना पडताळणी समितीने वैधता प्रमाणपत्र दिलेले आहे किंवा कसे, प्रमाणपत्र दिलेले असते तर, कोणाला व केव्हा (सत्यप्रत जोडावी)
                </span>
              </div>
              <div className="col-span-6 flex gap-2 items-start pt-1">
                <span className="shrink-0 font-semibold">:</span>
                <div className="flex-1">
                  <div className="border-b border-dotted border-slate-900 pb-0.5 font-bold px-2">
                    {data.hasRelativeValidityCert}
                  </div>
                  {data.hasRelativeValidityCert === 'होय' && data.relativeValidityDetails?.trim() && (
                    <div className="text-[11px] text-slate-900 mt-1 px-2 border-b border-dotted border-slate-700 pb-0.5">
                      {data.relativeValidityDetails}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Truth Declaration Oath (exact official IPC text) */}
          <div className="mt-8 text-[12.5px] leading-[1.9] text-justify text-black indent-8">
            मी शपथपूर्वक असे जाहीर करतो की, या अर्जात मी दिलेली संपूर्ण माहिती बरोबर आहे आणि मला याची जाणीव आहे की, मी दिलेली वरील माहिती चुकीची असल्याचे नंतर आढळून आल्यास, भारतीय दंड संहिता कलमे १९३(२), १९९ व २०० यांच्या तरतुदीनुसार माझ्यावर खटला भरला जाईल व त्यानुसार मी शिक्षेस पात्र असेन.
          </div>

          {/* Footer: Place/Date (left) & Signature (right) */}
          <div className="mt-12 flex justify-between items-end text-[12.5px] text-black">
            <div className="space-y-3 pb-1">
              <div className="flex items-baseline gap-2">
                <span className="font-semibold">ठिकाण :</span>
                <span className="border-b border-dotted border-slate-900 min-w-[130px] pb-0.5 inline-block font-semibold px-1">
                  {data.declarationPlace || data.village || data.taluka || 'बागलाण'}
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-semibold">दिनांक :</span>
                <span className="border-b border-dotted border-slate-900 min-w-[130px] pb-0.5 inline-block font-mono font-semibold px-1">
                  {displayDate}
                </span>
              </div>
            </div>

            <div className="flex flex-col items-center min-w-[200px]">
              <div className="text-center font-semibold mb-1">आपला विश्वासू</div>
              <div className="w-[175px] h-[62px] border border-dashed border-slate-400 bg-slate-50/40 print:bg-transparent print:border-transparent flex items-center justify-center overflow-hidden mb-1">
                {applicantSig ? (
                  <img
                    src={applicantSig}
                    alt="Signature"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-[10px] text-slate-400 italic print:hidden">स्वाक्षरी</span>
                )}
              </div>
              <div className="text-center font-semibold">
                {isMinor ? '(पालकाची सही)' : '(अर्जदाराची सही)'}
              </div>
              {signatoryName && (
                <div className="text-center text-[11px] font-bold mt-0.5">
                  {signatoryName}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="relative z-10 text-right text-[10px] text-slate-500 pt-2 border-t border-slate-200 mt-4 print:hidden">
          नमुना १ (पृष्ठ ५ / ५ - समाप्ती)
        </div>
      </div>
    );
  }

  // ==================== PAGE 6: नमुना २ (शपथपत्र) ====================
  if (pageNumber === 6) {
    const casteDisplay = sanitizedCaste || (selectedCatObj ? selectedCatObj.label : '');
    const relName1 = data.relativeWithValidityName?.trim() || '';
    const relName2 = data.relativeWithValidityName2?.trim() || '';
    const relRelation = data.relativeWithValidityRelation?.trim() || '';

    return (
      <div className="a4-page p-8 sm:p-10 text-[12.5px] leading-relaxed relative flex flex-col justify-between border border-slate-300 print:border-none print:shadow-none print:p-0 print:m-0 bg-white overflow-hidden print:overflow-visible">
        {watermarkElement}
        <div className="relative z-10 text-black">
          {/* Official Header */}
          <div className="text-center mb-5">
            <div className="text-[16px] font-bold leading-snug">नमुना २</div>
            <div className="text-[13px] font-bold leading-snug">[ नियम ४ (१) पहा ]</div>
            <div className="text-[13px] font-bold leading-snug mt-2">
              अर्जदाराने अनुसूचित जाती/बौद्ध धर्मांतरीत अनुसूचित जाती/
              <br />
              विमुक्त जाती/ भटक्या जमाती/ इतर मागासवर्ग किंवा विशेष मागासप्रवर्ग
              <br />
              जाती प्रमाणपत्र मिळवण्यासाठी सक्षम प्राधिकाऱ्याकडे अर्जासोबत (नमुना - १) सादर करावयाचे शपथपत्र.
            </div>
          </div>

          {/* Affidavit Body (matching official PDF wording) */}
          <div className="text-[12.5px] leading-[1.95] text-justify space-y-3">
            <p className="indent-8">
              मी,{' '}
              <span className="inline-block min-w-[165px] border-b border-slate-900 px-1 text-center font-bold">
                {data.applicantName || '\u00A0'}
              </span>{' '}
              श्री.{' '}
              <span className="inline-block min-w-[185px] border-b border-slate-900 px-1 text-center font-bold">
                {data.fatherName || '\u00A0'}
              </span>{' '}
              {relationWord} *वय{' '}
              <span className="inline-block min-w-[42px] border-b border-slate-900 px-1 text-center font-bold">
                {data.age || '\u00A0'}
              </span>{' '}
              वर्षे, व्यवसाय{' '}
              <span className="inline-block min-w-[115px] border-b border-slate-900 px-1 text-center font-bold">
                {applicantCurrOcc || '\u00A0'}
              </span>{' '}
              , मु.{' '}
              <span className="inline-block min-w-[125px] border-b border-slate-900 px-1 text-center font-bold">
                {data.currentAddress || data.village || '\u00A0'}
              </span>{' '}
              , गाव/शहर{' '}
              <span className="inline-block min-w-[105px] border-b border-slate-900 px-1 text-center font-bold">
                {data.village || '\u00A0'}
              </span>{' '}
              , तहसील -{' '}
              <span className="inline-block min-w-[85px] border-b border-slate-900 px-1 text-center font-bold">
                {data.taluka || '\u00A0'}
              </span>{' '}
              , जिल्हा-{' '}
              <span className="inline-block min-w-[85px] border-b border-slate-900 px-1 text-center font-bold">
                {data.district || '\u00A0'}
              </span>{' '}
              , राज्य-{' '}
              <span className="inline-block min-w-[80px] border-b border-slate-900 px-1 text-center font-bold">
                {stateDisplay}
              </span>{' '}
              येथील रहिवासी असून याद्वारे दृढपूर्वक कथन करतो की, मी{' '}
              <span className="inline-block min-w-[130px] border-b border-slate-900 px-1 text-center font-bold">
                {casteDisplay || '\u00A0'}
              </span>{' '}
              या जातीचा/जमातीचा असून ही जात/जमात{' '}
              <CategoryList
                selected={data.casteCategory}
                strikeUnused={strikeUnused}
                includeBuddhist={true}
                separator="slash"
                lastConnector="/"
              />{' '}
              म्हणून ओळखली जाते व माझा धर्म{' '}
              <span className="inline-block min-w-[100px] border-b border-slate-900 px-1 text-center font-bold">
                {data.applicantReligion || '\u00A0'}
              </span>{' '}
              आहे.
            </p>

            <p className="indent-8">
              माझे मूळ निवासाचे ठिकाण (माझ्या जातीच्या प्रवर्गाच्या अधिसूचनेच्या दिनांकास व दिनांकापूर्वी माझे/माझ्या पूर्वजांचे सर्वसाधारण निवासाचे ठिकाण) हे गाव/शहर{' '}
              <span className="inline-block min-w-[125px] border-b border-slate-900 px-1 text-center font-bold">
                {data.originalVillage || data.village || '\u00A0'}
              </span>{' '}
              , तहसील{' '}
              <span className="inline-block min-w-[95px] border-b border-slate-900 px-1 text-center font-bold">
                {data.originalTaluka || data.taluka || '\u00A0'}
              </span>{' '}
              , जिल्हा{' '}
              <span className="inline-block min-w-[95px] border-b border-slate-900 px-1 text-center font-bold">
                {data.originalDistrict || data.district || '\u00A0'}
              </span>{' '}
              , राज्य{' '}
              <span className="inline-block min-w-[85px] border-b border-slate-900 px-1 text-center font-bold">
                {stateDisplay}
              </span>{' '}
              हे आहे.
            </p>

            <p className="indent-8">
              महाराष्ट्र राज्यामध्ये अथवा अन्य कोणत्याही राज्यामध्ये या आशयाचे *
              <CategoryList
                selected={data.casteCategory}
                strikeUnused={strikeUnused}
                includeBuddhist={true}
                separator="slash"
                lastConnector="/"
              />{' '}
              प्रमाणपत्र मिळण्याकरिता मी अर्ज केलेला नाही, मला प्रमाणपत्र देण्यात आलेले नाही.
            </p>

            <p className="indent-8">
              * माझ्या कोणत्याही नातेवाईकांस महाराष्ट्र राज्यात अथवा अन्य कोणत्याही राज्यात{' '}
              <CategoryList
                selected={data.casteCategory}
                strikeUnused={strikeUnused}
                includeBuddhist={true}
                separator="slash"
                lastConnector="/"
              />{' '}
              प्रमाणपत्र नाकारण्यात आलेले नाही.
            </p>

            <div className="indent-8">
              *माझ्या वडिलांकडील नातेवाईक जसे
              <div className="pl-4 space-y-1 my-1 indent-0">
                <div className="flex items-baseline gap-2">
                  <span>१)</span>
                  <span className="inline-block min-w-[260px] border-b border-slate-900 px-1 font-bold">
                    {relName1 || '\u00A0'}
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span>२)</span>
                  <span className="inline-block min-w-[260px] border-b border-slate-900 px-1 font-bold">
                    {relName2 || '\u00A0'}
                  </span>
                  <span>यांना मिळालेले/मिळालेल्या वैधता प्रमाणपत्रांची</span>
                </div>
              </div>
              <span className="block indent-0">
                सत्यप्रत अर्जासोबत जोडलेली/जोडलेल्या आहे/ आहेत. उक्त व्यक्ती ही नात्याने माझी{' '}
                <span className="inline-block min-w-[110px] border-b border-slate-900 px-1 text-center font-bold">
                  {relRelation || '\u00A0'}
                </span>{' '}
                आहे.
              </span>
            </div>

            <p className="indent-8">
              माझ्या माहितीप्रमाणे आणि समजुतीप्रमाणे माझ्या अर्जात (नमुना १) व या शपथपत्रात दिलेली माहिती ही सत्याधारित व अचूक आहे.
            </p>

            <p className="indent-8">
              मी शपथपूर्वक असे घोषित करतो/करते की, या अर्जात माझ्याकडून देण्यात आलेली माहिती खरी आहे. नंतर ती खोटी असल्याचे आढळून आल्यास, भारतीय दंड संहितेची कलमे १९३(२), १९९ व २०० यांच्या तरतुदीनुसार माझ्यावर खटला भरण्यात येईल व तदनुसार शिक्षा करण्यात येईल, याची मला जाणीव आहे.
            </p>
          </div>

          {/* Signatures */}
          <div className="mt-8 grid grid-cols-2 gap-8 text-[12.5px]">
            <div>
              <div className="flex items-end gap-2">
                <span className="font-semibold shrink-0 pb-1">साक्षीदार</span>
                <div className="flex-1 h-[48px] border-b border-slate-900 flex items-center justify-center overflow-hidden">
                  {data.witnessSignatureUrl && (
                    <img
                      src={data.witnessSignatureUrl}
                      alt="Witness"
                      className="max-h-full max-w-full object-contain"
                    />
                  )}
                </div>
              </div>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="font-semibold shrink-0">नाव व सही</span>
                <span className="flex-1 border-b border-slate-900 pb-0.5 font-semibold px-1">
                  {data.witnessName || '\u00A0'}
                </span>
              </div>
            </div>

            <div>
              <div className="flex items-end gap-2">
                <span className="font-semibold shrink-0 pb-1">सही</span>
                <div className="flex-1 h-[48px] border-b border-slate-900 flex items-center justify-center overflow-hidden">
                  {applicantSig && (
                    <img
                      src={applicantSig}
                      alt="Applicant"
                      className="max-h-full max-w-full object-contain"
                    />
                  )}
                </div>
              </div>
              <div className="text-center font-semibold mt-2 leading-tight">
                दावाकर्त्याचे / दावाकर्त्याच्या पालकाचे नाव (अर्जदाराचे)
              </div>
              {signatoryName && (
                <div className="text-center text-[11.5px] font-bold mt-0.5">
                  {signatoryName}
                </div>
              )}
            </div>
          </div>

          {/* Place & Date */}
          <div className="mt-6 space-y-2 text-[12.5px]">
            <div className="flex items-baseline gap-2">
              <span className="font-semibold">ठिकाण :</span>
              <span className="border-b border-dotted border-slate-900 min-w-[140px] pb-0.5 inline-block font-semibold px-1">
                {data.declarationPlace || data.village || data.taluka || 'बागलाण'}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-semibold">दिनांक :</span>
              <span className="border-b border-dotted border-slate-900 min-w-[140px] pb-0.5 inline-block font-mono font-semibold px-1">
                {displayDate}
              </span>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-right text-[10px] text-slate-500 pt-2 border-t border-slate-200 mt-3 print:hidden">
          नमुना २ (पृष्ठ ६ / ७)
        </div>
      </div>
    );
  }

  // ==================== PAGE 7: नमुना ३ (वंशावळ शपथपत्र) ====================
  return (
    <div className="a4-page p-6 sm:p-8 text-[11.5px] leading-snug relative flex flex-col justify-between border border-slate-300 print:border-none print:shadow-none print:p-0 print:m-0 bg-white overflow-hidden print:overflow-visible">
      {watermarkElement}
      <div className="relative z-10 text-black">
        {/* Official Header */}
        <div className="text-center mb-3">
          <div className="text-[16px] font-bold leading-snug">नमुना ३</div>
          <div className="text-[13px] font-bold leading-snug">( नियम ४ )</div>
          <div className="text-[13.5px] font-bold leading-snug mt-0.5">
            दावाकर्त्याचे / दावाकर्त्याच्या पालकाचे शपथपत्र
          </div>
          <div className="text-[12.5px] font-bold leading-snug">
            [ दिवाणी प्रक्रिया संहिता १९०८ (आदेश १८ – नियम ४)]
          </div>
        </div>

        {/* Clauses 1 & 2 */}
        <div className="text-[12px] leading-[1.75] text-justify space-y-1.5 mb-2">
          <p>
            १) मी,{' '}
            <span className="inline-block min-w-[165px] border-b border-slate-900 px-1 text-center font-bold">
              {data.applicantName || '\u00A0'}
            </span>{' '}
            श्री.{' '}
            <span className="inline-block min-w-[180px] border-b border-slate-900 px-1 text-center font-bold">
              {data.fatherName || '\u00A0'}
            </span>{' '}
            {relationWord} वय{' '}
            <span className="inline-block min-w-[40px] border-b border-slate-900 px-1 text-center font-bold">
              {data.age || '\u00A0'}
            </span>{' '}
            वर्षे, व्यवसाय{' '}
            <span className="inline-block min-w-[110px] border-b border-slate-900 px-1 text-center font-bold">
              {applicantCurrOcc || '\u00A0'}
            </span>{' '}
            , मु.{' '}
            <span className="inline-block min-w-[120px] border-b border-slate-900 px-1 text-center font-bold">
              {data.currentAddress || data.village || '\u00A0'}
            </span>{' '}
            , गाव/शहर{' '}
            <span className="inline-block min-w-[100px] border-b border-slate-900 px-1 text-center font-bold">
              {data.village || '\u00A0'}
            </span>{' '}
            , तहसील -{' '}
            <span className="inline-block min-w-[80px] border-b border-slate-900 px-1 text-center font-bold">
              {data.taluka || '\u00A0'}
            </span>{' '}
            , जिल्हा-{' '}
            <span className="inline-block min-w-[80px] border-b border-slate-900 px-1 text-center font-bold">
              {data.district || '\u00A0'}
            </span>{' '}
            , राज्य-{' '}
            <span className="inline-block min-w-[75px] border-b border-slate-900 px-1 text-center font-bold">
              {stateDisplay}
            </span>{' '}
            येथील रहिवासी असून पुढीलप्रमाणे दृढपूर्वक याद्वारे कथन करतो :-
          </p>
          <p>
            २) मी याद्वारे माझ्या कुटुंबाची व नातेवाईकांची वंशावळ देत आहे, ती पुढीलप्रमाणे आहे :-
          </p>
        </div>

        {/* Vanshaval Tree Diagram */}
        <div className="my-1">
          <VanshavalTreeDiagram data={data} />
        </div>

        {/* Name Discrepancy Clause (सर्व व्यक्ती व सर्व महसूल/शाळा कागदपत्रे) */}
        <div className="my-1">
          <NameDiscrepancyClause data={data} />
        </div>

        {/* Clause 3 (Exact official anthropological wording) */}
        <div className="mt-2 text-[11.5px] leading-[1.55] text-justify">
          <p>
            ३) दावा केलेल्या जातीच्या/जमातीच्या पुष्ट्यर्थ करावयाची अन्य संबंधित सादर निवेदने किंवा कोणतीही आवश्यक स्पष्टीकरणे, तसेच असल्यास, त्या जातीची/जमातीची समाजशास्त्रीय, मानवशास्त्रीय व मानववंशशास्त्रीय (मानवशास्त्रीय वंशावळ व मानववंशशास्त्रीय नातेसंबंध), वांशिक विशेष लक्षणे :
          </p>
          {data.obcAnthropologicalNotes?.trim() ? (
            <div className="mt-1 px-2 py-1 border-b border-dotted border-slate-900 text-[11px] font-medium whitespace-pre-wrap">
              {data.obcAnthropologicalNotes}
            </div>
          ) : (
            <div className="mt-1.5 space-y-4">
              <div className="border-b border-dotted border-slate-500 h-2" />
              <div className="border-b border-dotted border-slate-500 h-2" />
            </div>
          )}
        </div>

        {/* Truth & IPC Oath */}
        <div className="mt-2.5 text-[11.5px] leading-[1.6] text-justify space-y-1">
          <p className="indent-8">
            माझ्या माहितीप्रमाणे आणि समजुतीप्रमाणे या अर्जातील नमुना १ आणि या शपथपत्रातील माहिती खरी आणि अचूक आहे.
          </p>
          <p className="indent-8">
            मी शपथपूर्वक असे घोषित करतो/करते की, या अर्जात माझ्याकडून देण्यात आलेली माहिती खरी आहे. नंतर ती खोटी असल्याचे आढळून आल्यास, भारतीय दंड संहितेची कलमे १९३(२), १९९ व २०० यांच्या तरतुदीनुसार माझ्यावर खटला भरण्यात येईल व तदनुसार शिक्षा करण्यात येईल, याची मला जाणीव आहे.
          </p>
        </div>

        {/* Signatures */}
        <div className="mt-4 grid grid-cols-2 gap-8 text-[11.5px]">
          <div>
            <div className="flex items-end gap-2">
              <span className="font-semibold shrink-0 pb-1">साक्षीदार</span>
              <div className="flex-1 h-[38px] border-b border-slate-900 flex items-center justify-center overflow-hidden">
                {data.witnessSignatureUrl && (
                  <img
                    src={data.witnessSignatureUrl}
                    alt="Witness"
                    className="max-h-full max-w-full object-contain"
                  />
                )}
              </div>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="font-semibold shrink-0">नाव व सही</span>
              <span className="flex-1 border-b border-slate-900 pb-0.5 font-semibold px-1">
                {data.witnessName || '\u00A0'}
              </span>
            </div>
          </div>

          <div>
            <div className="flex items-end gap-2">
              <span className="font-semibold shrink-0 pb-1">सही</span>
              <div className="flex-1 h-[38px] border-b border-slate-900 flex items-center justify-center overflow-hidden">
                {applicantSig && (
                  <img
                    src={applicantSig}
                    alt="Applicant"
                    className="max-h-full max-w-full object-contain"
                  />
                )}
              </div>
            </div>
            <div className="text-center font-semibold mt-1 leading-tight">
              दावाकर्त्याचे / दावाकर्त्याच्या पालकाचे नाव (अर्जदाराचे)
            </div>
            {signatoryName && (
              <div className="text-center text-[11px] font-bold mt-0.5">
                {signatoryName}
              </div>
            )}
          </div>
        </div>

        {/* Place & Date */}
        <div className="mt-3 space-y-1 text-[11.5px]">
          <div className="flex items-baseline gap-2">
            <span className="font-semibold">ठिकाण :</span>
            <span className="border-b border-dotted border-slate-900 min-w-[135px] pb-0.5 inline-block font-semibold px-1">
              {data.declarationPlace || data.village || data.taluka || 'बागलाण'}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-semibold">दिनांक :</span>
            <span className="border-b border-dotted border-slate-900 min-w-[135px] pb-0.5 inline-block font-mono font-semibold px-1">
              {displayDate}
            </span>
          </div>
        </div>
      </div>

      <div className="relative z-10 text-right text-[10px] text-slate-500 pt-2 border-t border-slate-200 mt-2 print:hidden">
        नमुना ३ (पृष्ठ ७ / ७ - समाप्ती)
      </div>
    </div>
  );
};
