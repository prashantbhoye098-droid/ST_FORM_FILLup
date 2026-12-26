import React from 'react';
import { X, ShieldCheck, Lock, Eye, FileText, Globe, CheckCircle, Mail, MapPin } from 'lucide-react';
import { AdminSettings } from '../../types/admin';

interface PrivacyPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminSettings: AdminSettings;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({
  isOpen,
  onClose,
  adminSettings
}) => {
  if (!isOpen) return null;

  const rawName = (adminSettings.branding.centerName || '').trim();
  const rawAddr = (adminSettings.branding.centerAddress || '').trim();
  const centerName = !rawName || /माऊली डिजिटल|माउली डिजिटल|पठावे दिगर|पाथवे दिगर/i.test(rawName) ? 'mauliservices.in' : rawName;
  const centerAddress = !rawAddr || /मु\.?\s*पो\.?|पठावे दिगर|पाथवे दिगर/i.test(rawAddr) ? 'mauliservices.in' : rawAddr;
  const rawContact = (adminSettings.branding.centerContact || '').trim();
  const centerContact = /७०८३०३४६०७|7083034607/.test(rawContact) ? '' : rawContact;
  const websiteUrl = 'https://mauliservices.in';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-3 sm:p-5 no-print">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-3xl w-full max-h-[92vh] flex flex-col border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-4 sm:p-5 flex items-center justify-between shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black shadow-sm text-sm">
              M
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-black text-base sm:text-lg tracking-tight leading-tight text-white">
                  गोपनीयता धोरण (Privacy Policy)
                </h3>
                <span className="bg-amber-400 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded font-mono">
                  MAULISERVICES.IN
                </span>
              </div>
              <p className="text-xs text-slate-300">
                प्रभावी दिनांक: १ जानेवारी २०२६ · Google AdSense, IT Act व DPDP Act २०२३ अनुरूप
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          {/* Intro Box */}
          <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-start gap-3 text-emerald-950 dark:text-emerald-100">
            <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed space-y-1">
              <div>
                <b>MAULISERVICES.IN</b> ({websiteUrl} — संचलन: <b>{centerName}</b>) वर आपले स्वागत आहे. आम्ही आपल्या वापरकर्त्यांच्या वैयक्तिक गोपनीयतेचा पूर्ण आदर करतो.
              </div>
              <div className="text-slate-700 dark:text-emerald-200/80">
                हे संकेतस्थळ वापरताना आपण या गोपनीयता धोरणाला संमती देता. हे धोरण Google AdSense धोरणे, भारतीय माहिती तंत्रज्ञान कायदा (IT Act 2000) आणि डिजिटल वैयक्तिक डेटा संरक्षण कायदा (DPDP Act 2023) नुसार तयार केले आहे.
              </div>
            </div>
          </div>

          {/* 1. Website Scope */}
          <div className="space-y-1.5">
            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>१. संकेतस्थळाचे स्वरूप (Website Scope)</span>
            </h4>
            <p>
              <b>MAULISERVICES.IN</b> हे एक स्वतंत्र खाजगी डिजिटल युटिलिटी पोर्टल आहे. येथे PDF कॉम्प्रेस/मर्ज/स्प्लिट/कन्व्हर्ट, फोटो रिसाईझ, PVC कार्ड क्रॉप, पासपोर्ट फोटो शीट, रेझ्युमे व बायोडेटा मेकर तसेच विविध अर्ज मसुदे तयार करण्याची साधने उपलब्ध आहेत. आम्ही कोणत्याही शासकीय विभागाचे अधिकृत पोर्टल नाही.
            </p>
          </div>

          {/* 2. Client Side Storage Policy */}
          <div className="space-y-1.5">
            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>२. आपण कोणती माहिती संकलित करतो? (Client-Side Privacy)</span>
            </h4>
            <ul className="list-disc pl-5 space-y-1 text-slate-600 dark:text-slate-300">
              <li>
                <b>स्थानिक ब्राऊझर प्रक्रिया (100% Client-Side Tools):</b> तुम्ही अपलोड केलेले फोटो, आधार/पॅन/दस्तऐवज, PDF फाईल्स आणि स्वाक्षरी केवळ तुमच्याच डिव्हाइसच्या ब्राऊझरमध्ये प्रोसेस होतात. त्या फाईल्स आमच्या सर्व्हरवर अपलोड, साठवल्या किंवा विकल्या जात नाहीत.
              </li>
              <li>
                <b>LocalStorage / SessionStorage:</b> तुमची थीम निवड (Auto/Day/Night), ड्राफ्ट फॉर्म माहिती आणि तात्पुरती टूल्स स्थिती केवळ तुमच्या ब्राऊझरमध्ये सुरक्षित राहते. तुम्ही ब्राऊझर डेटा क्लिअर करून ती कधीही हटवू शकता.
              </li>
              <li>
                <b>थेट संपर्क:</b> तुम्ही ईमेल किंवा WhatsApp द्वारे संपर्क साधल्यास तुमचा ईमेल व संदेश केवळ तुमच्या समस्येचे निराकरण करण्यासाठी वापरला जातो.
              </li>
            </ul>
          </div>

          {/* 3. Google AdSense & DART Cookies */}
          <div className="space-y-2 p-3.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl">
            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>३. Google AdSense, Cookies आणि तृतीय-पक्ष जाहिराती</span>
            </h4>
            <p>
              <b>MAULISERVICES.IN</b> वर सेवा मोफत ठेवण्यासाठी आणि खर्चाची पूर्तता करण्यासाठी <b>Google AdSense</b> व इतर तृतीय-पक्ष जाहिरात भागीदारांचा वापर केला जातो.
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600 dark:text-slate-300">
              <li>
                Google सह तृतीय-पक्ष विक्रेते (Third-party vendors) वापरकर्त्याने या किंवा इतर संकेतस्थळांना दिलेल्या पूर्वीच्या भेटींवर आधारित जाहिराती दाखवण्यासाठी <b>Cookies (DART Cookie)</b> वापरतात.
              </li>
              <li>
                जाहिरात कुकीजमुळे Google व त्याचे भागीदार वापरकर्त्यांच्या आवडीनुसार संबंधित जाहिराती प्रदर्शित करू शकतात.
              </li>
              <li>
                तुम्ही <a href="https://adssettings.google.com" target="_blank" rel="noreferrer" className="text-indigo-600 dark:text-indigo-400 font-bold underline">Google Ads Settings</a> येथे जाऊन वैयक्तिकृत जाहिराती (Personalized Advertising) बंद करू शकता किंवा <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noreferrer" className="text-indigo-600 dark:text-indigo-400 font-bold underline">Google Advertising Policy</a> वाचू शकता.
              </li>
              <li>
                अधिकृत तृतीय-पक्ष ऑप्ट-आउटसाठी तुम्ही <a href="https://www.aboutads.info/choices/" target="_blank" rel="noreferrer" className="text-indigo-600 dark:text-indigo-400 font-bold underline">www.aboutads.info</a> वापरू शकता.
              </li>
            </ul>
          </div>

          {/* 4. Log Files */}
          <div className="space-y-1.5">
            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>४. लॉग फाईल्स (Log Files)</span>
            </h4>
            <p>
              <b>MAULISERVICES.IN</b> मानक वेब होस्टिंग लॉग फाईल्स वापरते, ज्यात IP पत्ता, ब्राऊझर प्रकार, ISP, दिनांक/वेळ आणि भेट दिलेली पृष्ठे यांचा समावेश असू शकतो. या माहितीचा उपयोग केवळ सुरक्षा, तांत्रिक दुरुस्ती आणि ट्रॅफिक विश्लेषणासाठी होतो; वैयक्तिक ओळखीशी तिचा संबंध जोडला जात नाही.
            </p>
          </div>

          {/* 5. Payment Security */}
          <div className="space-y-1.5">
            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Eye className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>५. पेमेंट सुरक्षा (AmPay / MixPay & UPI)</span>
            </h4>
            <p>
              काही प्रीमियम डाउनलोड किंवा टूल्ससाठी आकारले जाणारे सेवा शुल्क हे सुरक्षित <b>AmPay / MixPay</b> पेमेंट गेटवे किंवा UPI द्वारे प्रक्रिया केले जाते. तुमचा बँक खाते क्रमांक, कार्ड CVV किंवा UPI PIN आमच्याकडे कधीही साठवला जात नाही.
            </p>
          </div>

          {/* 6. Children's Privacy & User Rights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
              <h5 className="font-bold text-slate-900 dark:text-white text-xs">६. लहान मुलांची गोपनीयता</h5>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                आम्ही जाणीवपूर्वक १३ वर्षांखालील मुलांची कोणतीही वैयक्तिक माहिती संकलित करत नाही. असे आढळल्यास कृपया आम्हाला ईमेल करा; आम्ही ती माहिती तात्काळ काढून टाकू.
              </p>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
              <h5 className="font-bold text-slate-900 dark:text-white text-xs">७. वापरकर्ता अधिकार व धोरण बदल</h5>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                आम्ही या गोपनीयता धोरणात वेळोवेळी सुधारणा करू शकतो. अद्ययावत धोरण नेहमी या पृष्ठावर प्रभावी दिनांकासह प्रसिद्ध केले जाईल.
              </p>
            </div>
          </div>

          {/* 8. Contact Details */}
          <div className="p-3.5 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 rounded-xl space-y-1.5">
            <div className="font-black text-xs text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>संपर्क व तक्रार निवारण अधिकारी (Privacy Contact)</span>
            </div>
            <div className="text-[11px] text-slate-700 dark:text-slate-300 font-medium space-y-0.5 pt-0.5">
              <div><b>संकेतस्थळ:</b> <a href={websiteUrl} className="text-indigo-600 dark:text-indigo-400 underline font-mono">{websiteUrl}</a></div>
              <div><b>संस्था:</b> {centerName} (संचालक: प्रशांत वाळू भोये)</div>
              <div><b>पत्ता:</b> {centerAddress}</div>
              <div><b>ईमेल:</b> <a href="mailto:prashantbhoye098@gmail.com" className="font-mono font-bold text-slate-900 dark:text-white underline">prashantbhoye098@gmail.com</a></div>
              {centerContact && (
                <div><b>मोबाईल / WhatsApp:</b> <span className="font-mono font-bold text-slate-900 dark:text-white">{centerContact}</span></div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 sm:p-4 bg-slate-100 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
            © {new Date().getFullYear()} MAULISERVICES.IN · सर्व हक्क राखीव
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-900 dark:bg-amber-500 hover:bg-black dark:hover:bg-amber-400 text-white dark:text-slate-950 text-xs font-bold rounded-lg cursor-pointer transition-colors"
          >
            बंद करा
          </button>
        </div>
      </div>
    </div>
  );
};
