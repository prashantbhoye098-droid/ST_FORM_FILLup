import React, { useState } from 'react';
import {
  Upload,
  SlidersHorizontal,
  Eye,
  Download,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  HelpCircle,
  CheckCircle2,
  Printer,
  Lightbulb
} from 'lucide-react';
import { FormCategory } from '../types/form';

export interface DiagramStep {
  title: string;
  desc: string;
  icon: 'upload' | 'edit' | 'preview' | 'download' | 'print' | 'check';
  colorClass: string;
}

export interface HowToUseDiagramProps {
  heading: string;
  subtitle?: string;
  steps: DiagramStep[];
  tip?: string;
  accent?: 'blue' | 'emerald' | 'purple' | 'orange' | 'sky' | 'amber' | 'rose' | 'indigo';
  compact?: boolean;
  defaultOpen?: boolean;
}

const ACCENT_SURFACE: Record<
  NonNullable<HowToUseDiagramProps['accent']>,
  {
    wrapper: string;
    headerText: string;
    arrow: string;
    tipBox: string;
  }
> = {
  blue: {
    wrapper: 'bg-blue-50/70 dark:bg-blue-950/25 border-blue-200 dark:border-blue-800/70',
    headerText: 'text-blue-950 dark:text-blue-100',
    arrow: 'text-blue-500 dark:text-blue-400',
    tipBox: 'bg-white/85 dark:bg-slate-900/70 text-blue-900 dark:text-blue-200 border-blue-200/80 dark:border-blue-800/60'
  },
  emerald: {
    wrapper: 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/70',
    headerText: 'text-emerald-950 dark:text-emerald-100',
    arrow: 'text-emerald-500 dark:text-emerald-400',
    tipBox: 'bg-white/85 dark:bg-slate-900/70 text-emerald-900 dark:text-emerald-200 border-emerald-200/80 dark:border-emerald-800/60'
  },
  purple: {
    wrapper: 'bg-purple-50/70 dark:bg-purple-950/25 border-purple-200 dark:border-purple-800/70',
    headerText: 'text-purple-950 dark:text-purple-100',
    arrow: 'text-purple-500 dark:text-purple-400',
    tipBox: 'bg-white/85 dark:bg-slate-900/70 text-purple-900 dark:text-purple-200 border-purple-200/80 dark:border-purple-800/60'
  },
  orange: {
    wrapper: 'bg-orange-50/75 dark:bg-orange-950/25 border-orange-200 dark:border-orange-800/70',
    headerText: 'text-orange-950 dark:text-orange-100',
    arrow: 'text-orange-500 dark:text-orange-400',
    tipBox: 'bg-white/85 dark:bg-slate-900/70 text-orange-900 dark:text-orange-200 border-orange-200/80 dark:border-orange-800/60'
  },
  sky: {
    wrapper: 'bg-sky-50/70 dark:bg-sky-950/25 border-sky-200 dark:border-sky-800/70',
    headerText: 'text-sky-950 dark:text-sky-100',
    arrow: 'text-sky-500 dark:text-sky-400',
    tipBox: 'bg-white/85 dark:bg-slate-900/70 text-sky-900 dark:text-sky-200 border-sky-200/80 dark:border-sky-800/60'
  },
  amber: {
    wrapper: 'bg-amber-50/75 dark:bg-amber-950/25 border-amber-200 dark:border-amber-800/70',
    headerText: 'text-amber-950 dark:text-amber-100',
    arrow: 'text-amber-500 dark:text-amber-400',
    tipBox: 'bg-white/85 dark:bg-slate-900/70 text-amber-900 dark:text-amber-200 border-amber-200/80 dark:border-amber-800/60'
  },
  rose: {
    wrapper: 'bg-rose-50/70 dark:bg-rose-950/25 border-rose-200 dark:border-rose-800/70',
    headerText: 'text-rose-950 dark:text-rose-100',
    arrow: 'text-rose-500 dark:text-rose-400',
    tipBox: 'bg-white/85 dark:bg-slate-900/70 text-rose-900 dark:text-rose-200 border-rose-200/80 dark:border-rose-800/60'
  },
  indigo: {
    wrapper: 'bg-indigo-50/70 dark:bg-indigo-950/25 border-indigo-200 dark:border-indigo-800/70',
    headerText: 'text-indigo-950 dark:text-indigo-100',
    arrow: 'text-indigo-500 dark:text-indigo-400',
    tipBox: 'bg-white/85 dark:bg-slate-900/70 text-indigo-900 dark:text-indigo-200 border-indigo-200/80 dark:border-indigo-800/60'
  }
};

const MARATHI_STEP_NUM = ['१', '२', '३', '४', '५'];

const renderStepIcon = (icon: DiagramStep['icon']) => {
  switch (icon) {
    case 'upload':
      return <Upload className="w-4 h-4" />;
    case 'edit':
      return <SlidersHorizontal className="w-4 h-4" />;
    case 'preview':
      return <Eye className="w-4 h-4" />;
    case 'print':
      return <Printer className="w-4 h-4" />;
    case 'check':
      return <CheckCircle2 className="w-4 h-4" />;
    case 'download':
    default:
      return <Download className="w-4 h-4" />;
  }
};

