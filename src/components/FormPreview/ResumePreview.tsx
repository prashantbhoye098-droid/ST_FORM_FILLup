import React from 'react';
import { ResumeData } from '../../types/extraForms';
import { WatermarkOverlay } from '../WatermarkOverlay';

interface ResumePreviewProps {
  data: ResumeData;
  watermarkText?: string;
  watermarkSubText?: string;
  watermarkColor?: string;
  watermarkOpacity?: number;
  watermarkFontSize?: number;
  watermarkRotation?: number;
  watermarkEnabled?: boolean;
  isWatermarkRemoved?: boolean;
}

export const ResumePreview: React.FC<ResumePreviewProps> = ({
  data,
  watermarkText,
  watermarkSubText,
  watermarkColor,
  watermarkOpacity,
  watermarkFontSize,
  watermarkRotation,
  watermarkEnabled,
  isWatermarkRemoved,
}) => {
  const accent = data.accentColor || '#000000';

  const borderClass =
    data.borderStyle === 'double'
      ? 'border-[4px] border-double'
      : data.borderStyle === 'simple'
      ? 'border-[1.5px] border-solid'
      : 'border-[2.5px] border-solid';

  const bodyTextCls =
    data.fontSize === 'compact'
      ? 'text-[11.5px] leading-[1.45]'
      : data.fontSize === 'large'
      ? 'text-[13.5px] leading-[1.6]'
      : 'text-[12.5px] leading-[1.52]';

  const headingTextCls =
    data.fontSize === 'compact'
      ? 'text-[12px]'
      : data.fontSize === 'large'
      ? 'text-[14px]'
      : 'text-[13px]';

  const titleTextCls =
    data.fontSize === 'compact'
      ? 'text-[19px]'
      : data.fontSize === 'large'
      ? 'text-[23px]'
      : 'text-[21px]';

  const nonEmptySkills = (data.computerSkills || []).map((s) => s.trim()).filter(Boolean);
  const eduRows = data.educationRows && data.educationRows.length > 0 ? data.educationRows : [];

  const personalRows: Array<{ label: string; value: string }> = [
    { label: 'Mother Name', value: data.motherName },
    { label: 'Father Name', value: data.fatherName },
    { label: 'Date of Birth', value: data.dob },
    { label: 'Gender', value: data.gender },
    { label: 'Marital Status', value: data.maritalStatus },
    { label: 'Nationality', value: data.nationality },
    { label: 'Religion', value: data.religion },
    { label: 'Caste', value: data.caste },
    { label: 'Languages', value: data.languages },
    { label: 'Address', value: data.personalAddress },
  ];

  const displaySignatureName = (data.signatureName || data.fullName || '').trim();
  const hasPhotoBox = Boolean(data.photoUrl || data.showPhotoBox);
  const showSportSection = Boolean(data.sportSkillTitle?.trim() || data.sportSkillDetails?.trim());
  const showExtraSection = Boolean(data.extraSkillsText?.trim());

  const dateDisplay = data.date?.trim() ? data.date.trim() : '/    /';

  return (
    <div
      className="a4-page relative bg-white text-black mx-auto box-border overflow-hidden select-none"
      style={{
        width: '210mm',
        minHeight: '297mm',
        maxHeight: '297mm',
        padding: '10mm 9mm',
        fontFamily: '"Calibri", "Noto Sans Devanagari", "Mukta", Arial, sans-serif',
      }}
    >
      {/* Outer A4 Border Frame matching classic Indian Resume PDF */}
      <div
        className={`relative w-full h-full min-h-[277mm] flex flex-col justify-between px-[10mm] py-[7mm] box-border ${borderClass}`}
        style={{ borderColor: accent }}
      >
        <div className="space-y-3">
          {/* Top Centered Title */}
          <div className="text-center pb-1">
            <h1
              className={`${titleTextCls} font-extrabold uppercase tracking-[0.06em]`}
              style={{ color: accent }}
            >
              {data.title?.trim() || 'RESUME'}
            </h1>
          </div>

          {/* Header: Applicant Info (Left) + Passport Photo Box (Right) */}
          <div className="flex items-start justify-between gap-4">
            <div className={`flex-1 min-w-0 space-y-1.5 pt-1 ${bodyTextCls}`}>
              <div className="font-bold text-[15px] leading-snug text-black break-words">
                {data.fullName?.trim() || '__________________________'}
              </div>
              <div className="font-bold text-black break-words">
                <span>Mobile No. :- </span>
                <span className="font-semibold">{data.mobile?.trim() || '______________'}</span>
              </div>
              <div className="font-bold text-black break-words">
                <span>Email ID :- </span>
                <span
                  className={data.email?.trim() ? 'underline font-semibold' : 'font-semibold'}
                  style={data.email?.trim() ? { color: accent === '#000000' ? '#1d4ed8' : accent } : undefined}
                >
                  {data.email?.trim() || '_______________________'}
                </span>
              </div>
              {data.address?.trim() && (
                <div className="font-bold text-black break-words">
                  <span>Address :- </span>
                  <span className="font-normal">{data.address.trim()}</span>
                </div>
              )}
            </div>

            {hasPhotoBox && (
              <div
                className={`shrink-0 w-[29mm] h-[36mm] overflow-hidden flex items-center justify-center bg-white ${
                  data.photoUrl
                    ? 'border-[1.5px] border-solid p-[1px]'
                    : 'border-[1.5px] border-dashed border-slate-500'
                } ${data.photoShape === 'rounded' ? 'rounded-md' : ''}`}
                style={data.photoUrl ? { borderColor: accent } : undefined}
              >
                {data.photoUrl ? (
                  <img
                    src={data.photoUrl}
                    alt="Passport Photo"
                    className={`w-full h-full object-cover object-top ${
                      data.photoShape === 'rounded' ? 'rounded-[4px]' : ''
                    }`}
                  />
                ) : (
                  <div className="text-center text-[10px] font-bold text-slate-500 px-1 leading-tight">
                    Passport Size
                    <br />
                    Photo
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Thick Horizontal Divider */}
          <div
            className="w-full h-[2.5px]"
            style={{ backgroundColor: accent }}
          />

          {/* Career Objective */}
          <section className="space-y-1">
            <h2
              className={`${headingTextCls} font-extrabold uppercase tracking-wide`}
              style={{ color: accent }}
            >
              {data.careerObjectiveHeading?.trim() || 'CAREER OBJECTIVE:-'}
            </h2>
            <p className={`${bodyTextCls} text-black text-justify indent-[12mm] whitespace-pre-line`}>
              {data.careerObjective?.trim() || '___________________________________________________________'}
            </p>
          </section>

          {/* Academic Qualification Table */}
          <section className="space-y-1.5 pt-0.5">
            <h2
              className={`${headingTextCls} font-extrabold uppercase tracking-wide`}
              style={{ color: accent }}
            >
              {data.educationHeading?.trim() || 'ACADEMIC QUALIFICATION:-'}
            </h2>
            <table
              className={`w-full border-collapse ${bodyTextCls} text-black`}
              style={{ borderColor: accent }}
            >
              <thead>
                <tr>
                  <th
                    className="border px-1.5 py-1.5 text-center font-bold w-[10%]"
                    style={{ borderColor: accent }}
                  >
                    Sr.
                    <br />
                    No.
                  </th>
                  <th
                    className="border px-2 py-1.5 text-center font-bold w-[24%]"
                    style={{ borderColor: accent }}
                  >
                    Class/Degree
                  </th>
                  <th
                    className="border px-2 py-1.5 text-center font-bold w-[28%]"
                    style={{ borderColor: accent }}
                  >
                    Board/University
                  </th>
                  <th
                    className="border px-2 py-1.5 text-center font-bold w-[18%]"
                    style={{ borderColor: accent }}
                  >
                    Year
                  </th>
                  <th
                    className="border px-2 py-1.5 text-center font-bold w-[20%]"
                    style={{ borderColor: accent }}
                  >
                    Division/Percentage
                  </th>
                </tr>
              </thead>
              <tbody>
                {eduRows.map((row, idx) => (
                  <tr key={row.id || idx} className="align-middle">
                    <td
                      className="border px-1.5 py-1.5 text-center font-semibold"
                      style={{ borderColor: accent }}
                    >
                      {idx + 1}.
                    </td>
                    <td
                      className="border px-2 py-1.5 text-left min-h-[24px] break-words"
                      style={{ borderColor: accent }}
                    >
                      {row.degree?.trim() || '\u00A0'}
                    </td>
                    <td
                      className="border px-2 py-1.5 text-center break-words"
                      style={{ borderColor: accent }}
                    >
                      {row.board?.trim() || '\u00A0'}
                    </td>
                    <td
                      className="border px-2 py-1.5 text-center break-words"
                      style={{ borderColor: accent }}
                    >
                      {row.year?.trim() || '\u00A0'}
                    </td>
                    <td
                      className="border px-2 py-1.5 text-center font-medium break-words"
                      style={{ borderColor: accent }}
                    >
                      {row.percentage?.trim() || '\u00A0'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Computer Skills (toggleable ON/OFF) */}
          {data.showComputerSkills !== false && (
            <section className="space-y-0.5 pt-0.5">
              <h2
                className={`${headingTextCls} font-bold`}
                style={{ color: accent }}
              >
                {data.computerSkillsHeading?.trim() || 'Computer Skill:-'}
              </h2>
              <ul className={`pl-6 space-y-0.5 ${bodyTextCls} text-black`}>
                {nonEmptySkills.length > 0 ? (
                  nonEmptySkills.map((skill, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="shrink-0 font-bold leading-snug">➤</span>
                      <span className="break-words">{skill}</span>
                    </li>
                  ))
                ) : (
                  <li className="flex items-start gap-2 text-slate-400">
                    <span className="shrink-0 font-bold leading-snug">➤</span>
                    <span>______________________</span>
                  </li>
                )}
              </ul>
            </section>
          )}

          {/* Sport Skills (matches PDF layout cleanly) */}
          {showSportSection && (
            <section className="space-y-0.5">
              <h2
                className={`${headingTextCls} font-bold`}
                style={{ color: accent }}
              >
                {data.sportSkillsHeading?.trim() || 'Sport Skill:-'}{' '}
                {data.sportSkillTitle?.trim() && (
                  <span className="text-black font-bold">{data.sportSkillTitle.trim()}</span>
                )}
              </h2>
              {data.sportSkillDetails?.trim() && (
                <p className={`pl-8 ${bodyTextCls} text-black whitespace-pre-line`}>
                  {data.sportSkillDetails.trim()}
                </p>
              )}
            </section>
          )}

          {/* Optional Experience / Strengths */}
          {showExtraSection && (
            <section className="space-y-0.5">
              <h2
                className={`${headingTextCls} font-bold`}
                style={{ color: accent }}
              >
                {data.extraSkillsHeading?.trim() || 'Experience / Strengths:-'}
              </h2>
              <p className={`pl-6 ${bodyTextCls} text-black whitespace-pre-line`}>
                {data.extraSkillsText.trim()}
              </p>
            </section>
          )}

          {/* Personal Details */}
          <section className="space-y-1.5 pt-0.5">
            <h2
              className={`${headingTextCls} font-extrabold uppercase tracking-wide`}
              style={{ color: accent }}
            >
              {data.personalHeading?.trim() || 'PERSONAL DETAILS:-'}
            </h2>
            <table className={`w-full ${bodyTextCls} text-black`}>
              <tbody>
                {personalRows.map((row) => (
                  <tr key={row.label} className="align-top">
                    <td className="py-[2.5px] pr-3 w-[44%] font-medium text-black">
                      {row.label}
                    </td>
                    <td className="py-[2.5px] pr-2 w-[3%] font-bold text-center">:</td>
                    <td className="py-[2.5px] w-[53%] font-normal text-black break-words">
                      {row.value?.trim() || '____________________'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Declaration */}
          <section className="space-y-1 pt-1">
            <h2
              className={`${headingTextCls} font-extrabold uppercase tracking-wide`}
              style={{ color: accent }}
            >
              {data.declarationHeading?.trim() || 'DECLARATION'}
            </h2>
            <p className={`${bodyTextCls} text-black indent-[12mm]`}>
              {data.declarationText?.trim() ||
                'I hereby declare that the above information is true to the best of my knowledge.'}
            </p>
          </section>
        </div>

        {/* Footer: Date, Place & Signature / Name */}
        <div className={`pt-4 flex items-end justify-between gap-4 ${bodyTextCls} text-black`}>
          <div className="space-y-2.5">
            <div className="font-medium">
              <span className="inline-block w-[16mm]">Date :-</span>
              <span className="font-semibold tracking-wide">{dateDisplay}</span>
            </div>
            <div className="font-medium">
              <span className="inline-block w-[16mm]">Place :-</span>
              <span className="font-semibold">{data.place?.trim() || '________________'}</span>
            </div>
          </div>

          <div className="text-center min-w-[46mm] flex flex-col items-center">
            {data.signatureImageUrl && (
              <img
                src={data.signatureImageUrl}
                alt="Signature"
                className="max-h-[14mm] max-w-[42mm] object-contain mb-1"
              />
            )}
            <div className="font-bold text-[13px] text-black border-t border-transparent pt-0.5">
              {displaySignatureName || '______________________'}
            </div>
          </div>
        </div>
      </div>

      {/* Watermark Overlay (removed automatically after payment / active subscription) */}
      <WatermarkOverlay
        text={watermarkText}
        subText={watermarkSubText}
        color={watermarkColor}
        opacity={watermarkOpacity}
        fontSize={watermarkFontSize}
        rotation={watermarkRotation}
        enabled={watermarkEnabled}
        isRemoved={isWatermarkRemoved}
      />
    </div>
  );
};
