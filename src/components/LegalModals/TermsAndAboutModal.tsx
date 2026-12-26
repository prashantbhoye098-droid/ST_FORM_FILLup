import React, { useEffect, useState } from 'react';
import {
  X,
  FileText,
  Building2,
  Phone,
  Mail,
  MapPin,
  ShieldCheck,
  Scale,
  AlertTriangle
} from 'lucide-react';
import { AdminSettings } from '../../types/admin';

interface TermsAndAboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminSettings: AdminSettings;
  defaultTab?: 'terms' | 'about' | 'disclaimer';
}

export const TermsAndAboutModal: React.FC<TermsAndAboutModalProps> = ({
  isOpen,
  onClose,
  adminSettings,
  defaultTab = 'terms'
}) => {
  const [activeTab, setActiveTab] = useState<'terms' | 'about' | 'disclaimer'>(defaultTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(defaultTab);
    }
  }, [isOpen, defaultTab]);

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
        {/* Header with 3 Tabs */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-3.5 sm:p-4 flex items-center justify-between shrink-0 border-b border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('terms')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'terms'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>Terms & Conditions</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('disclaimer')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'disclaimer'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Disclaimer</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('about')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'about'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>About & Contact Us</span>
            </button>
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
          {/* TAB 1: TERMS OF SERVICE */}
          {activeTab === 'terms' && (
            <>
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl flex items-center gap-2.5 text-amber-950 dark:text-amber-200">
                <FileText className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0" />
                <div className="text-[11px] font-bold">
                  <b>MAULISERVICES.IN</b> ({websiteUrl}) वापरताना खालील नियम व अटी लागू राहतील. (अद्ययावत: जानेवारी २०२६)
                </div>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-black text-sm text-slate-900 dark:text-white">१. सेवेचे स्वरूप (Service Scope)</h4>
                <p>
                  <b>MAULISERVICES.IN</b> हे एक स्वतंत्र खाजगी डिजिटल युटिलिटी पोर्टल आहे. येथे PDF, फोटो, PVC कार्ड, पासपोर्ट फोटो शीट, रेझ्युमे/बायोडेटा मेकर तसेच विविध अर्ज मसुदे तयार करण्याची ऑनलाइन साधने दिली जातात.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-black text-sm text-slate-900 dark:text-white">२. माहितीची अचूकता व वापरकर्त्याची जबाबदारी</h4>
                <p>
                  वापरकर्त्याने टूल्स किंवा फॉर्म मसुद्यांमध्ये भरलेली सर्व माहिती मूळ कागदपत्रांनुसार अचूक असावी. वापरकर्त्याने केलेल्या चुकीच्या नोंदी किंवा दस्तऐवजाच्या गैरवापरास <b>MAULISERVICES.IN</b> जबाबदार राहणार नाही.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-black text-sm text-slate-900 dark:text-white">३. सेवा शुल्क व परतावा धोरण (Fees & Refund Policy)</h4>
                <p>
                  ज्या सेवा किंवा डाउनलोडसाठी शुल्क ठेवले आहे, ते केवळ सॉफ्टवेअर प्रक्रिया व डिजिटल टूल वापराचे सेवा शुल्क आहे. पेमेंट पूर्ण होऊन फाईल किंवा टूल अनलॉक झाल्यानंतर सामान्यतः शुल्क परत केले जात नाही; मात्र तांत्रिक कारणास्तव रक्कम वजा होऊन सेवा न मिळाल्यास २४–४८ तासांत ईमेलवर संपर्क साधल्यास तपासणी करून योग्य सहकार्य केले जाईल.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-black text-sm text-slate-900 dark:text-white">४. कॉपीराईट व न्यायक्षेत्र (Copyright & Jurisdiction)</h4>
                <p>
                  <b>MAULISERVICES.IN</b> वरील डिझाईन, कोड आणि डिजिटल साधने कॉपीराईट कायद्यांतर्गत संरक्षित आहेत. या अटी भारतीय कायद्यांच्या अधीन असून कोणतेही वाद नाशिक (महाराष्ट्र) न्यायक्षेत्रांतर्गत येतील.
                </p>
              </div>
            </>
          )}

          {/* TAB 2: DISCLAIMER */}
          {activeTab === 'disclaimer' && (
            <>
              <div className="p-3.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-3 text-red-950 dark:text-red-100">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div className="text-[11px] leading-relaxed">
                  <b>महत्त्वाचे अस्वीकरण (Important Non-Government Disclaimer):</b><br />
                  <b>MAULISERVICES.IN</b> हे कोणत्याही राज्य सरकारचे, केंद्र सरकारचे किंवा शासकीय विभागाचे अधिकृत संकेतस्थळ नाही.
                </div>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-black text-sm text-slate-900 dark:text-white">१. शासकीय संलग्नतेचा अभाव (No Government Affiliation)</h4>
                <p>
                  हे संकेतस्थळ <b>{centerName}</b> द्वारे स्वतंत्रपणे व खाजगीरीत्या चालवले जाते. याचा महाराष्ट्र शासन, भारत सरकार, आपले सरकार पोर्टल, UIDAI किंवा आयकर विभागाशी कोणताही अधिकृत मालकी संबंध नाही.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-black text-sm text-slate-900 dark:text-white">२. प्रमाणपत्र मंजुरीचे अधिकार</h4>
                <p>
                  येथे तयार होणारे अर्ज केवळ टायपिंग/मसुदा प्रत आहेत. कोणताही दाखला, प्रमाणपत्र किंवा दस्तऐवज मंजूर किंवा नामंजूर करण्याचे अधिकार पूर्णतः संबंधित सक्षम शासकीय अधिकाऱ्यांचे आहेत.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-black text-sm text-slate-900 dark:text-white">३. सॉफ्टवेअर सेवा शुल्क</h4>
                <p>
                  या पोर्टलवर लागू असलेले कोणतेही शुल्क हे केवळ संगणकीय/सॉफ्टवेअर टूल सुविधेचे खाजगी सेवा शुल्क आहे. ते कोणतेही शासकीय शुल्क, कर किंवा स्टॅम्प ड्युटी नाही.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-black text-sm text-slate-900 dark:text-white">४. माहितीचे स्रोत (Public Reference)</h4>
                <p>
                  मार्गदर्शक विभागात दिलेली माहिती ही सार्वजनिक शासन निर्णय (GR) व सामान्य माहितीच्या आधारे केवळ शैक्षणिक व माहितीपूर्ण उद्देशाने दिली आहे. अंतिम निर्णयासाठी नेहमी संबंधित अधिकृत शासकीय वेबसाईट तपासावी.
                </p>
              </div>
            </>
          )}

          {/* TAB 3: ABOUT US & CONTACT US */}
          {activeTab === 'about' && (
            <>
              {/* Branding Banner */}
              <div className="p-4 bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-2xl space-y-2.5 shadow-md">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-amber-500 text-slate-950 font-black flex items-center justify-center text-lg shrink-0">
                    M
                  </div>
                  <div>
                    <h4 className="font-black text-base text-amber-300">MAULISERVICES.IN</h4>
                    {centerName.toLowerCase() !== 'mauliservices.in' && (
                      <p className="text-xs text-slate-300">{centerName}</p>
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed pt-1">
                  <b>MAULISERVICES.IN</b> हे नागरिक, विद्यार्थी, दुकानदार व डिजिटल सेवा चालकांसाठी ४३+ उपयुक्त PDF, फोटो, PVC कार्ड, डॉक्युमेंट स्कॅनर, बायोडेटा, रेझ्युमे आणि मराठी डिजिटल फॉर्म्स टूल्स एकाच ठिकाणी मोफत व सुरक्षितपणे (थेट ब्राउझरमध्ये) उपलब्ध करून देणारे स्वतंत्र व्यासपीठ आहे.
                </p>
              </div>

              {/* Verified Contact Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-black text-slate-900 dark:text-white">
                    <MapPin className="w-4 h-4 text-red-500" />
                    <span>कार्यालयीन पत्ता (Address)</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                    {centerAddress}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 text-[10px]">
                    संचालक: <b className="text-slate-700 dark:text-slate-200">प्रशांत वाळू भोये</b>
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-black text-slate-900 dark:text-white">
                    <Phone className="w-4 h-4 text-emerald-500" />
                    <span>संपर्क माहिती (Contact Us)</span>
                  </div>
                  {centerContact && (
                    <p className="text-slate-700 dark:text-slate-200 text-[11px] font-mono font-bold">
                      फोन / WhatsApp: {centerContact}
                    </p>
                  )}
                  <p className="text-slate-700 dark:text-slate-200 text-[11px] font-mono font-bold flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    <a href="mailto:prashantbhoye098@gmail.com" className="underline">
                      prashantbhoye098@gmail.com
                    </a>
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 text-[10px]">
                    वेळ: सकाळी ९:०० ते संध्याकाळी ८:०० (सोमवार – शनिवार)
                  </p>
                </div>
              </div>

              {/* Service Commitments */}
              <div className="p-3.5 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 rounded-xl space-y-1 text-[11px] text-indigo-950 dark:text-indigo-200">
                <div className="font-black text-xs flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>आमचे ध्येय (Our Mission)</span>
                </div>
                <p>
                  सोपी, जलद, गोपनीय आणि दर्जेदार ऑनलाइन डिजिटल साधने प्रत्येक नागरिकापर्यंत व ग्रामीण सेवा केंद्रांपर्यंत पोहोचवणे हे <b>MAULISERVICES.IN</b> चे ध्येय आहे. सूचना किंवा तक्रारींसाठी कधीही ईमेलद्वारे संपर्क साधा.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 sm:p-4 bg-slate-100 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
            MAULISERVICES.IN · सर्व हक्क सुरक्षित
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
