import React, { useState } from 'react';
import {
  X,
  BookOpen,
  FileCheck2,
  HelpCircle,
  Search,
  CheckCircle,
  ExternalLink,
  Coins,
  CreditCard,
  Building2,
  Users
} from 'lucide-react';

interface SchemeGuidesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectFormCategory?: (cat: string) => void;
  initialGuideId?: string;
}

interface GuideItem {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  officialAuthority: string;
  validity: string;
  requiredDocuments: string[];
  rules: string[];
  faqs: { q: string; a: string }[];
}

const SCHEME_GUIDES: GuideItem[] = [
  {
    id: 'st_caste',
    category: 'ST जात प्रमाणपत्र व वंशावळ',
    title: 'अनुसूचित जमाती (ST) जात प्रमाणपत्र व नमुना ३ वंशावळ शपथपत्र',
    subtitle: 'उपविभागीय अधिकारी (SDO) कार्यालयाकडून मिळणारा अधिकृत जात दाखला संच',
    officialAuthority: 'उपविभागीय अधिकारी / सक्षम प्राधिकारी (SDO Office)',
    validity: 'कायमस्वरूपी (Lifetime Validity)',
    requiredDocuments: [
      'अर्जदाराचा शाळा सोडल्याचा दाखला (LC) किंवा बोनाफाईड प्रमाणपत्र (जातीचा स्पष्ट उल्लेख असलेला).',
      'अर्जदाराच्या वडिलांचा / आजोबांचा शाळा सोडल्याचा दाखला (६ सप्टेंबर १९५० पूर्वीचा पुरावा अत्यंत महत्त्वाचा).',
      'कुटुंबातील रक्ताच्या नात्यातील व्यक्तींचा जात वैधता प्रमाणपत्र (Caste Validity Certificate - उपलब्ध असल्यास).',
      'महसुली पुरावे (७/१२ उतारा, ८-अ, जुने हक्कनोंद पत्रक, किंवा कोतवाल नोंद वही नक्कल).',
      'नमुना ३ नुसार सविस्तर वंशावळ वृक्ष (Family Tree) आणि १०० रुपयांच्या स्टॅम्पवर स्वयं घोषणापत्र.'
    ],
    rules: [
      'एसटी जात प्रमाणपत्रासाठी ६ सप्टेंबर १९५० पूर्वीचा मूळ वास्तव्याचा व जातीचा पुरावा सिद्ध करावा लागतो.',
      'वंशावळीमध्ये खापरपणजोबा $\\rightarrow$ पणजोबा $\\rightarrow$ आजोबा $\\rightarrow$ वडील $\\rightarrow$ अर्जदार असा सरळ रक्तसंबंध स्पष्ट असणे बंधनकारक आहे.',
      'लग्न झालेल्या स्त्रियांसाठी माहेरचे सर्व पुरावे व वंशावळ जोडणे आवश्यक असते.'
    ],
    faqs: [
      {
        q: '१९५० पूर्वीचा पुरावा नसेल तर काय करावे?',
        a: 'गावातील जुनी कोतवाल बुक नक्कल, जन्म-मृत्यू नोंद वही, किंवा जुने महसूल फेरफार अभिलेख मिळवण्यासाठी तहसील कार्यालयात अर्ज करता येतो.'
      },
      {
        q: 'वंशावळ कोणाची लावावी लागते?',
        a: 'वंशावळ नेहमी वडिलांच्या (पितृसत्ताक) रक्ताच्या नात्यातील पुरुषांची व त्यांच्या वंशजांची असावी लागते.'
      }
    ]
  },
  {
    id: 'income_certificate',
    category: 'उत्पन्नाचा दाखला',
    title: 'तहसीलदार उत्पन्नाचा दाखला (प्रपत्र-अ मिळकत घोषणापत्र)',
    subtitle: 'विविध शासकीय योजना, शिष्यवृत्ती व सवलतींसाठी आवश्यक ३ वर्षांचा दाखला',
    officialAuthority: 'तहसीलदार / नायब तहसीलदार कार्यालय',
    validity: '१ वर्ष किंवा ३ वर्षे (आर्थिक वर्षासाठी)',
    requiredDocuments: [
      'अर्जदाराचे आधार कार्ड व रेशन कार्ड (पिवळे/केशरी/अंत्योदय).',
      'तलाठी यांचा मूळ उत्पन्न अहवाल (शेती उत्पन्न, बागायत/जिरायत तपशील).',
      'नोकरीत असल्यास फॉर्म १६ किंवा नियोक्ता (Employer) यांचे वेतन प्रमाणपत्र.',
      'व्यवसाय असल्यास बँक पासबुक, GST रिटर्न किंवा स्वयं घोषणापत्र.',
      'प्रपत्र-अ नुसार मागील ३ वर्षांच्या उत्पन्नाचा तपशीलवार तक्ता.'
    ],
    rules: [
      'कुटुंबातील सर्व कमवत्या सदस्यांचे एकत्रित उत्पन्न दाखवण्यात यावे.',
      'विद्यार्थी शिष्यवृत्तीसाठी उत्पन्नाची कमाल मर्यादा शासनाने ठरवून दिलेल्या निकषांनुसार (उदा. ₹२.५ लाख किंवा ₹८ लाख) असावी लागते.'
    ],
    faqs: [
      {
        q: '३ वर्षांचा दाखला का लागतो?',
        a: 'नॉन-क्रीमीलेअर आणि उच्च शिक्षण शिष्यवृत्तीसाठी शासनाने मागील सलग ३ वर्षांच्या उत्पन्नाची सरासरी तपासणे अनिवार्य केले आहे.'
      }
    ]
  },
  {
    id: 'obc_sc_caste',
    category: 'OBC / SC / VJNT',
    title: 'इतर मागासवर्गीय (OBC / SC / NT / SBC) जात प्रमाणपत्र व नॉन-क्रीमीलेअर',
    subtitle: '७ पानी अधिकृत संच, परिशिष्ट व हमीपत्र',
    officialAuthority: 'उपविभागीय अधिकारी (प्रांत अधिकारी)',
    validity: 'जात दाखला: कायमस्वरूपी | नॉन-क्रीमीलेअर: ३ वर्षे',
    requiredDocuments: [
      'अर्जदाराचा जन्म दाखला किंवा शाळा सोडल्याचा दाखला.',
      'OBC साठी १३ ऑक्टोबर १९६७ पूर्वीचा; SC/ST साठी १९५० पूर्वीचा; VJNT साठी १९६१ पूर्वीचा पुरावा.',
      'मागील ३ वर्षांचे अधिकृत उत्पन्नाचे दाखले (नॉन-क्रीमीलेअरसाठी उत्पन्न ₹८ लाखांपेक्षा कमी असणे आवश्यक).',
      'नमुना २ व नमुना ३ स्वयं घोषणापत्र आणि स्थानिक रहिवासी दाखला.'
    ],
    rules: [
      'नॉन-क्रीमीलेअर प्रमाणपत्रासाठी शेती उत्पन्नाव्यतिरिक्त इतर स्त्रोतांचे उत्पन्न मोजले जाते.',
      'जातीच्या पुराव्यावर खाडाखोड किंवा संशयास्पद बदल असल्यास अर्ज नामंजूर होऊ शकतो.'
    ],
    faqs: [
      {
        q: 'नॉन-क्रीमीलेअर कोणाला मिळते?',
        a: 'ज्या कुटुंबाचे वार्षिक उत्पन्न मागील सलग ३ वर्षे प्रत्येकी ₹८ लाखांपेक्षा कमी आहे, अशा OBC, VJNT, व SBC प्रवर्गातील उमेदवारांना मिळते.'
      }
    ]
  },
  {
    id: 'pan_card',
    category: 'पॅन कार्ड अर्ज',
    title: 'नवीन पॅन कार्ड (Form 49A) व दुरुस्ती (Correction CR-01)',
    subtitle: 'आयकर विभाग (Income Tax Department - NSDL/UTIITSL) नमुना',
    officialAuthority: 'आयकर विभाग (UTIITSL / Protean NSDL)',
    validity: 'कायमस्वरूपी (Lifetime)',
    requiredDocuments: [
      'ओळखीचा पुरावा: आधार कार्ड (नाव व जन्मतारीख अचूक असावी).',
      'पत्ता पुरावा: आधार कार्ड, वीज बिल, मतदान कार्ड किंवा पासपोर्ट.',
      'जन्मतारीख पुरावा: आधार कार्ड, १०वी बोर्ड प्रमाणपत्र किंवा जन्म दाखला.',
      'दुरुस्तीसाठी: जुन्या पॅन कार्डची स्पष्ट झेरॉक्स प्रत.',
      '२ ताजे रंगीत पासपोर्ट आकाराचे फोटो (३.५ x २.५ सेंमी) व काळ्या शाईने स्वाक्षरी.'
    ],
    rules: [
      'डाव्या फोटोवर तिरकी स्वाक्षरी (अर्धी फोटोवर व अर्धी फॉर्मवर) करणे आवश्यक आहे.',
      'उजव्या फोटोखाली दिलेल्या बॉक्समध्ये आणि दुसऱ्या पानावर उजव्या कोपऱ्यात स्पष्ट स्वाक्षरी असावी.',
      'नावामध्ये किंवा वडिलांच्या नावात दुरुस्ती असल्यास अधिकृत गॅझेट किंवा पुरावा जोडावा लागतो.'
    ],
    faqs: [
      {
        q: 'फोटो व सही कशी अपलोड करावी?',
        a: 'आपल्या पोर्टलवर फक्त फोटो व सहीची फाईल अपलोड करा, सिस्टीम दोन्ही पानांवर आपोआप अचूक बॉक्समध्ये पेस्ट करून २-पानी संपूर्ण PDF तयार करते.'
      }
    ]
  },
  {
    id: 'self_decl',
    category: '१६ शासकीय स्वघोषणापत्रे',
    title: 'महाराष्ट्र शासन मान्य १६ विविध शासकीय स्वयं घोषणापत्रे',
    subtitle: 'ग्रामपंचायत, तलाठी व शासकीय योजनांसाठी लागणारे प्रतिज्ञापत्र',
    officialAuthority: 'ग्राम महसूल व स्थानिक स्वराज्य संस्था',
    validity: 'संबंधित कामापुरती वैध',
    requiredDocuments: [
      'रहिवास दाखला: आधार कार्ड, वीज बिल व ग्रामपंचायत कर पावती.',
      'विधवा दाखला: पतीचा मूळ मृत्यू दाखला व रेशन कार्ड.',
      'विभक्त कुटुंब दाखला: विभक्त घराचा नमुना ८ उतारा व स्वतंत्र रेशन कार्ड.',
      'शौचालय दाखला: ग्रामपंचायत कर पावती व वापर प्रमाणपत्र.',
      'बेरोजगार दाखला: पदवी/डिप्लोमा गुणपत्रिका व स्वयं घोषणापत्र.'
    ],
    rules: [
      'स्वघोषणापत्रामध्ये खोटी माहिती देणे भारतीय दंड विधान संहितेनुसार दंडनीय अपराध आहे.',
      'अर्जदाराची स्वाक्षरी आणि दिनांक व्यवस्थित नोंदवणे आवश्यक आहे.'
    ],
    faqs: [
      {
        q: 'नोटरी किंवा स्टॅम्प पेपरची गरज असते का?',
        a: 'महाराष्ट्र शासनाच्या शासन निर्णयानुसार बहुतांश योजनांसाठी १०० रुपयांच्या स्टॅम्पऐवजी साध्या कागदावर स्वयं घोषणापत्र कायदेशीररीत्या वैध ठरवले आहे.'
      }
    ]
  },
  {
    id: 'domicile',
    category: 'रहिवासी / अधिवास (Domicile)',
    title: 'महाराष्ट्र रहिवासी / अधिवास प्रमाणपत्र (Domicile & Nationality)',
    subtitle: 'वय, राष्ट्रीयत्व आणि महाराष्ट्र राज्यातील कायम वास्तव्याचा शासकीय दाखला',
    officialAuthority: 'तहसीलदार / नायब तहसीलदार कार्यालय (आपले सरकार पोर्टल)',
    validity: 'कायमस्वरूपी (Lifetime)',
    requiredDocuments: [
      'अर्जदाराचे आधार कार्ड आणि पासपोर्ट आकाराचा ताजा फोटो.',
      'शाळा सोडल्याचा दाखला (LC) / जन्म दाखला / बोनाफाईड प्रमाणपत्र.',
      'मागील सलग १५ वर्षांचा महाराष्ट्र राज्यातील वास्तव्याचा पुरावा (वीज बिल, रेशन कार्ड, ७/१२, भाडेकरार किंवा शाळेची कागदपत्रे).',
      'स्वयंघोषणापत्र (Self-Declaration) आणि रेशन कार्डची प्रत.'
    ],
    rules: [
      'अर्जदार किंवा त्याचे आई-वडील किमान १५ वर्षे महाराष्ट्राचे रहिवासी असावेत.',
      '१८ वर्षांखालील अर्जदारांसाठी वडिलांच्या नावे असलेले वास्तव्याचे पुरावे जोडणे गरजेचे असते.'
    ],
    faqs: [
      {
        q: 'वय, राष्ट्रीयत्व आणि अधिवास दाखला एकत्र मिळतो का?',
        a: 'होय, आपले सरकार पोर्टलवर एकाच अर्जात Age, Nationality आणि Domicile प्रमाणपत्र दिले जाते.'
      }
    ]
  },
  {
    id: 'ews',
    category: 'EWS प्रमाणपत्र (१०% आरक्षण)',
    title: 'आर्थिकदृष्ट्या दुर्बल घटक (EWS) पात्रता प्रमाणपत्र',
    subtitle: 'खुल्या प्रवर्गातील कुटुंबांना शिक्षण व नोकरीमध्ये १०% आरक्षणासाठी प्रमाणपत्र',
    officialAuthority: 'तहसीलदार / उपविभागीय अधिकारी कार्यालय',
    validity: '१ आर्थिक वर्ष (१ एप्रिल ते ३१ मार्च)',
    requiredDocuments: [
      'अर्जदाराचा शाळा सोडल्याचा दाखला (LC) किंवा जन्म दाखला (खुल्या प्रवर्गाचा पुरावा).',
      'मागील ३ आर्थिक वर्षांचे कुटुंबाचे उत्पन्नाचे पुरावे (तलाठी उत्पन्न अहवाल / फॉर्म १६ / ITR).',
      'जमीन धारणा तपशील (७/१२ आणि ८-अ उतारा) तसेच घराचे मालमत्ता पत्रक / ग्रामपंचायत नमुना ८.',
      'रेशन कार्ड, आधार कार्ड व EWS स्वयंघोषणापत्र.'
    ],
    rules: [
      'कुटुंबाचे एकत्रित वार्षिक उत्पन्न ₹८ लाखांपेक्षा कमी असणे आवश्यक आहे.',
      'अर्जदार SC, ST, OBC, VJNT किंवा SBC आरक्षणाचा लाभ घेत नसलेला असावा.',
      '५ एकरपेक्षा जास्त शेतजमीन किंवा १,००० चौ.फूटपेक्षा जास्त निवासी फ्लॅट नसावा.'
    ],
    faqs: [
      {
        q: 'EWS प्रमाणपत्र दरवर्षी नूतनीकरण करावे लागते का?',
        a: 'होय, प्रत्येक नवीन आर्थिक वर्षासाठी ताज्या उत्पन्नाच्या आधारे EWS दाखला पुन्हा काढणे आवश्यक असते.'
      }
    ]
  },
  {
    id: 'ncl',
    category: 'नॉन-क्रिमीलेअर (NCL)',
    title: 'नॉन-क्रिमीलेअर प्रमाणपत्र (Non-Creamy Layer Certificate)',
    subtitle: 'OBC, VJNT, SBC प्रवर्गातील उमेदवारांसाठी शैक्षणिक व भरती आरक्षणासाठी अनिवार्य',
    officialAuthority: 'उपविभागीय अधिकारी (SDO / प्रांत अधिकारी)',
    validity: '३ आर्थिक वर्षे (कमवत्या स्त्रोतांनुसार)',
    requiredDocuments: [
      'सक्षम प्राधिकाऱ्याने दिलेले जात प्रमाणपत्र (Caste Certificate).',
      'मागील सलग ३ आर्थिक वर्षांचे अधिकृत उत्पन्नाचे दाखले.',
      'अर्जदाराचे आधार कार्ड, रेशन कार्ड व शाळा दाखला (LC).',
      'वडिलांचे किंवा कुटुंबाचे नोकरी/व्यवसाय उत्पन्न प्रमाणपत्र व स्वयंघोषणापत्र.'
    ],
    rules: [
      'मागील सलग तीन आर्थिक वर्षांत कुटुंबाचे एकूण वार्षिक उत्पन्न ₹८ लाखांपेक्षा कमी असावे.',
      'क्लास १ अधिकारी असलेल्या पालकांच्या मुलांसाठी शासन निर्णयानुसार विशेष निकष लागू होतात.'
    ],
    faqs: [
      {
        q: 'नॉन-क्रिमीलेअर आणि जात दाखला एकच आहेत का?',
        a: 'नाही. जात दाखला कायमस्वरूपी असतो, तर नॉन-क्रिमीलेअर दाखला केवळ आर्थिक स्थिती दर्शवतो आणि त्याची वैधता मर्यादित असते.'
      }
    ]
  },
  {
    id: 'rent_agreement',
    category: 'भाडेकरारनामा (Rent Agreement)',
    title: 'निवासी भाडेकरारनामा व ऑनलाइन नोंदणी मार्गदर्शक',
    subtitle: '११ महिन्यांचा लीव्ह अँड लायसन्स करार, अटी व आवश्यक कागदपत्रे',
    officialAuthority: 'दुय्यम निबंधक कार्यालय / ऑनलाइन e-Registration (IGR Maharashtra)',
    validity: 'करारात नमूद केलेला कालावधी (साधारण ११ महिने ते ५ वर्षे)',
    requiredDocuments: [
      'घरमालक व भाडेकरू दोघांचे आधार कार्ड आणि पॅन कार्ड.',
      'मिळकतीचा पुरावा (इंडेक्स-२, मालमत्ता कर पावती किंवा वीज बिल).',
      'दोन साक्षीदारांची आधार कार्ड व पूर्ण माहिती.',
      'बायोमेट्रिक पडताळणीसाठी वेबकॅम/फिंगरप्रिंट डिव्हाइस (ऑनलाइन नोंदणीसाठी).'
    ],
    rules: [
      'भाडेकरारामध्ये मासिक भाडे, डिपॉझिट रक्कम, देखभाल खर्च व नोटीस कालावधी स्पष्ट लिहावा.',
      'पत्ता पुराव्यासाठी किंवा पोलीस पडताळणीसाठी नोंदणीकृत (Registered) भाडेकरार ग्राह्य धरला जातो.'
    ],
    faqs: [
      {
        q: 'नोटरी आणि रजिस्टर्ड भाडेकरारामध्ये फरक काय?',
        a: 'रजिस्टर्ड (IGR) कराराला पूर्ण कायदेशीर मान्यता असून बँक, पासपोर्ट व गॅस जोडणीसाठी तो सर्वत्र ग्राह्य धरला जातो.'
      }
    ]
  },
  {
    id: 'ladki_bahin',
    category: 'लाडकी बहीण योजना',
    title: 'मुख्यमंत्री माझी लाडकी बहीण योजना — पात्रता व कागदपत्रे',
    subtitle: 'महाराष्ट्र राज्यातील पात्र महिलांसाठी दरमहा आर्थिक सहाय्य योजना',
    officialAuthority: 'महिला व बालविकास विभाग, महाराष्ट्र शासन (Nari Shakti Doot / पोर्टल)',
    validity: 'योजनेच्या अटींनुसार वार्षिक e-KYC आवश्यक',
    requiredDocuments: [
      'अर्जदार महिलेचे आधार कार्ड (बँक खात्याशी DBT लिंक असणे अत्यंत आवश्यक).',
      'महाराष्ट्र राज्याचा रहिवासी दाखला किंवा १५ वर्षांपूर्वीचे रेशन कार्ड / मतदान ओळखपत्र / शाळा दाखला.',
      'वार्षिक उत्पन्न ₹२.५ लाखांपेक्षा कमी असल्याचा दाखला किंवा पिवळे/केशरी रेशन कार्ड.',
      'पासपोर्ट साईज फोटो, बँक पासबुक प्रत व हमीपत्र.'
    ],
    rules: [
      'महिलेचे वय २१ ते ६५ वर्षांच्या दरम्यान असावे आणि ती महाराष्ट्राची रहिवासी असावी.',
      'कुटुंबातील कोणीही आयकरदाता किंवा नियमित सरकारी कर्मचारी नसावा.',
      'बँक खात्याला Aadhaar Seeding (DBT Active) असणे बंधनकारक आहे.'
    ],
    faqs: [
      {
        q: 'हप्ता बँक खात्यात जमा न झाल्यास काय तपासावे?',
        a: 'बँकेत जाऊन आधार सीडिंग (NPCI/DBT Mapping) सक्रिय आहे का याची खात्री करा आणि e-KYC पूर्ण करा.'
      }
    ]
  },
  {
    id: 'pm_kisan',
    category: 'PM-Kisan सन्मान निधी',
    title: 'PM-Kisan सन्मान निधी योजना — नोंदणी व e-KYC मार्गदर्शक',
    subtitle: 'पात्र शेतकरी कुटुंबांना वार्षिक ₹६,००० (३ हप्त्यांत) थेट बँक खात्यात सहाय्य',
    officialAuthority: 'कृषी विभाग व महसूल विभाग (pmkisan.gov.in)',
    validity: 'चालू राहण्यासाठी e-KYC व Land Seeding आवश्यक',
    requiredDocuments: [
      'शेतकऱ्याच्या नावे असलेला ताजा ७/१२ व ८-अ उतारा.',
      'आधार कार्ड (मोबाईल नंबर लिंक असलेला).',
      'आधार-DBT लिंक असलेले बँक खाते पासबुक.',
      'रेशन कार्ड व कुटुंबातील सदस्यांचा तपशील.'
    ],
    rules: [
      'लाभ मिळवण्यासाठी e-KYC, Land Seeding आणि Aadhaar Bank Seeding हे तिन्ही ‘YES’ असणे आवश्यक आहे.',
      'संवैधानिक पद धारक किंवा आयकर भरणारे शेतकरी या योजनेसाठी पात्र नसतात.'
    ],
    faqs: [
      {
        q: 'नवीन ७/१२ नावावर झाल्यास नोंदणी कशी करावी?',
        a: 'pmkisan.gov.in पोर्टलवर किंवा जवळच्या CSC / सेवा केंद्रात जाऊन New Farmer Registration करता येते.'
      }
    ]
  },
  {
    id: 'mahadbt',
    category: 'MahaDBT शिष्यवृत्ती',
    title: 'MahaDBT शिष्यवृत्ती अर्ज व कागदपत्रे (PDF Size Tips)',
    subtitle: 'विद्यार्थ्यांसाठी Post-Matric शिष्यवृत्ती, फी माफी व वसतिगृह योजना',
    officialAuthority: 'MahaDBT पोर्टल (mahadbt.maharashtra.gov.in)',
    validity: 'प्रत्येक शैक्षणिक वर्षात नूतनीकरण आवश्यक',
    requiredDocuments: [
      'आधार कार्ड व आधार लिंक मोबाईल नंबर.',
      'चालू वर्षाचा उत्पन्नाचा दाखला (तहसीलदार सहीसह).',
      'जात प्रमाणपत्र, नॉन-क्रिमीलेअर (लागू असल्यास) व रहिवासी दाखला.',
      'मागील सर्व वर्षांच्या गुणपत्रिका, प्रवेश पावती व बोनाफाईड प्रमाणपत्र.',
      'बँक पासबुक व कॉलेज फी पावती (PDF साईझ 15–256 KB मर्यादेत).'
    ],
    rules: [
      'सर्व स्कॅन केलेली कागदपत्रे स्पष्ट आणि 256 KB च्या आत (Compress PDF टूल वापरून) अपलोड करावीत.',
      'फॉर्म भरल्यानंतर तो कॉलेज लॉगिनला फॉरवर्ड झाल्याची खात्री करावी.'
    ],
    faqs: [
      {
        q: 'PDF फाईल मोठी असल्यास काय करावे?',
        a: 'आपल्या पोर्टलवरील Compress PDF टूल वापरून काही सेकंदात फाईल 50 KB ते 200 KB च्या दरम्यान कमी करता येते.'
      }
    ]
  },
  {
    id: 'scholarship_hamipatra',
    category: 'शिष्यवृत्ती हमीपत्र',
    title: 'शिष्यवृत्ती हमीपत्र / स्वयंघोषणापत्र व पालक हमीपत्र मार्गदर्शक',
    subtitle: 'MahaDBT व इतर शिष्यवृत्तीसाठी लागणारे हमीपत्र, बँक DBT संमती व गॅप प्रमाणपत्र',
    officialAuthority: 'संबंधित महाविद्यालय / MahaDBT पोर्टल',
    validity: 'प्रत्येक शैक्षणिक वर्षासाठी स्वतंत्र',
    requiredDocuments: [
      'विद्यार्थी व पालक आधार कार्ड.',
      'आधार संलग्न बँक पासबुक (DBT साठी).',
      'प्रवेश पावती व बोनाफाईड प्रमाणपत्र.',
      'गॅप असल्यास गॅप प्रमाणपत्र / स्वयंघोषणापत्र.'
    ],
    rules: [
      'एकाच वेळी दोन शिष्यवृत्तींचा लाभ घेता येत नाही; हमीपत्रात तसे स्पष्ट लिहावे.',
      'हमीपत्र हा मसुदा नमुना आहे — महाविद्यालयाच्या अटींनुसार तपासून सही करावी.',
      'ऑफलाइन फॉर्म विभागात (शिक्षण/MahaDBT) टाईप करून A4 प्रिंट तयार नमुने उपलब्ध आहेत.'
    ],
    faqs: [
      {
        q: 'हमीपत्र कोणाच्या नावाने द्यावे?',
        a: 'विद्यार्थ्याने स्वतःचे व पालकांनी पालक हमीपत्र वेगळे द्यावे, जसे महाविद्यालय मागेल तसे.'
      }
    ]
  },
  {
    id: 'ayushman',
    category: 'आयुष्मान भारत / आरोग्य कार्ड',
    title: 'आयुष्मान भारत (PM-JAY) व महात्मा फुले जन आरोग्य योजना',
    subtitle: 'पात्र कुटुंबांना नोंदणीकृत रुग्णालयांमध्ये मोफत उपचारासाठी आरोग्य कार्ड',
    officialAuthority: 'आरोग्य विभाग / राज्य आरोग्य हमी सोसायटी',
    validity: 'योजनेच्या अटींनुसार कुटुंबासाठी वार्षिक संरक्षण',
    requiredDocuments: [
      'पिवळे / केशरी / अंत्योदय रेशन कार्ड किंवा SECC पात्रता नोंद.',
      'कुटुंबातील प्रत्येक सदस्याचे आधार कार्ड व आधार लिंक मोबाईल नंबर.',
      'पासपोर्ट फोटो / लाईव्ह फोटो (e-KYC दरम्यान काढला जातो).'
    ],
    rules: [
      'कुटुंबातील प्रत्येक सदस्याचे स्वतंत्र e-KYC करून आयुष्मान कार्ड डाउनलोड करता येते.',
      'महाराष्ट्र राज्यात विस्तारित योजनेद्वारे अधिक रुग्णालयांमध्ये कॅशलेस उपचार मिळतात.'
    ],
    faqs: [
      {
        q: 'आयुष्मान कार्ड PVC मध्ये प्रिंट करता येते का?',
        a: 'होय, डाउनलोड केलेली PDF फाईल आपल्या PVC Auto Crop टूलने क्रॉप करून स्मार्ट कार्डवर प्रिंट करता येते.'
      }
    ]
  }
];

