import React, { useMemo, useState } from 'react';
import { ArrowLeft, FileText, Printer, Search } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

/**
 * महाराष्ट्र ऑफलाइन योजना फॉर्म — वेगळ्या विभागांत (separate departments).
 * हे संपादनीय अर्ज/मसुदा नमुने आहेत: टाईप करा आणि A4 प्रिंट मारा.
 * कोणत्याही शासकीय विभागाशी / MahaDBT शी संलग्नता किंवा अधिकृत नमुना
 * असल्याचा दावा नाही; अंतिम अर्ज संबंधित कार्यालयाच्या अटींनुसार तपासावा.
 */

type DeptId = 'education' | 'women' | 'agriculture' | 'revenue' | 'pension' | 'housing' | 'ration' | 'election';

interface Dept { id: DeptId; mr: string; hi: string; en: string; emoji: string }
const DEPARTMENTS: Dept[] = [
  { id: 'education', mr: 'शिक्षण / MahaDBT', hi: 'शिक्षा / MahaDBT', en: 'Education / MahaDBT', emoji: '🎓' },
  { id: 'women', mr: 'महिला व बालविकास', hi: 'महिला व बाल विकास', en: 'Women & Child Development', emoji: '👩' },
  { id: 'agriculture', mr: 'कृषी योजना', hi: 'कृषि योजना', en: 'Agriculture Schemes', emoji: '🌾' },
  { id: 'revenue', mr: 'महसूल / दाखले', hi: 'राजस्व / प्रमाणपत्र', en: 'Revenue / Certificates', emoji: '🏛️' },
  { id: 'pension', mr: 'सामाजिक न्याय / पेन्शन', hi: 'सामाजिक न्याय / पेंशन', en: 'Social Justice / Pension', emoji: '🤝' },
  { id: 'housing', mr: 'घरकुल / स्वच्छता', hi: 'आवास / स्वच्छता', en: 'Housing / Sanitation', emoji: '🏠' },
  { id: 'ration', mr: 'रेशन / अन्न पुरवठा', hi: 'राशन / खाद्य आपूर्ति', en: 'Ration / Food Supply', emoji: '🍚' },
  { id: 'election', mr: 'निवडणूक / मतदान', hi: 'चुनाव / मतदान', en: 'Election / Voter', emoji: '🗳️' }
];

interface SchemeForm {
  id: string;
  dept: DeptId;
  mr: string; hi: string; en: string;
  authority: string;
  subject: string;
  extraLabel: string;
  body: string[];
  docs: string;
}

const F = (
  id: string, dept: DeptId, mr: string, hi: string, en: string,
  authority: string, subject: string, extraLabel: string, body: string[], docs: string
): SchemeForm => ({ id, dept, mr, hi, en, authority, subject, extraLabel, body, docs });

const COMMON_DOCS = 'आधार कार्ड, रेशन कार्ड, पासपोर्ट फोटो व संबंधित पुरावे';

