import React from 'react';
import { NameDiscrepancyEntry, STFormData } from '../../types/form';
import {
  getEffectiveNameDiscrepancies,
  getPersonBeforeDoc,
  getPersonOwnerPhrase,
  toMarathiNumeral,
} from '../../utils/nameDiscrepancyHelpers';

interface NameDiscrepancyClauseProps {
  data: STFormData;
  /** Optional override list (used by live preview inside editor) */
  entriesOverride?: NameDiscrepancyEntry[];
  compact?: boolean;
}

export const NameDiscrepancyClause: React.FC<NameDiscrepancyClauseProps> = ({
  data,
  entriesOverride,
  compact = false,
}) => {
  const rawList = entriesOverride ?? getEffectiveNameDiscrepancies(data);
  const filledList = rawList.filter(
    (e) =>
      (e.oldName || '').trim() !== '' ||
      (e.correctName || '').trim() !== '' ||
      (e.docRefNo || '').trim() !== ''
  );

  const boxClass = compact
    ? 'text-justify text-[11px] leading-relaxed bg-white p-2 border border-amber-200 rounded text-slate-900'
    : 'text-justify text-xs sm:text-[11.5px] leading-relaxed mt-2 bg-slate-50/70 p-2 border border-slate-300 text-slate-900';

  const renderDocPhrase = (entry: NameDiscrepancyEntry) => {
    const docName = (entry.documentType || 'संबंधित कागदपत्र').trim();
    const ref = (entry.docRefNo || '').trim();
    return (
      <>
        <span className="font-semibold text-slate-950">{docName}</span>
        {ref ? (
          <>
            {' '}
            <span className="font-medium text-slate-800">({ref})</span>
          </>
        ) : null}{' '}
        वर
      </>
    );
  };

  // Case 0: No entries filled — keep clean writable blank line for manual use
  if (filledList.length === 0) {
    return (
      <div className={boxClass}>
        तसेच अर्जदार / वडील / आजोबा / इतर नातेवाईक यांच्या{' '}
        <span className="border-b border-dotted border-slate-700 px-2">
          ____________________
        </span>{' '}
        (कागदपत्र / महसूल पुरावा) वर{' '}
        <span className="font-bold underline text-slate-950 px-1">
          ____________________
        </span>{' '}
        असे नाव आहे तरी{' '}
        <span className="font-bold underline text-slate-950 px-1">
          ____________________
        </span>{' '}
        व{' '}
        <span className="font-bold underline text-slate-950 px-1">
          ____________________
        </span>{' '}
        ही दोन्ही नावे एकाच व्यक्तीची आहेत, दुसऱ्या व्यक्तीची नाहीत. वरीलप्रमाणे आमची वंशावळ असून हे माझेच कुटुंब आहे.
      </div>
    );
  }

  // Case 1: Single discrepancy entry — crisp legal Marathi sentence
  if (filledList.length === 1) {
    const e = filledList[0];
    const beforeDoc = getPersonBeforeDoc(e.personRelation);
    const owner = getPersonOwnerPhrase(e.personRelation);
    const oldVal = (e.oldName || '').trim() || '____________________';
    const newVal = (e.correctName || '').trim() || '____________________';

    return (
      <div className={boxClass}>
        तसेच <span className="font-semibold">{beforeDoc}</span>{' '}
        {renderDocPhrase(e)}{' '}
        <span className="font-bold underline text-slate-950 bg-amber-50 px-1 border-b border-slate-900">
          {oldVal}
        </span>{' '}
        असे नाव नोंदविलेले आहे; तरी{' '}
        <span className="font-bold underline text-slate-950 bg-amber-50 px-1 border-b border-slate-900">
          {oldVal}
        </span>{' '}
        व{' '}
        <span className="font-bold underline text-slate-950 bg-emerald-50 px-1 border-b border-slate-900">
          {newVal}
        </span>{' '}
        ही दोन्ही नावे <span className="font-semibold">{owner}</span> असून ती दुसऱ्या व्यक्तीची नसून एकाच व्यक्तीची आहेत. वरीलप्रमाणे आमची वंशावळ असून हे माझेच कुटुंब आहे.
      </div>
    );
  }

  // Case 2+: Multiple people / multiple documents — crisp numbered Marathi affidavit list
  return (
    <div className={boxClass}>
      <div className="font-semibold mb-1">
        तसेच खालील कागदपत्रांवरील / महसूल पुराव्यांवरील नावातील तफावतीचा खुलासा पुढीलप्रमाणे आहे :-
      </div>
      <div className="space-y-1 pl-1">
        {filledList.map((e, idx) => {
          const beforeDoc = getPersonBeforeDoc(e.personRelation);
          const owner = getPersonOwnerPhrase(e.personRelation);
          const oldVal = (e.oldName || '').trim() || '____________________';
          const newVal = (e.correctName || '').trim() || '____________________';

          return (
            <div key={e.id || idx} className="leading-snug">
              <span className="font-bold mr-1">{toMarathiNumeral(idx + 1)})</span>
              <span className="font-semibold">{beforeDoc}</span>{' '}
              {renderDocPhrase(e)}{' '}
              <span className="font-bold underline text-slate-950 bg-amber-50 px-0.5 border-b border-slate-900">
                {oldVal}
              </span>{' '}
              असे नाव असून{' '}
              <span className="font-bold underline text-slate-950 bg-amber-50 px-0.5 border-b border-slate-900">
                {oldVal}
              </span>{' '}
              व{' '}
              <span className="font-bold underline text-slate-950 bg-emerald-50 px-0.5 border-b border-slate-900">
                {newVal}
              </span>{' '}
              ही दोन्ही नावे <span className="font-semibold">{owner}</span> असून एकाच व्यक्तीची आहेत.
            </div>
          );
        })}
      </div>
      <div className="mt-1">
        वरील सर्व नावे ही दुसऱ्या कोणत्याही व्यक्तीची नसून संबंधित एकाच व्यक्तीची आहेत. वरीलप्रमाणे आमची वंशावळ असून हे माझेच कुटुंब आहे.
      </div>
    </div>
  );
};
