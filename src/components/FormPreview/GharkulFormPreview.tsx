import React from 'react';
import { GharkulFormData } from '../../types/extraForms';
import { getTodayFormatted } from '../../constants/initialData';
import { WatermarkOverlay } from '../WatermarkOverlay';

interface GharkulFormPreviewProps {
  data: GharkulFormData;
  pageNumber: number;
  watermarkText?: string;
  watermarkSubText?: string;
  watermarkColor?: string;
  watermarkOpacity?: number;
  watermarkFontSize?: number;
  watermarkRotation?: number;
  watermarkEnabled?: boolean;
  isWatermarkRemoved?: boolean;
}

const F: React.FC<{ v?: string; w?: string }> = ({ v, w = 'min-w-[85px]' }) => (
  <span className={`inline-block border-b border-dotted border-black px-1 font-bold text-black ${w} text-center`}>
    {v?.trim() || '\u00A0'}
  </span>
);

const PageShell: React.FC<{
  children: React.ReactNode;
  wmProps: Omit<GharkulFormPreviewProps, 'data' | 'pageNumber'>;
  footer: string;
}> = ({ children, wmProps, footer }) => (
  <div className="a4-page relative bg-white text-black p-9 sm:p-11 text-[12.5px] leading-relaxed flex flex-col justify-between border border-slate-300 print:border-0 print:shadow-none print:p-8 m-auto overflow-hidden font-devanagari">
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
    <div className="relative z-10 flex-1">{children}</div>
    <div className="relative z-10 text-right text-[10px] text-slate-500 border-t border-slate-300 pt-1 mt-3">
      {footer}
    </div>
  </div>
);

const SHABARI_CHECKLIST = [
  'विहित नमुन्यातील संपूर्ण भरलेला अर्ज',
  'सक्षम अधिकाऱ्याने दिलेला जातीचा दाखला',
  'तलाठी / तहसीलदार यांचा उत्पन्नाचा दाखला',
  'रहिवासी दाखला (किमान १५ वर्षे)',
  'ग्रामपंचायत नमुना क्र. ८-अ उतारा / जागेचा दाखला',
  'पक्के घर नसल्याबाबत ग्रामपंचायत दाखला',
  'रेशनकार्डची झेरॉक्स प्रत',
  'आधारकार्डची झेरॉक्स प्रत',
  'बँक पासबुकच्या पहिल्या पानाची प्रत',
  'मतदान ओळखपत्राची प्रत',
  'दारिद्र्य रेषेखालील दाखला / गुणांक प्रत',
  'कुटुंबासमवेत कच्च्या घराचा फोटो',
  'स्थळ पंचनामा प्रत',
  'ग्रामसभा ठराव प्रत',
  'यापूर्वी घरकुल लाभ न घेतल्याचा दाखला',
  'बांधकामासाठी जागा उपलब्धतेचा दाखला',
  'प्राधान्यक्रम यादीतील नावाचा दाखला',
  'स्वयंघोषणापत्र / हमीपत्र',
  'भाडेकरू असल्यास घरमालकाचा दाखला (लागू असल्यास)',
  'दिव्यांग / विधवा / आपत्तीग्रस्त दाखला (लागू असल्यास)',
];

