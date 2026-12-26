import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Globe } from 'lucide-react';

export type AppLanguage = 'mr' | 'hi' | 'en';

const STORAGE_KEY = 'mauli_app_lang';

const TRANSLATIONS = {
  mr: {
    langName: 'मराठी',
    header: {
      homeTitle: 'MAULISERVICES.IN होम पेज',
      home: 'होम',
      tools: 'डिजिटल टूल्स',
      forms: 'दाखले फॉर्म्स',
      guides: 'मार्गदर्शक',
      backHomeTitle: 'होम पेजवर परत जा',
      toolsHubBtn: 'टूल्स हब',
      allPages: 'सर्व',
      villages: 'गावे',
      villagesTitle: 'जतन केलेले गाव निवडा किंवा सेव्ह करा',
      login: 'लॉगिन',
      demoTitle: 'नमुना माहिती भरा',
      resetTitle: 'सर्व फॉर्म रिकामा करा',
      proActive: 'प्रो सक्रिय',
      loginPlan: 'लॉगिन / प्लॅन घ्या',
      proShort: 'प्रो',
      planShort: 'प्लॅन',
      admin: 'ॲडमीन',
      adminTitle: 'मास्टर ॲडमीन लॉगिन व कंट्रोल पॅनेल',
      printPdfBtn: 'PDF डाउनलोड / प्रिंट',
      themeAuto: 'Auto',
      themeNight: 'Night',
      themeDay: 'Day',
      themeAutoTitle: 'थीम: ऑटो (सिस्टमनुसार) — बदलण्यासाठी क्लिक करा',
      themeNightTitle: 'थीम: नाईट मोड — ऑटो करण्यासाठी क्लिक करा',
      themeDayTitle: 'थीम: डे मोड — नाईट मोड करण्यासाठी क्लिक करा',
      mobileHome: 'होम पेज',
      mobileTools: 'डिजिटल सेवा टूल्स (५०+)',
      mobileForms: 'मराठी डिजिटल फॉर्म्स',
      mobileGuides: 'दाखले माहिती व मार्गदर्शक',
      mobileProActive: 'माझे प्रो खाते (सक्रिय)',
      mobileCustomerPlan: 'ग्राहक लॉगिन / प्लॅन घ्या',
      mobileChangeForm: 'फॉर्म बदला:',
      mobileSample: 'नमुना भरा',
      mobileReset: 'रीसेट',
      mobileThemeColor: 'रंग थीम निवडा:',
      languageLabel: 'भाषा:',
      menuOpen: 'मेनू उघडा',
      menuClose: 'मेनू बंद करा'
    },
    footer: {
      mobilePrefix: 'मो.',
      suggestForm: 'नवीन फॉर्म सुचवा',
      guidesFaq: 'मार्गदर्शक व FAQ',
      privacy: 'Privacy Policy',
      terms: 'Terms & Conditions',
      disclaimer: 'Disclaimer',
      about: 'About & Contact',
      rights: 'सर्व हक्क राखीव.',
      independent: 'स्वतंत्र ऑनलाइन PDF, फोटो व डिजिटल फॉर्म मसुदा टूल्स पोर्टल — कोणत्याही शासकीय संस्थेशी संलग्न नाही (Independent Private Portal)'
    },
    home: {
      heroKicker: 'MAULISERVICES.IN · ५०+ डिजिटल टूल्स · ८ मराठी फॉर्म संच · सुरक्षित ब्राउझर प्रक्रिया',
      heroTitle: 'सर्व डिजिटल सेवा टूल्स आणि मराठी फॉर्म्स एकाच पोर्टलवर',
      heroDesc: 'PVC कार्ड क्रॉप, पासपोर्ट फोटो शीट, PDF कॉम्प्रेस, जात प्रमाणपत्र व स्मार्ट वंशावळ, कृषी हमीपत्र, घरकुल संच आणि पॅन कार्ड फोटो-सही पेस्ट — सर्व काही सोप्या ड्रॅग-अँड-ड्रॉप आणि अचूक मार्गदर्शनासह.',
      searchPlaceholder: 'कोणते काम हवे आहे? उदा. PVC, PDF, ST जात, कृषी, बायोडेटा...',
      searchBtn: 'शोधा',
      noDirectMatch: 'थेट जुळणारे निकाल नाहीत.',
      searchAllTools: 'सर्व टूल्समध्ये शोधा',
      formLabel: 'फॉर्म',
      toolLabel: 'टूल',
      openToolsCta: 'डिजिटल टूल्स उघडा (५०+)',
      viewFormsCta: 'मराठी फॉर्म्स पहा',
      themeColor: 'थीम रंग:',
      heroImgAlt: 'आधुनिक डिजिटल सेवा केंद्र डेस्क आणि कागदपत्रे',
      heroImgKicker: 'जलद · अचूक · प्रिंटसाठी तयार',
      heroImgTitle: 'प्रत्येक टूल व फॉर्मसाठी सोप्या आकृती मार्गदर्शकासह',
      howHeading: 'ही वेबसाइट कशी वापरायची? (४ सोप्या पायऱ्यांची आकृती)',
      howSubtitle: 'नवीन ग्राहक व सेवा केंद्र चालकांसाठी एकदम सोपी कार्यपद्धती',
      howTip: 'कोणताही पासपोर्ट फोटो, सही किंवा PDF फाईल थेट अपलोड बॉक्सवर ड्रॅग-अँड-ड्रॉप करू शकता.',
      step1Title: 'टूल किंवा फॉर्म निवडा',
      step1Desc: 'वरच्या शोधातून किंवा खालील विभागातून हवे ते काम निवडा.',
      step2Title: 'माहिती / फाईल टाका',
      step2Desc: 'नाव भरा किंवा फोटो / PDF थेट ड्रॅग-अँड-ड्रॉप करा.',
      step3Title: 'थेट प्रिव्ह्यू तपासा',
      step3Desc: 'A4 किंवा फोटो शीटवरील अंतिम मांडणी स्क्रीनवर पहा.',
      step4Title: 'PDF डाउनलोड / प्रिंट',
      step4Desc: 'एका क्लिकमध्ये स्पष्ट प्रत सेव्ह किंवा प्रिंट करा.',
      mainDeptKicker: 'प्रमुख विभाग',
      mainDeptTitle: 'तुम्हाला आज कोणते काम करायचे आहे?',
      mainDeptSub: 'रंगीत कार्डावरून थेट योग्य विभाग उघडा',
      sec1Kicker: 'विभाग ०१ · ५०+ ऑनलाइन टूल्स',
      sec1Title: 'डिजिटल सेवा व क्रिएटिव्ह टूल्स',
      sec1Desc: 'PDF कॉम्प्रेस, मर्ज, स्प्लिट, PVC कार्ड क्रॉप, पासपोर्ट फोटो शीट, बॅकग्राउंड रिमूव्हर, AI डॉक्युमेंट स्कॅनर, बायोडेटा, रेझ्युमे आणि UPI QR स्टँडी.',
      sec1OpenAll: 'सर्व टूल्स उघडा',
      sec1PdfLink: 'PDF टूल्स',
      sec1PhotoLink: 'फोटो स्टुडिओ',
      sec2KickerPrefix: 'विभाग ०२',
      sec2ReadyForms: 'तयार अर्ज संच',
      sec2Title: 'मराठी डिजिटल फॉर्म्स व दाखले मसुदे',
      sec2Desc: 'ST/OBC/SC जात प्रमाणपत्र व स्मार्ट वंशावळ वृक्ष, बहु-व्यक्ती नाव तफावत, कृषी हमीपत्र संच, घरकुल संच (रमाई ५ / शबरी १२), पॅन फोटो-सही व शोकसंदेश पत्रिका.',
      sec2OpenBtn: 'फॉर्म भरायला सुरुवात करा',
      sec2DocsLink: 'आवश्यक कागदपत्रे',
      popKicker: 'सर्वाधिक वापरली जाणारी साधने',
      popTitle: 'लोकप्रिय डिजिटल सेवा टूल्स',
      popViewAll: 'सर्व ५०+ टूल्स गॅलरी पहा',
      formsKicker: 'तयार A4 प्रिंटयोग्य नमुने',
      formsTitle: 'मराठी डिजिटल फॉर्म्स व दाखले मसुदे',
      formsGuidesBtn: 'कागदपत्रे मार्गदर्शक व FAQ',
      openFormBtn: 'फॉर्म उघडा',
      deptAll: 'सर्व विभाग',
      deptRevenue: 'महसूल व दाखले',
      deptKrushi: 'कृषी विभाग',
      deptGharkul: 'घरकुल व ग्रामपंचायत',
      deptPan: 'पॅन कार्ड',
      deptShoksandesh: 'शोकसंदेश पत्रिका',
      trust1Title: '१००% ब्राउझरमध्ये सुरक्षित प्रक्रिया',
      trust1Desc: 'तुमचे फोटो, PDF आणि कागदपत्रे कोणत्याही सर्व्हरवर अपलोड होत नाहीत. सर्व काम थेट तुमच्या मोबाईल किंवा कॉम्प्युटरवर सुरक्षित होते.',
      trust2Title: 'मोबाईल व कॉम्प्युटरवर सोपे काम',
      trust2Desc: 'ड्रॅग-अँड-ड्रॉप अपलोड, Auto / Day / Night मोड आणि ६ आकर्षक रंग थीम्समुळे दिवस-रात्र काम करणे आरामदायी होते.',
      trust3Title: 'जलद व प्रिंटसाठी अचूक PDF',
      trust3Desc: 'मजकूर भरा, थेट प्रिव्ह्यू तपासा आणि A4 / 4×6 / CR80 आकारात तयार झालेली स्पष्ट प्रत लगेच डाउनलोड किंवा प्रिंट करा.',
      guidesTitle: 'महत्त्वाच्या शासकीय योजना व दाखले मार्गदर्शक',
      guidesSub: 'लागणारी कागदपत्रे, पात्रता निकष व FAQ एकाच ठिकाणी वाचा.',
      guidesAllBtn: 'सर्व १३ मार्गदर्शक वाचा'
    },
    toolsHub: {
      proTools: 'प्रोफेशनल टूल्स',
      safeBrowser: '१००% ब्राउझरमध्ये सुरक्षित',
      title: 'डिजिटल सेवा व क्रिएटिव्ह टूल्स हब',
      homeBtn: 'होम पेज',
      allToolsBtn: 'सर्व टूल्स पहा',
      formsBtn: 'मुख्य डिजिटल फॉर्म्स',
      searchPlaceholder: 'टूल शोधा (उदा. Notary, Biodata, QR)...',
      unlocked: 'अनलॉक झाले',
      notFound: 'या शोधाशी जुळणारे टूल सापडले नाही.',
      showAllAgain: 'सर्व टूल्स पुन्हा दाखवा',
      subUnlocked: 'तुमच्या सक्रिय सबस्क्रिप्शन प्लॅनमुळे हे टूल मोफत खुले आहे.',
      paidUnlocked: 'पेमेंट पूर्ण झाले आहे. टूल वापरण्यासाठी खुले आहे.',
      payPrefix: 'AmPay ने',
      paySuffix: 'भरून टूल सुरू करा',
      payHint: 'सुरक्षित ऑनलाईन पेमेंट पूर्ण होताच हे टूल तात्काळ अनलॉक होईल.',
      tabs: {
        all: 'सर्व टूल्स',
        seva: 'सेवा केंद्र',
        photo: 'फोटो प्रिंट',
        creative: 'डिझाइन स्टुडिओ',
        pdf: 'Smart PDF',
        image: 'इमेज टूल्स',
        utility: 'GIF / ZIP / इतर'
      },
      sections: {
        sevaTitle: 'Essential आणि सेवा केंद्र टूल्स',
        sevaSub: 'PVC कार्ड, स्कॅनर, पासपोर्ट फोटो, बिल व शासकीय मसुदे',
        photoTitle: 'Photo Print आणि स्मार्ट फोटो टूल्स',
        photoSub: 'बॅकग्राउंड रिमूव्ह, नोटरी फोटो, जॉईंट फोटो व 4×6 प्रिंट शीट',
        creativeTitle: 'Creative Design स्टुडिओ',
        creativeSub: 'बायोडेटा, रेझ्युमे CV, ID कार्ड, अर्ज व दुकान पोस्टर',
        pdfTitle: 'Smart PDF टूल्स',
        pdfSub: 'कॉम्प्रेस KB, मर्ज, स्प्लिट, क्रॉप, वॉटरमार्क व अनलॉक',
        imageTitle: 'Image एडिट व कन्व्हर्ट टूल्स',
        imageSub: 'बॅच कॉम्प्रेस, फॉरमॅट बदल, क्रॉप, सर्कल व कोलाज',
        utilityTitle: 'GIF, ZIP व युटिलिटी टूल्स',
        utilitySub: 'ट्रान्सलेटर, कॅल्क्युलेटर्स, मराठी टायपिंग, बारकोड व ZIP'
      }
    },
    scanner: {
      title: 'AI डॉक्युमेंट स्कॅनर व ऑटो A4 सेटअप Pro',
      badge: 'ऑटो सरळ + ID Front-Back + A4',
      subtitle: 'वाकडे/खराब आधार कार्ड व कागदपत्रे आपोआप सरळ व स्वच्छ करा आणि Front-Back ID किंवा अनेक पाने थेट A4 वर सेट करून प्रिंट काढा.',
      tabScan: 'स्कॅन व ऑटो सरळ',
      tabId: 'ID Front & Back (A4)',
      tabA4: 'A4 पेज सेटअप',
      autoOnUpload: 'अपलोड होताच ऑटो सरळ करा',
      uploadTitle: 'वाकडे कागदपत्र / आधार कार्ड फोटो निवडा',
      uploadHint: 'JPG, PNG, WEBP (आपोआप सरळ होईल)',
      autoStraighten: 'ऑटो सरळ',
      corners4: '४-कोन',
      original: 'मूळ',
      saveStraight: 'सरळ करून सेव्ह',
      cancel: 'रद्द',
      autoCorners: 'ऑटो कोन शोधा',
      filterTitle: 'स्कॅन फिल्टर निवडा',
      shadowLabel: 'सावली / डाग काढा',
      brightnessLabel: 'ब्राइटनेस',
      contrastLabel: 'कॉन्ट्रास्ट',
      thresholdLabel: 'अक्षर ठळकपणा (Threshold)',
      sharpenLabel: 'अक्षर स्पष्टता (Sharpen)',
      rotateLabel: 'कोन सरळ करा (Rotate)',
      queueBtn: 'A4 यादीत',
      printBtn: 'प्रिंट',
      a4DirectPrint: 'A4 थेट प्रिंट',
      allPagesPdf: 'सर्व पाने PDF',
      allPrint: 'सर्व प्रिंट',
      pageJpg: 'पान JPG',
      close: 'बंद करा',
      ok: 'ठीक'
    }
  },
  hi: {
    langName: 'हिंदी',
    header: {
      homeTitle: 'MAULISERVICES.IN होम पेज',
      home: 'होम',
      tools: 'डिजिटल टूल्स',
      forms: 'प्रमाणपत्र फॉर्म्स',
      guides: 'गाइड्स',
      backHomeTitle: 'होम पेज पर वापस जाएँ',
      toolsHubBtn: 'टूल्स हब',
      allPages: 'सभी',
      villages: 'गाँव',
      villagesTitle: 'सहेजे गए गाँव चुनें या सेव करें',
      login: 'लॉगिन',
      demoTitle: 'नमूना जानकारी भरें',
      resetTitle: 'सभी फॉर्म खाली करें',
      proActive: 'प्रो सक्रिय',
      loginPlan: 'लॉगिन / प्लान लें',
      proShort: 'प्रो',
      planShort: 'प्लान',
      admin: 'एडमिन',
      adminTitle: 'मास्टर एडमिन लॉगिन व कंट्रोल पैनल',
      printPdfBtn: 'PDF डाउनलोड / प्रिंट',
      themeAuto: 'Auto',
      themeNight: 'Night',
      themeDay: 'Day',
      themeAutoTitle: 'थीम: ऑटो (सिस्टम अनुसार) — बदलने के लिए क्लिक करें',
      themeNightTitle: 'थीम: नाइट मोड — ऑटो करने के लिए क्लिक करें',
      themeDayTitle: 'थीम: डे मोड — नाइट मोड के लिए क्लिक करें',
      mobileHome: 'होम पेज',
      mobileTools: 'डिजिटल सेवा टूल्स (50+)',
      mobileForms: 'मराठी डिजिटल फॉर्म्स',
      mobileGuides: 'प्रमाणपत्र जानकारी व गाइड',
      mobileProActive: 'मेरा प्रो खाता (सक्रिय)',
      mobileCustomerPlan: 'ग्राहक लॉगिन / प्लान लें',
      mobileChangeForm: 'फॉर्म बदलें:',
      mobileSample: 'नमूना भरें',
      mobileReset: 'रीसेट',
      mobileThemeColor: 'रंग थीम चुनें:',
      languageLabel: 'भाषा:',
      menuOpen: 'मेनू खोलें',
      menuClose: 'मेनू बंद करें'
    },
    footer: {
      mobilePrefix: 'मो.',
      suggestForm: 'नया फॉर्म सुझाएँ',
      guidesFaq: 'गाइड व FAQ',
      privacy: 'Privacy Policy',
      terms: 'Terms & Conditions',
      disclaimer: 'Disclaimer',
      about: 'About & Contact',
      rights: 'सर्वाधिकार सुरक्षित.',
      independent: 'स्वतंत्र ऑनलाइन PDF, फोटो व डिजिटल फॉर्म ड्राफ्ट टूल्स पोर्टल — किसी भी सरकारी संस्था से संबद्ध नहीं (Independent Private Portal)'
    },
    home: {
      heroKicker: 'MAULISERVICES.IN · 50+ डिजिटल टूल्स · 8 फॉर्म सेट · सुरक्षित ब्राउज़र प्रक्रिया',
      heroTitle: 'सभी डिजिटल सेवा टूल्स और सरकारी फॉर्म्स एक ही पोर्टल पर',
      heroDesc: 'PVC कार्ड क्रॉप, पासपोर्ट फोटो शीट, PDF कंप्रेस, जाति प्रमाणपत्र व स्मार्ट वंशावली, कृषि हमीपत्र, आवास योजना सेट और पैन कार्ड फोटो-साइन पेस्ट — सब कुछ आसान ड्रैग-एंड-ड्रॉप और सटीक मार्गदर्शन के साथ।',
      searchPlaceholder: 'कौन सा काम चाहिए? जैसे PVC, PDF, ST जाति, कृषि, बायोडेटा...',
      searchBtn: 'खोजें',
      noDirectMatch: 'सीधे मेल खाने वाले परिणाम नहीं मिले।',
      searchAllTools: 'सभी टूल्स में खोजें',
      formLabel: 'फॉर्म',
      toolLabel: 'टूल',
      openToolsCta: 'डिजिटल टूल्स खोलें (50+)',
      viewFormsCta: 'सरकारी फॉर्म्स देखें',
      themeColor: 'थीम रंग:',
      heroImgAlt: 'आधुनिक डिजिटल सेवा केंद्र डेस्क और दस्तावेज़',
      heroImgKicker: 'तेज़ · सटीक · प्रिंट के लिए तैयार',
      heroImgTitle: 'हर टूल व फॉर्म के लिए आसान चित्र मार्गदर्शन के साथ',
      howHeading: 'इस वेबसाइट का उपयोग कैसे करें? (4 आसान चरण)',
      howSubtitle: 'नए ग्राहकों व सेवा केंद्र संचालकों के लिए एकदम आसान प्रक्रिया',
      howTip: 'कोई भी पासपोर्ट फोटो, हस्ताक्षर या PDF फ़ाइल सीधे अपलोड बॉक्स पर ड्रैग-एंड-ड्रॉप कर सकते हैं।',
      step1Title: 'टूल या फॉर्म चुनें',
      step1Desc: 'ऊपर सर्च से या नीचे के विभाग से अपना काम चुनें।',
      step2Title: 'जानकारी / फ़ाइल डालें',
      step2Desc: 'नाम भरें या फोटो / PDF सीधे ड्रैग-एंड-ड्रॉप करें।',
      step3Title: 'लाइव प्रीव्यू जांचें',
      step3Desc: 'A4 या फोटो शीट पर अंतिम लेआउट स्क्रीन पर देखें।',
      step4Title: 'PDF डाउनलोड / प्रिंट',
      step4Desc: 'एक क्लिक में साफ़ कॉपी सेव या प्रिंट करें।',
      mainDeptKicker: 'प्रमुख विभाग',
      mainDeptTitle: 'आज आपको कौन सा काम करना है?',
      mainDeptSub: 'रंगीन कार्ड से सीधे सही विभाग खोलें',
      sec1Kicker: 'विभाग 01 · 50+ ऑनलाइन टूल्स',
      sec1Title: 'डिजिटल सेवा व क्रिएटिव टूल्स',
      sec1Desc: 'PDF कंप्रेस, मर्ज, स्प्लिट, PVC कार्ड क्रॉप, पासपोर्ट फोटो शीट, बैकग्राउंड रिमूवर, AI डॉक्यूमेंट स्कैनर, बायोडेटा, रिज्यूमे और UPI QR स्टैंडी।',
      sec1OpenAll: 'सभी टूल्स खोलें',
      sec1PdfLink: 'PDF टूल्स',
      sec1PhotoLink: 'फोटो स्टूडियो',
      sec2KickerPrefix: 'विभाग 02',
      sec2ReadyForms: 'तैयार आवेदन सेट',
      sec2Title: 'मराठी डिजिटल फॉर्म्स व प्रमाणपत्र ड्राफ्ट',
      sec2Desc: 'ST/OBC/SC जाति प्रमाणपत्र व स्मार्ट वंशावली, नाम अंतर शपथपत्र, कृषि हमीपत्र सेट, आवास योजना सेट (रमाई 5 / शबरी 12), पैन फोटो-साइन व शोकसंदेश पत्रिका।',
      sec2OpenBtn: 'फॉर्म भरना शुरू करें',
      sec2DocsLink: 'आवश्यक दस्तावेज़',
      popKicker: 'सबसे अधिक उपयोग किए जाने वाले टूल',
      popTitle: 'लोकप्रिय डिजिटल सेवा टूल्स',
      popViewAll: 'सभी 50+ टूल्स गैलरी देखें',
      formsKicker: 'तैयार A4 प्रिंटयोग्य नमूने',
      formsTitle: 'मराठी डिजिटल फॉर्म्स व प्रमाणपत्र ड्राफ्ट',
      formsGuidesBtn: 'दस्तावेज़ गाइड व FAQ',
      openFormBtn: 'फॉर्म खोलें',
      deptAll: 'सभी विभाग',
      deptRevenue: 'राजस्व व प्रमाणपत्र',
      deptKrushi: 'कृषि विभाग',
      deptGharkul: 'आवास व ग्राम पंचायत',
      deptPan: 'पैन कार्ड',
      deptShoksandesh: 'शोकसंदेश पत्रिका',
      trust1Title: '100% ब्राउज़र में सुरक्षित प्रक्रिया',
      trust1Desc: 'आपके फोटो, PDF और दस्तावेज़ किसी भी सर्वर पर अपलोड नहीं होते। सारा काम सीधे आपके मोबाइल या कंप्यूटर पर सुरक्षित होता है।',
      trust2Title: 'मोबाइल व कंप्यूटर पर आसान काम',
      trust2Desc: 'ड्रैग-एंड-ड्रॉप अपलोड, Auto / Day / Night मोड और 6 आकर्षक रंग थीम के साथ दिन-रात काम करना आरामदायक है।',
      trust3Title: 'तेज़ व प्रिंट के लिए सटीक PDF',
      trust3Desc: 'विवरण भरें, लाइव प्रीव्यू देखें और A4 / 4×6 / CR80 आकार में तैयार साफ़ कॉपी तुरंत डाउनलोड या प्रिंट करें।',
      guidesTitle: 'महत्वपूर्ण सरकारी योजनाएँ व प्रमाणपत्र गाइड',
      guidesSub: 'आवश्यक दस्तावेज़, पात्रता नियम व FAQ एक ही जगह पढ़ें।',
      guidesAllBtn: 'सभी 13 गाइड पढ़ें'
    },
    toolsHub: {
      proTools: 'प्रोफेशनल टूल्स',
      safeBrowser: '100% ब्राउज़र में सुरक्षित',
      title: 'डिजिटल सेवा व क्रिएटिव टूल्स हब',
      homeBtn: 'होम पेज',
      allToolsBtn: 'सभी टूल्स देखें',
      formsBtn: 'मुख्य डिजिटल फॉर्म्स',
      searchPlaceholder: 'टूल खोजें (जैसे Notary, Biodata, QR)...',
      unlocked: 'अनलॉक हो गया',
      notFound: 'इस खोज से मेल खाने वाला कोई टूल नहीं मिला।',
      showAllAgain: 'सभी टूल्स फिर दिखाएँ',
      subUnlocked: 'आपके सक्रिय सब्सक्रिप्शन प्लान के कारण यह टूल मुफ्त खुला है।',
      paidUnlocked: 'भुगतान पूरा हो गया है। टूल उपयोग के लिए खुला है।',
      payPrefix: 'AmPay से',
      paySuffix: 'देकर टूल शुरू करें',
      payHint: 'सुरक्षित ऑनलाइन भुगतान पूरा होते ही यह टूल तुरंत अनलॉक हो जाएगा।',
      tabs: {
        all: 'सभी टूल्स',
        seva: 'सेवा केंद्र',
        photo: 'फोटो प्रिंट',
        creative: 'डिज़ाइन स्टूडियो',
        pdf: 'Smart PDF',
        image: 'इमेज टूल्स',
        utility: 'GIF / ZIP / अन्य'
      },
      sections: {
        sevaTitle: 'Essential और सेवा केंद्र टूल्स',
        sevaSub: 'PVC कार्ड, स्कैनर, पासपोर्ट फोटो, बिल व सरकारी ड्राफ्ट',
        photoTitle: 'Photo Print और स्मार्ट फोटो टूल्स',
        photoSub: 'बैकग्राउंड रिमूव, नोटरी फोटो, जॉइंट फोटो व 4×6 प्रिंट शीट',
        creativeTitle: 'Creative Design स्टूडियो',
        creativeSub: 'बायोडेटा, रिज्यूमे CV, ID कार्ड, आवेदन व दुकान पोस्टर',
        pdfTitle: 'Smart PDF टूल्स',
        pdfSub: 'कंप्रेस KB, मर्ज, स्प्लिट, क्रॉप, वॉटरमार्क व अनलॉक',
        imageTitle: 'Image एडिट व कन्वर्ट टूल्स',
        imageSub: 'बैच कंप्रेस, फॉर्मेट बदलें, क्रॉप, सर्कल व कोलाज',
        utilityTitle: 'GIF, ZIP व यूटिलिटी टूल्स',
        utilitySub: 'ट्रांसलेटर, कैलकुलेटर, मराठी टाइपिंग, बारकोड व ZIP'
      }
    },
    scanner: {
      title: 'AI डॉक्यूमेंट स्कैनर व ऑटो A4 सेटअप Pro',
      badge: 'ऑटो सीधा + ID Front-Back + A4',
      subtitle: 'टेढ़े/खराब आधार कार्ड व दस्तावेज़ अपने-आप सीधे और साफ़ करें तथा Front-Back ID या कई पेज सीधे A4 पर सेट कर प्रिंट करें।',
      tabScan: 'स्कैन व ऑटो सीधा',
      tabId: 'ID Front & Back (A4)',
      tabA4: 'A4 पेज सेटअप',
      autoOnUpload: 'अपलोड होते ही ऑटो सीधा करें',
      uploadTitle: 'टेढ़ा दस्तावेज़ / आधार कार्ड फोटो चुनें',
      uploadHint: 'JPG, PNG, WEBP (अपने-आप सीधा होगा)',
      autoStraighten: 'ऑटो सीधा',
      corners4: '4-कोन',
      original: 'मूल',
      saveStraight: 'सीधा करके सेव करें',
      cancel: 'रद्द',
      autoCorners: 'ऑटो कोन खोजें',
      filterTitle: 'स्कैन फिल्टर चुनें',
      shadowLabel: 'परछाई / दाग हटाएँ',
      brightnessLabel: 'ब्राइटनेस',
      contrastLabel: 'कॉन्ट्रास्ट',
      thresholdLabel: 'अक्षर गहराई (Threshold)',
      sharpenLabel: 'अक्षर स्पष्टता (Sharpen)',
      rotateLabel: 'कोण सीधा करें (Rotate)',
      queueBtn: 'A4 सूची में',
      printBtn: 'प्रिंट',
      a4DirectPrint: 'A4 सीधा प्रिंट',
      allPagesPdf: 'सभी पेज PDF',
      allPrint: 'सभी प्रिंट',
      pageJpg: 'पेज JPG',
      close: 'बंद करें',
      ok: 'ठीक'
    }
  },
  en: {
    langName: 'English',
    header: {
      homeTitle: 'MAULISERVICES.IN Home Page',
      home: 'Home',
      tools: 'Digital Tools',
      forms: 'Certificate Forms',
      guides: 'Guides',
      backHomeTitle: 'Return to Home Page',
      toolsHubBtn: 'Tools Hub',
      allPages: 'All',
      villages: 'Villages',
      villagesTitle: 'Select or save village profile',
      login: 'Login',
      demoTitle: 'Fill sample data',
      resetTitle: 'Reset all fields',
      proActive: 'Pro Active',
      loginPlan: 'Login / Get Plan',
      proShort: 'Pro',
      planShort: 'Plan',
      admin: 'Admin',
      adminTitle: 'Master Admin Login & Control Panel',
      printPdfBtn: 'Download PDF / Print',
      themeAuto: 'Auto',
      themeNight: 'Night',
      themeDay: 'Day',
      themeAutoTitle: 'Theme: Auto (System) — click to switch',
      themeNightTitle: 'Theme: Night Mode — click for Auto',
      themeDayTitle: 'Theme: Day Mode — click for Night Mode',
      mobileHome: 'Home Page',
      mobileTools: 'Digital Service Tools (50+)',
      mobileForms: 'Marathi Digital Forms',
      mobileGuides: 'Certificate Info & Guides',
      mobileProActive: 'My Pro Account (Active)',
      mobileCustomerPlan: 'Customer Login / Get Plan',
      mobileChangeForm: 'Switch Form:',
      mobileSample: 'Fill Sample',
      mobileReset: 'Reset',
      mobileThemeColor: 'Choose Color Theme:',
      languageLabel: 'Language:',
      menuOpen: 'Open menu',
      menuClose: 'Close menu'
    },
    footer: {
      mobilePrefix: 'Mob.',
      suggestForm: 'Suggest a Form',
      guidesFaq: 'Guides & FAQ',
      privacy: 'Privacy Policy',
      terms: 'Terms & Conditions',
      disclaimer: 'Disclaimer',
      about: 'About & Contact',
      rights: 'All rights reserved.',
      independent: 'Independent online PDF, photo & digital form drafting tools portal — not affiliated with any government agency.'
    },
    home: {
      heroKicker: 'MAULISERVICES.IN · 50+ Digital Tools · 8 Form Suites · Safe Browser Processing',
      heroTitle: 'All Digital Service Tools & Official Forms in One Portal',
      heroDesc: 'PVC card crop, passport photo sheets, PDF compression, caste certificate & smart family tree, agriculture declarations, housing forms, and PAN photo-signature paste — fast, simple, and print-ready.',
      searchPlaceholder: 'What do you need? e.g. PVC, PDF, ST Caste, Biodata, Scanner...',
      searchBtn: 'Search',
      noDirectMatch: 'No direct matches found.',
      searchAllTools: 'Search all tools',
      formLabel: 'Form',
      toolLabel: 'Tool',
      openToolsCta: 'Open Digital Tools (50+)',
      viewFormsCta: 'View Forms',
      themeColor: 'Theme Color:',
      heroImgAlt: 'Modern digital service center desk and documents',
      heroImgKicker: 'Fast · Accurate · Print-Ready',
      heroImgTitle: 'Guided step-by-step visual help for every tool and form',
      howHeading: 'How to use this website? (4 Simple Steps)',
      howSubtitle: 'Simple workflow for customers and digital service center operators',
      howTip: 'You can drag and drop any passport photo, signature, or PDF directly onto upload boxes.',
      step1Title: 'Pick a tool or form',
      step1Desc: 'Choose what you need from search or the sections below.',
      step2Title: 'Add details / files',
      step2Desc: 'Fill information or drag-and-drop your photo / PDF.',
      step3Title: 'Check live preview',
      step3Desc: 'Verify the final A4 or photo sheet layout right on screen.',
      step4Title: 'Download PDF / Print',
      step4Desc: 'Save or print a crisp copy in a single click.',
      mainDeptKicker: 'Main Workspaces',
      mainDeptTitle: 'What would you like to do today?',
      mainDeptSub: 'Open the right workspace directly from either card',
      sec1Kicker: 'Section 01 · 50+ Online Tools',
      sec1Title: 'Digital Service & Creative Tools',
      sec1Desc: 'PDF compress, merge, split, PVC card crop, passport photo sheet, background remover, AI document scanner, biodata, resume, and UPI QR standee.',
      sec1OpenAll: 'Open All Tools',
      sec1PdfLink: 'PDF Tools',
      sec1PhotoLink: 'Photo Studio',
      sec2KickerPrefix: 'Section 02',
      sec2ReadyForms: 'Ready Form Suites',
      sec2Title: 'Marathi Digital Forms & Certificate Drafts',
      sec2Desc: 'ST/OBC/SC caste certificates & smart family tree, multi-person name variance affidavit, agriculture declarations, housing bundles, PAN photo-sign, and obituary cards.',
      sec2OpenBtn: 'Start Filling Forms',
      sec2DocsLink: 'Required Documents',
      popKicker: 'Most Used Tools',
      popTitle: 'Popular Digital Service Tools',
      popViewAll: 'View all 50+ tools gallery',
      formsKicker: 'Ready A4 Printable Templates',
      formsTitle: 'Marathi Digital Forms & Certificate Drafts',
      formsGuidesBtn: 'Document Guides & FAQ',
      openFormBtn: 'Open Form',
      deptAll: 'All Departments',
      deptRevenue: 'Revenue & Certificates',
      deptKrushi: 'Agriculture',
      deptGharkul: 'Housing & Gram Panchayat',
      deptPan: 'PAN Card',
      deptShoksandesh: 'Obituary Card',
      trust1Title: '100% Secure Browser Processing',
      trust1Desc: 'Your photos, PDFs, and documents stay private on your device and are processed right inside your browser.',
      trust2Title: 'Easy on Mobile & Desktop',
      trust2Desc: 'Drag-and-drop uploads, Auto / Day / Night mode, and 6 crisp color themes make daily work comfortable.',
      trust3Title: 'Fast & Print-Accurate PDF',
      trust3Desc: 'Enter details, check live preview, and download or print exact A4 / 4×6 / CR80 output instantly.',
      guidesTitle: 'Important Government Scheme & Certificate Guides',
      guidesSub: 'Read required documents, eligibility rules, and FAQs in one place.',
      guidesAllBtn: 'Read all 13 guides'
    },
    toolsHub: {
      proTools: 'Professional Tools',
      safeBrowser: '100% Safe in Browser',
      title: 'Digital Service & Creative Tools Hub',
      homeBtn: 'Home Page',
      allToolsBtn: 'View All Tools',
      formsBtn: 'Main Digital Forms',
      searchPlaceholder: 'Search tool (e.g. Notary, Biodata, QR)...',
      unlocked: 'Unlocked',
      notFound: 'No tool matched your search.',
      showAllAgain: 'Show all tools',
      subUnlocked: 'This tool is free and unlocked with your active subscription plan.',
      paidUnlocked: 'Payment complete. Tool is ready to use.',
      payPrefix: 'Pay',
      paySuffix: 'with AmPay to Unlock',
      payHint: 'This tool unlocks immediately after secure online payment.',
      tabs: {
        all: 'All Tools',
        seva: 'Service Center',
        photo: 'Photo Print',
        creative: 'Design Studio',
        pdf: 'Smart PDF',
        image: 'Image Tools',
        utility: 'GIF / ZIP / More'
      },
      sections: {
        sevaTitle: 'Essential & Service Center Tools',
        sevaSub: 'PVC cards, scanner, passport photos, billing & official drafts',
        photoTitle: 'Photo Print & Smart Photo Tools',
        photoSub: 'BG remover, notary photo, joint photo & 4×6 print sheets',
        creativeTitle: 'Creative Design Studio',
        creativeSub: 'Biodata, Resume CV, ID cards, applications & shop posters',
        pdfTitle: 'Smart PDF Tools',
        pdfSub: 'Compress KB, merge, split, crop, watermark & unlock',
        imageTitle: 'Image Edit & Convert Tools',
        imageSub: 'Batch compress, format converter, crop, circle & collage',
        utilityTitle: 'GIF, ZIP & Utility Tools',
        utilitySub: 'Translator, calculators, Marathi typing, barcode & ZIP'
      }
    },
    scanner: {
      title: 'AI Document Scanner & Auto A4 Setup Pro',
      badge: 'Auto Straighten + ID Front-Back + A4',
      subtitle: 'Automatically straighten and clean tilted Aadhaar cards & documents, then arrange Front-Back IDs or multiple pages directly on A4 for printing.',
      tabScan: 'Scan & Straighten',
      tabId: 'ID Front & Back (A4)',
      tabA4: 'A4 Page Setup',
      autoOnUpload: 'Auto-straighten on upload',
      uploadTitle: 'Select tilted document / Aadhaar photo',
      uploadHint: 'JPG, PNG, WEBP (auto-straightens fast)',
      autoStraighten: 'Auto Fix',
      corners4: '4-Corner',
      original: 'Original',
      saveStraight: 'Crop & Straighten',
      cancel: 'Cancel',
      autoCorners: 'Auto Detect Corners',
      filterTitle: 'Choose Scan Filter',
      shadowLabel: 'Shadow / Stain Removal',
      brightnessLabel: 'Brightness',
      contrastLabel: 'Contrast',
      thresholdLabel: 'Text Darkness (Threshold)',
      sharpenLabel: 'Text Sharpness (Sharpen)',
      rotateLabel: 'Tilt / Rotate',
      queueBtn: 'Add A4',
      printBtn: 'Print',
      a4DirectPrint: 'Direct A4 Print',
      allPagesPdf: 'All Pages PDF',
      allPrint: 'Print All',
      pageJpg: 'Page JPG',
      close: 'Close',
      ok: 'OK'
    }
  }
} as const;

