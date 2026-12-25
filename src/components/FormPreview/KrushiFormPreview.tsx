import React from 'react';
import {
  KrushiFormData,
  getCoOwnerPagination,
  getPikVimaPagination,
} from '../../types/extraForms';
import { getTodayFormatted } from '../../constants/initialData';
import { WatermarkOverlay } from '../WatermarkOverlay';

interface KrushiFormPreviewProps {
  data: KrushiFormData;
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

const F: React.FC<{ v?: string; w?: string }> = ({ v, w = 'min-w-[90px]' }) => (
  <span
    className={`inline-block border-b border-dotted border-black px-1 font-bold text-black ${w} text-center leading-tight`}
  >
    {v?.trim() || '\u00A0'}
  </span>
);

const PageShell: React.FC<{
  children: React.ReactNode;
  wmProps: Omit<KrushiFormPreviewProps, 'data' | 'pageNumber'>;
  footer?: string;
}> = ({ children, wmProps, footer }) => (
  <div className="a4-page relative bg-white text-black p-10 sm:p-12 text-[13px] leading-relaxed flex flex-col justify-between border border-slate-300 print:border-0 print:shadow-none print:p-9 m-auto overflow-hidden font-devanagari">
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
    {footer && (
      <div className="relative z-10 text-right text-[10px] text-slate-500 border-t border-slate-300 pt-1.5 mt-4">
        {footer}
      </div>
    )}
  </div>
);

export const KrushiFormPreview: React.FC<KrushiFormPreviewProps> = ({
  data,
  pageNumber,
  ...wmProps
}) => {
  const village = data.village?.trim();
  const post = data.postOffice?.trim() || village;
  const taluka = data.taluka?.trim();
  const district = data.district?.trim();
  const officePlace = data.officePlace?.trim() || taluka;
  const receiverTypeLabel = data.receiverType === 'district' ? 'जिल्हा' : 'तालुका';
  const receiverName = (
    data.receiverName ??
    data.receiverCustomText ??
    (data.receiverType === 'district' ? data.receiverDistrict : data.receiverTaluka) ??
    ''
  ).trim();
  const receiverTaluka =
    (data.receiverType === 'taluka' ? data.receiverName : '')?.trim() ||
    data.receiverTaluka?.trim() ||
    '';
  const receiverDistrict =
    (data.receiverType === 'district' ? data.receiverName : '')?.trim() ||
    data.receiverDistrict?.trim() ||
    '';
  const place = data.place?.trim() || village;
  const isAutoDate = data.isAutoDateEnabled !== false;
  const dateStr = isAutoDate ? getTodayFormatted() : data.date?.trim() || getTodayFormatted();

  /* 1. ट्रॅक्टर व औजारे हमीपत्र */
  if (data.formType === 'tractor_hamipatr') {
    return (
      <PageShell wmProps={wmProps} footer="कृषी यांत्रिकीकरण — ट्रॅक्टर व अवजारे हमीपत्र">
        <div className="border-2 border-black p-6 space-y-4">
          <h1 className="text-center text-2xl font-black tracking-wide border-b-2 border-black pb-2">
            हमीपत्र
          </h1>

          <div className="space-y-1.5 text-[13px] pt-1">
            <div>
              <b>लिहून देणार :-</b> श्री / श्रीमती <F v={data.applicantName} w="min-w-[260px]" />
            </div>
            <div className="pl-20">
              मौजे <F v={village} w="min-w-[140px]" /> ता. <F v={taluka} w="min-w-[110px]" /> जि.{' '}
              <F v={district} w="min-w-[110px]" />
            </div>
            <div className="pt-1">
              <b>लिहून घेणार :-</b> कृषी विभाग, {receiverTypeLabel}{' '}
              <F v={receiverName} w="min-w-[140px]" />
            </div>
          </div>

          <div className="text-justify space-y-3 leading-[1.9] pt-2">
            <p>
              मी श्री / श्रीमती <F v={data.applicantName} w="min-w-[240px]" /> मु. पो.{' '}
              <F v={post} w="min-w-[130px]" /> तालुका <F v={taluka} w="min-w-[100px]" /> जिल्हा{' '}
              <F v={district} w="min-w-[100px]" /> असे हमीपत्र देतो / देते की,
            </p>
            <p className="indent-8">
              माझ्याकडे मौजे <F v={village} w="min-w-[120px]" /> या गावात भूमापन / गट क्रमांक{' '}
              <F v={data.gatNumber || data.surveyNumber} w="min-w-[90px]" /> द्वारे स्वमालकीची जमीन
              आहे. मला माझ्या शेतात सुधारणा करण्यासाठी कृषी यांत्रिकीकरण अंतर्गत कृषी विभागाच्या{' '}
              <b>WWW.MAHADBT</b> या संकेतस्थळावर विविध बाबींसाठी अर्ज केलेला आहे. त्यानुसार सोडत
              (लॉटरी) पद्धतीने शासनाने माझी <F v={data.componentName} w="min-w-[160px]" /> या
              औजाराची / ट्रॅक्टरची निवड झालेली आहे. त्यानुसार मी सदरच्या औजाराची / ट्रॅक्टरची खरेदी
              केलेली आहे.
            </p>
            <p className="indent-8">
              कृषी यांत्रिकीकरण अंतर्गत कृषी विभागाच्या सन{' '}
              <F v={data.prevYearRange} w="min-w-[100px]" /> अंतर्गत{' '}
              <F v={data.componentName} w="min-w-[130px]" /> या औजारासाठी / ट्रॅक्टरसाठी रुपये{' '}
              <F v={data.subsidyAmount} w="min-w-[90px]" /> अनुदान यापूर्वी मला प्राप्त झालेले आहे /
              नाही. तसेच मला चालू आर्थिक वर्षात <b>रुपये एक लाखापेक्षा जास्त</b> अनुदान प्राप्त झाले
              नाही. तसेच चालू आर्थिक वर्षात <b>३ पेक्षा जास्त</b> औजारांसाठी अनुदान प्राप्त झालेले
              नाही. ही बाब सत्यप्रतिज्ञेवर लिहून देत आहे.
            </p>
            <p className="indent-8">
              अनुदानावर प्राप्त ट्रॅक्टर / औजारे चालू स्थितीत ठेवणे आणि त्यांची देखभाल व दुरुस्ती
              करण्याची जबाबदारी माझी राहील. तसेच सदर ट्रॅक्टरची <b>६ वर्ष पर्यंत</b> विक्री करणार
              नाही किंवा ट्रॅक्टरचलित औजारांची <b>३ वर्ष पर्यंत</b> विक्री करणार नाही व अन्य व्यक्तीस
              हस्तांतरित करणार नाही.
            </p>
            <p className="indent-8">
              उपरोक्त माहिती खोटी आढळल्यास किंवा भविष्यात सदर औजारे / ट्रॅक्टरची विक्री किंवा
              हस्तांतरण केलेले आढळल्यास शासनाकडून मिळालेले सर्व अनुदान मी शासनास एकरकमी परत
              करण्याची हमी देत आहे. सदरची वसुली <b>जमीन महसूल अधिनियम १९६६</b> नुसार करण्यास माझी
              कसलीही हरकत राहणार नाही.
            </p>
            <p className="indent-8">
              तसेच नैसर्गिक आपत्ती व इतर कारणांमुळे सदरच्या औजाराचे / ट्रॅक्टरचे नुकसान झाल्यास मी
              शासनास नुकसान भरपाई मागणार नाही.
            </p>
          </div>

          <div className="pt-8 flex justify-between items-end">
            <div className="space-y-1.5">
              <div>
                <b>स्थळ :-</b> <F v={place} w="min-w-[130px]" />
              </div>
              <div>
                <b>दिनांक :-</b> <F v={dateStr} w="min-w-[130px]" />
              </div>
            </div>
            <div className="text-left space-y-2 w-[230px]">
              <div>
                <b>लाभार्थ्याची सही :-</b> _______________
              </div>
              <div>
                <b>नाव :-</b> <F v={data.applicantName} w="min-w-[165px]" />
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-dashed border-black grid grid-cols-2 gap-4 text-[12px]">
            <div className="space-y-1.5">
              <div>
                <b>समक्ष साक्षीदार १) नाव :</b> <F v={data.witness1Name} w="min-w-[120px]" />
              </div>
              <div>
                <b>पत्ता :</b> <F v={data.witness1Address} w="min-w-[170px]" />
              </div>
              <div className="pt-2">सही : _______________________</div>
            </div>
            <div className="space-y-1.5">
              <div>
                <b>साक्षीदार २) नाव :</b> <F v={data.witness2Name} w="min-w-[140px]" />
              </div>
              <div>
                <b>पत्ता :</b> <F v={data.witness2Address} w="min-w-[170px]" />
              </div>
              <div className="pt-2">सही : _______________________</div>
            </div>
          </div>
        </div>
      </PageShell>
    );
  }

  /* 2. एकत्रित कुटुंब ट्रॅक्टर औजार हमीपत्र */
  if (data.formType === 'joint_tractor_hamipatr') {
    return (
      <PageShell wmProps={wmProps} footer="एकत्रित कुटुंब ट्रॅक्टर औजार हमीपत्र">
        <div className="p-4 space-y-6">
          <h1 className="text-center text-3xl font-black tracking-wide underline underline-offset-8 pb-2">
            हमीपत्र
          </h1>

          <div className="space-y-1 text-[14px] pt-2">
            <div>प्रति,</div>
            <div className="font-bold">मा. तालुका कृषी अधिकारी,</div>
            <div>
              तालुका कृषी अधिकारी कार्यालय, <F v={officePlace} w="min-w-[130px]" />
            </div>
            <div>
              ता. <F v={receiverTaluka || taluka} w="min-w-[110px]" /> जि.{' '}
              <F v={receiverDistrict || district} w="min-w-[110px]" />
            </div>
          </div>

          <div className="pl-12 space-y-1.5 text-[14px]">
            <div>
              <b>ट्रॅक्टर धारकाचे नाव :</b> <F v={data.applicantName} w="min-w-[260px]" />
            </div>
            <div>
              <b>राहणार :</b>{' '}
              <F
                v={[village, taluka ? `ता. ${taluka}` : '', district ? `जि. ${district}` : '']
                  .filter(Boolean)
                  .join(', ')}
                w="min-w-[290px]"
              />
            </div>
            {data.tractorNumber && (
              <div>
                <b>ट्रॅक्टर क्र. :</b> <F v={data.tractorNumber} w="min-w-[180px]" />
              </div>
            )}
            <div className="pt-2 text-justify leading-relaxed">
              <b>विषय :</b> एकत्रित कुटुंबातील ट्रॅक्टरधारक असून, सदर औजारासाठी कृषी विभागाच्या
              कोणत्याही योजनेअंतर्गत यापूर्वी लाभ घेतलेला नसून भविष्यातही पुन्हा लाभ न घेण्याबाबत
              हमीपत्र.
            </div>
          </div>

          <div className="text-[14px] leading-[2] text-justify space-y-4 pt-2">
            <div>महोदय,</div>
            <p className="indent-10">
              मी खाली सही करणारा / करणारी असे लेखी हमीपत्र देतो / देते की, मी एकत्रित कुटुंबात राहत
              असून आमच्या कुटुंबाच्या नावावर ट्रॅक्टर उपलब्ध आहे. सदर ट्रॅक्टर माझ्या नावावर
              नोंदणीकृत आहे. तसेच, कृषी विभागाच्या विविध शासकीय योजनांतर्गत सदर ट्रॅक्टरशी संबंधित{' '}
              <b>
                {data.componentName || 'ब्लोअर / पलटी नांगर / रोटाव्हेटर / ट्रॉली'}
              </b>{' '}
              औजारासाठी मी आजपर्यंत कोणत्याही प्रकारच्या अनुदानाचा लाभ घेतलेला नाही. तसेच भविष्यातही
              सदर औजारासाठी माझ्या स्वतःच्या नावाने अथवा एकत्रित कुटुंबातील इतर कोणत्याही सदस्याच्या
              नावाने पुन्हा अनुदानाचा लाभ घेणार नाही. वरील दिलेली सर्व माहिती माझ्या माहितीनुसार खरी
              व बरोबर आहे. सदर माहिती खोटी अथवा चुकीची आढळल्यास शासन नियमानुसार होणाऱ्या कार्यवाहीस
              मी स्वतः जबाबदार राहील, याची मला पूर्ण जाणीव आहे.
            </p>
            <p className="indent-10">तरी सदर हमीपत्र आपल्या कार्यालयात सादर करीत आहे.</p>
          </div>

          <div className="pt-12 flex justify-between items-start text-[14px]">
            <div className="space-y-1.5">
              <div>
                <b>ठिकाण :</b> <F v={place} w="min-w-[130px]" />
              </div>
              <div>
                <b>दिनांक :</b> <F v={dateStr} w="min-w-[130px]" />
              </div>
            </div>
            <div className="w-[260px] space-y-3">
              <div className="text-center font-black text-base pb-8">आपला / आपली विश्वासू,</div>
              <div>
                ट्रॅक्टर धारकाची सही : ________________
              </div>
              <div>
                ट्रॅक्टर धारकाचे पूर्ण नाव : <F v={data.applicantName} w="min-w-[120px]" />
              </div>
              <div>
                मोबाईल क्रमांक : <F v={data.mobile} w="min-w-[140px]" />
              </div>
            </div>
          </div>
        </div>
      </PageShell>
    );
  }

  /* 3. यंत्र / औजार घटक बदलाबाबत प्रतिज्ञापत्र */
  if (data.formType === 'change_component_affidavit') {
    return (
      <PageShell wmProps={wmProps} footer="यंत्र/औजार घटक बदलाबाबत प्रतिज्ञापत्र">
        <div className="p-4 space-y-5">
          <div className="flex justify-between items-baseline border-b-2 border-black pb-2">
            <div className="w-24"></div>
            <h1 className="text-2xl font-black tracking-wide">प्रतिज्ञापत्र</h1>
            <div className="text-[12px] font-bold">
              दिनांक : <F v={dateStr} w="min-w-[85px]" />
            </div>
          </div>

          <div className="space-y-1 text-[14px]">
            <div>प्रति,</div>
            <div className="font-black text-base">मा. तालुका कृषी अधिकारी,</div>
            <div className="font-bold">
              <F v={officePlace} w="min-w-[140px]" /> ता.{' '}
              <F v={receiverTaluka || taluka} w="min-w-[110px]" /> जि.{' '}
              <F v={receiverDistrict || district} w="min-w-[110px]" />
            </div>
          </div>

          <div className="text-[14px] leading-[2] text-justify space-y-4 pt-2">
            <p>
              <b>प्रतिज्ञापत्र लिहून देणार :-</b> श्री. / श्रीमती{' '}
              <F v={data.applicantName} w="min-w-[230px]" /> पत्ता{' '}
              <F v={village} w="min-w-[110px]" /> ता. <F v={taluka} w="min-w-[90px]" /> जि.{' '}
              <F v={district} w="min-w-[90px]" />
            </p>
            <p className="indent-10">
              कारणे प्रतिज्ञापत्र लिहून देणार आज दिनांक <F v={dateStr} w="min-w-[95px]" /> रोजी मी
              लिहून देतो / देते की, माझी मौजे <F v={village} w="min-w-[110px]" /> ता.{' '}
              <F v={taluka} w="min-w-[95px]" /> जि. <F v={district} w="min-w-[95px]" /> येथे गट
              नंबर <F v={data.gatNumber || data.surveyNumber} w="min-w-[70px]" /> क्षेत्र{' '}
              <F v={data.areaHectare} w="min-w-[70px]" /> पोट खराबा क्षेत्र{' '}
              <F v={data.potKharaba} w="min-w-[60px]" /> आकार{' '}
              <F v={data.assessment} w="min-w-[60px]" /> रुपये पैसे अशी शेतजमीन आहे.
            </p>
            <p className="indent-10">
              तरी सदर शेतजमिनीवर महाराष्ट्र शासन कृषी विभागामार्फत सन{' '}
              <F v={data.financialYear} w="min-w-[75px]" /> या आर्थिक वर्षात प्रतिज्ञापत्र लिहून
              देणार यांच्या अर्जानुसार <F v={data.schemeName} w="min-w-[150px]" /> योजनेतून{' '}
              <F v={data.oldComponentName} w="min-w-[140px]" /> या घटकासाठी निवड झाली असून मला
              माझ्या गरजेनुसार <F v={data.oldComponentName} w="min-w-[130px]" /> या घटकाऐवजी{' '}
              <F v={data.newComponentName} w="min-w-[140px]" /> या घटकाची गरज असून मला सदर यंत्र /
              औजार खरेदीसाठी अनुमती द्यावी व सदर यंत्र / औजारासाठी किंवा शासन निर्णयाप्रमाणे जे
              अनुदान देय असेल ते अनुदान मला मान्य राहील व भविष्यात मी जास्तीचे दायित्व मागणार नाही.
              माझी कुठल्याही प्रकारची हरकत व तक्रार नाही.
            </p>
            <p className="indent-10">
              सदर योजनेतील <F v={data.newComponentName} w="min-w-[140px]" /> या घटकाचे अनुदान
              प्रतिज्ञापत्र लिहून देणार यांचे नावे मंजूर करण्यात यावे. त्याबाबत भविष्यात कुठल्याही
              प्रकारे वाद अगर तक्रार निर्माण करणार नाही.
            </p>
            <p className="indent-10">
              वरील प्रतिज्ञापत्रातील संपूर्ण माहिती ही बरोबर व खरी असून ती खोटी किंवा चुकीची आढळून
              आल्यास <b>भा.द.वि. संहितेतील कलम १९९, २००, १९३(२)</b> मधील तरतुदीतील शिक्षेस आम्ही
              पात्र राहू व सदर गुन्हा हा फौजदारी स्वरूपाचा आहे याची आम्हाला जाणीव आहे म्हणून माझी सही
              साक्षीदारांचे समक्ष केली आहे.
            </p>
          </div>

          <div className="pt-12 flex justify-end">
            <div className="text-center space-y-6 w-[280px]">
              <div className="font-black text-base">प्रतिज्ञापत्र लिहून घेणार / देणार</div>
              <div>
                श्री. <F v={data.applicantName} w="min-w-[190px]" />
              </div>
              <div className="text-xs">
                गाव <F v={village} w="min-w-[85px]" /> ता. <F v={taluka} w="min-w-[75px]" /> जि.{' '}
                <F v={district} w="min-w-[75px]" />
              </div>
            </div>
          </div>

          <div className="pt-8 space-y-3 text-[13px]">
            <div>
              <b>साक्षीदार १) नाव श्री.</b> <F v={data.witness1Name} w="min-w-[170px]" /> गाव{' '}
              <F v={data.witness1Address} w="min-w-[110px]" /> सही ________________
            </div>
            <div>
              <b>साक्षीदार २) नाव श्री.</b> <F v={data.witness2Name} w="min-w-[170px]" /> गाव{' '}
              <F v={data.witness2Address} w="min-w-[110px]" /> सही ________________
            </div>
          </div>
        </div>
      </PageShell>
    );
  }

  /* 4. कांदाचाळ उभारणी हमीपत्र व बंधपत्र (३ पाने) */
  if (data.formType === 'onion_storage_bundle') {
    if (pageNumber === 1) {
      return (
        <PageShell wmProps={wmProps} footer="कांदाचाळ उभारणी — प्रपत्र-२ (पान १ / ३)">
          <div className="border-2 border-black p-6 space-y-3 text-[12.5px] leading-[1.75] text-justify">
            <div className="text-center space-y-1">
              <div className="inline-block border-2 border-black px-6 py-0.5 font-black text-sm">
                प्रपत्र - २
              </div>
              <h1 className="text-2xl font-black pt-1">हमीपत्र</h1>
            </div>
            <div>
              मी/आम्ही, श्री./श्रीमती <F v={data.applicantName} w="min-w-[290px]" /> मु.पो.{' '}
              <F v={post} w="min-w-[120px]" /> ता. <F v={taluka} w="min-w-[100px]" /> जि.{' '}
              <F v={district} w="min-w-[100px]" /> हमीपत्र लिहून देतो/देते की,
            </div>
            <ol className="list-decimal pl-5 space-y-2">
              <li>
                सन <F v={data.financialYear} w="min-w-[75px]" /> मध्ये मी/आम्ही सर्व्हे नं./गट नं.{' '}
                <F v={data.gatNumber || data.surveyNumber} w="min-w-[75px]" /> गाव{' '}
                <F v={village} w="min-w-[95px]" /> तालुका <F v={taluka} w="min-w-[85px]" /> मध्ये{' '}
                <F v={data.onionCapacityMT} w="min-w-[60px]" /> मे.टन क्षमतेची कांदाचाळ उभारणीसाठी
                प्रकल्प प्रस्ताव महाडीबीटी पोर्टलद्वारे तालुका कृषी अधिकारी यांच्याकडे सादर करीत
                आहे/आहोत. माझ्याकडे/आमच्याकडे कांदा पिकाखाली एकूण{' '}
                <F v={data.onionAreaHectare} w="min-w-[55px]" /> हे. क्षेत्र आहे. मी/आम्ही किंवा
                माझ्या/आमच्या कुटुंबातील इतर व्यक्तींनी कांदाचाळ उभारणी या घटकासाठी यापूर्वी
                कुठल्याही शासकीय योजनेमधून अर्थसहाय्य घेतलेले नाही.
              </li>
              <li>
                मी/आम्ही कांदाचाळ उभारणी घटकाच्या शासनाने निर्गमित केलेल्या मार्गदर्शक सूचना/तांत्रिक
                निकषानुसार प्रकल्प पूर्ण करील/करू.
              </li>
              <li>कांदाचाळीचा दुरुपयोग होणार नाही याची संपूर्ण जबाबदारी माझी/आमची राहील.</li>
              <li>
                कांदाचाळीची नैसर्गिक आपत्ती अथवा इतर कारणांनी नुकसान झाल्यास शासनाकडे नुकसान भरपाई
                मागणार नाही.
              </li>
              <li>
                अर्थसहाय्य मंजूर करणाऱ्या अधिकाऱ्याच्या पूर्व परवानगीशिवाय मी/आम्ही संपूर्ण प्रकल्पाची
                किंवा त्याच्या काही भागाची जागा बदलणार नाही किंवा प्रकल्पाच्या लक्षणीय भागाची
                विल्हेवाट लावणार नाही.
              </li>
              <li>
                प्रकल्पाच्या कामकाजाची कोणत्याही वेळेस तपासणी करणे व त्यासाठी प्रकल्पाच्या आवारात
                प्रवेश करणे यासाठी मला/आम्हास अर्थसहाय्य मंजूर करणारे अधिकारी, अनुदान अदा करणारे
                अधिकारी, राज्य शासन व त्यांनी प्राधिकृत केलेली व्यक्ती यांना प्रतिबंध करणार नाही
                तसेच त्यांनी या प्रकल्पाशी संबंधित कागदपत्रे, नोंदवह्या, पुस्तके व हिशोबाच्या
                कागदपत्रांची तपासणी करण्यासाठी व त्याच्या प्रती देण्यास प्रतिबंध करणार नाही.
              </li>
              <li>
                यदाकदाचित माझ्या/आमच्याकडून खोटी, चुकीची किंवा अपूर्ण माहिती दिल्याचे आढळून आल्यास,{' '}
                <b>कमी खर्चाचे कांदाचाळ उभारणी</b> या घटकाअंतर्गत कोणत्याही अटी व शर्तीचा भंग केल्यास
                तसेच दिलेल्या अनुदानाचा गैरवापर केल्याचे आढळून आल्यास मला दिलेल्या अर्थसहाय्याची पूर्ण
                रक्कम अथवा त्याचा हिस्सा वार्षिक व्याजासह वसूल करू शकतील याची मला/आम्हाला जाणीव आहे.
              </li>
              <li>
                शासनाने वेळोवेळी निर्धारित केलेल्या अटी व शर्ती माझ्यावर/आमच्यावर बंधनकारक राहतील.
                प्रकल्पाच्या ठिकाणी नामफलक लावून (प्रपत्र-७) त्यावर ठळक अक्षरात कृषी विभाग व मंडळाच्या
                लोगोसह <b>“एकात्मिक फलोत्पादन विकास अभियानांतर्गत महाराष्ट्र राज्य फलोत्पादन आणि औषधी
                वनस्पती मंडळाच्या अर्थसहाय्याने”</b> शेतकऱ्याचे नाव, प्रकल्प खर्च आणि प्रकल्प क्षमता
                असा मजकूर नमूद करू याची मी/आम्ही हमी देतो.
              </li>
              <li>
                उपरोक्त योजनेअंतर्गत मिळणाऱ्या अर्थसहाय्याचा प्रकार हा प्रोत्साहनात्मक असल्यामुळे देय
                किंवा उपलब्ध होणारे अनुदान मला/आम्हास मान्य असेल व त्यासाठी मी न्यायालयात कोणत्याही
                प्रकारचा दावा दाखल करणार नाही.
              </li>
            </ol>
          </div>
        </PageShell>
      );
    }

    if (pageNumber === 2) {
      return (
        <PageShell wmProps={wmProps} footer="कांदाचाळ उभारणी — प्रपत्र-२ साक्षीदार (पान २ / ३)">
          <div className="border-2 border-black p-8 space-y-6 text-[13.5px] leading-[1.9] text-justify">
            <div>
              <b>१०)</b> वरीलप्रमाणे सादर केलेली माहिती खरी व बरोबर असून ती खोटी व चुकीची आढळून
              आल्यास मला अदा करण्यात आलेल्या अर्थसहाय्याची पूर्ण रक्कम अथवा त्याचा हिस्सा अर्थसहाय्य
              अदा केल्याच्या दिनांकापासून जिल्हा अधीक्षक कृषी अधिकारी निर्धारित करतील त्या दराने व
              पद्धतीने वार्षिक व्याजासह वसूल करू शकतील. याची मला/आम्हास जाणीव असून ते
              माझ्या/आमच्यावर बंधनकारक राहील.
            </div>

            <div className="pt-12 flex justify-end">
              <div className="text-center space-y-1.5 w-[260px]">
                <div className="font-black">लाभार्थ्याची स्वाक्षरी / लाभार्थ्यांच्या स्वाक्षऱ्या</div>
                <div className="text-xs">(नाव व पत्त्यासह)</div>
                <div className="pt-6 border-b border-dotted border-black font-bold">
                  {data.applicantName || '\u00A0'}
                </div>
              </div>
            </div>

            <div className="pt-4 font-bold">वरीलप्रमाणे सादर केलेली माहिती खरी आहे.</div>

            <div className="space-y-5 pt-2">
              <div className="space-y-1.5">
                <div>
                  <b>साक्षीदार क्र. १ :</b> <F v={data.witness1Name} w="min-w-[260px]" />
                </div>
                <div>
                  पत्ता : <F v={data.witness1Address} w="min-w-[210px]" /> स्वाक्षरी : ________________
                </div>
              </div>
              <div className="space-y-1.5">
                <div>
                  <b>साक्षीदार क्र. २ :</b> <F v={data.witness2Name} w="min-w-[260px]" />
                </div>
                <div>
                  पत्ता : <F v={data.witness2Address} w="min-w-[210px]" /> स्वाक्षरी : ________________
                </div>
              </div>
            </div>

            <div className="pt-12 text-center font-black text-sm border-t border-dashed border-slate-500">
              (तालुका कृषी अधिकारी यांनी पूर्वसंमती पत्र देण्यापूर्वी लाभार्थ्याने पोर्टलवर अपलोड केल्याची खात्री करावी.)
            </div>
          </div>
        </PageShell>
      );
    }

    return (
      <PageShell wmProps={wmProps} footer="कांदाचाळ उभारणी — प्रपत्र-३ बंधपत्र (पान ३ / ३)">
        <div className="border-2 border-black p-8 space-y-6 text-[13.5px] leading-[1.95] text-justify">
          <div className="text-center space-y-1.5">
            <div className="inline-block border-2 border-black px-6 py-0.5 font-black text-sm">
              प्रपत्र - ३
            </div>
            <h1 className="text-2xl font-black">बंधपत्र</h1>
            <div className="font-bold text-sm">(पूर्वसंमती पत्र घेताना शेतकऱ्याने भरून द्यावयाचे बंधपत्र)</div>
          </div>

          <p className="pt-4">
            मी/आम्ही श्री./श्रीमती/मेसर्स <F v={data.applicantName} w="min-w-[250px]" /> मु.पो.{' '}
            <F v={post} w="min-w-[120px]" /> ता. <F v={taluka} w="min-w-[110px]" /> जि.{' '}
            <F v={district} w="min-w-[110px]" /> या बंधपत्राद्वारे लिहून देतो की, पूर्वसंमती पत्र
            घेतेवेळी <F v={data.onionCapacityMT} w="min-w-[75px]" /> मे.टन क्षमतेची कांदाचाळ उभारणी
            या घटकांच्या मार्गदर्शक सूचना, अटी/शर्ती, आराखडा, तांत्रिक निकष अंदाजपत्रक इ. बाबी
            मला/आम्हाला समजावून सांगण्यात आलेल्या आहेत. पूर्वसंमती पत्रासोबत आराखडा, तांत्रिक निकष
            अंदाजपत्रक इत्यादी बाबी मला/आम्हाला प्राप्त झालेल्या आहेत. मी/आम्ही उपरोक्त मार्गदर्शक
            सूचना, अटी/शर्ती, आराखडा, तांत्रिक निकष या बाबींनुसार प्रकल्पाचे काम पूर्ण करील/करू.
            उपरोक्त बाबींनुसार मी/आम्ही प्रकल्पाचे काम न केल्याचे निदर्शनास आल्यास संबंधित घटकाचे
            अनुदान मिळण्यास मी/आम्ही पात्र राहणार नाही. याची मला/आम्हाला जाणीव आहे. मी/आम्ही किंवा
            माझ्या/आमच्या कुटुंबातील इतर व्यक्तींनी यापूर्वी कुठल्याही शासकीय योजनेतून कांदाचाळ या
            घटकासाठी अर्थसहाय्य घेतलेले नाही.
          </p>

          <div className="pt-16 flex justify-between items-end">
            <div className="space-y-1.5">
              <div>
                <b>स्थळ :-</b> <F v={place} w="min-w-[140px]" />
              </div>
              <div>
                <b>दिनांक :-</b> <F v={dateStr} w="min-w-[140px]" />
              </div>
            </div>
            <div className="text-center space-y-1.5 w-[260px]">
              <div className="font-bold">(लाभार्थी स्वाक्षरी)</div>
              <div className="pt-5 border-b border-dotted border-black font-bold">
                {data.applicantName || '\u00A0'}
              </div>
              <div className="text-xs">
                {[village, data.mobile ? `मो. ${data.mobile}` : ''].filter(Boolean).join(' • ') ||
                  'लाभार्थ्याचे नाव, पत्ता व भ्रमणध्वनी क्रमांक'}
              </div>
            </div>
          </div>

          <div className="pt-10 text-center font-black text-sm border-t border-dashed border-slate-500">
            (तालुका कृषी अधिकारी यांनी पूर्वसंमती पत्र देण्यापूर्वी लाभार्थ्याने पोर्टलवर अपलोड केल्याची खात्री करावी.)
          </div>
        </div>
      </PageShell>
    );
  }

  /* 5. सामाईक ७/१२ सहकब्जेदार संमतीपत्र (अमर्यादित सहखातेदार — पूर्ण A4 टेबल + ऑटो पाने) */
  if (data.formType === 'coowner_consent') {
    const allRows =
      data.coOwners.length > 0 ? data.coOwners : [{ id: '1', name: '', age: '', address: '' }];
    const pg = getCoOwnerPagination(allRows.length);
    const totalP = pg.totalPages;

    const legalParagraphs = (
      <div className="space-y-3 text-[13px] leading-[1.78] text-justify">
        <p className="indent-8">
          आम्ही संमतीपत्र लिहून देणार आज दिनांक <F v={dateStr} w="min-w-[95px]" /> रोजी खालीलप्रमाणे
          संमतीपत्र लिहून देतो की, आमची मौजे <F v={village} w="min-w-[110px]" /> ता.{' '}
          <F v={taluka} w="min-w-[95px]" /> जि. <F v={district} w="min-w-[95px]" /> या गावातील
          गट नंबर / सर्व्हे नंबर <F v={data.gatNumber || data.surveyNumber} w="min-w-[80px]" />{' '}
          खाते क्र. <F v={data.khataNumber} w="min-w-[65px]" /> एकूण क्षेत्र{' '}
          <F v={data.areaHectare} w="min-w-[70px]" /> ही सामाईक शेतजमीन आहे. सदर शेतजमिनीतील
          संमतीपत्र लिहून घेणार यांच्या हिश्श्याच्या क्षेत्रावर{' '}
          <b>{data.consentPurposeScheme || 'कृषी विभागाच्या शासकीय योजनेअंतर्गत लाभ'}</b>{' '}
          घेण्यासाठी व त्यासंबंधीची आवश्यक कागदपत्रे सादर करण्यासाठी आमची पूर्ण व बिनशर्त संमती
          आहे.
        </p>
        <p className="indent-8">
          सदर योजनेचे अनुदान संमतीपत्र लिहून घेणार यांच्या नावे मंजूर व अदा झाल्यास आमची व आमच्या
          वारसांची भविष्यातही कोणत्याही प्रकारची हरकत, वाद अथवा तक्रार राहणार नाही.
        </p>
        <p className="indent-8">
          वरील संमतीपत्रातील संपूर्ण माहिती खरी व बरोबर असून खोटी आढळून आल्यास <b>भा.द.वि. कलम
          १९९, २०० व १९३(२)</b> मधील तरतुदीनुसार होणाऱ्या कायदेशीर कारवाईस आम्ही पात्र राहू, याची
          आम्हाला पूर्ण जाणीव आहे.
        </p>
      </div>
    );

    const witnessFooterBlock = (
      <>
        <div className="pt-6 border-t border-black grid grid-cols-2 gap-6 text-[13px]">
          <div className="space-y-2">
            <div className="font-black">साक्षीदार क्र. १</div>
            <div>नाव : <F v={data.witness1Name} w="min-w-[160px]" /></div>
            <div>पत्ता : <F v={data.witness1Address} w="min-w-[160px]" /></div>
            <div className="pt-4">सही : _______________________</div>
          </div>
          <div className="space-y-2">
            <div className="font-black">साक्षीदार क्र. २</div>
            <div>नाव : <F v={data.witness2Name} w="min-w-[160px]" /></div>
            <div>पत्ता : <F v={data.witness2Address} w="min-w-[160px]" /></div>
            <div className="pt-4">सही : _______________________</div>
          </div>
        </div>

        <div className="pt-5 flex justify-between text-[13px]">
          <div>
            <b>ठिकाण :</b> <F v={place} w="min-w-[130px]" />
          </div>
          <div>
            <b>दिनांक :</b> <F v={dateStr} w="min-w-[130px]" />
          </div>
        </div>
      </>
    );

    // Table Page 1: fill Page 1 table fully with co-owners; legal text follows ONLY if <= 14 rows
    if (pageNumber === 1) {
      const chunk = pg.tableChunks[0];
      const p1Rows = allRows.slice(chunk.start, chunk.end);
      const hasMoreTableRows = allRows.length > chunk.end;
      const dense = p1Rows.length > 16;

      return (
        <PageShell
          wmProps={wmProps}
          footer={`सामाईक ७/१२ सहकब्जेदार संमतीपत्र (पान १ / ${totalP})`}
        >
          <div className={`space-y-3 text-[13px] leading-[1.65]`}>
            <h1 className="text-center text-2xl font-black underline underline-offset-8 pb-1.5">
              सामाईक क्षेत्र संमतीपत्र
            </h1>

            <div className="space-y-1">
              <div>
                <b>संमतीपत्र लिहून घेणार :-</b> <F v={data.applicantName} w="min-w-[260px]" /> वय{' '}
                <F v={data.applicantAge} w="min-w-[45px]" /> वर्षे
              </div>
              <div>
                रा. <F v={village} w="min-w-[130px]" /> ता. <F v={taluka} w="min-w-[100px]" /> जि.{' '}
                <F v={district} w="min-w-[100px]" />
              </div>
            </div>

            <div className="font-black pt-0.5 flex items-center justify-between gap-2">
              <span>संमतीपत्र लिहून देणार (सहकब्जेदार) :-</span>
              {!pg.legalOnPage1 && (
                <span className="text-[10.5px] font-bold text-slate-700">
                  (एकूण {allRows.length} सहखातेदार — अ.क्र. १ ते {p1Rows.length})
                </span>
              )}
            </div>
            <div className="border border-black">
              <table className={`w-full border-collapse ${dense ? 'text-[10.5px]' : 'text-[11px]'}`}>
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-black px-2 py-1 w-10">अ.क्र.</th>
                    <th className="border border-black px-2 py-1 text-left">सहखातेदाराचे पूर्ण नाव</th>
                    <th className="border border-black px-2 py-1 w-14">वय</th>
                    <th className="border border-black px-2 py-1 text-left">राहणार / पत्ता</th>
                  </tr>
                </thead>
                <tbody>
                  {p1Rows.map((r, i) => (
                    <tr key={r.id}>
                      <td className={`border border-black px-2 ${dense ? 'py-0.5 leading-snug' : 'py-1'} text-center font-bold`}>
                        {i + 1}
                      </td>
                      <td className={`border border-black px-2 ${dense ? 'py-0.5 leading-snug' : 'py-1'} font-semibold`}>
                        {r.name || '\u00A0'}
                      </td>
                      <td className={`border border-black px-2 ${dense ? 'py-0.5 leading-snug' : 'py-1'} text-center`}>
                        {r.age || '\u00A0'}
                      </td>
                      <td className={`border border-black px-2 ${dense ? 'py-0.5 leading-snug' : 'py-1'}`}>
                        {r.address || village || '\u00A0'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pg.legalOnPage1 ? (
              <div className="pt-2">{legalParagraphs}</div>
            ) : (
              <div className="text-[11px] font-bold text-right italic text-slate-800 pt-1">
                {hasMoreTableRows
                  ? `* उर्वरित सहखातेदारांची यादी (अ.क्र. ${chunk.end + 1} ते ${allRows.length}) व संमतीचा मजकूर पुढील A4 पानावर सुरू आहे.`
                  : `* संमतीचा तपशील व अटी पुढील A4 पानावर (पान ${pg.legalPageNum}) जोडलेल्या आहेत.`}
              </div>
            )}
          </div>
        </PageShell>
      );
    }

    // Continuation Table Pages
    if (pageNumber <= pg.tablePages) {
      const chunkIdx = pageNumber - 1;
      const chunk = pg.tableChunks[chunkIdx];
      const slice = allRows.slice(chunk.start, chunk.end);
      const showLegalHere = pg.legalOnLastTablePage && pageNumber === pg.tablePages;
      const dense = slice.length > 20;

      return (
        <PageShell
          wmProps={wmProps}
          footer={`सामाईक ७/१२ सहकब्जेदार यादी — परिशिष्ट (पान ${pageNumber} / ${totalP})`}
        >
          <div className="space-y-3.5 text-[12.5px]">
            <div className="text-center border-b-2 border-black pb-1.5">
              <h2 className="text-lg font-black">
                सामाईक क्षेत्र संमतीपत्र — सहकब्जेदार यादी (सुरू)
              </h2>
              <div className="text-[11px] font-semibold mt-0.5">
                मौजे {village || '______'} • ता. {taluka || '______'} • जि. {district || '______'} • गट/सर्व्हे क्र.{' '}
                {data.gatNumber || data.surveyNumber || '____'} • खाते क्र. {data.khataNumber || '____'} (अ.क्र.{' '}
                {chunk.start + 1} ते {chunk.end} / एकूण {allRows.length})
              </div>
            </div>

            <div className="border border-black">
              <table className={`w-full border-collapse ${dense ? 'text-[10.5px]' : 'text-[11px]'}`}>
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-black px-2 py-1 w-10">अ.क्र.</th>
                    <th className="border border-black px-2 py-1 text-left">सहखातेदाराचे पूर्ण नाव</th>
                    <th className="border border-black px-2 py-1 w-14">वय</th>
                    <th className="border border-black px-2 py-1 text-left">राहणार / पत्ता</th>
                  </tr>
                </thead>
                <tbody>
                  {slice.map((r, i) => (
                    <tr key={r.id}>
                      <td className={`border border-black px-2 ${dense ? 'py-0.5 leading-snug' : 'py-1'} text-center font-bold`}>
                        {chunk.start + i + 1}
                      </td>
                      <td className={`border border-black px-2 ${dense ? 'py-0.5 leading-snug' : 'py-1'} font-semibold`}>
                        {r.name || '\u00A0'}
                      </td>
                      <td className={`border border-black px-2 ${dense ? 'py-0.5 leading-snug' : 'py-1'} text-center`}>
                        {r.age || '\u00A0'}
                      </td>
                      <td className={`border border-black px-2 ${dense ? 'py-0.5 leading-snug' : 'py-1'}`}>
                        {r.address || village || '\u00A0'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {showLegalHere ? (
              <div className="pt-2">{legalParagraphs}</div>
            ) : pageNumber === pg.tablePages && pg.extraLegalPage === 1 ? (
              <div className="text-[11px] font-bold text-right italic text-slate-800 pt-1">
                * संमतीचा तपशील व अटी पुढील A4 पानावर (पान {pg.legalPageNum}) जोडलेल्या आहेत.
              </div>
            ) : null}
          </div>
        </PageShell>
      );
    }

    // Separate Legal Consent Text Page (when table filled the previous A4 page completely)
    if (pg.extraLegalPage === 1 && pageNumber === pg.legalPageNum) {
      return (
        <PageShell
          wmProps={wmProps}
          footer={`सामाईक ७/१२ संमतीपत्र — संमती मजकूर व अटी (पान ${pageNumber} / ${totalP})`}
        >
          <div className="space-y-5 pt-4">
            <div className="text-center border-b-2 border-black pb-2">
              <h2 className="text-xl font-black">
                सामाईक क्षेत्र संमतीपत्र — संमतीचा मजकूर व अटी
              </h2>
              <div className="text-xs font-semibold mt-1">
                संमतीपत्र लिहून घेणार: {data.applicantName || '____________'} • एकूण सहखातेदार: {allRows.length}
              </div>
            </div>

            {legalParagraphs}

            <div className="pt-6 text-right text-xs font-bold italic text-slate-700">
              * सर्व सहखातेदारांच्या स्वाक्षऱ्या पुढील पानापासून (पान {pg.sigStartPage} ते {totalP}) जोडलेल्या आहेत.
            </div>
          </div>
        </PageShell>
      );
    }

    // Signature Pages (filled up to 22 rows per A4 page; Witnesses + Place/Date follow only if <= 14 rows)
    const sigPageIdx = pageNumber - pg.sigStartPage;
    if (sigPageIdx >= 0 && sigPageIdx < pg.sigPages) {
      const sChunk = pg.sigChunks[sigPageIdx];
      const sigSlice = allRows.slice(sChunk.start, sChunk.end);
      const isLastSigPage = sigPageIdx === pg.sigPages - 1;
      const showWitnessHere = isLastSigPage && pg.witnessOnLastSigPage;
      const denseSig = sigSlice.length > 15;

      return (
        <PageShell
          wmProps={wmProps}
          footer={`सामाईक ७/१२ सहकब्जेदार संमतीपत्र — स्वाक्षरी यादी (पान ${pageNumber} / ${totalP})`}
        >
          <div className="space-y-3 text-[13px]">
            <div className="text-center border-b-2 border-black pb-1.5">
              <h2 className="text-xl font-black">
                संमतीपत्र लिहून देणार यांच्या स्वाक्षऱ्या
              </h2>
              {pg.sigPages > 1 && (
                <div className="text-[11px] font-semibold mt-0.5">
                  स्वाक्षरी पृष्ठ {sigPageIdx + 1} / {pg.sigPages} (अ.क्र. {sChunk.start + 1} ते{' '}
                  {sChunk.end} / एकूण {allRows.length})
                </div>
              )}
            </div>

            <div className={`grid grid-cols-1 ${denseSig ? 'gap-1.5 text-[11.5px]' : 'gap-3'} pt-1`}>
              {sigSlice.map((r, i) => (
                <div
                  key={r.id}
                  className={`flex items-end justify-between border-b border-dotted border-black ${
                    denseSig ? 'pb-1' : 'pb-1.5'
                  }`}
                >
                  <div className="font-bold">
                    {sChunk.start + i + 1}) {r.name || '__________________________________________'}
                  </div>
                  <div className="text-xs font-bold w-48 text-right shrink-0">
                    सही / अंगठा : _______________
                  </div>
                </div>
              ))}
            </div>

            {showWitnessHere ? (
              witnessFooterBlock
            ) : isLastSigPage && pg.extraWitnessPage === 1 ? (
              <div className="text-[11px] font-bold text-right italic text-slate-800 pt-2">
                * साक्षीदारांची नावे, स्वाक्षऱ्या, ठिकाण व दिनांक पुढील A4 पानावर (पान {totalP}) जोडलेले आहेत.
              </div>
            ) : null}
          </div>
        </PageShell>
      );
    }

    // Separate Witnesses + Place/Date Page (when last signature page was full)
    return (
      <PageShell
        wmProps={wmProps}
        footer={`सामाईक ७/१२ संमतीपत्र — साक्षीदार व दिनांक (पान ${pageNumber} / ${totalP})`}
      >
        <div className="space-y-6 pt-4 text-[13px]">
          <div className="text-center border-b-2 border-black pb-2">
            <h2 className="text-xl font-black">साक्षीदार व प्रमाणन</h2>
            <div className="text-xs font-semibold mt-1">
              संमतीपत्र लिहून घेणार: {data.applicantName || '____________'} • एकूण सहखातेदार: {allRows.length}
            </div>
          </div>

          {witnessFooterBlock}
        </div>
      </PageShell>
    );
  }

  /* 6. बिरसा मुंडा कृषी क्रांती योजना (परिशिष्ट-५ व ६) */
  if (data.formType === 'birsa_munda_bundle') {
    if (pageNumber === 1) {
      return (
        <PageShell wmProps={wmProps} footer="बिरसा मुंडा कृषी क्रांती योजना — परिशिष्ट-५ (पान १ / २)">
          <div className="border-2 border-black p-7 space-y-5 text-[13.5px] leading-[1.9] text-justify">
            <div className="text-center space-y-1 border-b-2 border-black pb-2">
              <div className="font-black text-base">परिशिष्ट - ५</div>
              <h1 className="text-xl font-black">बिरसा मुंडा कृषी क्रांती योजना</h1>
              <div className="font-bold text-sm">शेतकऱ्याकडून घ्यावयाचे हमीपत्र</div>
            </div>

            <p className="indent-8">
              मी श्री. / श्रीमती <F v={data.applicantName} w="min-w-[240px]" /> जात / जमात{' '}
              <F v={data.birsaCaste} w="min-w-[110px]" /> राहणार मौजे{' '}
              <F v={village} w="min-w-[110px]" /> ता. <F v={taluka} w="min-w-[95px]" /> जि.{' '}
              <F v={district} w="min-w-[95px]" /> याद्वारे हमी देतो / देते की, माझ्या नावे मौजे{' '}
              <F v={village} w="min-w-[100px]" /> येथे गट क्र. / सर्व्हे क्र.{' '}
              <F v={data.gatNumber || data.surveyNumber} w="min-w-[75px]" /> क्षेत्र{' '}
              <F v={data.areaHectare} w="min-w-[65px]" /> हे. इतकी शेतजमीन आहे.
            </p>
            <p className="indent-8">
              सदर शेतजमिनीवर <b>बिरसा मुंडा कृषी क्रांती योजनेअंतर्गत</b>{' '}
              <F v={data.birsaSchemeComponent} w="min-w-[190px]" /> या घटकाचा लाभ घेण्यासाठी मी अर्ज
              केलेला आहे. यापूर्वी मी किंवा माझ्या कुटुंबातील कोणत्याही सदस्याने या घटकासाठी केंद्र
              अथवा राज्य शासनाच्या कोणत्याही योजनेतून अनुदान घेतलेले नाही.
            </p>
            <p className="indent-8">
              सदर योजनेतून उभारण्यात आलेली मालमत्ता मी किमान दहा वर्षे विकणार नाही किंवा गहाण ठेवणार
              नाही. तसेच अनुदानाचा गैरवापर अथवा माहिती खोटी आढळल्यास शासनाने अदा केलेली संपूर्ण रक्कम
              जमीन महसूल थकबाकीप्रमाणे व्याजासह वसूल करण्यास माझी हरकत राहणार नाही. सातबारा (७/१२)
              उताऱ्यावर आवश्यक ती नोंद घेण्यास माझी संमती आहे.
            </p>

            <div className="pt-12 flex justify-between items-end">
              <div className="space-y-1.5">
                <div>
                  <b>ठिकाण :</b> <F v={place} w="min-w-[130px]" />
                </div>
                <div>
                  <b>दिनांक :</b> <F v={dateStr} w="min-w-[130px]" />
                </div>
              </div>
              <div className="text-center space-y-1.5 w-[240px]">
                <div className="pt-8 border-b border-black font-bold">{data.applicantName || '\u00A0'}</div>
                <div className="font-black text-xs">लाभार्थी शेतकऱ्याची सही / अंगठा</div>
              </div>
            </div>
          </div>
        </PageShell>
      );
    }

    const farmers = data.birsaFarmers;
    return (
      <PageShell wmProps={wmProps} footer="बिरसा मुंडा कृषी क्रांती योजना — परिशिष्ट-६ करारनामा (पान २ / २)">
        <div className="border-2 border-black p-6 space-y-4 text-[12.5px] leading-[1.75] text-justify">
          <div className="text-center space-y-1 border-b-2 border-black pb-2">
            <div className="font-black text-sm">परिशिष्ट - ६</div>
            <h1 className="text-xl font-black">सामूहिक करारनामा नमुना</h1>
            <div className="font-bold text-xs">बिरसा मुंडा कृषी क्रांती योजना — गट सहभाग करार</div>
          </div>

          <p className="indent-8">
            आम्ही खालील स्वाक्षरी करणारे शेतकरी बिरसा मुंडा कृषी क्रांती योजनेअंतर्गत{' '}
            <F v={data.birsaSchemeComponent} w="min-w-[180px]" /> या घटकाचा सामूहिक लाभ घेण्यास
            परस्पर सहमतीने करार करीत आहोत. सदर योजनेतील सर्व अटी, शर्ती व देखभाल जबाबदाऱ्या आम्हा
            सर्व सहभागदारांवर समान रीतीने बंधनकारक राहतील.
          </p>

          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-black px-1.5 py-1">क्र.</th>
                <th className="border border-black px-1.5 py-1 text-left">शेतकऱ्याचे नाव</th>
                <th className="border border-black px-1.5 py-1">गट क्र.</th>
                <th className="border border-black px-1.5 py-1">क्षेत्र (हे.)</th>
                <th className="border border-black px-1.5 py-1">बँक खाते क्र.</th>
                <th className="border border-black px-1.5 py-1 w-24">सही</th>
              </tr>
            </thead>
            <tbody>
              {farmers.map((f, i) => (
                <tr key={f.id}>
                  <td className="border border-black px-1.5 py-2 text-center font-bold">{i + 1}</td>
                  <td className="border border-black px-1.5 py-2 font-semibold">{f.name || '\u00A0'}</td>
                  <td className="border border-black px-1.5 py-2 text-center">{f.gatNo || '\u00A0'}</td>
                  <td className="border border-black px-1.5 py-2 text-center">{f.area || '\u00A0'}</td>
                  <td className="border border-black px-1.5 py-2 text-center font-mono">
                    {f.bankAccount || '\u00A0'}
                  </td>
                  <td className="border border-black px-1.5 py-2">&nbsp;</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="pt-8 grid grid-cols-2 gap-4 text-[12px]">
            <div>
              <div><b>ठिकाण :</b> <F v={place} w="min-w-[120px]" /></div>
              <div className="mt-1.5"><b>दिनांक :</b> <F v={dateStr} w="min-w-[120px]" /></div>
            </div>
            <div className="space-y-1">
              <div><b>साक्षीदार १ :</b> <F v={data.witness1Name} w="min-w-[130px]" /></div>
              <div><b>साक्षीदार २ :</b> <F v={data.witness2Name} w="min-w-[130px]" /></div>
            </div>
          </div>
        </div>
      </PageShell>
    );
  }

  /* 7. प्रधानमंत्री पीक विमा — सामाईक संमतीपत्र (अमर्यादित सहखातेदार — पूर्ण A4 टेबल + ऑटो पाने) */
  const members = data.pikVimaMembers.length > 0 ? data.pikVimaMembers : [''];
  const pikPg = getPikVimaPagination(members.length);
  const totalPikP = pikPg.totalPages;

  const pikFooterBlock = (
    <>
      <p className="text-[12px] indent-6 pt-2 text-justify">
        वरील संमतीपत्रातील सर्व माहिती खरी व बरोबर असून खोटी आढळल्यास भारतीय दंड संहिता १८६० मधील
        कलम १९३(२), १९९ व २०० अंतर्गत होणाऱ्या कारवाईस आम्ही पात्र राहू, याची आम्हाला जाणीव आहे.
      </p>

      <div className="pt-6 flex justify-between text-[13px]">
        <div>
          <b>ठिकाण :</b> <F v={place} w="min-w-[130px]" />
        </div>
        <div>
          <b>दिनांक :</b> <F v={dateStr} w="min-w-[130px]" />
        </div>
      </div>
    </>
  );

  if (pageNumber === 1) {
    const chunk = pikPg.chunks[0];
    const p1Members = members.slice(chunk.start, chunk.end);
    const hasMore = members.length > chunk.end;
    const dense = p1Members.length > 14;

    return (
      <PageShell
        wmProps={wmProps}
        footer={
          totalPikP > 1
            ? `प्रधानमंत्री पीक विमा योजना — सामाईक संमतीपत्र (पान १ / ${totalPikP})`
            : 'प्रधानमंत्री पीक विमा योजना — सामाईक संमतीपत्र'
        }
      >
        <div className="border-2 border-black p-6 space-y-3.5 text-[13px] leading-[1.7] text-justify">
          <div className="text-center space-y-1 border-b-2 border-black pb-2">
            <div className="text-xs font-bold">
              प्रधानमंत्री पीक विमा योजना — हंगाम : {data.pikVimaSeason || '______'}
            </div>
            <h1 className="text-2xl font-black">सामाईक संमतीपत्र</h1>
          </div>

          <p className="indent-8">
            आम्ही खालील स्वाक्षरी करणारे सहखातेदार याद्वारे संमती देतो की, मौजे{' '}
            <F v={village} w="min-w-[115px]" /> ता. <F v={taluka} w="min-w-[100px]" /> जि.{' '}
            <F v={district} w="min-w-[100px]" /> येथील सामाईक खाते क्रमांक{' '}
            <F v={data.khataNumber} w="min-w-[75px]" /> गट क्रमांक{' '}
            <F v={data.gatNumber || data.surveyNumber} w="min-w-[75px]" /> एकूण क्षेत्र{' '}
            <F v={data.areaHectare} w="min-w-[70px]" /> हे. या जमिनीवरील{' '}
            <F v={data.pikVimaCrop} w="min-w-[100px]" /> पिकाचा पीक विमा अर्ज श्री./श्रीमती{' '}
            <F v={data.applicantName} w="min-w-[200px]" /> यांच्या नावाने भरण्यास व देय विमा भरपाई
            त्यांच्या बँक खात्यात जमा होण्यास आमची पूर्ण व बिनशर्त संमती आहे.
          </p>

          <div className="space-y-2 pt-0.5">
            <div className="font-black flex items-center justify-between gap-2">
              <span>संमती देणारे सहखातेदार :</span>
              {!pikPg.footerOnPage1 && (
                <span className="text-[10.5px] font-bold text-slate-700">
                  (एकूण {members.length} — अ.क्र. १ ते {p1Members.length})
                </span>
              )}
            </div>
            <table className={`w-full border-collapse ${dense ? 'text-[11px]' : 'text-[12px]'}`}>
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-black px-2 py-1 w-12">क्र.</th>
                  <th className="border border-black px-2 py-1 text-left">सहखातेदाराचे पूर्ण नाव</th>
                  <th className="border border-black px-2 py-1 w-36">सही / अंगठा</th>
                </tr>
              </thead>
              <tbody>
                {p1Members.map((name, idx) => (
                  <tr key={idx}>
                    <td className={`border border-black px-2 ${dense ? 'py-1' : 'py-2'} text-center font-bold`}>
                      {idx + 1}
                    </td>
                    <td className={`border border-black px-2 ${dense ? 'py-1' : 'py-2'} font-semibold`}>
                      {name || '\u00A0'}
                    </td>
                    <td className={`border border-black px-2 ${dense ? 'py-1' : 'py-2'}`}>&nbsp;</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pikPg.footerOnPage1 ? (
            pikFooterBlock
          ) : (
            <p className="text-[11px] font-bold text-right italic pt-1">
              {hasMore
                ? `* उर्वरित सहखातेदारांची नावे व स्वाक्षऱ्या (अ.क्र. ${chunk.end + 1} ते ${members.length}) पुढील A4 पानांवर जोडलेल्या आहेत.`
                : `* प्रमाणन, ठिकाण व दिनांक पुढील A4 पानावर (पान ${totalPikP}) जोडलेले आहेत.`}
            </p>
          )}
        </div>
      </PageShell>
    );
  }

  // Pik Vima Continuation Table Pages (filled up to 26 rows per A4 page)
  if (pageNumber <= pikPg.tablePages) {
    const chunk = pikPg.chunks[pageNumber - 1];
    const slice = members.slice(chunk.start, chunk.end);
    const showFooterHere = pikPg.footerOnLastTablePage && pageNumber === pikPg.tablePages;
    const dense = slice.length > 20;

    return (
      <PageShell
        wmProps={wmProps}
        footer={`प्रधानमंत्री पीक विमा योजना — सहखातेदार यादी (पान ${pageNumber} / ${totalPikP})`}
      >
        <div className="border-2 border-black p-6 space-y-3 text-[12.5px]">
          <div className="text-center border-b-2 border-black pb-1.5">
            <h2 className="text-lg font-black">
              सामाईक संमतीपत्र — सहखातेदार यादी (सुरू)
            </h2>
            <div className="text-[11px] font-semibold mt-0.5">
              हंगाम: {data.pikVimaSeason || '____'} • मौजे {village || '____'} • गट क्र.{' '}
              {data.gatNumber || data.surveyNumber || '____'} • खाते क्र. {data.khataNumber || '____'} (अ.क्र.{' '}
              {chunk.start + 1} ते {chunk.end} / एकूण {members.length})
            </div>
          </div>

          <table className={`w-full border-collapse ${dense ? 'text-[10.5px]' : 'text-[11.5px]'}`}>
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-black px-2 py-1 w-12">क्र.</th>
                <th className="border border-black px-2 py-1 text-left">सहखातेदाराचे पूर्ण नाव</th>
                <th className="border border-black px-2 py-1 w-40">सही / अंगठा</th>
              </tr>
            </thead>
            <tbody>
              {slice.map((name, idx) => (
                <tr key={chunk.start + idx}>
                  <td className={`border border-black px-2 ${dense ? 'py-1' : 'py-1.5'} text-center font-bold`}>
                    {chunk.start + idx + 1}
                  </td>
                  <td className={`border border-black px-2 ${dense ? 'py-1' : 'py-1.5'} font-semibold`}>
                    {name || '\u00A0'}
                  </td>
                  <td className={`border border-black px-2 ${dense ? 'py-1' : 'py-1.5'}`}>&nbsp;</td>
                </tr>
              ))}
            </tbody>
          </table>

          {showFooterHere ? (
            pikFooterBlock
          ) : pageNumber === pikPg.tablePages && pikPg.extraFooterPage === 1 ? (
            <p className="text-[11px] font-bold text-right italic pt-1">
              * प्रमाणन, ठिकाण व दिनांक पुढील A4 पानावर (पान {totalPikP}) जोडलेले आहेत.
            </p>
          ) : null}
        </div>
      </PageShell>
    );
  }

  // Separate Pik Vima Legal Declaration + Place/Date Page (when last table page was full)
  return (
    <PageShell
      wmProps={wmProps}
      footer={`प्रधानमंत्री पीक विमा योजना — प्रमाणन व दिनांक (पान ${pageNumber} / ${totalPikP})`}
    >
      <div className="border-2 border-black p-7 space-y-6 text-[13px]">
        <div className="text-center border-b-2 border-black pb-2">
          <h2 className="text-xl font-black">सामाईक संमतीपत्र — प्रमाणन व दिनांक</h2>
          <div className="text-xs font-semibold mt-1">
            हंगाम: {data.pikVimaSeason || '____'} • एकूण सहखातेदार: {members.length}
          </div>
        </div>

        {pikFooterBlock}
      </div>
    </PageShell>
  );
};