export const GharkulFormPreview: React.FC<GharkulFormPreviewProps> = ({
  data,
  pageNumber,
  ...wmProps
}) => {
  const gp = data.gramPanchayat?.trim() || data.village?.trim();
  const village = data.village?.trim();
  const taluka = data.taluka?.trim();
  const district = data.district?.trim();
  const dateStr =
    data.isAutoDateEnabled !== false
      ? getTodayFormatted()
      : data.date?.trim() || getTodayFormatted();

  /* ---------------- RAMAI / SHABARI 5-PAGE COMPLETION BUNDLE ---------------- */
  if (data.formType === 'ramai_5page') {
    const label = `${data.schemeName || 'घरकुल योजना'} — पान ${pageNumber} / ५`;

    if (pageNumber === 1) {
      return (
        <PageShell wmProps={wmProps} footer={label}>
          <div className="border-2 border-black p-5 space-y-3">
            <div className="text-center border-b-2 border-black pb-2">
              <div className="font-bold text-xs">{data.schemeName} — सन {data.sanctionYear}</div>
              <h1 className="text-lg font-black">अंतिम हप्ता नजरपाहणी अहवाल व पावती</h1>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12px]">
              <div><b>लाभार्थी नाव :</b> <F v={data.beneficiaryName} w="min-w-[160px]" /></div>
              <div><b>नोंदणी क्र. :</b> <F v={data.regNumber} w="min-w-[120px]" /></div>
              <div><b>ग्रामपंचायत :</b> <F v={gp} w="min-w-[155px]" /></div>
              <div><b>मौजे / गाव :</b> <F v={village} w="min-w-[140px]" /></div>
              <div><b>तालुका :</b> <F v={taluka} w="min-w-[155px]" /></div>
              <div><b>जिल्हा :</b> <F v={district} w="min-w-[140px]" /></div>
            </div>

            <table className="w-full border-collapse text-[11.5px] mt-2">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-black px-2 py-1 w-10">क्र.</th>
                  <th className="border border-black px-2 py-1 text-left">बांधकामाचा टप्पा / तपशील</th>
                  <th className="border border-black px-2 py-1 w-28">स्थिती</th>
                  <th className="border border-black px-2 py-1 w-28">रक्कम (₹)</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['१', 'जोते / पाया बांधकाम', data.stage1Amount],
                  ['२', 'भिंती व खिडक्या / दरवाजे स्तर', data.stage2Amount],
                  ['३', 'लिंटल व स्लॅब / छत काम', data.stage3Amount],
                  ['४', 'प्लॅस्टर, फरशी व रंगकाम', data.stage4Amount],
                  ['५', 'शौचालय बांधकाम व वापर', data.stage5Amount],
                ].map(([no, title, amt]) => (
                  <tr key={no}>
                    <td className="border border-black px-2 py-1.5 text-center font-bold">{no}</td>
                    <td className="border border-black px-2 py-1.5">{title}</td>
                    <td className="border border-black px-2 py-1.5 text-center">पूर्ण</td>
                    <td className="border border-black px-2 py-1.5 text-right">{amt || '\u00A0'}</td>
                  </tr>
                ))}
                <tr className="font-black bg-slate-50">
                  <td colSpan={3} className="border border-black px-2 py-1.5 text-right">
                    एकूण मूल्यांकन / खर्च (₹)
                  </td>
                  <td className="border border-black px-2 py-1.5 text-right">
                    {data.valuationAmount || '\u00A0'}
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="border border-black p-3 space-y-1.5 text-[12px]">
              <div className="font-black underline">रक्कम मिळाल्याची पावती</div>
              <p>
                मी लाभार्थी <F v={data.beneficiaryName} w="min-w-[180px]" /> बँक{' '}
                <F v={data.bankName} w="min-w-[120px]" /> खाते क्र.{' '}
                <F v={data.bankAccount} w="min-w-[120px]" /> याद्वारे अंतिम हप्ता रुपये{' '}
                <F v={data.lastInstallmentAmount} w="min-w-[90px]" /> प्राप्त झाले / मिळण्यास पात्र आहे.
              </p>
            </div>

            <div className="pt-8 grid grid-cols-3 gap-4 text-center text-[11px] font-bold">
              <div className="border-t border-black pt-1">लाभार्थी स्वाक्षरी</div>
              <div className="border-t border-black pt-1">ग्रामसेवक / ग्रामविकास अधिकारी</div>
              <div className="border-t border-black pt-1">तांत्रिक सहाय्यक / अभियंता</div>
            </div>
          </div>
        </PageShell>
      );
    }

    if (pageNumber === 2) {
      return (
        <PageShell wmProps={wmProps} footer={label}>
          <div className="border-2 border-black p-7 space-y-5 leading-[1.9] text-justify">
            <h1 className="text-center text-xl font-black underline underline-offset-8 pb-2">
              बांधकाम पूर्णत्वाचा व मूल्यांकन दाखला
            </h1>
            <p className="indent-8">
              प्रमाणित करण्यात येते की, मौजे <F v={village} w="min-w-[110px]" /> ग्रामपंचायत{' '}
              <F v={gp} w="min-w-[110px]" /> ता. <F v={taluka} w="min-w-[95px]" /> जि.{' '}
              <F v={district} w="min-w-[95px]" /> येथील <b>{data.schemeName}</b> अंतर्गत मंजूर
              लाभार्थी श्री./श्रीमती <F v={data.beneficiaryName} w="min-w-[200px]" /> यांचे घरकुल
              बांधकाम प्रत्यक्ष स्थळ पाहणी करून पूर्ण झाल्याची खात्री करण्यात आली आहे.
            </p>
            <div className="grid grid-cols-2 gap-3 p-4 border border-black bg-slate-50 text-[12.5px]">
              <div><b>एकूण क्षेत्रफळ :</b> {data.houseAreaSqft || '२६९.००'} चौ.फूट (किमान २६९ चौ.फूट)</div>
              <div><b>मूल्यांकन रक्कम :</b> ₹ {data.valuationAmount || '____________'}</div>
              <div><b>छताचा प्रकार :</b> {data.roofType}</div>
              <div><b>भिंती / फरशी :</b> {data.wallType} / {data.floorType}</div>
              <div><b>शौचालय स्थिती :</b> {data.toiletStatus}</div>
              <div><b>मंजुरी वर्ष :</b> {data.sanctionYear}</div>
            </div>
            <div className="pt-16 flex justify-between items-end">
              <div>
                <div><b>ठिकाण :</b> <F v={village} w="min-w-[110px]" /></div>
                <div className="mt-1"><b>दिनांक :</b> <F v={dateStr} w="min-w-[110px]" /></div>
              </div>
              <div className="text-center w-64 border-t border-black pt-1 font-bold text-xs">
                कनिष्ठ अभियंता / तांत्रिक सहाय्यक<br />पंचायत समिती <F v={taluka} w="min-w-[90px]" />
              </div>
            </div>
          </div>
        </PageShell>
      );
    }

    if (pageNumber === 3) {
      return (
        <PageShell wmProps={wmProps} footer={label}>
          <div className="border-2 border-black p-8 space-y-6 leading-[2] text-justify">
            <h1 className="text-center text-2xl font-black underline underline-offset-8 pb-2">
              भौतिक पूर्णत्व दाखला
            </h1>
            <p className="indent-8">
              मी खाली स्वाक्षरी करणारा अधिकारी / ग्रामसेवक प्रमाणित करतो की,{' '}
              <b>{data.schemeName}</b> (सन {data.sanctionYear}) अंतर्गत लाभार्थी श्री./श्रीमती{' '}
              <F v={data.beneficiaryName} w="min-w-[210px]" /> रा. मौजे{' '}
              <F v={village} w="min-w-[110px]" /> ता. <F v={taluka} w="min-w-[95px]" /> जि.{' '}
              <F v={district} w="min-w-[95px]" /> यांचे घरकुल व शौचालय बांधकाम भौतिकदृष्ट्या १००% पूर्ण
              झालेले असून ते राहण्यास योग्य आहे.
            </p>
            <p className="indent-8">
              सदर घरकुलाचे क्षेत्रफळ किमान २६९.०० चौ.फूट इतके असून शासकीय निकषानुसार रंगकाम व घरकुल
              योजनेचे नाव दर्शनी भागावर नोंदविलेले आहे.
            </p>
            <div className="pt-20 grid grid-cols-2 gap-8 text-center font-bold text-xs">
              <div className="border-t border-black pt-2">ग्रामसेवक / ग्रामविकास अधिकारी</div>
              <div className="border-t border-black pt-2">गट विकास अधिकारी / प्रतिनिधी</div>
            </div>
          </div>
        </PageShell>
      );
    }

    if (pageNumber === 4) {
      return (
        <PageShell wmProps={wmProps} footer={label}>
          <div className="border-2 border-black p-7 space-y-6 leading-[1.9] text-justify">
            <h1 className="text-center text-xl font-black underline underline-offset-8 pb-1">
              सरपंच / ग्रामसेवक दाखला व ताबा पावती
            </h1>
            <p className="indent-8">
              ग्रामपंचायत कार्यालय <F v={gp} w="min-w-[140px]" /> ता. <F v={taluka} w="min-w-[100px]" />{' '}
              जि. <F v={district} w="min-w-[100px]" /> यांच्या वतीने दाखला देण्यात येतो की, लाभार्थी
              श्री./श्रीमती <F v={data.beneficiaryName} w="min-w-[210px]" /> यांचे{' '}
              <b>{data.schemeName}</b> अंतर्गत घरकुल बांधकाम पूर्ण झाले असून त्यांनी कुटुंबासह प्रत्यक्ष
              राहण्यास सुरुवात केली आहे.
            </p>
            <div className="pt-10 border-t-2 border-dashed border-black space-y-3">
              <h2 className="text-center font-black text-base underline">ताबा पावती</h2>
              <p className="indent-8">
                मी लाभार्थी <F v={data.beneficiaryName} w="min-w-[210px]" /> आज दिनांक{' '}
                <F v={dateStr} w="min-w-[100px]" /> रोजी माझ्या पूर्ण झालेल्या घरकुलाचा प्रत्यक्ष ताबा
                घेतला असून मी कुटुंबासह या घरात राहत आहे.
              </p>
            </div>
            <div className="pt-14 grid grid-cols-3 gap-4 text-center text-xs font-bold">
              <div className="border-t border-black pt-1.5">लाभार्थी सही</div>
              <div className="border-t border-black pt-1.5">सरपंच सही व शिक्का</div>
              <div className="border-t border-black pt-1.5">ग्रामसेवक सही व शिक्का</div>
            </div>
          </div>
        </PageShell>
      );
    }

    return (
      <PageShell wmProps={wmProps} footer={label}>
        <div className="border-2 border-black p-6 space-y-5">
          <div className="text-center border-b-2 border-black pb-2">
            <h1 className="text-xl font-black">घरकुल व शौचालय दर्शनी भाग फोटो पेज</h1>
            <div className="text-xs font-bold mt-1">
              लाभार्थी: {data.beneficiaryName || '__________________'} | गाव: {village || '________'} | ता.{' '}
              {taluka || '________'} | जि. {district || '________'}
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <div className="font-black text-sm mb-1.5 text-center">१. पूर्ण झालेल्या घरकुलाचा दर्शनी भाग फोटो</div>
              <div className="h-[310px] border-2 border-dashed border-black flex items-center justify-center bg-slate-50 overflow-hidden">
                {data.houseFrontPhotoUrl ? (
                  <img src={data.houseFrontPhotoUrl} alt="घरकुल फोटो" className="w-full h-full object-contain" />
                ) : (
                  <span className="text-slate-400 font-bold">घरकुल दर्शनी भाग फोटो येथे चिकटवा / अपलोड करा</span>
                )}
              </div>
            </div>
            <div>
              <div className="font-black text-sm mb-1.5 text-center">२. पूर्ण झालेल्या शौचालयाचा फोटो</div>
              <div className="h-[290px] border-2 border-dashed border-black flex items-center justify-center bg-slate-50 overflow-hidden">
                {data.toiletPhotoUrl ? (
                  <img src={data.toiletPhotoUrl} alt="शौचालय फोटो" className="w-full h-full object-contain" />
                ) : (
                  <span className="text-slate-400 font-bold">शौचालय फोटो येथे चिकटवा / अपलोड करा</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </PageShell>
    );
  }

  /* ---------------- SHABARI 12-PAGE COMPLETE PROPOSAL BUNDLE ---------------- */
  const shFooter = `शबरी आदिवासी घरकुल योजना प्रस्ताव संच — पान ${pageNumber} / १२`;

  if (pageNumber === 1 || pageNumber === 2) {
    return (
      <PageShell wmProps={wmProps} footer={shFooter}>
        <div className="border-2 border-black p-5 space-y-2.5 text-[12px]">
          <div className="text-center border-b-2 border-black pb-1.5">
            <div className="text-xs font-bold">आदिवासी विकास विभाग — महाराष्ट्र शासन</div>
            <h1 className="text-lg font-black">
              शबरी आदिवासी घरकुल योजना अर्ज ({pageNumber === 1 ? 'भाग १ : प्रश्न १ ते १०' : 'भाग २ : प्रश्न ११ ते १८'})
            </h1>
          </div>
          {pageNumber === 1 ? (
            <table className="w-full border-collapse">
              <tbody>
                {[
                  ['१', 'अर्जदाराचे पूर्ण नाव', data.beneficiaryName],
                  ['२', 'पूर्ण पत्ता (गाव, पोस्ट, ता., जि.)', [village, taluka, district].filter(Boolean).join(', ')],
                  ['३', 'ग्रामपंचायत', gp],
                  ['४', 'जन्मतारीख / वय', [data.dob, data.age].filter(Boolean).join(' / ')],
                  ['५', 'लिंग व वैवाहिक स्थिती', `${data.gender} / ${data.maritalStatus}`],
                  ['६', 'जात व पोटजात / संवर्ग', [data.caste, data.subCaste, data.category].filter(Boolean).join(' / ')],
                  ['७', 'रेशनकार्ड क्रमांक', data.rationCardNo],
                  ['८', 'कुटुंबातील एकूण सदस्य संख्या', data.familyCount],
                  ['९', 'व्यवसाय', data.occupation],
                  ['१०', 'मोबाईल क्रमांक', data.mobile],
                ].map(([no, q, a]) => (
                  <tr key={no}>
                    <td className="border border-black px-2 py-2.5 w-9 text-center font-bold">{no}</td>
                    <td className="border border-black px-2 py-2.5 w-64 font-bold">{q}</td>
                    <td className="border border-black px-2 py-2.5 font-semibold">{a || '\u00A0'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="space-y-4">
              <table className="w-full border-collapse">
                <tbody>
                  {[
                    ['११', 'दारिद्र्य रेषा क्रमांक / गुणांक', `${data.bplCardNo || ''} ${data.bplScore ? `/ ${data.bplScore}` : ''}`.trim()],
                    ['१२', 'वार्षिक कौटुंबिक उत्पन्न (₹)', data.annualIncome],
                    ['१३', 'स्वतःची जागा आहे का?', data.ownLandStatus],
                    ['१४', 'जागेचा प्लॉट क्र. / क्षेत्र', [data.plotNumber, data.plotAreaSqft].filter(Boolean).join(' / ')],
                    ['१५', 'यापूर्वी घरकुल लाभ घेतला आहे का?', data.prevBenefitStatus],
                    ['१६', 'विशेष प्रवर्ग (दिव्यांग/विधवा/आदिम/आपत्ती)', 'लागू असल्यास टिक करा व दाखला जोडा'],
                    ['१७', 'बँकेचे नाव व शाखा', [data.bankName, data.bankBranch].filter(Boolean).join(', ')],
                    ['१८', 'बँक खाते क्र. व IFSC', [data.bankAccount, data.ifscCode].filter(Boolean).join(' / ')],
                  ].map(([no, q, a]) => (
                    <tr key={no}>
                      <td className="border border-black px-2 py-2.5 w-9 text-center font-bold">{no}</td>
                      <td className="border border-black px-2 py-2.5 w-64 font-bold">{q}</td>
                      <td className="border border-black px-2 py-2.5 font-semibold">{a || '\u00A0'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-[11.5px] leading-relaxed indent-6">
                वरील सर्व माहिती माझ्या व्यक्तिगत माहिती व समजुतीनुसार खरी व बरोबर आहे. ती खोटी
                आढळल्यास मिळालेला लाभ रद्द करून कायदेशीर कारवाईस मी पात्र राहील.
              </p>
              <div className="pt-10 flex justify-between text-xs font-bold">
                <div>दिनांक : <F v={dateStr} w="min-w-[100px]" /> &nbsp; ठिकाण : <F v={village} w="min-w-[100px]" /></div>
                <div>अर्जदाराची सही / अंगठा : __________________</div>
              </div>
            </div>
          )}
        </div>
      </PageShell>
    );
  }

  if (pageNumber === 3) {
    return (
      <PageShell wmProps={wmProps} footer={shFooter}>
        <div className="border-2 border-black p-5 space-y-2">
          <h1 className="text-center text-lg font-black border-b-2 border-black pb-1.5">
            अर्जासोबत जोडावयाच्या २० कागदपत्रांची चेकलिस्ट
          </h1>
          <table className="w-full border-collapse text-[11.5px]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-black px-2 py-1 w-9">क्र.</th>
                <th className="border border-black px-2 py-1 text-left">आवश्यक कागदपत्र</th>
                <th className="border border-black px-2 py-1 w-20">जोडले (✓)</th>
              </tr>
            </thead>
            <tbody>
              {SHABARI_CHECKLIST.map((doc, idx) => (
                <tr key={idx}>
                  <td className="border border-black px-2 py-1 text-center font-bold">{idx + 1}</td>
                  <td className="border border-black px-2 py-1">{doc}</td>
                  <td className="border border-black px-2 py-1 text-center">☐</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </PageShell>
    );
  }

  if (pageNumber === 4) {
    return (
      <PageShell wmProps={wmProps} footer={shFooter}>
        <div className="border-2 border-black p-7 space-y-6 leading-[2]">
          <h1 className="text-center text-xl font-black underline underline-offset-8 pb-2">
            शिफारस प्रमाणपत्र व छाननी समिती अहवाल
          </h1>
          <p className="indent-8 text-justify">
            प्रस्तावित लाभार्थी श्री./श्रीमती <F v={data.beneficiaryName} w="min-w-[210px]" /> रा. मौजे{' '}
            <F v={village} w="min-w-[110px]" /> ग्रा.पं. <F v={gp} w="min-w-[110px]" /> ता.{' '}
            <F v={taluka} w="min-w-[95px]" /> जि. <F v={district} w="min-w-[95px]" /> यांचा शबरी
            आदिवासी घरकुल योजनेचा प्रस्ताव व सर्व कागदपत्रे छाननी समितीमार्फत तपासण्यात आली आहेत. सदर
            लाभार्थी योजनेच्या सर्व अटी व शर्ती पूर्ण करीत असल्याने त्यांच्या प्रस्तावास मंजुरीसाठी
            शिफारस करण्यात येत आहे.
          </p>
          <div className="pt-20 grid grid-cols-3 gap-6 text-center text-xs font-bold">
            <div className="border-t border-black pt-1.5">ग्रामसेवक</div>
            <div className="border-t border-black pt-1.5">सरपंच</div>
            <div className="border-t border-black pt-1.5">गट विकास अधिकारी</div>
          </div>
        </div>
      </PageShell>
    );
  }

  if (pageNumber === 5) {
    return (
      <PageShell wmProps={wmProps} footer={shFooter}>
        <div className="border-2 border-black p-7 space-y-5 leading-[2]">
          <h1 className="text-center text-xl font-black underline underline-offset-8 pb-2">
            अर्जदारास कळवावयाचे पत्र / पोचपावती
          </h1>
          <div>
            प्रति, श्री./श्रीमती <F v={data.beneficiaryName} w="min-w-[240px]" /><br />
            रा. मौजे <F v={village} w="min-w-[120px]" /> ता. <F v={taluka} w="min-w-[100px]" /> जि.{' '}
            <F v={district} w="min-w-[100px]" />
          </div>
          <p className="indent-8 text-justify">
            आपला <b>शबरी आदिवासी घरकुल योजना</b> सन <F v={data.sanctionYear} w="min-w-[80px]" /> चा
            अर्ज या कार्यालयास दिनांक <F v={dateStr} w="min-w-[95px]" /> रोजी प्राप्त झालेला आहे.
            प्रस्तावाची छाननी व मंजुरी याबाबतची पुढील कार्यवाही शासन नियमानुसार करण्यात येईल.
          </p>
          <div className="pt-16 text-right font-bold text-xs">
            प्राप्तकर्ता अधिकारी / ग्रामसेवक स्वाक्षरी व शिक्का
          </div>
        </div>
      </PageShell>
    );
  }

  if (pageNumber === 6) {
    return (
      <PageShell wmProps={wmProps} footer={shFooter}>
        <div className="border-2 border-black p-7 space-y-5 leading-[1.9] text-justify">
          <h1 className="text-center text-xl font-black underline underline-offset-8 pb-2">
            स्थळ पंचनामा
          </h1>
          <p className="indent-8">
            आज दिनांक <F v={dateStr} w="min-w-[95px]" /> रोजी आम्ही पंच ग्रामपंचायत{' '}
            <F v={gp} w="min-w-[110px]" /> ता. <F v={taluka} w="min-w-[95px]" /> जि.{' '}
            <F v={district} w="min-w-[95px]" /> येथे अर्जदार श्री./श्रीमती{' '}
            <F v={data.beneficiaryName} w="min-w-[200px]" /> यांच्या राहत्या जागेची प्रत्यक्ष पाहणी
            केली असता ते सध्या कच्च्या / अपुऱ्या घरात राहत असल्याचे व त्यांच्याकडे पक्के घर नसल्याचे
            निदर्शनास आले.
          </p>
          <div className="pt-12 grid grid-cols-2 gap-6 text-xs font-bold">
            <div>पंच १ नाव व सही : __________________________</div>
            <div>पंच २ नाव व सही : __________________________</div>
            <div>पंच ३ नाव व सही : __________________________</div>
            <div>ग्रामसेवक सही व शिक्का : ____________________</div>
          </div>
        </div>
      </PageShell>
    );
  }

  if (pageNumber === 7) {
    return (
      <PageShell wmProps={wmProps} footer={shFooter}>
        <div className="space-y-4">
          {[
            ['१. यापूर्वी लाभ न घेतल्याचा दाखला', `अर्जदार श्री./श्रीमती ${data.beneficiaryName || '________________'} यांनी किंवा त्यांच्या कुटुंबातील कोणत्याही सदस्याने यापूर्वी कोणत्याही शासकीय घरकुल योजनेचा लाभ घेतलेला नाही.`],
            ['२. प्राधान्यक्रम यादीत नाव असल्याचा दाखला', `मौजे ${village || '________'} येथील घरकुल प्राधान्यक्रम यादीत अर्जदाराचे नाव अनुक्रमांक ${data.prioritySerialNo || '______'} वर समाविष्ट आहे.`],
            ['३. रहिवासी दाखला', `अर्जदार हे मौजे ${village || '________'} ता. ${taluka || '________'} जि. ${district || '________'} येथे मागील ${data.yearsLiving || '१५+'} वर्षांपासून कायमस्वरूपी रहिवासी आहेत.`],
          ].map(([title, body]) => (
            <div key={title} className="border-2 border-black p-5 space-y-3">
              <h2 className="text-center font-black text-base underline">{title}</h2>
              <p className="text-justify leading-[1.8]">{body}</p>
              <div className="pt-6 flex justify-between text-[11px] font-bold">
                <span>दिनांक : {dateStr}</span>
                <span>सरपंच / ग्रामसेवक सही व शिक्का</span>
              </div>
            </div>
          ))}
        </div>
      </PageShell>
    );
  }

  if (pageNumber === 8) {
    return (
      <PageShell wmProps={wmProps} footer={shFooter}>
        <div className="border-2 border-black p-8 space-y-6 leading-[2] text-justify">
          <h1 className="text-center text-xl font-black underline underline-offset-8 pb-2">
            दारिद्र्य रेषा व बेघर असल्याचा दाखला
          </h1>
          <p className="indent-8">
            दाखला देण्यात येतो की, श्री./श्रीमती <F v={data.beneficiaryName} w="min-w-[210px]" /> रा.
            मौजे <F v={village} w="min-w-[110px]" /> ता. <F v={taluka} w="min-w-[95px]" /> जि.{' '}
            <F v={district} w="min-w-[95px]" /> हे दारिद्र्य रेषेखालील / पात्र यादीतील कुटुंब असून
            त्यांचा बीपीएल क्र. <F v={data.bplCardNo} w="min-w-[100px]" /> गुणांक{' '}
            <F v={data.bplScore} w="min-w-[60px]" /> आहे व वार्षिक उत्पन्न ₹{' '}
            <F v={data.annualIncome} w="min-w-[80px]" /> इतके आहे. त्यांच्याकडे स्वतःचे पक्के घर नाही.
          </p>
          <div className="pt-16 flex justify-between text-xs font-bold">
            <div>ठिकाण : <F v={village} w="min-w-[110px]" /></div>
            <div>सरपंच / ग्रामसेवक सही व शिक्का</div>
          </div>
        </div>
      </PageShell>
    );
  }

  if (pageNumber === 9) {
    return (
      <PageShell wmProps={wmProps} footer={shFooter}>
        <div className="border-2 border-black p-6 space-y-5">
          <h1 className="text-center text-xl font-black underline underline-offset-8 pb-2">
            कुटुंबासमवेत कच्च्या घराचा फोटो हमीपत्र
          </h1>
          <div className="h-[340px] border-2 border-dashed border-black bg-slate-50 flex items-center justify-center overflow-hidden">
            {data.familyPhotoUrl ? (
              <img src={data.familyPhotoUrl} alt="कुटुंबासमवेत फोटो" className="w-full h-full object-contain" />
            ) : (
              <span className="text-slate-400 font-bold">कुटुंबासमवेत कच्च्या घराचा फोटो येथे चिकटवा / अपलोड करा</span>
            )}
          </div>
          <p className="text-justify leading-[1.85]">
            मी अर्जदार श्री./श्रीमती <F v={data.beneficiaryName} w="min-w-[210px]" /> हमी देतो/देते की,
            वरील फोटो हा माझा व माझ्या कुटुंबाचा असून आम्ही या कच्च्या घरात वास्तव्यास आहोत.
          </p>
          <div className="pt-10 flex justify-between text-xs font-bold">
            <div>दिनांक : {dateStr}</div>
            <div>अर्जदाराची सही / अंगठा</div>
          </div>
        </div>
      </PageShell>
    );
  }

  if (pageNumber === 10) {
    return (
      <PageShell wmProps={wmProps} footer={shFooter}>
        <div className="border-2 border-black p-8 space-y-6 leading-[2] text-justify">
          <h1 className="text-center text-xl font-black underline underline-offset-8 pb-2">
            ग्रामपंचायत जागा उपलब्धता दाखला
          </h1>
          <p className="indent-8">
            ग्रामपंचायत <F v={gp} w="min-w-[130px]" /> ता. <F v={taluka} w="min-w-[95px]" /> जि.{' '}
            <F v={district} w="min-w-[95px]" /> यांच्याकडून दाखला देण्यात येतो की, अर्जदार श्री./श्रीमती{' '}
            <F v={data.beneficiaryName} w="min-w-[200px]" /> यांच्याकडे घरकुल बांधकामासाठी मौजे{' '}
            <F v={village} w="min-w-[100px]" /> येथे प्लॉट क्र.{' '}
            <F v={data.plotNumber} w="min-w-[70px]" /> क्षेत्र{' '}
            <F v={data.plotAreaSqft} w="min-w-[80px]" /> चौ.फूट इतकी निर्विवाद जागा उपलब्ध आहे.
          </p>
          <div className="pt-16 grid grid-cols-2 gap-8 text-center text-xs font-bold">
            <div className="border-t border-black pt-1.5">सरपंच सही व शिक्का</div>
            <div className="border-t border-black pt-1.5">ग्रामसेवक सही व शिक्का</div>
          </div>
        </div>
      </PageShell>
    );
  }

  if (pageNumber === 11) {
    return (
      <PageShell wmProps={wmProps} footer={shFooter}>
        <div className="border-2 border-black p-6 space-y-4">
          <h1 className="text-center text-lg font-black border-b-2 border-black pb-2">
            कुटुंब रेशनकार्ड सदस्य तक्ता व लाभ पडताळणी
          </h1>
          <div className="text-xs font-bold">
            अर्जदार : {data.beneficiaryName || '__________________'} | रेशनकार्ड क्र. :{' '}
            {data.rationCardNo || '______________'}
          </div>
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-black px-2 py-1.5 w-10">क्र.</th>
                <th className="border border-black px-2 py-1.5 text-left">कुटुंबातील सदस्याचे पूर्ण नाव</th>
                <th className="border border-black px-2 py-1.5 w-32">पूर्वी घरकुल लाभ?</th>
                <th className="border border-black px-2 py-1.5 w-28">शेरा</th>
              </tr>
            </thead>
            <tbody>
              {data.rationMembers.map((m, idx) => (
                <tr key={m.id}>
                  <td className="border border-black px-2 py-2.5 text-center font-bold">{idx + 1}</td>
                  <td className="border border-black px-2 py-2.5 font-semibold">{m.name || '\u00A0'}</td>
                  <td className="border border-black px-2 py-2.5 text-center">{m.prevBenefit || '\u00A0'}</td>
                  <td className="border border-black px-2 py-2.5">{m.remark || '\u00A0'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="pt-10 text-right text-xs font-bold">
            ग्रामसेवक / तपासणी अधिकारी सही व शिक्का
          </div>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell wmProps={wmProps} footer={shFooter}>
      <div className="space-y-6">
        <div className="border-2 border-black p-6 space-y-4 leading-[1.9] text-justify">
          <h2 className="text-center text-lg font-black underline">
            पक्के घर नसल्याबाबत दाखला
          </h2>
          <p className="indent-8">
            दाखला देण्यात येतो की, अर्जदार श्री./श्रीमती <F v={data.beneficiaryName} w="min-w-[200px]" />{' '}
            रा. मौजे <F v={village} w="min-w-[100px]" /> ता. <F v={taluka} w="min-w-[95px]" /> जि.{' '}
            <F v={district} w="min-w-[95px]" /> यांच्या किंवा त्यांच्या कुटुंबातील कोणाच्याही नावावर
            ग्रामपंचायत हद्दीत पक्के घर नोंद नाही.
          </p>
          <div className="pt-8 text-right text-xs font-bold">सरपंच / ग्रामसेवक सही व शिक्का</div>
        </div>

        <div className="border-2 border-black p-6 space-y-4 leading-[1.9] text-justify">
          <h2 className="text-center text-lg font-black underline">
            भाडेकरू असल्याचा दाखला (लागू असल्यास)
          </h2>
          <p className="indent-8">
            मी घरमालक श्री./श्रीमती <F v={data.houseOwnerName} w="min-w-[180px]" /> रा.{' '}
            <F v={village} w="min-w-[100px]" /> लिहून देतो की, माझे घर क्र.{' '}
            <F v={data.houseNo} w="min-w-[60px]" /> हे अर्जदार{' '}
            <F v={data.beneficiaryName} w="min-w-[180px]" /> यांना सन{' '}
            <F v={data.rentFromYear} w="min-w-[60px]" /> पासून मासिक भाडे ₹{' '}
            <F v={data.monthlyRent} w="min-w-[60px]" /> प्रमाणे राहण्यास दिलेले आहे.
          </p>
          <div className="pt-8 flex justify-between text-xs font-bold">
            <span>घरमालकाची सही</span>
            <span>ग्रामसेवक सही व शिक्का</span>
          </div>
        </div>
      </div>
    </PageShell>
  );
};