export const SchemeGuidesModal: React.FC<SchemeGuidesModalProps> = ({
  isOpen,
  onClose,
  onSelectFormCategory,
  initialGuideId
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGuideId, setSelectedGuideId] = useState<string>(initialGuideId || 'st_caste');

  React.useEffect(() => {
    if (isOpen && initialGuideId) {
      setSelectedGuideId(initialGuideId);
    }
  }, [isOpen, initialGuideId]);

  if (!isOpen) return null;

  const filteredGuides = SCHEME_GUIDES.filter(
    (g) =>
      g.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.subtitle.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeGuide =
    SCHEME_GUIDES.find((g) => g.id === selectedGuideId) || SCHEME_GUIDES[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-xs p-2.5 sm:p-5 no-print">
      <div className="bg-white dark:bg-slate-950 rounded-2xl shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col border border-slate-200 dark:border-slate-800 overflow-hidden studio-stage-enter">
        {/* Ultra Pro Studio Header */}
        <div className="brand-hero text-white px-4 sm:px-6 py-4 flex items-center justify-between gap-3 shrink-0 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[10.5px] font-semibold text-amber-300/90 flex items-center gap-1.5">
                <span>mauliservices.in</span>
                <span aria-hidden="true">·</span>
                <span>योजना व दाखले मार्गदर्शक स्टुडिओ</span>
              </div>
              <h3 className="font-editorial font-bold text-base sm:text-xl tracking-tight leading-tight text-white truncate">
                दाखले माहिती व कागदपत्रे मार्गदर्शक
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="बंद करा"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clean Studio Search Bar */}
        <div className="px-4 sm:px-6 py-3 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="दाखल्याचे नाव किंवा कागदपत्र शोधा (उदा. ST जात, उत्पन्न, पॅन)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-400/40 focus:border-amber-500"
            />
          </div>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
            एकूण मार्गदर्शक: {filteredGuides.length}
          </span>
        </div>

        {/* Main Body (Left studio rail + Right editorial detail) */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Left Category Navigation */}
          <div className="w-full md:w-72 lg:w-80 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 p-2.5 overflow-y-auto shrink-0 space-y-1 max-h-48 md:max-h-none">
            {filteredGuides.map((guide, idx) => {
              const isSelected = selectedGuideId === guide.id;
              return (
                <button
                  type="button"
                  key={guide.id}
                  onClick={() => setSelectedGuideId(guide.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors cursor-pointer flex items-start gap-2.5 ${
                    isSelected
                      ? 'brand-btn shadow-xs'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  <span
                    className={`text-[10px] font-mono font-bold pt-0.5 tabular-nums shrink-0 ${
                      isSelected ? 'text-amber-300' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold leading-tight line-clamp-1">
                      {guide.category}
                    </div>
                    <div
                      className={`text-[10.5px] leading-tight line-clamp-1 mt-0.5 ${
                        isSelected ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {guide.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Editorial Guide Content */}
          <div className="flex-1 p-5 sm:p-7 overflow-y-auto space-y-6 text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-white dark:bg-slate-950">
            {/* Title & Meta */}
            <div className="border-b border-slate-200 dark:border-slate-800 pb-4 space-y-2">
              <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                {activeGuide.category}
              </div>
              <h4 className="font-editorial text-lg sm:text-2xl font-bold text-slate-900 dark:text-white leading-snug">
                {activeGuide.title}
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">{activeGuide.subtitle}</p>

              {/* Hairline Meta Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 text-[11.5px]">
                <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400 block text-[10.5px] font-semibold">सक्षम प्राधिकारी</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100 mt-0.5 block">{activeGuide.officialAuthority}</span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400 block text-[10.5px] font-semibold">वैधता कालावधी</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100 mt-0.5 block">{activeGuide.validity}</span>
                </div>
              </div>
            </div>

            {/* Required Documents */}
            <div className="space-y-2.5">
              <h5 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>आवश्यक कागदपत्रांची यादी</span>
              </h5>
              <div className="bg-emerald-50/40 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/80 rounded-xl p-4 space-y-2.5">
                {activeGuide.requiredDocuments.map((doc, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-slate-800 dark:text-emerald-100 text-xs sm:text-[13px]">
                    <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>{doc}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Important Rules */}
            <div className="space-y-2.5">
              <h5 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>महत्त्वाचे नियम व अटी</span>
              </h5>
              <div className="bg-amber-50/40 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/80 rounded-xl p-4 space-y-2 text-amber-950 dark:text-amber-100 text-xs sm:text-[13px]">
                {activeGuide.rules.map((rule, idx) => (
                  <div key={idx} className="flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-600 dark:bg-amber-400 shrink-0 mt-2"></span>
                    <span>{rule.replace(/\$\\rightarrow\$/g, '→')}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* FAQs */}
            {activeGuide.faqs.length > 0 && (
              <div className="space-y-2.5">
                <h5 className="font-bold text-sm text-slate-900 dark:text-white">वारंवार विचारले जाणारे प्रश्न</h5>
                <div className="space-y-2.5">
                  {activeGuide.faqs.map((faq, idx) => (
                    <div key={idx} className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                      <div className="font-bold text-slate-900 dark:text-white text-xs sm:text-[13px]">प्र. {faq.q}</div>
                      <div className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">उत्तर: {faq.a}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            सार्वजनिक शासन निर्णय व मार्गदर्शक माहितीवर आधारित
          </span>
          <div className="flex items-center gap-2">
            {onSelectFormCategory && ['st_caste', 'income_certificate', 'obc_sc_caste', 'pan_card', 'self_decl'].includes(activeGuide.id) && (
              <button
                type="button"
                onClick={() => {
                  const map: Record<string, string> = {
                    st_caste: 'ST_CASTE',
                    income_certificate: 'INCOME_DECLARATION',
                    obc_sc_caste: 'OBC_SC_CASTE',
                    pan_card: 'PAN_CARD_49A',
                    self_decl: 'SELF_DECLARATIONS_16'
                  };
                  onSelectFormCategory(map[activeGuide.id]);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 brand-btn text-xs font-bold rounded-lg cursor-pointer transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>थेट फॉर्म उघडा</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-900 dark:bg-slate-800 hover:bg-black dark:hover:bg-slate-700 text-white text-xs font-bold rounded-lg cursor-pointer transition-colors"
            >
              बंद करा
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