export const SCHEME_FORMS: SchemeForm[] = [
  // 🎓 शिक्षण / MahaDBT
  F('mahadbt-income', 'education', 'उत्पन्नाचा दाखला अर्ज (MahaDBT)', 'आय प्रमाणपत्र आवेदन (MahaDBT)', 'Income Certificate Application (MahaDBT)',
    'मा. तहसीलदार साहेब', 'शिष्यवृत्तीसाठी उत्पन्नाचा दाखला मिळणेबाबत अर्ज', 'वार्षिक उत्पन्न व उत्पन्नाचा स्रोत',
    ['मी शिष्यवृत्ती अर्जासाठी माझ्या कुटुंबाच्या वार्षिक उत्पन्नाचा दाखला मिळावा म्हणून हा अर्ज करीत आहे.', 'माझ्या कुटुंबाचे वार्षिक उत्पन्न व स्रोत खाली दिल्याप्रमाणे असून ती माहिती खरी आहे.', 'तरी कृपया मला उत्पन्नाचा दाखला देण्यात यावा, ही नम्र विनंती.'],
    'आधार, रेशन कार्ड, उत्पन्न पुरावा, फोटो'),
  F('mahadbt-caste', 'education', 'जात प्रमाणपत्र अर्ज (MahaDBT)', 'जाति प्रमाणपत्र आवेदन (MahaDBT)', 'Caste Certificate Application (MahaDBT)',
    'मा. उपविभागीय अधिकारी साहेब', 'जात प्रमाणपत्र मिळणेबाबत अर्ज', 'जात / प्रवर्ग व जुना पुरावा तपशील',
    ['मी शिष्यवृत्ती व शैक्षणिक कामासाठी जात प्रमाणपत्र मिळावे म्हणून हा अर्ज करीत आहे.', 'माझी जात व प्रवर्ग खाली नमूद केला असून उपलब्ध जुने पुरावे सोबत जोडले आहेत.', 'तरी कृपया मला जात प्रमाणपत्र देण्यात यावे, ही नम्र विनंती.'],
    'LC, वडिलांचा दाखला, आधार, रेशन कार्ड, फोटो'),
  F('mahadbt-domicile', 'education', 'रहिवासी / डोमिसाईल दाखला अर्ज', 'निवास / डोमिसाइल प्रमाणपत्र आवेदन', 'Domicile Certificate Application',
    'मा. तहसीलदार साहेब', 'रहिवासी (डोमिसाईल) दाखला मिळणेबाबत अर्ज', 'किती वर्षांपासून वास्तव्य व पुरावा',
    ['मी महाराष्ट्र राज्याचा रहिवासी असून शिष्यवृत्तीसाठी रहिवासी दाखला मिळावा म्हणून हा अर्ज करीत आहे.', 'माझे वास्तव्य व त्याचा पुरावा खाली दिला आहे.', 'तरी कृपया मला रहिवासी दाखला देण्यात यावा, ही नम्र विनंती.'],
    'आधार, LC/जन्म दाखला, वीज बिल/रेशन कार्ड, फोटो'),
  F('mahadbt-ncl', 'education', 'नॉन-क्रीमी लेयर अर्ज', 'नॉन-क्रीमी लेयर आवेदन', 'Non-Creamy Layer Application',
    'मा. उपविभागीय अधिकारी साहेब', 'नॉन-क्रीमी लेयर प्रमाणपत्र मिळणेबाबत अर्ज', 'प्रवर्ग व मागील ३ वर्षांचे उत्पन्न',
    ['मी शिष्यवृत्तीसाठी नॉन-क्रीमी लेयर प्रमाणपत्र मिळावे म्हणून हा अर्ज करीत आहे.', 'माझा प्रवर्ग व मागील तीन वर्षांचे कौटुंबिक उत्पन्न खाली दिले आहे.', 'तरी कृपया मला नॉन-क्रीमी लेयर प्रमाणपत्र देण्यात यावे, ही नम्र विनंती.'],
    'जात दाखला, ३ वर्षांचे उत्पन्न दाखले, आधार, फोटो'),
  F('mahadbt-ews', 'education', 'EWS प्रमाणपत्र अर्ज', 'EWS प्रमाणपत्र आवेदन', 'EWS Certificate Application',
    'मा. तहसीलदार साहेब', 'आर्थिकदृष्ट्या दुर्बल घटक (EWS) प्रमाणपत्र मिळणेबाबत अर्ज', 'कौटुंबिक उत्पन्न व मालमत्ता तपशील',
    ['मी खुल्या प्रवर्गातील असून EWS प्रमाणपत्र मिळावे म्हणून हा अर्ज करीत आहे.', 'माझ्या कुटुंबाचे उत्पन्न व मालमत्ता तपशील खाली दिला असून तो खरा आहे.', 'तरी कृपया मला EWS प्रमाणपत्र देण्यात यावे, ही नम्र विनंती.'],
    'आधार, उत्पन्न दाखला, मालमत्ता पुरावा, फोटो'),
  F('mahadbt-hamipatra', 'education', 'शिष्यवृत्ती हमीपत्र / स्वयंघोषणापत्र', 'छात्रवृत्ति हमीपत्र / स्वघोषणापत्र', 'Scholarship Undertaking / Self-Declaration',
    'मा. प्राचार्य / मुख्याध्यापक साहेब', 'शिष्यवृत्ती हमीपत्र व स्वयंघोषणापत्र', 'अभ्यासक्रम, वर्ग व शैक्षणिक वर्ष',
    ['मी हमी देतो/देते की मी इतर कोणत्याही शिष्यवृत्तीचा लाभ घेत नाही व घेतल्यास ही शिष्यवृत्ती परत करीन.', 'अर्जात दिलेली सर्व माहिती खरी असून चुकीची आढळल्यास कारवाईस मी पात्र राहीन.', 'वरील हमीपत्र मी स्वेच्छेने देत आहे.'],
    'आधार, बँक पासबुक, प्रवेश पावती'),
  F('mahadbt-parent', 'education', 'पालक हमीपत्र', 'अभिभावक हमीपत्र', 'Parent Undertaking',
    'मा. प्राचार्य / मुख्याध्यापक साहेब', 'पालक हमीपत्र (शिष्यवृत्ती)', 'विद्यार्थ्याचे नाव व अभ्यासक्रम',
    ['मी विद्यार्थ्याचा पालक असून शिष्यवृत्ती अर्जातील माहिती खरी असल्याची हमी देतो/देते.', 'शिष्यवृत्तीची रक्कम विद्यार्थ्याच्या शिक्षणासाठीच वापरली जाईल.', 'वरील हमीपत्र मी स्वेच्छेने देत आहे.'],
    'पालक आधार, विद्यार्थी आधार, बँक पासबुक'),
  F('mahadbt-bank', 'education', 'बँक खाते संमतीपत्र (DBT)', 'बैंक खाता सहमति पत्र (DBT)', 'Bank Account Consent (DBT)',
    'मा. शाखा व्यवस्थापक साहेब', 'आधार संलग्न बँक खात्यात DBT जमा करण्यास संमतीपत्र', 'बँक नाव, शाखा व खाते क्रमांकाचे शेवटचे ४ अंक',
    ['माझे बँक खाते आधारशी संलग्न असून शिष्यवृत्तीची रक्कम थेट या खात्यात जमा करण्यास माझी संमती आहे.', 'खाते सक्रिय असून DBT साठी वापरण्यास माझी हरकत नाही.', 'तरी कृपया नोंद घ्यावी, ही विनंती.'],
    'बँक पासबुक, आधार'),
  F('mahadbt-gap', 'education', 'गॅप प्रमाणपत्र अर्ज', 'गैप प्रमाणपत्र आवेदन', 'Gap Certificate Application',
    'मा. प्राचार्य / मुख्याध्यापक साहेब', 'शैक्षणिक गॅप प्रमाणपत्र मिळणेबाबत अर्ज', 'गॅप वर्ष व कारण',
    ['माझ्या शिक्षणात खाली नमूद केलेल्या कालावधीत खंड पडला होता.', 'त्या कालावधीत मी इतरत्र प्रवेश घेतला नव्हता, याचे प्रमाणपत्र मिळावे म्हणून हा अर्ज करीत आहे.', 'तरी कृपया मला गॅप प्रमाणपत्र देण्यात यावे, ही नम्र विनंती.'],
    'मागील गुणपत्रिका, LC, आधार'),
  F('mahadbt-bonafide', 'education', 'बोनाफाईड / उपस्थिती दाखला अर्ज', 'बोनाफाइड / उपस्थिति प्रमाणपत्र आवेदन', 'Bonafide / Attendance Certificate Application',
    'मा. प्राचार्य / मुख्याध्यापक साहेब', 'बोनाफाईड व उपस्थिती दाखला मिळणेबाबत अर्ज', 'वर्ग, अभ्यासक्रम व शैक्षणिक वर्ष',
    ['मी आपल्या संस्थेत शिकत असून मला शिष्यवृत्तीसाठी बोनाफाईड व उपस्थिती दाखला आवश्यक आहे.', 'तरी कृपया मला सदर दाखला देण्यात यावा, ही नम्र विनंती.'],
    'प्रवेश पावती, ओळखपत्र, आधार'),
  F('mahadbt-lc', 'education', 'शाळा सोडल्याचा दाखला (LC) अर्ज', 'विद्यालय छोड़ने का प्रमाणपत्र (LC) आवेदन', 'School Leaving Certificate Application',
    'मा. मुख्याध्यापक साहेब', 'शाळा सोडल्याचा दाखला मिळणेबाबत अर्ज', 'शेवटचा वर्ग व शैक्षणिक वर्ष',
    ['मी आपल्या शाळेचा/शाळेची विद्यार्थी असून पुढील शिक्षणासाठी मला शाळा सोडल्याचा दाखला आवश्यक आहे.', 'तरी कृपया मला LC देण्यात यावा, ही नम्र विनंती.'],
    'गुणपत्रिका, आधार, फी पावती'),
  F('mahadbt-aadhaar-consent', 'education', 'आधार संमतीपत्र (शिष्यवृत्ती)', 'आधार सहमति पत्र (छात्रवृत्ति)', 'Aadhaar Consent (Scholarship)',
    'मा. प्राचार्य / मुख्याध्यापक साहेब', 'आधार माहिती वापरास संमतीपत्र', 'अभ्यासक्रम व वर्ग',
    ['शिष्यवृत्ती अर्जाच्या पडताळणीसाठी माझ्या आधार माहितीचा वापर करण्यास माझी संमती आहे.', 'ही संमती मी स्वेच्छेने देत आहे.'],
    'आधार कार्ड प्रत'),

  // 👩 महिला व बालविकास
  F('ladki-bahin', 'women', 'लाडकी बहीण योजना अर्ज', 'लाडकी बहीण योजना आवेदन', 'Ladki Bahin Scheme Application',
    'मा. अंगणवाडी सेविका / ग्रामसेवक साहेब', 'मुख्यमंत्री माझी लाडकी बहीण योजनेत लाभ मिळणेबाबत अर्ज', 'बँक खाते व रेशन कार्ड तपशील',
    ['मी लाडकी बहीण योजनेसाठी पात्र असून मला योजनेचा लाभ मिळावा म्हणून हा अर्ज करीत आहे.', 'माझे बँक खाते आधारशी संलग्न असून आवश्यक कागदपत्रे सोबत जोडली आहेत.', 'तरी कृपया माझा अर्ज मंजूर करण्यात यावा, ही नम्र विनंती.'],
    'आधार, रेशन कार्ड, बँक पासबुक, फोटो, हमीपत्र'),
  F('ladki-hamipatra', 'women', 'लाडकी बहीण हमीपत्र', 'लाडकी बहीण हमीपत्र', 'Ladki Bahin Undertaking',
    'मा. अंगणवाडी सेविका साहेब', 'लाडकी बहीण योजना हमीपत्र', 'कुटुंब उत्पन्न व इतर योजनांचा लाभ तपशील',
    ['मी हमी देते की माझ्या कुटुंबाचे वार्षिक उत्पन्न योजनेच्या मर्यादेत असून मी इतर तत्सम योजनेचा लाभ घेत नाही.', 'अर्जातील माहिती खरी असून चुकीची आढळल्यास लाभ परत करण्यास मी तयार आहे.', 'वरील हमीपत्र मी स्वेच्छेने देत आहे.'],
    'आधार, रेशन कार्ड'),
  F('women-bank-dbt', 'women', 'बँक DBT संमतीपत्र (महिला योजना)', 'बैंक DBT सहमति पत्र (महिला योजना)', 'Bank DBT Consent (Women Scheme)',
    'मा. शाखा व्यवस्थापक साहेब', 'महिला योजनेची रक्कम बँक खात्यात जमा करण्यास संमतीपत्र', 'बँक नाव व शाखा',
    ['महिला योजनेची रक्कम माझ्या आधार संलग्न बँक खात्यात थेट जमा करण्यास माझी संमती आहे.', 'तरी कृपया नोंद घ्यावी, ही विनंती.'],
    'बँक पासबुक, आधार'),

  // 🌾 कृषी योजना
  F('pm-kisan', 'agriculture', 'PM-Kisan नोंदणी / दुरुस्ती अर्ज', 'PM-Kisan पंजीकरण / सुधार आवेदन', 'PM-Kisan Registration / Correction Application',
    'मा. कृषी सहाय्यक / तलाठी साहेब', 'PM-Kisan योजनेत नोंदणी / माहिती दुरुस्तीबाबत अर्ज', '७/१२ गट क्रमांक व क्षेत्र',
    ['मी शेतकरी असून PM-Kisan योजनेत माझी नोंदणी / माहिती दुरुस्ती करावी म्हणून हा अर्ज करीत आहे.', 'माझ्या शेतजमिनीचा तपशील खाली दिला असून कागदपत्रे सोबत जोडली आहेत.', 'तरी कृपया आवश्यक कार्यवाही करण्यात यावी, ही नम्र विनंती.'],
    '७/१२, ८-अ, आधार, बँक पासबुक'),
  F('crop-insurance', 'agriculture', 'पीक विमा नुकसान सूचना अर्ज', 'फसल बीमा नुकसान सूचना आवेदन', 'Crop Insurance Loss Intimation',
    'मा. कृषी अधिकारी साहेब', 'पीक नुकसानीची सूचना व पंचनामा करण्याबाबत अर्ज', 'पीक, गट क्रमांक व नुकसान तपशील',
    ['माझ्या शेतातील पिकाचे नैसर्गिक आपत्तीमुळे नुकसान झाले असून त्याची सूचना या अर्जाद्वारे देत आहे.', 'तरी कृपया पंचनामा करून पीक विमा लाभ मिळवून द्यावा, ही नम्र विनंती.'],
    '७/१२, पीक विमा पावती, आधार, फोटो'),
  F('drip-irrigation', 'agriculture', 'ठिबक सिंचन अनुदान अर्ज', 'ड्रिप सिंचाई अनुदान आवेदन', 'Drip Irrigation Subsidy Application',
    'मा. तालुका कृषी अधिकारी साहेब', 'ठिबक सिंचन संच अनुदान मिळणेबाबत अर्ज', 'क्षेत्र (हेक्टर) व पीक',
    ['मी ठिबक सिंचन संचासाठी अनुदान मिळावे म्हणून हा अर्ज करीत आहे.', 'माझ्या शेताचा व पिकाचा तपशील खाली दिला आहे.', 'तरी कृपया माझा अर्ज मंजूर करण्यात यावा, ही नम्र विनंती.'],
    '७/१२, ८-अ, आधार, बँक पासबुक, कोटेशन'),
  F('farm-pond', 'agriculture', 'शेततळे योजना अर्ज', 'खेत तालाब योजना आवेदन', 'Farm Pond Scheme Application',
    'मा. तालुका कृषी अधिकारी साहेब', 'शेततळे योजनेचा लाभ मिळणेबाबत अर्ज', 'गट क्रमांक व क्षेत्र',
    ['मी शेततळे योजनेचा लाभ मिळावा म्हणून हा अर्ज करीत आहे.', 'माझ्या शेतजमिनीचा तपशील खाली दिला असून कागदपत्रे जोडली आहेत.', 'तरी कृपया माझा अर्ज मंजूर करण्यात यावा, ही नम्र विनंती.'],
    '७/१२, ८-अ, आधार, बँक पासबुक'),

  // 🏛️ महसूल / दाखले
  F('revenue-residence', 'revenue', 'रहिवासी दाखला अर्ज', 'निवास प्रमाणपत्र आवेदन', 'Residence Certificate Application',
    'मा. तलाठी / तहसीलदार साहेब', 'रहिवासी दाखला मिळणेबाबत अर्ज', 'वास्तव्य कालावधी व पुरावा',
    ['मी या गावचा/गावची रहिवासी असून मला रहिवासी दाखला आवश्यक आहे.', 'तरी कृपया मला रहिवासी दाखला देण्यात यावा, ही नम्र विनंती.'],
    COMMON_DOCS),
  F('revenue-712', 'revenue', '७/१२ दुरुस्ती अर्ज', '७/१२ सुधार आवेदन', '7/12 Correction Application',
    'मा. तलाठी साहेब', '७/१२ उताऱ्यात दुरुस्ती करण्याबाबत अर्ज', 'गट क्रमांक व दुरुस्ती तपशील',
    ['माझ्या ७/१२ उताऱ्यात खाली नमूद केलेली चूक असून ती दुरुस्त करावी म्हणून हा अर्ज करीत आहे.', 'तरी कृपया तपासणी करून दुरुस्ती करण्यात यावी, ही नम्र विनंती.'],
    '७/१२, ८-अ, आधार, पुरावा'),
  F('revenue-name-correction', 'revenue', 'नाव दुरुस्ती अर्ज', 'नाम सुधार आवेदन', 'Name Correction Application',
    'मा. संबंधित अधिकारी साहेब', 'कागदपत्रात नाव दुरुस्ती करण्याबाबत अर्ज', 'जुने नाव व बरोबर नाव',
    ['माझ्या कागदपत्रात नाव चुकीचे नोंदवले गेले असून ते दुरुस्त करावे म्हणून हा अर्ज करीत आहे.', 'बरोबर नावाचा पुरावा सोबत जोडला आहे.', 'तरी कृपया नाव दुरुस्ती करण्यात यावी, ही नम्र विनंती.'],
    'आधार, जुने कागदपत्र, पुरावा'),

  // 🤝 सामाजिक न्याय / पेन्शन
  F('sanjay-gandhi', 'pension', 'संजय गांधी निराधार योजना अर्ज', 'संजय गांधी निराधार योजना आवेदन', 'Sanjay Gandhi Niradhar Scheme Application',
    'मा. तहसीलदार साहेब', 'संजय गांधी निराधार अनुदान योजनेचा लाभ मिळणेबाबत अर्ज', 'प्रवर्ग (विधवा/दिव्यांग/अनाथ इ.) व उत्पन्न',
    ['मी निराधार असून संजय गांधी निराधार योजनेचा लाभ मिळावा म्हणून हा अर्ज करीत आहे.', 'माझी माहिती व कागदपत्रे सोबत जोडली आहेत.', 'तरी कृपया माझा अर्ज मंजूर करण्यात यावा, ही नम्र विनंती.'],
    'आधार, उत्पन्न दाखला, वय पुरावा, बँक पासबुक, फोटो'),
  F('shravanbal', 'pension', 'श्रावणबाळ सेवा राज्य निवृत्तीवेतन अर्ज', 'श्रावणबाळ सेवा राज्य पेंशन आवेदन', 'Shravanbal Pension Application',
    'मा. तहसीलदार साहेब', 'श्रावणबाळ सेवा राज्य निवृत्तीवेतन योजनेचा लाभ मिळणेबाबत अर्ज', 'वय व उत्पन्न तपशील',
    ['मी ६५ वर्षांवरील नागरिक असून श्रावणबाळ योजनेचा लाभ मिळावा म्हणून हा अर्ज करीत आहे.', 'तरी कृपया माझा अर्ज मंजूर करण्यात यावा, ही नम्र विनंती.'],
    'आधार, वय पुरावा, उत्पन्न दाखला, बँक पासबुक'),
  F('widow-pension', 'pension', 'विधवा पेन्शन अर्ज', 'विधवा पेंशन आवेदन', 'Widow Pension Application',
    'मा. तहसीलदार साहेब', 'विधवा पेन्शन योजनेचा लाभ मिळणेबाबत अर्ज', 'पतीचे नाव व मृत्यू दिनांक',
    ['मी विधवा असून मला पेन्शन योजनेचा लाभ मिळावा म्हणून हा अर्ज करीत आहे.', 'आवश्यक कागदपत्रे सोबत जोडली आहेत.', 'तरी कृपया माझा अर्ज मंजूर करण्यात यावा, ही नम्र विनंती.'],
    'आधार, पती मृत्यू दाखला, उत्पन्न दाखला, बँक पासबुक'),
  F('old-age-pension', 'pension', 'वृद्धापकाळ पेन्शन अर्ज', 'वृद्धावस्था पेंशन आवेदन', 'Old Age Pension Application',
    'मा. तहसीलदार साहेब', 'वृद्धापकाळ पेन्शन योजनेचा लाभ मिळणेबाबत अर्ज', 'वय व उत्पन्न तपशील',
    ['मी वृद्ध नागरिक असून मला वृद्धापकाळ पेन्शनचा लाभ मिळावा म्हणून हा अर्ज करीत आहे.', 'तरी कृपया माझा अर्ज मंजूर करण्यात यावा, ही नम्र विनंती.'],
    'आधार, वय पुरावा, उत्पन्न दाखला, बँक पासबुक'),

  // 🏠 घरकुल / स्वच्छता
  F('gharkul-app', 'housing', 'घरकुल योजना अर्ज', 'आवास योजना आवेदन', 'Housing Scheme Application',
    'मा. ग्रामसेवक / गटविकास अधिकारी साहेब', 'घरकुल योजनेत घरकुल मंजूर करण्याबाबत अर्ज', 'सध्याचे घर व जागा तपशील',
    ['मी बेघर / कच्च्या घरात राहत असून घरकुल योजनेचा लाभ मिळावा म्हणून हा अर्ज करीत आहे.', 'माझी माहिती व कागदपत्रे सोबत जोडली आहेत.', 'तरी कृपया माझा अर्ज मंजूर करण्यात यावा, ही नम्र विनंती.'],
    'आधार, रेशन कार्ड, उत्पन्न दाखला, जागा पुरावा, फोटो'),
  F('toilet-app', 'housing', 'शौचालय अनुदान अर्ज', 'शौचालय अनुदान आवेदन', 'Toilet Subsidy Application',
    'मा. ग्रामसेवक साहेब', 'वैयक्तिक शौचालय अनुदान मिळणेबाबत अर्ज', 'घर तपशील',
    ['माझ्या घरी शौचालय नसून शौचालय अनुदान मिळावे म्हणून हा अर्ज करीत आहे.', 'तरी कृपया माझा अर्ज मंजूर करण्यात यावा, ही नम्र विनंती.'],
    'आधार, रेशन कार्ड, बँक पासबुक, फोटो'),

  // 🍚 रेशन / अन्न पुरवठा
  F('ration-new', 'ration', 'नवीन रेशन कार्ड अर्ज', 'नया राशन कार्ड आवेदन', 'New Ration Card Application',
    'मा. तहसीलदार / पुरवठा निरीक्षक साहेब', 'नवीन रेशन कार्ड मिळणेबाबत अर्ज', 'कुटुंब सदस्यांची नावे व वय',
    ['माझ्या कुटुंबाला रेशन कार्ड नसून नवीन रेशन कार्ड मिळावे म्हणून हा अर्ज करीत आहे.', 'कुटुंब सदस्यांची माहिती खाली दिली असून कागदपत्रे जोडली आहेत.', 'तरी कृपया मला रेशन कार्ड देण्यात यावे, ही नम्र विनंती.'],
    'सर्व सदस्य आधार, वीज बिल/भाडेकरार, फोटो'),
  F('ration-add-name', 'ration', 'रेशन कार्डात नाव वाढ अर्ज', 'राशन कार्ड में नाम जोड़ने का आवेदन', 'Ration Card Name Addition Application',
    'मा. तहसीलदार / पुरवठा निरीक्षक साहेब', 'रेशन कार्डात नाव वाढ करण्याबाबत अर्ज', 'वाढ करायचे नाव व नाते',
    ['माझ्या रेशन कार्डात खाली नमूद केलेल्या सदस्याचे नाव वाढ करावे म्हणून हा अर्ज करीत आहे.', 'तरी कृपया नाव वाढ करण्यात यावी, ही नम्र विनंती.'],
    'रेशन कार्ड, आधार, जन्म/विवाह पुरावा'),
  F('ration-delete-name', 'ration', 'रेशन कार्डातून नाव कमी / हस्तांतरण अर्ज', 'राशन कार्ड से नाम हटाने / हस्तांतरण आवेदन', 'Ration Card Name Deletion / Transfer Application',
    'मा. तहसीलदार / पुरवठा निरीक्षक साहेब', 'रेशन कार्डातून नाव कमी / हस्तांतरण करण्याबाबत अर्ज', 'कमी करायचे नाव व कारण',
    ['माझ्या रेशन कार्डातून खाली नमूद केलेले नाव कमी / हस्तांतरित करावे म्हणून हा अर्ज करीत आहे.', 'तरी कृपया आवश्यक कार्यवाही करण्यात यावी, ही नम्र विनंती.'],
    'रेशन कार्ड, आधार, कारणाचा पुरावा'),

  // 🗳️ निवडणूक / मतदान
  F('voter-new', 'election', 'नवीन मतदान ओळखपत्र अर्ज (मसुदा)', 'नया मतदाता पहचान पत्र आवेदन (मसुदा)', 'New Voter ID Application (Draft)',
    'मा. मतदार नोंदणी अधिकारी साहेब', 'मतदार यादीत नाव नोंदणी करण्याबाबत अर्ज', 'जन्मतारीख व वय',
    ['माझे वय १८ वर्षे पूर्ण झाले असून मतदार यादीत माझे नाव नोंदवावे म्हणून हा अर्ज करीत आहे.', 'आवश्यक कागदपत्रे सोबत जोडली आहेत.', 'तरी कृपया माझे नाव मतदार यादीत समाविष्ट करण्यात यावे, ही नम्र विनंती.'],
    'आधार, जन्म पुरावा, पत्ता पुरावा, फोटो'),
  F('voter-correction', 'election', 'मतदान कार्ड दुरुस्ती अर्ज (मसुदा)', 'मतदाता कार्ड सुधार आवेदन (मसुदा)', 'Voter Card Correction Application (Draft)',
    'मा. मतदार नोंदणी अधिकारी साहेब', 'मतदान ओळखपत्रात दुरुस्ती करण्याबाबत अर्ज', 'दुरुस्ती तपशील (नाव/पत्ता/फोटो)',
    ['माझ्या मतदान ओळखपत्रात खाली नमूद केलेली दुरुस्ती करावी म्हणून हा अर्ज करीत आहे.', 'तरी कृपया दुरुस्ती करण्यात यावी, ही नम्र विनंती.'],
    'मतदान कार्ड, आधार, पुरावा, फोटो'),
  F('voter-delete', 'election', 'मतदार यादीतून नाव कमी अर्ज (मसुदा)', 'मतदाता सूची से नाम हटाने का आवेदन (मसुदा)', 'Voter List Name Deletion Application (Draft)',
    'मा. मतदार नोंदणी अधिकारी साहेब', 'मतदार यादीतून नाव कमी करण्याबाबत अर्ज', 'कमी करायचे नाव व कारण',
    ['खाली नमूद केलेले नाव मतदार यादीतून कमी करावे म्हणून हा अर्ज करीत आहे.', 'तरी कृपया आवश्यक कार्यवाही करण्यात यावी, ही नम्र विनंती.'],
    'मतदान कार्ड, कारणाचा पुरावा')
];