export type TranslationDict = (typeof TRANSLATIONS)['mr'];

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (next: AppLanguage) => void;
  t: TranslationDict;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'mr',
  setLang: () => undefined,
  t: TRANSLATIONS.mr
});

function readInitialLang(): AppLanguage {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'mr' || saved === 'hi' || saved === 'en') {
      return saved;
    }
  } catch {
    // Ignore storage errors in sandboxed frames
  }
  return 'mr';
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLanguage>(() =>
    typeof window !== 'undefined' ? readInitialLang() : 'mr'
  );

  const setLang = (next: AppLanguage) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      t: TRANSLATIONS[lang] as unknown as TranslationDict
    }),
    [lang]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}

const LANG_OPTIONS: Array<{ id: AppLanguage; short: string; label: string }> = [
  { id: 'mr', short: 'मराठी', label: 'मराठी' },
  { id: 'hi', short: 'हिंदी', label: 'हिंदी' },
  { id: 'en', short: 'EN', label: 'English' }
];

export const LanguageSwitcher: React.FC<{ variant?: 'header' | 'drawer' }> = ({
  variant = 'header'
}) => {
  const { lang, setLang, t } = useLanguage();

  if (variant === 'drawer') {
    return (
      <div className="pt-3 border-t border-slate-800">
        <p className="text-[11px] font-semibold text-slate-400 mb-2 flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5 text-sky-400" />
          <span>{t.header.languageLabel}</span>
        </p>
        <div className="grid grid-cols-3 gap-2">
          {LANG_OPTIONS.map((opt) => {
            const active = lang === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLang(opt.id)}
                className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      className="hidden sm:inline-flex items-center bg-slate-800 border border-slate-700 rounded-lg p-0.5 text-[11px] font-bold shrink-0"
      role="group"
      aria-label={t.header.languageLabel}
    >
      {LANG_OPTIONS.map((opt) => {
        const active = lang === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => setLang(opt.id)}
            title={opt.label}
            className={`px-2 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              active
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {opt.short}
          </button>
        );
      })}
    </div>
  );
};