export const HowToUseDiagram: React.FC<HowToUseDiagramProps> = ({
  heading,
  subtitle,
  steps,
  tip,
  accent = 'blue',
  compact = false,
  defaultOpen = true
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const theme = ACCENT_SURFACE[accent];

  return (
    <div
      className={`rounded-2xl border ${theme.wrapper} transition-colors ${
        compact ? 'p-2.5 sm:p-3' : 'p-4 sm:p-5'
      }`}
    >
      {/* Header Row */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
        aria-expanded={open}
      >
        <div className="flex items-center gap-2 min-w-0">
          <HelpCircle className={`w-4 h-4 shrink-0 ${theme.arrow}`} />
          <div className="min-w-0">
            <h3
              className={`font-extrabold leading-snug ${theme.headerText} ${
                compact ? 'text-xs' : 'text-sm sm:text-base'
              }`}
            >
              {heading}
            </h3>
            {subtitle && !compact && (
              <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 dark:text-slate-300 shrink-0">
          <span className="hidden sm:inline">{open ? 'लपवा' : 'आकृती पहा'}</span>
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {/* Visual Flowchart Steps */}
      {open && (
        <div className={compact ? 'mt-2.5 space-y-2' : 'mt-4 space-y-3'}>
          <div
            className={`grid gap-2 ${
              compact
                ? steps.length >= 4
                  ? 'grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-3'
                : steps.length === 4
                ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                : 'grid-cols-1 sm:grid-cols-3'
            }`}
          >
            {steps.map((step, idx) => (
              <div key={`${step.title}-${idx}`} className="relative flex items-stretch">
                <div
                  className={`flex-1 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xs flex items-start gap-2.5 ${
                    compact ? 'p-2' : 'p-3.5'
                  }`}
                >
                  {/* Step Circle + Icon */}
                  <div className="flex flex-col items-center shrink-0">
                    <div
                      className={`rounded-xl text-white flex items-center justify-center shadow-xs ${
                        step.colorClass
                      } ${compact ? 'w-8 h-8' : 'w-10 h-10'}`}
                    >
                      {renderStepIcon(step.icon)}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                      पायरी {MARATHI_STEP_NUM[idx] || idx + 1}
                    </div>
                    <div
                      className={`font-extrabold text-slate-900 dark:text-white leading-snug ${
                        compact ? 'text-[11px]' : 'text-xs sm:text-[13px]'
                      }`}
                    >
                      {step.title}
                    </div>
                    <p
                      className={`text-slate-600 dark:text-slate-300 leading-snug mt-0.5 ${
                        compact ? 'text-[10px]' : 'text-[11px]'
                      }`}
                    >
                      {step.desc}
                    </p>
                  </div>
                </div>

                {/* Flow Arrow on Desktop */}
                {!compact && idx < steps.length - 1 && (
                  <div
                    aria-hidden="true"
                    className={`hidden lg:flex items-center justify-center px-0.5 -mr-1.5 z-10 ${theme.arrow}`}
                  >
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Quick Tip Bar */}
          {tip && (
            <div
              className={`rounded-lg border px-2.5 py-1.5 flex items-start gap-1.5 ${
                theme.tipBox
              } ${compact ? 'text-[10px]' : 'text-[11px]'}`}
            >
              <Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span className="leading-snug font-medium">{tip}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ---------- Tailored Marathi Diagram Guides for ALL Digital Tools ---------- */

export const getToolDiagramConfig = (
  toolId: string,
  section: 'seva' | 'photo' | 'creative' | 'pdf' | 'image' | 'utility'
): Omit<HowToUseDiagramProps, 'compact' | 'defaultOpen'> => {
  const SPECIFIC: Record<string, Omit<HowToUseDiagramProps, 'compact' | 'defaultOpen'>> = {
    'pvc-crop': {
      heading: 'PVC कार्ड कसे बनवायचे? (४ सोप्या पायऱ्या)',
      accent: 'blue',
      tip: 'आधार / पॅन PDF किंवा फोटो थेट ड्रॅग-अँड-ड्रॉप करा; पासवर्ड लॉक PDF असल्यास पासवर्ड टाकताच आपोआप क्रॉप होईल.',
      steps: [
        { title: 'फाईल निवडा', desc: 'आधार/पॅन PDF किंवा पुढे-मागे फोटो ड्रॉप करा.', icon: 'upload', colorClass: 'bg-blue-600' },
        { title: 'ऑटो क्रॉप करा', desc: 'कोपरे व Front/Back आकार तपासा.', icon: 'edit', colorClass: 'bg-indigo-600' },
        { title: 'प्रिव्ह्यू पहा', desc: 'CR80 कार्ड व A4 शीटवरील मांडणी बघा.', icon: 'preview', colorClass: 'bg-emerald-600' },
        { title: 'डाउनलोड / प्रिंट', desc: 'PNG किंवा स्पष्ट A4 PDF प्रिंट काढा.', icon: 'download', colorClass: 'bg-amber-500' }
      ]
    },
    'passport': {
      heading: 'पासपोर्ट फोटो शीट कशी तयार करायची?',
      accent: 'emerald',
      tip: 'गरज असल्यास आधी बॅकग्राउंड निळा/पांढरा करा आणि 4×6 किंवा A4 पेपर निवडून कट-लाईन्ससह प्रिंट काढा.',
      steps: [
        { title: 'फोटो अपलोड करा', desc: 'ग्राहकाचा स्पष्ट फोटो निवडा किंवा ड्रॉप करा.', icon: 'upload', colorClass: 'bg-emerald-600' },
        { title: 'बॉर्डर व संख्या', desc: '६, ८, १२ किंवा ३० फोटो व पेपर साईझ निवडा.', icon: 'edit', colorClass: 'bg-teal-600' },
        { title: 'शीट तपासा', desc: 'कट-लाईन्स व फोटो स्पष्टता प्रिव्ह्यूमध्ये बघा.', icon: 'preview', colorClass: 'bg-sky-600' },
        { title: 'प्रिंट / सेव्ह', desc: 'थेट प्रिंटरवर प्रिंट करा किंवा JPG/PDF घ्या.', icon: 'print', colorClass: 'bg-blue-600' }
      ]
    },
    'bg-remover': {
      heading: 'फोटोचा बॅकग्राउंड कसा काढायचा?',
      accent: 'emerald',
      tip: 'एकसारखा साधा बॅकग्राउंड असलेला फोटो वापरल्यास अचूक व स्वच्छ कटआउट मिळतो.',
      steps: [
        { title: 'फोटो टाका', desc: 'ज्या फोटोचा बॅकग्राउंड बदलायचा तो ड्रॉप करा.', icon: 'upload', colorClass: 'bg-emerald-600' },
        { title: 'नवीन रंग निवडा', desc: 'पांढरा, निळा किंवा पारदर्शक (Transparent).', icon: 'edit', colorClass: 'bg-sky-600' },
        { title: 'तपासणी करा', desc: 'कडे स्वच्छ झाले आहेत का ते प्रिव्ह्यूत पहा.', icon: 'preview', colorClass: 'bg-indigo-600' },
        { title: 'HD डाउनलोड', desc: 'तयार PNG फोटो लगेच सेव्ह करा.', icon: 'download', colorClass: 'bg-amber-500' }
      ]
    },
    'doc-scanner': {
      heading: 'डॉक्युमेंट स्कॅन व झेरॉक्स कसा करायचा?',
      accent: 'blue',
      tip: 'मोबाईलने काढलेल्या वाकड्या फोटोचे कोपरे ओढून सरळ करा व "मॅजिक / B&W झेरॉक्स" फिल्टर लावा.',
      steps: [
        { title: 'फोटो निवडा', desc: 'कागदपत्राचा मोबाईल फोटो अपलोड/ड्रॉप करा.', icon: 'upload', colorClass: 'bg-blue-600' },
        { title: 'क्रॉप व फिल्टर', desc: '४ कोपरे सरळ करा आणि B&W/Color निवडा.', icon: 'edit', colorClass: 'bg-indigo-600' },
        { title: 'स्पष्टता पहा', desc: 'मजकूर वाचता येतो का ते तपासा.', icon: 'preview', colorClass: 'bg-emerald-600' },
        { title: 'PDF / JPG सेव्ह', desc: 'प्रिंटयोग्य स्वच्छ PDF डाउनलोड करा.', icon: 'download', colorClass: 'bg-amber-500' }
      ]
    },
    'pdf-compress': {
      heading: 'PDF ची साईझ (KB) कमी कशी करायची?',
      accent: 'orange',
      tip: 'MahaDBT, पोलीस भरती व शासकीय अर्जासाठी अचूक 50 KB ते 200 KB टार्गेट सेट करून PDF डाउनलोड करा.',
      steps: [
        { title: 'PDF ड्रॉप करा', desc: 'मोठी PDF फाईल येथे अपलोड करा.', icon: 'upload', colorClass: 'bg-orange-500' },
        { title: 'KB साईझ ठरवा', desc: 'हवी असलेली KB किंवा क्वालिटी स्लायडर सेट करा.', icon: 'edit', colorClass: 'bg-amber-500' },
        { title: 'नवीन साईझ पहा', desc: 'कमी झालेली अंतिम KB साईझ स्क्रीनवर बघा.', icon: 'preview', colorClass: 'bg-emerald-600' },
        { title: 'लगेच डाउनलोड', desc: 'तयार हलकी PDF फाईल सेव्ह करा.', icon: 'download', colorClass: 'bg-blue-600' }
      ]
    },
    'jpg-to-pdf': {
      heading: 'फोटोंची एकत्र A4 PDF कशी बनवायची?',
      accent: 'orange',
      tip: 'एकाच वेळी अनेक फोटो ड्रॅग-अँड-ड्रॉप करा आणि हव्या त्या क्रमाने लावून एकच PDF तयार करा.',
      steps: [
        { title: 'सर्व फोटो टाका', desc: 'एकाच वेळी अनेक JPG/PNG फोटो ड्रॉप करा.', icon: 'upload', colorClass: 'bg-orange-500' },
        { title: 'क्रम लावा', desc: 'पाने मागे-पुढे करा किंवा फिरवा.', icon: 'edit', colorClass: 'bg-purple-600' },
        { title: 'माप निवडा', desc: 'A4 पोर्ट्रेट किंवा फिट-पेज निवडा.', icon: 'preview', colorClass: 'bg-emerald-600' },
        { title: 'PDF डाउनलोड', desc: 'एकत्र केलेली PDF एका क्लिकने घ्या.', icon: 'download', colorClass: 'bg-blue-600' }
      ]
    },
    'photo-sig-joiner': {
      heading: 'फोटो व सही एकाच इमेजमध्ये कशी जोडायची?',
      accent: 'emerald',
      tip: 'पोलीस भरती / SSC / रेल्वे फॉर्मसाठी नाव व फोटो घेतल्याची तारीख (DOP) थेट फोटोवर आपोआप लिहा.',
      steps: [
        { title: 'फोटो व सही टाका', desc: 'दोन्ही इमेज स्वतंत्रपणे अपलोड/ड्रॉप करा.', icon: 'upload', colorClass: 'bg-emerald-600' },
        { title: 'नाव / DOP लिहा', desc: 'गरज असल्यास नाव व तारीख चालू करा.', icon: 'edit', colorClass: 'bg-sky-600' },
        { title: 'जोडलेला प्रिव्ह्यू', desc: 'वर फोटो व खाली सही नीट दिसते का पहा.', icon: 'preview', colorClass: 'bg-indigo-600' },
        { title: 'अचूक JPG घ्या', desc: 'फॉर्मसाठी तयार JPG डाउनलोड करा.', icon: 'download', colorClass: 'bg-amber-500' }
      ]
    },
    'marriage-biodata': {
      heading: 'विवाह बायोडेटा पत्रिका कशी तयार करायची?',
      accent: 'purple',
      tip: 'आवडती डिझाइन बॉर्डर निवडा, फोटो ड्रॉप करा आणि थेट WhatsApp वर पाठवण्याजोगी PDF घ्या.',
      steps: [
        { title: 'माहिती भरा', desc: 'नाव, शिक्षण, कुटुंब व अपेक्षा लिहा.', icon: 'edit', colorClass: 'bg-purple-600' },
        { title: 'फोटो व डिझाइन', desc: 'फोटो जोडा व सुबक बॉर्डर निवडा.', icon: 'upload', colorClass: 'bg-rose-500' },
        { title: 'प्रिव्ह्यू तपासा', desc: 'सर्व मजकूर व मांडणी तपासून घ्या.', icon: 'preview', colorClass: 'bg-emerald-600' },
        { title: 'PDF डाउनलोड', desc: 'रंगीत किंवा प्रिंटयोग्य PDF सेव्ह करा.', icon: 'download', colorClass: 'bg-blue-600' }
      ]
    },
    'resume-maker': {
      heading: 'प्रोफेशनल रेझ्युमे (CV) कसा बनवायचा?',
      accent: 'purple',
      tip: 'तुमची माहिती, शिक्षण व अनुभव भरताच उजवीकडे आकर्षक २-कॉलम CV आपोआप तयार होईल.',
      steps: [
        { title: 'वैयक्तिक तपशील', desc: 'नाव, मोबाईल, ईमेल व फोटो जोडा.', icon: 'edit', colorClass: 'bg-purple-600' },
        { title: 'शिक्षण व अनुभव', desc: 'कौशल्ये व कामाचा अनुभव भरा.', icon: 'check', colorClass: 'bg-indigo-600' },
        { title: 'CV प्रिव्ह्यू पहा', desc: 'अचूक मांडणी व अक्षरे तपासा.', icon: 'preview', colorClass: 'bg-emerald-600' },
        { title: 'PDF सेव्ह करा', desc: 'नोकरी अर्जासाठी स्पष्ट CV डाउनलोड करा.', icon: 'download', colorClass: 'bg-amber-500' }
      ]
    },
    'payment-qr-maker': {
      heading: 'फिक्स रक्कम UPI QR स्टँडी कसा बनवायचा?',
      accent: 'blue',
      tip: 'दुकानदार किंवा ग्राहक सेवा केंद्रासाठी UPI ID व रक्कम टाकताच स्कॅन करताच अचूक रक्कम भरणारा QR तयार होतो.',
      steps: [
        { title: 'UPI ID भरा', desc: 'तुमचा UPI ID व दुकानाचे नाव लिहा.', icon: 'edit', colorClass: 'bg-blue-600' },
        { title: 'रक्कम सेट करा', desc: 'फिक्स रक्कम हवी असल्यास लिहा.', icon: 'check', colorClass: 'bg-emerald-600' },
        { title: 'QR तपासा', desc: 'मोबाईलने एकदा स्कॅन करून खात्री करा.', icon: 'preview', colorClass: 'bg-indigo-600' },
        { title: 'प्रिंट / सेव्ह', desc: 'काउंटरवर लावण्यासाठी स्टँडी डाउनलोड करा.', icon: 'print', colorClass: 'bg-amber-500' }
      ]
    },
    'invitation-maker': {
      heading: 'रंगीत निमंत्रण पत्रिका कशी बनवायची?',
      accent: 'rose',
      tip: 'लग्न, वाढदिवस, बारसे, वास्तूशांती किंवा सत्यनारायण निवडा — आकर्षक रंगीत थीम व स्टायलिश मराठी फॉन्ट लावून HD PNG थेट WhatsApp वर पाठवा.',
      steps: [
        { title: 'कार्यक्रम निवडा', desc: 'लग्न, वाढदिवस, बारसे किंवा वास्तूशांती निवडा.', icon: 'check', colorClass: 'bg-rose-600' },
        { title: 'थीम व फॉन्ट', desc: 'शाही रंगसंगती, मराठी फॉन्ट व फोटो जोडा.', icon: 'edit', colorClass: 'bg-amber-500' },
        { title: 'मजकूर तपासा', desc: 'नावे, दिनांक, स्थळ प्रिव्ह्यूमध्ये बघा.', icon: 'preview', colorClass: 'bg-purple-600' },
        { title: 'HD सेव्ह / WhatsApp', desc: 'PNG डाउनलोड करा किंवा रेडीमेड मेसेज पाठवा.', icon: 'download', colorClass: 'bg-emerald-600' }
      ]
    },
    'signature-cleaner': {
      heading: 'स्वाक्षरी व अंगठ्याचा ठसा कसा स्वच्छ करायचा?',
      accent: 'blue',
      tip: 'काळी/निळी शाई किंवा ठसा निवडा — सावली गायब होऊन PAN, MahaDBT, पोलीस भरती व बँकेसाठी अचूक KB मध्ये डाउनलोड होईल.',
      steps: [
        { title: 'फोटो अपलोड करा', desc: 'सही किंवा अंगठ्याच्या ठशाचा फोटो टाका.', icon: 'upload', colorClass: 'bg-blue-600' },
        { title: 'शाई व स्वच्छता', desc: 'रंग व थ्रेशोल्ड स्लायडरने गडदपणा सेट करा.', icon: 'edit', colorClass: 'bg-indigo-600' },
        { title: 'Before/After पहा', desc: 'Transparent पार्श्वभूमीवर स्पष्टता तपासा.', icon: 'preview', colorClass: 'bg-emerald-600' },
        { title: 'अचूक KB डाउनलोड', desc: 'PAN/SSC/MahaDBT आकारानुसार सेव्ह करा.', icon: 'download', colorClass: 'bg-amber-500' }
      ]
    },
    'bond-paper-printer': {
      heading: 'बॉण्ड पेपरवर अचूक प्रिंट कशी काढायची?',
      accent: 'amber',
      tip: 'प्रथम "चाचणीसाठी मार्गदर्शक रेषा प्रिंट करा" चालू करून साध्या A4 वर खात्री करा, नंतर रेषा बंद करून थेट खऱ्या स्टॅम्प पेपरवर प्रिंट काढा.',
      steps: [
        { title: 'स्टॅम्प प्रकार', desc: '₹१००, ₹५०० किंवा ई-स्टॅम्प निवडा.', icon: 'check', colorClass: 'bg-amber-600' },
        { title: 'मसुदा व अंतर', desc: 'तयार मसुदा भरा व वरील mm अंतर सेट करा.', icon: 'edit', colorClass: 'bg-orange-500' },
        { title: 'चाचणी प्रिव्ह्यू', desc: 'A4 पानावरील अचूक जागा स्क्रीनवर बघा.', icon: 'preview', colorClass: 'bg-emerald-600' },
        { title: 'थेट बॉण्ड प्रिंट', desc: 'स्टॅम्पवर फक्त स्वच्छ मजकूर प्रिंट करा.', icon: 'print', colorClass: 'bg-blue-600' }
      ]
    },
    'daily-cashbook': {
      heading: 'दैनिक कॅशबुक व उधारी वही कशी वापरायची?',
      accent: 'emerald',
      tip: 'पेमेंट पद्धत "उधारी" निवडताच नोंद आपोआप उधारी खातेवहीत जोडली जाते. आठवण मेसेज व पोचपावती रेडीमेड WhatsApp वर पाठवा!',
      steps: [
        { title: 'जमा / खर्च नोंदवा', desc: 'झटपट बटनांनी रोख, UPI किंवा उधारी लिहा.', icon: 'edit', colorClass: 'bg-emerald-600' },
        { title: 'उधारी वसुली', desc: 'बाकी ग्राहकाची रक्कम टप्प्याटप्प्याने जमा करा.', icon: 'check', colorClass: 'bg-amber-500' },
        { title: 'WhatsApp आठवण', desc: 'नम्र, तातडीचा किंवा पोचपावती मेसेज पाठवा.', icon: 'preview', colorClass: 'bg-green-600' },
        { title: 'Excel व बॅकअप', desc: 'CSV, रिपोर्ट प्रिंट किंवा JSON बॅकअप घ्या.', icon: 'download', colorClass: 'bg-blue-600' }
      ]
    },
    'gov-complaint-pack': {
      heading: 'RTI व शासकीय तक्रार अर्ज कसा तयार करायचा?',
      accent: 'indigo',
      tip: 'फक्त नाव, पत्ता व विषय निवडा — पोलीस गहाळ नोंद, वीजबिल नाव बदल, मीटर तक्रार व RTI अर्ज तयार स्वरूपात प्रिंट करा.',
      steps: [
        { title: 'अर्ज प्रकार निवडा', desc: '६ तयार शासकीय नमुन्यांपैकी योग्य निवडा.', icon: 'check', colorClass: 'bg-indigo-600' },
        { title: 'तपशील भरा', desc: 'नाव, पत्ता, ग्राहक क्र. किंवा गहाळ कागदपत्रे.', icon: 'edit', colorClass: 'bg-blue-600' },
        { title: 'A4 प्रिव्ह्यू पहा', desc: 'शासकीय सेरिफ फॉन्टमधील मांडणी तपासा.', icon: 'preview', colorClass: 'bg-emerald-600' },
        { title: 'प्रिंट / WhatsApp', desc: 'थेट A4 प्रिंट घ्या किंवा मजकूर शेअर करा.', icon: 'print', colorClass: 'bg-amber-500' }
      ]
    },
    'envelope-token-printer': {
      heading: 'टोकन पावती व टपाल पाकीट लेबल कसे काढायचे?',
      accent: 'sky',
      tip: 'एकाच A4 वर ग्राहक व दुकानदार अशा २ टोकन प्रती कापण्याच्या रेषेसह येतात आणि टोकन/काम पूर्ण मेसेज थेट WhatsApp वर पाठवता येतो.',
      steps: [
        { title: 'टॅब निवडा', desc: 'टोकन जॉब स्लिप किंवा टपाल पाकीट लेबल.', icon: 'check', colorClass: 'bg-cyan-600' },
        { title: 'माहिती व कागदपत्रे', desc: 'ग्राहक, जमा कागदपत्रे व रक्कम निवडा.', icon: 'edit', colorClass: 'bg-sky-600' },
        { title: 'प्रिव्ह्यू तपासा', desc: 'स्वयं-वाढणारा टोकन क्र. व दोन्ही प्रती बघा.', icon: 'preview', colorClass: 'bg-emerald-600' },
        { title: 'प्रिंट / WhatsApp', desc: '२-स्लिप A4 प्रिंट किंवा रेडीमेड मेसेज पाठवा.', icon: 'print', colorClass: 'bg-amber-500' }
      ]
    }
  };

  if (SPECIFIC[toolId]) return SPECIFIC[toolId];

  // Smart Section Fallbacks (so ALL 50+ tools get a clean Marathi diagram!)
  switch (section) {
    case 'pdf':
      return {
        heading: 'PDF टूल कसे वापरायचे? (सोपी आकृती)',
        accent: 'orange',
        tip: 'सर्व PDF प्रक्रिया तुमच्याच ब्राउझरमध्ये सुरक्षितपणे होते — कोणतीही फाईल सर्व्हरवर पाठवली जात नाही.',
        steps: [
          { title: 'PDF फाईल टाका', desc: 'फाईल निवडा किंवा थेट ड्रॅग-अँड-ड्रॉप करा.', icon: 'upload', colorClass: 'bg-orange-500' },
          { title: 'सेटिंग्ज निवडा', desc: 'हवा तो बदल / क्रम / वॉटरमार्क ठरवा.', icon: 'edit', colorClass: 'bg-amber-500' },
          { title: 'तपासून पहा', desc: 'तयार झालेली पाने व साईझ बघा.', icon: 'preview', colorClass: 'bg-emerald-600' },
          { title: 'डाउनलोड करा', desc: 'तयार PDF एका क्लिकने सेव्ह करा.', icon: 'download', colorClass: 'bg-blue-600' }
        ]
      };
    case 'photo':
    case 'image':
      return {
        heading: 'फोटो / इमेज टूल कसे वापरायचे?',
        accent: 'emerald',
        tip: 'एकापेक्षा जास्त फोटो असल्यास सर्व एकत्र ड्रॅग-अँड-ड्रॉप करून एकाच वेळी काम पूर्ण करा.',
        steps: [
          { title: 'फोटो ड्रॉप करा', desc: 'JPG, PNG किंवा WEBP फोटो अपलोड करा.', icon: 'upload', colorClass: 'bg-emerald-600' },
          { title: 'बदल करा', desc: 'आकार, क्रॉप, रंग किंवा फॉरमॅट निवडा.', icon: 'edit', colorClass: 'bg-sky-600' },
          { title: 'प्रिव्ह्यू बघा', desc: 'तयार फोटो स्क्रीनवर स्पष्ट दिसतो का पहा.', icon: 'preview', colorClass: 'bg-indigo-600' },
          { title: 'सेव्ह करा', desc: 'उच्च गुणवत्तेत फोटो / ZIP डाउनलोड करा.', icon: 'download', colorClass: 'bg-amber-500' }
        ]
      };
    case 'creative':
      return {
        heading: 'डिझाइन / मसुदा कसा तयार करायचा?',
        accent: 'purple',
        tip: 'सर्व माहिती मराठी किंवा इंग्रजीत सहज टाईप करा आणि तयार डिझाइन थेट प्रिंट किंवा WhatsApp वर शेअर करा.',
        steps: [
          { title: 'तपशील भरा', desc: 'आवश्यक नावे, मजकूर व माहिती लिहा.', icon: 'edit', colorClass: 'bg-purple-600' },
          { title: 'फोटो / शैली', desc: 'फोटो जोडा व आवडती डिझाइन निवडा.', icon: 'upload', colorClass: 'bg-rose-500' },
          { title: 'प्रिव्ह्यू पहा', desc: 'संपूर्ण पान तपासून खात्री करा.', icon: 'preview', colorClass: 'bg-emerald-600' },
          { title: 'डाउनलोड / प्रिंट', desc: 'तयार PDF किंवा PNG लगेच घ्या.', icon: 'download', colorClass: 'bg-blue-600' }
        ]
      };
    case 'utility':
      return {
        heading: 'हे उपयुक्त टूल कसे वापरायचे?',
        accent: 'amber',
        tip: 'संपूर्ण काम १००% मोफत किंवा त्वरित अनलॉक होऊन थेट तुमच्या डिव्हाइसवर सुरक्षितपणे चालते.',
        steps: [
          { title: 'माहिती / फाईल द्या', desc: 'लागणारा मजकूर किंवा फाईल टाका.', icon: 'upload', colorClass: 'bg-amber-500' },
          { title: 'पर्याय निवडा', desc: 'तुमच्या गरजेनुसार सेटिंग निवडा.', icon: 'edit', colorClass: 'bg-orange-500' },
          { title: 'निकाल पहा', desc: 'स्क्रीनवर लगेच तयार निकाल तपासा.', icon: 'preview', colorClass: 'bg-emerald-600' },
          { title: 'कॉपी / डाउनलोड', desc: 'एक क्लिकमध्ये कॉपी किंवा सेव्ह करा.', icon: 'download', colorClass: 'bg-blue-600' }
        ]
      };
    case 'seva':
    default:
      return {
        heading: 'सेवा केंद्र टूल कसे वापरायचे?',
        accent: 'blue',
        tip: 'मसुदा किंवा बिल तयार झाल्यावर एकदा प्रिव्ह्यू तपासून थेट A4 वर प्रिंट काढा.',
        steps: [
          { title: 'माहिती / फाईल', desc: 'तपशील भरा किंवा फाईल ड्रॉप करा.', icon: 'upload', colorClass: 'bg-blue-600' },
          { title: 'सेटिंग तपासा', desc: 'योग्य नमुना व तारीख सेट करा.', icon: 'edit', colorClass: 'bg-indigo-600' },
          { title: 'प्रिव्ह्यू पहा', desc: 'A4 पानावरील अचूक रचना बघा.', icon: 'preview', colorClass: 'bg-emerald-600' },
          { title: 'प्रिंट / PDF', desc: 'ग्राहकाला स्पष्ट प्रिंट किंवा PDF द्या.', icon: 'print', colorClass: 'bg-amber-500' }
        ]
      };
  }
};

/* ---------- Tailored Marathi Diagram Guides for ALL Form Categories ---------- */

export const getFormDiagramConfig = (
  category: FormCategory
): Omit<HowToUseDiagramProps, 'compact' | 'defaultOpen'> => {
  switch (category) {
    case 'ST_CASTE':
    case 'OBC_SC_CASTE':
      return {
        heading: 'जात प्रमाणपत्र व वंशावळ फॉर्म कसा भरायचा?',
        accent: 'blue',
        tip: '१८ वर्षांखालील अर्जदार असल्यास अर्जावर आपोआप वडिलांची/पालकांची स्वाक्षरी लागते. वंशावळ टॅबमध्ये "+ शाखा" दाबून काका, आत्या व सर्व नातेवाईक जोडा.',
        steps: [
          { title: 'अर्जदार व कुटुंब', desc: 'फोटो, गाव, जात व वडिलांची माहिती भरा.', icon: 'edit', colorClass: 'bg-blue-600' },
          { title: 'वंशावळ व पुरावे', desc: 'खापर पणजोबा ते अर्जदार व नाव बदल जोडा.', icon: 'check', colorClass: 'bg-indigo-600' },
          { title: 'फोटो व स्वाक्षरी', desc: 'फोटो/सही ड्रॅग-अँड-ड्रॉप किंवा स्क्रीनवर करा.', icon: 'upload', colorClass: 'bg-emerald-600' },
          { title: 'सर्व पाने PDF', desc: 'प्रिव्ह्यू तपासून थेट A4 प्रिंट/PDF घ्या.', icon: 'print', colorClass: 'bg-amber-500' }
        ]
      };
    case 'INCOME_DECLARATION':
      return {
        heading: 'उत्पन्नाचा दाखला (प्रपत्र-अ) कसा भरायचा?',
        accent: 'sky',
        tip: 'तीन वर्षांची रक्कम भरताच बेरीज व एकूण उत्पन्न आपोआप मोजले जाईल.',
        steps: [
          { title: 'अर्जदार माहिती', desc: 'नाव, पत्ता, गाव व कुटुंब संख्या भरा.', icon: 'edit', colorClass: 'bg-sky-600' },
          { title: '३ वर्षे उत्पन्न', desc: 'शेती, मजुरी इ. रकमा तक्त्यात लिहा.', icon: 'check', colorClass: 'bg-blue-600' },
          { title: 'सही जोडा', desc: 'स्वाक्षरी अपलोड करा किंवा काढा.', icon: 'upload', colorClass: 'bg-emerald-600' },
          { title: 'A4 प्रिंट घ्या', desc: 'उजवीकडे प्रिव्ह्यू पाहून PDF काढा.', icon: 'print', colorClass: 'bg-amber-500' }
        ]
      };
    case 'SELF_DECLARATIONS_16':
      return {
        heading: 'स्वयं घोषणापत्र (१८ नमुने) कसे बनवायचे?',
        accent: 'indigo',
        tip: 'वरील यादीतून हवे ते प्रमाणपत्र निवडा — नाव, पत्ता व आजची तारीख आपोआप भरली जाईल.',
        steps: [
          { title: 'नमुना निवडा', desc: '१८ पैकी आवश्यक घोषणापत्र निवडा.', icon: 'check', colorClass: 'bg-indigo-600' },
          { title: 'माहिती तपासा', desc: 'अर्जदाराचे नाव व गाव तपासून घ्या.', icon: 'edit', colorClass: 'bg-blue-600' },
          { title: 'फोटो व सही', desc: 'हवा असल्यास फोटो/सही ड्रॉप करा.', icon: 'upload', colorClass: 'bg-emerald-600' },
          { title: 'प्रिंट / PDF', desc: 'तयार १-पानी A4 दाखला लगेच घ्या.', icon: 'print', colorClass: 'bg-amber-500' }
        ]
      };
    case 'KRUSHI_FORMS':
      return {
        heading: 'कृषी विभाग हमीपत्र व संमतीपत्रे कशी बनवायची?',
        accent: 'emerald',
        tip: 'तालुका/जिल्हा निवडा व नाव टाका — डाउनलोड/प्रिंट करताना आजची तारीख आपोआप लागेल.',
        steps: [
          { title: 'योजना निवडा', desc: '७ पैकी ट्रॅक्टर, कांदाचाळ किंवा इतर फॉर्म निवडा.', icon: 'check', colorClass: 'bg-emerald-600' },
          { title: 'तालुका व गट क्र.', desc: 'लिहून घेणार तालुका/जिल्हा व गट नं. भरा.', icon: 'edit', colorClass: 'bg-teal-600' },
          { title: 'साक्षीदार / सहधारक', desc: 'गरजेनुसार नावे व जमीन क्षेत्र जोडा.', icon: 'preview', colorClass: 'bg-sky-600' },
          { title: 'तयार PDF प्रिंट', desc: 'आजच्या तारखेसह स्पष्ट प्रिंट काढा.', icon: 'print', colorClass: 'bg-amber-500' }
        ]
      };
    case 'GHARKUL_FORMS':
      return {
        heading: 'घरकुल योजना संच (रमाई ५ / शबरी १२ पाने)',
        accent: 'amber',
        tip: 'शौचालय, घराचा समोरील व कुटुंबासह फोटो थेट ड्रॅग-अँड-ड्रॉप करून जोडा.',
        steps: [
          { title: 'संच निवडा', desc: 'रमाई पूर्णत्व (५ पाने) किंवा शबरी (१२ पाने).', icon: 'check', colorClass: 'bg-amber-500' },
          { title: 'लाभार्थी माहिती', desc: 'नाव, गाव, गट क्र. व योजना तपशील भरा.', icon: 'edit', colorClass: 'bg-orange-500' },
          { title: 'फोटो अपलोड करा', desc: 'घर व शौचालय फोटो ड्रॉप करून जोडा.', icon: 'upload', colorClass: 'bg-emerald-600' },
          { title: 'एकत्र PDF प्रिंट', desc: 'सर्व पाने एकाच PDF मध्ये डाउनलोड करा.', icon: 'print', colorClass: 'bg-blue-600' }
        ]
      };
    case 'PAN_CARD_49A':
      return {
        heading: 'पॅन कार्ड (49A / CR-01) वर फोटो व सही कशी बसवायची?',
        accent: 'purple',
        tip: 'PDF, फोटो व सही तिन्ही बॉक्समध्ये थेट ड्रॅग-अँड-ड्रॉप करता येतात — सर्व प्रक्रिया सुरक्षितपणे तुमच्या ब्राउझरमध्ये होते.',
        steps: [
          { title: 'पॅन PDF टाका', desc: '२-पानी पॅन PDF येथे ड्रॉप करा.', icon: 'upload', colorClass: 'bg-purple-600' },
          { title: 'फोटो जोडा', desc: 'Page 1 वरील दोन्ही बॉक्समध्ये आपोआप बसेल.', icon: 'edit', colorClass: 'bg-blue-600' },
          { title: 'सही जोडा', desc: 'Page 2 वर स्वाक्षरी व क्रॉस-सही तपासा.', icon: 'preview', colorClass: 'bg-emerald-600' },
          { title: 'PDF डाउनलोड', desc: 'प्रिंटसाठी तयार अचूक PDF सेव्ह करा.', icon: 'download', colorClass: 'bg-amber-500' }
        ]
      };
    case 'SHOKSANDESH':
      return {
        heading: 'शोकसंदेश पत्रिका (B&W A4) कशी बनवायची?',
        accent: 'rose',
        tip: 'स्टायलिश मराठी फॉन्ट निवडा, फोटो ड्रॅग-अँड-ड्रॉप करा आणि एका A4 वर १/२/४/६ पत्रिका कापण्याच्या रेषेसह प्रिंट काढा.',
        steps: [
          { title: 'फोटो अपलोड करा', desc: 'फोटो टाकताच B&W स्पष्ट फिल्टर लागेल.', icon: 'upload', colorClass: 'bg-rose-600' },
          { title: 'मजकूर व फॉन्ट', desc: 'नाव, दिनांक व आकर्षक मराठी फॉन्ट निवडा.', icon: 'edit', colorClass: 'bg-slate-700' },
          { title: 'A4 ग्रिड निवडा', desc: 'एका पानावर १, २, ४ किंवा ६ पत्रिका ठरवा.', icon: 'preview', colorClass: 'bg-indigo-600' },
          { title: 'B&W प्रिंट घ्या', desc: 'कटिंग रेषांसह थेट प्रिंट किंवा PDF घ्या.', icon: 'print', colorClass: 'bg-amber-500' }
        ]
      };
    case 'RESUME':
      return {
        heading: 'रेझ्युमे / बायोडाटा (A4 + फोटो) कसा बनवायचा?',
        accent: 'indigo',
        tip: 'अर्जदाराची सर्व माहिती टाईप करा, उजवीकडील बॉक्समध्ये पासपोर्ट फोटो जोडा आणि थेट स्वच्छ A4 PDF डाउनलोड किंवा प्रिंट घ्या.',
        steps: [
          { title: 'फोटो अपलोड करा', desc: 'अर्जदाराचा पासपोर्ट फोटो जोडा किंवा बॉक्स रिकामा ठेवा.', icon: 'upload', colorClass: 'bg-emerald-600' },
          { title: 'माहिती भरा', desc: 'नाव, शिक्षण तक्ता, कौशल्ये व वैयक्तिक तपशील टाईप करा.', icon: 'edit', colorClass: 'bg-blue-600' },
          { title: 'प्रिव्ह्यू तपासा', desc: 'उजवीकडे A4 बॉर्डरमध्ये संपूर्ण रेझ्युमे पहा.', icon: 'preview', colorClass: 'bg-indigo-600' },
          { title: 'PDF / प्रिंट घ्या', desc: 'थेट प्रिंट किंवा PDF डाउनलोड करा.', icon: 'download', colorClass: 'bg-amber-500' }
        ]
      };
    default:
      return {
        heading: 'फॉर्म कसा भरायचा?',
        accent: 'blue',
        steps: [
          { title: 'माहिती भरा', desc: 'डावीकडील रकाने भरून घ्या.', icon: 'edit', colorClass: 'bg-blue-600' },
          { title: 'प्रिव्ह्यू पहा', desc: 'उजवीकडे A4 पान तपासा.', icon: 'preview', colorClass: 'bg-emerald-600' },
          { title: 'PDF डाउनलोड', desc: 'प्रिंटयोग्य प्रत सेव्ह करा.', icon: 'download', colorClass: 'bg-amber-500' }
        ]
      };
  }
};