const inputCls = 'w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-base sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500';
const labelCls = 'block text-xs font-extrabold text-slate-600 dark:text-slate-300 mb-1';

export const SchemeFormsStudio: React.FC<{ onBackHome: () => void }> = ({ onBackHome }) => {
  const { lang } = useLanguage();
  const L = (mr: string, hi: string, en: string) => (lang === 'en' ? en : lang === 'hi' ? hi : mr);
  const deptLabel = (d: Dept) => (lang === 'en' ? d.en : lang === 'hi' ? d.hi : d.mr);
  const formTitle = (f: SchemeForm) => (lang === 'en' ? f.en : lang === 'hi' ? f.hi : f.mr);

  const [dept, setDept] = useState<DeptId>('education');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [fields, setFields] = useState({
    applicant: '', guardian: '', address: '', village: '', taluka: '', district: 'नाशिक',
    mobile: '', extra: '', place: '', date: new Date().toISOString().slice(0, 10)
  });

  const deptForms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SCHEME_FORMS.filter((f) => f.dept === dept && (!q || f.mr.toLowerCase().includes(q) || f.en.toLowerCase().includes(q) || f.hi.includes(q)));
  }, [dept, search]);

  const selected = SCHEME_FORMS.find((f) => f.id === selectedId) || null;
  const set = (key: keyof typeof fields, value: string) => setFields((p) => ({ ...p, [key]: value }));

  const printForm = () => {
    if (!selected) return;
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const dateLabel = fields.date ? new Date(`${fields.date}T00:00:00`).toLocaleDateString('en-IN') : '';
    const html = `<!doctype html><html lang="mr"><head><meta charset="utf-8"><title>${esc(selected.mr)}</title>
<style>@page{size:A4;margin:18mm}body{font-family:"Noto Sans Devanagari",Arial,sans-serif;font-size:14pt;line-height:1.9;color:#000}
.center{text-align:center}.right{text-align:right}.b{font-weight:700}h2{font-size:16pt;margin:10px 0}
p{margin:8px 0;text-align:justify}.sign{margin-top:56px;text-align:right}.small{font-size:10pt;color:#444}</style></head><body>
<p class="right">दिनांक: ${esc(dateLabel)}</p>
<p>प्रति,<br><span class="b">${esc(selected.authority)}</span>,<br>तालुका ${esc(fields.taluka || '________')}, जिल्हा ${esc(fields.district || '________')}.</p>
<p><span class="b">अर्जदार:</span> ${esc(fields.applicant || '________________________')}${fields.guardian ? `, ${esc(fields.guardian)}` : ''}<br>
<span class="b">पत्ता:</span> ${esc(fields.address || '________________________')}, मु.पो. ${esc(fields.village || '________')}, ता. ${esc(fields.taluka || '________')}, जि. ${esc(fields.district || '________')}${fields.mobile ? `<br><span class="b">मोबाईल:</span> ${esc(fields.mobile)}` : ''}</p>
<h2 class="center">विषय: ${esc(selected.subject)}</h2>
<p>महोदय,</p>
${selected.body.map((line) => `<p>&nbsp;&nbsp;&nbsp;&nbsp;${esc(line)}</p>`).join('')}
${fields.extra.trim() ? `<p><span class="b">${esc(selected.extraLabel)}:</span> ${esc(fields.extra.trim())}</p>` : ''}
<p>&nbsp;&nbsp;&nbsp;&nbsp;सोबत आवश्यक कागदपत्रांच्या प्रती जोडल्या आहेत: ${esc(selected.docs)}.</p>
<p class="sign">आपला/आपली विश्वासू,<br><br><br>(${esc(fields.applicant || '________________')})<br>ठिकाण: ${esc(fields.place || fields.village || '________')}</p>
<p class="small">टीप: हा संपादनीय अर्ज/मसुदा नमुना आहे; संबंधित कार्यालयाच्या अटींनुसार तपासून सादर करावा.</p>
<script>window.onload=function(){window.print()}</script></body></html>`;
    const win = window.open('', '_blank');
    if (win) { win.document.write(html); win.document.close(); }
  };

  return (
    <main className="flex-1 w-full overflow-y-auto bg-slate-100 dark:bg-slate-950">
      <div className="max-w-[1380px] mx-auto px-3 sm:px-5 py-5 space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={onBackHome} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white px-4 text-xs font-extrabold cursor-pointer">
            <ArrowLeft className="w-4 h-4" /> {L('होम', 'होम', 'Home')}
          </button>
          <div>
            <h1 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-white">
              {L('महाराष्ट्र ऑफलाइन योजना फॉर्म — विभागनिहाय', 'महाराष्ट्र ऑफलाइन योजना फॉर्म — विभाग अनुसार', 'Maharashtra Offline Scheme Forms — by Department')}
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
              {L('टाईप करा आणि A4 प्रिंट मारा. हे संपादनीय अर्ज/मसुदा नमुने आहेत; अधिकृत नमुना किंवा शासकीय संलग्नतेचा दावा नाही.',
                'टाइप करें और A4 प्रिंट करें. ये संपादनीय आवेदन/मसुदा नमूने हैं; आधिकारिक प्रारूप या सरकारी संबद्धता का दावा नहीं.',
                'Type and print on A4. These are editable application/draft formats; no claim of official format or government affiliation.')}
            </p>
          </div>
        </div>

        {/* Separate department tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={L('विभाग निवडा', 'विभाग चुनें', 'Choose department')}>
          {DEPARTMENTS.map((d) => {
            const count = SCHEME_FORMS.filter((f) => f.dept === d.id).length;
            return (
              <button key={d.id} type="button" role="tab" aria-selected={dept === d.id}
                onClick={() => { setDept(d.id); setSelectedId(null); }}
                className={`shrink-0 min-h-[52px] rounded-2xl px-4 text-sm font-black cursor-pointer border ${dept === d.id ? 'bg-gradient-to-r from-orange-600 to-amber-500 text-white border-transparent shadow' : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100'}`}>
                {d.emoji} {deptLabel(d)} <span className="opacity-80">({count})</span>
              </button>
            );
          })}
        </div>

        <label className="relative block max-w-xl">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} className={`${inputCls} !pl-9`}
            placeholder={L('या विभागातील फॉर्म शोधा…', 'इस विभाग के फॉर्म खोजें…', 'Search forms in this department…')} />
        </label>

        {/* Info-first list for the selected department */}
        <section aria-label={deptLabel(DEPARTMENTS.find((d) => d.id === dept) || DEPARTMENTS[0])}>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mb-3">
            {(DEPARTMENTS.find((d) => d.id === dept)?.emoji || '')} {deptLabel(DEPARTMENTS.find((d) => d.id === dept) || DEPARTMENTS[0])}
          </h2>
          {deptForms.length === 0 ? (
            <p className="text-sm font-semibold text-slate-500">{L('फॉर्म सापडला नाही.', 'फॉर्म नहीं मिला.', 'No form found.')}</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {deptForms.map((f) => (
                <button key={f.id} type="button" onClick={() => setSelectedId(f.id)}
                  className={`text-left rounded-3xl border p-4 cursor-pointer transition-shadow hover:shadow-lg ${selectedId === f.id ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/30 ring-2 ring-orange-300' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'}`}>
                  <span className="flex items-start gap-3">
                    <span className="w-12 h-12 shrink-0 grid place-items-center rounded-2xl bg-gradient-to-br from-orange-100 to-amber-100 dark:from-orange-500/20 dark:to-amber-500/10 text-orange-600">
                      <FileText className="w-7 h-7" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-black text-slate-900 dark:text-white leading-snug">{formTitle(f)}</span>
                      <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">{f.authority}</span>
                      <span className="block text-[11px] font-semibold text-slate-400 mt-1">{L('कागदपत्रे', 'दस्तावेज़', 'Documents')}: {f.docs}</span>
                      <span className="inline-block mt-2 rounded-full bg-slate-900 dark:bg-orange-600 text-white px-3 py-1 text-[11px] font-black">
                        {L('फॉर्म भरा →', 'फॉर्म भरें →', 'Fill form →')}
                      </span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {selected && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm">
              <h3 className="text-base font-black text-slate-900 dark:text-white mb-3">{formTitle(selected)}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label className={labelCls}>{L('अर्जदाराचे नाव *', 'आवेदक का नाम *', 'Applicant name *')}</label>
                  <input value={fields.applicant} onChange={(e) => set('applicant', e.target.value)} className={inputCls} /></div>
                <div><label className={labelCls}>{L('पालक / पतीचे नाव', 'अभिभावक / पति का नाम', 'Guardian / spouse name')}</label>
                  <input value={fields.guardian} onChange={(e) => set('guardian', e.target.value)} className={inputCls} /></div>
                <div className="sm:col-span-2"><label className={labelCls}>{L('पत्ता', 'पता', 'Address')}</label>
                  <input value={fields.address} onChange={(e) => set('address', e.target.value)} className={inputCls} /></div>
                <div><label className={labelCls}>{L('गाव', 'गाँव', 'Village')}</label>
                  <input value={fields.village} onChange={(e) => set('village', e.target.value)} className={inputCls} /></div>
                <div><label className={labelCls}>{L('तालुका', 'तहसील', 'Taluka')}</label>
                  <input value={fields.taluka} onChange={(e) => set('taluka', e.target.value)} className={inputCls} /></div>
                <div><label className={labelCls}>{L('जिल्हा', 'जिला', 'District')}</label>
                  <input value={fields.district} onChange={(e) => set('district', e.target.value)} className={inputCls} /></div>
                <div><label className={labelCls}>{L('मोबाईल', 'मोबाइल', 'Mobile')}</label>
                  <input value={fields.mobile} onChange={(e) => set('mobile', e.target.value)} inputMode="tel" className={inputCls} /></div>
                <div className="sm:col-span-2"><label className={labelCls}>{selected.extraLabel}</label>
                  <textarea value={fields.extra} onChange={(e) => set('extra', e.target.value)} rows={3} className={inputCls} /></div>
                <div><label className={labelCls}>{L('ठिकाण', 'स्थान', 'Place')}</label>
                  <input value={fields.place} onChange={(e) => set('place', e.target.value)} className={inputCls} /></div>
                <div><label className={labelCls}>{L('दिनांक', 'दिनांक', 'Date')}</label>
                  <input type="date" value={fields.date} onChange={(e) => set('date', e.target.value)} className={inputCls} /></div>
              </div>
              <button type="button" onClick={printForm}
                className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 text-white text-base font-extrabold cursor-pointer">
                <Printer className="w-5 h-5" /> {L('A4 प्रिंट मारा', 'A4 प्रिंट करें', 'Print A4')}
              </button>
              <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                {L('PDF हवा असल्यास प्रिंट विंडोमध्ये “Save as PDF” निवडा.', 'PDF चाहिए तो प्रिंट विंडो में “Save as PDF” चुनें.', 'For PDF, choose “Save as PDF” in the print window.')}
              </p>
            </div>

            {/* A4 preview */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-200/60 dark:bg-slate-900 p-3 sm:p-5">
              <div className="bg-white text-black rounded shadow mx-auto max-w-[210mm] p-6 sm:p-10 text-[13px] sm:text-sm leading-[1.9]">
                <p className="text-right">{L('दिनांक', 'दिनांक', 'Date')}: {fields.date ? new Date(`${fields.date}T00:00:00`).toLocaleDateString('en-IN') : '________'}</p>
                <p>प्रति,<br /><b>{selected.authority}</b>,<br />तालुका {fields.taluka || '________'}, जिल्हा {fields.district || '________'}.</p>
                <p className="mt-3"><b>अर्जदार:</b> {fields.applicant || '________________________'}{fields.guardian ? `, ${fields.guardian}` : ''}<br />
                  <b>पत्ता:</b> {fields.address || '________________________'}, मु.पो. {fields.village || '________'}, ता. {fields.taluka || '________'}, जि. {fields.district || '________'}
                  {fields.mobile ? <><br /><b>मोबाईल:</b> {fields.mobile}</> : null}</p>
                <h4 className="text-center font-black text-base my-4">विषय: {selected.subject}</h4>
                <p>महोदय,</p>
                {selected.body.map((line, i) => <p key={i} className="text-justify">&nbsp;&nbsp;&nbsp;&nbsp;{line}</p>)}
                {fields.extra.trim() && <p><b>{selected.extraLabel}:</b> {fields.extra.trim()}</p>}
                <p>&nbsp;&nbsp;&nbsp;&nbsp;सोबत आवश्यक कागदपत्रांच्या प्रती जोडल्या आहेत: {selected.docs}.</p>
                <div className="text-right mt-14">
                  <p>आपला/आपली विश्वासू,</p>
                  <p className="mt-10">({fields.applicant || '________________'})</p>
                  <p>ठिकाण: {fields.place || fields.village || '________'}</p>
                </div>
                <p className="text-[10px] text-slate-500 mt-8">टीप: हा संपादनीय अर्ज/मसुदा नमुना आहे; संबंधित कार्यालयाच्या अटींनुसार तपासून सादर करावा.</p>
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
};
