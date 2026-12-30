import React from 'react';
import { ShoksandeshData } from '../../types/extraForms';
import { getTodayFormatted } from '../../constants/initialData';
import { WatermarkOverlay } from '../WatermarkOverlay';

interface ShoksandeshPreviewProps {
  data: ShoksandeshData;
  watermarkText?: string;
  watermarkSubText?: string;
  watermarkColor?: string;
  watermarkOpacity?: number;
  watermarkFontSize?: number;
  watermarkRotation?: number;
  watermarkEnabled?: boolean;
  isWatermarkRemoved?: boolean;
}

const ShoksandeshCard: React.FC<{ data: ShoksandeshData }> = ({ data }) => {
  const layout = data.layout;
  const isLandscape = data.orientation === 'landscape';
  const isSix = layout === 6;
  const isFour = layout === 4;
  const isTwo = layout === 2;

  const borderClass =
    data.borderStyle === 'double_ornate'
      ? 'border-[3px] border-double border-black outline outline-1 outline-black -outline-offset-[5px]'
      : data.borderStyle === 'corner_frame'
      ? 'border-2 border-black'
      : data.borderStyle === 'single'
      ? 'border-2 border-black'
      : 'border border-black';

  const mournersList = data.mourners.map((m) => m.trim()).filter(Boolean);
  const displayMourners = mournersList.length > 0 ? mournersList : ['____________', '____________'];

  const footerText = [
    data.footerVillage || data.topVillage,
    data.footerTaluka ? `ता. ${data.footerTaluka}` : '',
    data.footerDistrict ? `जि. ${data.footerDistrict}` : '',
  ]
    .filter(Boolean)
    .join(', ');

  const photoFilter = `${data.photoGrayscale ? 'grayscale(100%) ' : ''}contrast(${data.photoContrast}%) brightness(${data.photoBrightness}%)`;

  const titleSize = isLandscape
    ? isSix ? 'text-[19px]' : isFour ? 'text-[22px]' : isTwo ? 'text-[30px]' : 'text-[40px]'
    : isSix ? 'text-[22px]' : isFour ? 'text-[26px]' : isTwo ? 'text-[34px]' : 'text-[48px]';
  const nameSize = isLandscape
    ? isSix ? 'text-[12.5px]' : isFour ? 'text-[14.5px]' : isTwo ? 'text-[19px]' : 'text-[25px]'
    : isSix ? 'text-[14px]' : isFour ? 'text-[16px]' : isTwo ? 'text-[21px]' : 'text-[28px]';
  const bodySize = isLandscape
    ? isSix ? 'text-[8.5px] leading-[1.26]' : isFour ? 'text-[9.5px] leading-[1.28]' : isTwo ? 'text-[12px] leading-[1.45]' : 'text-[14.5px] leading-[1.55]'
    : isSix ? 'text-[9px] leading-[1.32]' : isFour ? 'text-[10.5px] leading-[1.38]' : isTwo ? 'text-[13px] leading-[1.55]' : 'text-[16px] leading-[1.7]';
  const photoBoxSize = isLandscape
    ? isSix ? 'w-[48px] h-[58px]' : isFour ? 'w-[58px] h-[68px]' : isTwo ? 'w-[96px] h-[116px]' : 'w-[126px] h-[150px]'
    : isSix ? 'w-[58px] h-[70px]' : isFour ? 'w-[72px] h-[88px]' : isTwo ? 'w-[100px] h-[122px]' : 'w-[140px] h-[170px]';
  const padClass = isLandscape
    ? isSix ? 'p-2' : isFour ? 'p-2.5' : isTwo ? 'p-4' : 'p-6'
    : isSix ? 'p-2.5' : isFour ? 'p-3.5' : isTwo ? 'p-5' : 'p-9';

  return (
    <div
      className={`relative w-full h-full bg-white text-black ${borderClass} ${padClass} flex flex-col justify-between overflow-hidden`}
      style={{ fontFamily: `"${data.fontFamily}", "Noto Serif Devanagari", sans-serif` }}
    >
      {/* Corner ornaments for corner_frame & double_ornate */}
      {(data.borderStyle === 'corner_frame' || data.borderStyle === 'double_ornate') && (
        <>
          <span className="absolute top-1 left-1.5 text-[11px] leading-none">✽</span>
          <span className="absolute top-1 right-1.5 text-[11px] leading-none">✽</span>
          <span className="absolute bottom-1 left-1.5 text-[11px] leading-none">✽</span>
          <span className="absolute bottom-1 right-1.5 text-[11px] leading-none">✽</span>
        </>
      )}

      {/* Top village & date */}
      <div className={`flex justify-between items-center font-bold border-b border-black pb-0.5 ${isSix ? 'text-[8px]' : isFour ? 'text-[9.5px]' : 'text-[12px]'}`}>
        <span>{data.topVillage || 'गाव : _________'}</span>
        <span>
          {data.isAutoDateEnabled !== false
            ? `दि. ${getTodayFormatted()}`
            : data.topDate?.trim() || `दि. ${getTodayFormatted()}`}
        </span>
      </div>

      {/* Ornate Heading */}
      <div className="text-center my-0.5">
        <div
          className={`${titleSize} font-black leading-none tracking-wide text-black`}
          style={{ fontFamily: `"${data.headingFontFamily}", "Yatra One", serif` }}
        >
          {data.heading || 'शोकसंदेश'}
        </div>
        <div className="flex items-center justify-center gap-1.5 mt-0.5">
          <span className="h-[1.5px] w-8 bg-black"></span>
          <span className={isSix ? 'text-[8px]' : 'text-[10px]'}>✽</span>
          <span className="h-[1.5px] w-8 bg-black"></span>
        </div>
      </div>

      {/* Photo + Deceased Info */}
      <div className={`flex flex-col items-center text-center ${data.photoUrl ? 'gap-1' : isSix ? 'gap-1.5 my-1' : isFour ? 'gap-2 my-1.5' : isTwo ? 'gap-2.5 my-2' : 'gap-4 my-3'}`}>
        {data.photoUrl && (
          <div
            className={`${photoBoxSize} border-2 border-black p-0.5 bg-white flex items-center justify-center overflow-hidden shrink-0`}
          >
            <img
              src={data.photoUrl}
              alt="फोटो"
              className="w-full h-full object-cover"
              style={{ filter: photoFilter }}
            />
          </div>
        )}

        <div className={`${bodySize} font-bold`}>{data.introLine}</div>
        <div
          className={`${nameSize} font-black leading-tight px-2 ${data.photoUrl ? 'py-0.5' : isSix ? 'py-1' : 'py-1.5'} border-y border-black w-full`}
          style={{ fontFamily: `"${data.headingFontFamily}", "Rozha One", serif` }}
        >
          {data.deceasedName || 'कै. ______________________'}
        </div>
        <div className={`${bodySize} px-1`}>
          {data.deathDayDate && <span><b>{data.deathDayDate}</b> </span>}
          {data.deathTime && <span>रोजी {data.deathTime} </span>}
          {data.age && <span>(वय <b>{data.age}</b> वर्षे) </span>}
          <span>{data.prayerLine}</span>
        </div>
      </div>

      {/* Ritual Section */}
      <div className="text-center mt-1 pt-1 border-t border-dashed border-black">
        <div className={`font-black ${isSix ? 'text-[9.5px]' : isFour ? 'text-[11px]' : isTwo ? 'text-[14px]' : 'text-[18px]'}`}>
          ━━ ✽ {data.ritualTitle || 'यांचा दशक्रिया विधी'} ✽ ━━
        </div>
        <div className={`${bodySize} mt-0.5`}>
          {data.ritualDayDate ? <b>{data.ritualDayDate}</b> : 'वार दिनांक : ____________'}{' '}
          {data.ritualTime && <span>| वेळ : <b>{data.ritualTime}</b></span>}
          {data.ritualPlace && <div>ठिकाण : <b>{data.ritualPlace}</b></div>}
        </div>
      </div>

      {/* Mourners */}
      <div className="text-center mt-1 pt-1 border-t border-black">
        <div className={`font-black ${isSix ? 'text-[9px]' : isFour ? 'text-[10.5px]' : isTwo ? 'text-[13px]' : 'text-[17px]'}`}>
          ✽ {data.mournersHeading || 'आपले शोकाकुल'} ✽
        </div>
        <div className={`grid grid-cols-2 gap-x-2 gap-y-0.5 mt-0.5 ${isSix ? 'text-[8px]' : isFour ? 'text-[9.5px]' : isTwo ? 'text-[12px]' : 'text-[15px]'} font-semibold`}>
          {displayMourners.map((m, i) => (
            <div key={i} className="truncate">
              {m}
            </div>
          ))}
        </div>
        <div className={`font-black mt-1 ${isSix ? 'text-[9px]' : isFour ? 'text-[10.5px]' : isTwo ? 'text-[13.5px]' : 'text-[17px]'}`}>
          ✽ {data.familyGroupLine || 'समस्त ____ परिवार'} ✽
        </div>
        {data.extraEventLine?.trim() && (
          <div className={`${bodySize} font-bold mt-0.5 border-t border-dotted border-black pt-0.5`}>
            {data.extraEventLine}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className={`text-center font-bold border-t border-black pt-0.5 mt-0.5 ${isSix ? 'text-[7.5px]' : isFour ? 'text-[9px]' : 'text-[11px]'}`}>
        {footerText || 'गाव : _________ , ता. _________ , जि. _________'}
      </div>
    </div>
  );
};

export const ShoksandeshPreview: React.FC<ShoksandeshPreviewProps> = ({
  data,
  ...wmProps
}) => {
  const count = data.layout;
  const isLandscape = data.orientation === 'landscape';
  const gridClass = isLandscape
    ? count === 1
      ? 'grid-cols-1 grid-rows-1'
      : count === 2
      ? 'grid-cols-2 grid-rows-1'
      : count === 4
      ? 'grid-cols-2 grid-rows-2'
      : 'grid-cols-3 grid-rows-2'
    : count === 1
    ? 'grid-cols-1 grid-rows-1'
    : count === 2
    ? 'grid-cols-1 grid-rows-2'
    : count === 4
    ? 'grid-cols-2 grid-rows-2'
    : 'grid-cols-2 grid-rows-3';

  return (
    <div
      className={`a4-page ${isLandscape ? 'a4-landscape' : ''} relative bg-white text-black p-4 print:p-3 m-auto overflow-hidden border border-slate-300 print:border-0 print:shadow-none`}
      style={
        isLandscape
          ? { width: '297mm', minHeight: '210mm', height: '210mm' }
          : { width: '210mm', minHeight: '297mm' }
      }
    >
      <WatermarkOverlay
        text={wmProps.watermarkText}
        subText={wmProps.watermarkSubText}
        color={wmProps.watermarkColor}
        opacity={wmProps.watermarkOpacity}
        fontSize={wmProps.watermarkFontSize}
        rotation={wmProps.watermarkRotation}
        enabled={wmProps.watermarkEnabled}
        isRemoved={wmProps.isWatermarkRemoved}
      />

      <div
        className={`relative z-10 w-full h-full grid ${gridClass} ${
          data.showCutLines && count > 1 ? 'gap-3' : 'gap-2'
        }`}
        style={{ height: isLandscape ? 'calc(210mm - 16mm)' : 'calc(297mm - 8mm)' }}
      >
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className={`relative h-full w-full ${
              data.showCutLines && count > 1
                ? 'p-1.5 border border-dashed border-slate-500'
                : ''
            }`}
          >
            {data.showCutLines && count > 1 && idx === 0 && (
              <span className="absolute -top-2.5 left-1 text-[8px] font-bold text-slate-500 bg-white px-0.5 print:text-slate-600">
                ✂
              </span>
            )}
            <ShoksandeshCard data={data} />
          </div>
        ))}
      </div>
    </div>
  );
};
