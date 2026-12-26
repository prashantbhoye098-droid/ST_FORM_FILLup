import React, { useState, useEffect } from 'react';
import { Printer, Copy, Check, Eye, EyeOff, FileText, RotateCcw, Sparkles } from 'lucide-react';

interface BondTemplate {
  id: string;
  title: string;
  bondType: string;
  topMm: number;
  heading: string;
  body: string;
}

const BOND_PRESETS: Array<{ id: string; label: string; topMm: number; sub: string }> = [
  { id: 'rs100', label: '₹१०० स्टॅम्प पेपर', topMm: 78, sub: 'पारंपारिक मुद्रांक' },
  { id: 'rs200', label: '₹२०० स्टॅम्प पेपर', topMm: 82, sub: 'भाडेकरार / संमती' },
  { id: 'rs500', label: '₹५०० स्टॅम्प पेपर', topMm: 86, sub: 'करारनामा / दत्तक' },
  { id: 'rs1000', label: '₹१००० स्टॅम्प पेपर', topMm: 88, sub: 'मोठा करारनामा' },
  { id: 'estamp', label: 'ई-स्टॅम्प (E-Stamp)', topMm: 105, sub: 'SHCIL बारकोड खाली' },
  { id: 'plain', label: 'साधा A4 बॉण्ड / कागद', topMm: 22, sub: 'नॉर्मल प्रिंट' }
];

const FONTS = [
  { id: 'Noto Serif Devanagari', label: 'Noto Serif (शासकीय)' },
  { id: 'Tiro Devanagari Marathi', label: 'Tiro Marathi (क्लासिक)' },
  { id: 'Mukta', label: 'Mukta (स्वच्छ व ठळक)' },
  { id: 'Noto Sans Devanagari', label: 'Noto Sans (आधुनिक)' },
  { id: 'Kalam', label: 'Kalam (हस्ताक्षर शैली)' }
];

const TODAY = new Date().toLocaleDateString('mr-IN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
});

const TEMPLATES: BondTemplate[] = [
  {
    id: 'name-change',
    title: 'नावात बदल / एकच व्यक्ती प्रतिज्ञापत्र',
    bondType: 'rs100',
    topMm: 78,
    heading: 'प्रतिज्ञापत्र (AFFIDAVIT)',
    body: `मी, खाली सही करणार श्री/श्रीमती ......................................................, वय: ...... वर्षे, व्यवसाय: ......................, रा. ........................................, ता. ......................, जि. ......................, सत्य प्रतिज्ञेवर लिहून देतो/देते की,

१. माझे आधार कार्ड / पॅन कार्डवरील नाव ".................................................." असे आहे.
२. परंतु माझे शालेय दाखला / ७/१२ उतारा / इतर कागदपत्रांवर नाव ".................................................." असे नमूद आहे.
३. वरील दोन्ही नावे एकाच व्यक्तीची असून ती माझीच आहेत. त्यामध्ये दुसरी कोणतीही व्यक्ती नाही.
४. हे प्रतिज्ञापत्र मी शासनाच्या संबंधित कार्यालयात सादर करण्यासाठी स्वेच्छेने व कोणत्याही दबावाशिवाय देत आहे.

वरील मजकूर माझे पूर्णपणे वाचून व समजून खरा व बरोबर असल्याने मी आज दिनांक ${TODAY} रोजी येथे सही करत आहे.`
  },
  {
    id: 'rent-agreement',
    title: 'घर / दुकान भाडेकरारनामा',
    bondType: 'rs100',
    topMm: 78,
    heading: 'भाडेकरारनामा (LEAVE & LICENSE / RENT AGREEMENT)',
    body: `हा भाडेकरारनामा आज दिनांक ${TODAY} रोजी खालील दोन पक्षांमध्ये करण्यात येत आहे:

घरमालक (लिहून घेणार): श्री. .................................................., रा. ........................................, मो. ........................
भाडेकरू (लिहून देणार): श्री. .................................................., रा. ........................................, मो. ........................

कराराच्या अटी व शर्ती:
१. घरमालकाचे ........................................ येथील घर/दुकान क्षेत्र ...... चौ. फूट राहण्यासाठी/व्यवसायासाठी ११ महिन्यांच्या कालावधीसाठी (दि. ................ ते दि. ................) भाड्याने देण्यात येत आहे.
२. मासिक भाडे रक्कम ₹................/- असून अनामत (Deposit) रक्कम ₹................/- घरमालकास प्राप्त झाली आहे.
३. वीजबिल व पाणीपट्टी भाडेकरू वेळेवर भरेल व जागेची स्वच्छता ठेवेल.
४. करार संपण्यापूर्वी किमान १ महिना आधी लेखी सूचना देणे बंधनकारक राहील.`
  },
  {
    id: 'loss-doc',
    title: 'कागदपत्र गहाळ प्रतिज्ञापत्र',
    bondType: 'rs100',
    topMm: 78,
    heading: 'कागदपत्र गहाळ झाल्याबाबतचे प्रतिज्ञापत्र',
    body: `मी, श्री/श्रीमती ......................................................, वय: ...... वर्षे, रा. ........................................, ता. ......................, जि. ......................, गांभीर्यपूर्वक प्रतिज्ञा करतो/करते की,

१. माझे मूळ कागदपत्र (नाव: .................................................., क्रमांक: ........................) हे दिनांक ................ रोजी प्रवासादरम्यान / घरातील स्थलांतरादरम्यान गहाळ झाले आहे.
२. सदर कागदपत्र मी सर्वतोपरी शोधण्याचा प्रयत्न केला परंतु अद्याप ते मिळाले नाही.
३. सदर कागदपत्राची दुय्यम प्रत (Duplicate Copy) मिळविण्यासाठी मी हे प्रतिज्ञापत्र सादर करत आहे. मूळ कागदपत्र भविष्यात सापडल्यास मी ते संबंधित कार्यालयात जमा करेन.`
  },
  {
    id: 'caste-affidavit',
    title: 'जात / रहिवासी / नॉन-क्रिमिलेअर प्रतिज्ञापत्र',
    bondType: 'rs100',
    topMm: 78,
    heading: 'स्वयं घोषणात्मक प्रतिज्ञापत्र',
    body: `मी, श्री/श्रीमती ......................................................, वय: ...... वर्षे, रा. ........................................, ता. ......................, जि. ......................, सत्य प्रतिज्ञेवर जाहीर करतो/करते की,

१. मी व माझे कुटुंबीय मौजे ........................ येथे मागील ...... वर्षांपासून कायमस्वरूपी रहिवासी आहोत.
२. माझी जात "........................" ही असून सदर जात महाराष्ट्र शासनाच्या अधिसूचनेनुसार मान्य आहे.
३. मी यापूर्वी कोणत्याही दुसऱ्या राज्यातून सदर जातीचा दाखला घेतलेला नाही.
४. दिलेली माहिती खोटी आढळल्यास भारतीय न्याय संहितेनुसार होणाऱ्या कायदेशीर कारवाईस मी पात्र राहीन.`
  },
  {
    id: 'sammati',
    title: 'वारस / जमीन / वीजमीटर संमतीपत्र',
    bondType: 'rs500',
    topMm: 86,
    heading: 'संमतीपत्र / ना-हरकत करारनामा (NOC)',
    body: `लिहून देणार (संमती देणारे): श्री/श्रीमती .................................................., रा. ........................................
लिहून घेणार (संमती घेणारे): श्री/श्रीमती .................................................., रा. ........................................

आम्ही सर्व संमती देणारे स्वेच्छेने व पूर्ण शुद्धीत लिहून देतो की, आमच्या सामाईक मालकीचे गट क्र. / घर क्र. ........................ येथील मालमत्तेवरील / वीज कनेक्शनवरील (ग्राहक क्र. ........................) हक्क श्री/श्रीमती .................................................. यांच्या नावे नोंद करण्यास आमची पूर्ण संमती असून कोणतीही हरकत नाही.`
  },
  {
    id: 'blank',
    title: 'कोरा मसुदा (स्वतःचा मजकूर टाईप करा)',
    bondType: 'rs100',
    topMm: 78,
    heading: 'करारनामा / प्रतिज्ञापत्र',
    body: `तुमचा संपूर्ण मराठी किंवा इंग्रजी मसुदा येथे पेस्ट किंवा टाईप करा. डावीकडील "वरील कोरी जागा (mm)" स्लायडरने ₹१००, ₹५०० किंवा ई-स्टॅम्प पेपरच्या स्टॅम्पनुसार अचूक अंतर सेट करा आणि थेट प्रिंट काढा.`
  }
];

const CALIBRATION_KEY = 'mauli_bond_calibration_v1';

export const BondPaperPrinterTool: React.FC = () => {
  const [selectedPreset, setSelectedPreset] = useState<string>('rs100');
  const [topMarginMm, setTopMarginMm] = useState<number>(78);
  const [leftMarginMm, setLeftMarginMm] = useState<number>(22);
  const [rightMarginMm, setRightMarginMm] = useState<number>(18);
  const [bottomMarginMm, setBottomMarginMm] = useState<number>(18);
  const [fontSizePt, setFontSizePt] = useState<number>(12);
  const [lineHeight, setLineHeight] = useState<number>(1.8);
  const [fontFamily, setFontFamily] = useState<string>('Noto Serif Devanagari');
  const [heading, setHeading] = useState<string>(TEMPLATES[0].heading);
  const [bodyText, setBodyText] = useState<string>(TEMPLATES[0].body);
  const [footerPlace, setFooterPlace] = useState<string>('नाशिक');
  const [footerDate, setFooterDate] = useState<string>(TODAY);
  const [showSignBlock, setShowSignBlock] = useState<boolean>(true);
  const [showWitnesses, setShowWitnesses] = useState<boolean>(true);
  const [showGuideBox, setShowGuideBox] = useState<boolean>(true);
  const [printGuideOnPaper, setPrintGuideOnPaper] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [isPreparingPrint, setIsPreparingPrint] = useState<boolean>(false);
  const [printNotice, setPrintNotice] = useState<string>('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CALIBRATION_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.topMarginMm === 'number') setTopMarginMm(parsed.topMarginMm);
        if (typeof parsed.leftMarginMm === 'number') setLeftMarginMm(parsed.leftMarginMm);
        if (typeof parsed.rightMarginMm === 'number') setRightMarginMm(parsed.rightMarginMm);
        if (typeof parsed.bottomMarginMm === 'number') setBottomMarginMm(parsed.bottomMarginMm);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        CALIBRATION_KEY,
        JSON.stringify({ topMarginMm, leftMarginMm, rightMarginMm, bottomMarginMm })
      );
    } catch {
      // ignore storage errors
    }
  }, [topMarginMm, leftMarginMm, rightMarginMm, bottomMarginMm]);

  const applyPreset = (id: string) => {
    setSelectedPreset(id);
    const p = BOND_PRESETS.find((x) => x.id === id);
    if (p) setTopMarginMm(p.topMm);
  };

  const applyTemplate = (tpl: BondTemplate) => {
    setHeading(tpl.heading);
    setBodyText(tpl.body);
    applyPreset(tpl.bondType);
  };

  const escapeHtml = (str: string) =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const handlePrint = () => {
    setIsPreparingPrint(true);
    setPrintNotice('');
    try {
      // Remove any previous hidden print frame
      const oldFrame = document.getElementById('mauli-bond-print-frame');
      if (oldFrame) oldFrame.remove();

      const iframe = document.createElement('iframe');
      iframe.id = 'mauli-bond-print-frame';
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '210mm';
      iframe.style.height = '297mm';
      iframe.style.opacity = '0';
      iframe.style.pointerEvents = 'none';
      iframe.style.border = '0';
      iframe.style.zIndex = '-1';
      document.body.appendChild(iframe);

      const frameDoc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!frameDoc || !iframe.contentWindow) {
        iframe.remove();
        setIsPreparingPrint(false);
        setPrintNotice('प्रिंट विंडो उघडता आली नाही. कृपया ब्राउझर रिफ्रेश करून पुन्हा प्रयत्न करा.');
        return;
      }

      const activeMeta = BOND_PRESETS.find((p) => p.id === selectedPreset) || BOND_PRESETS[0];
      const safeFont = fontFamily.replace(/[^a-zA-Z0-9\s-]/g, '') || 'Noto Serif Devanagari';
      const fontHref =
        'https://fonts.googleapis.com/css2?family=Kalam:wght@400;700&family=Mukta:wght@400;600;700;800&family=Noto+Sans+Devanagari:wght@400;600;700;800&family=Noto+Serif+Devanagari:wght@400;600;700;800&family=Tiro+Devanagari+Marathi:ital@0;1&display=swap';

      const guideHtml = printGuideOnPaper
        ? `<div class="stamp-guide">
            <div class="guide-title">${escapeHtml(activeMeta.label)} — राखीव कोरी जागा (${topMarginMm} mm)</div>
            <div class="guide-sub">चाचणी प्रिंट रेषा • खऱ्या स्टॅम्प पेपरवर ही रेषा बंद ठेवा</div>
          </div>`
        : `<div class="stamp-spacer"></div>`;

      const headingHtml = heading.trim()
        ? `<h1 class="bond-heading">${escapeHtml(heading)}</h1>`
        : '';

      const signHtml = showSignBlock
        ? `<div class="sign-row">
            <div class="place-date">
              <div><strong>ठिकाण:</strong> ${escapeHtml(footerPlace)}</div>
              <div><strong>दिनांक:</strong> ${escapeHtml(footerDate)}</div>
            </div>
            <div class="sign-box">
              <div class="sign-line"></div>
              <div class="sign-label">प्रतिज्ञाकर्त्याची / लिहून देणाराची सही</div>
            </div>
          </div>`
        : '';

      const witnessHtml = showWitnesses
        ? `<div class="witness-grid">
            <div class="witness-col">
              <div class="witness-title">साक्षीदार क्र. १:</div>
              <div>नाव: __________________________</div>
              <div>सही: __________________________</div>
            </div>
            <div class="witness-col">
              <div class="witness-title">साक्षीदार क्र. २:</div>
              <div>नाव: __________________________</div>
              <div>सही: __________________________</div>
            </div>
          </div>`
        : '';

      const html = `<!doctype html>
<html lang="mr">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(heading || 'बॉण्ड पेपर प्रिंट')}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="${fontHref}" rel="stylesheet" />
  <style>
    @page {
      size: A4 portrait;
      margin: 0mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    html, body {
      margin: 0;
      padding: 0;
      width: 210mm;
      background: #ffffff;
      color: #000000;
      font-family: '${safeFont}', 'Noto Serif Devanagari', 'Mangal', serif;
    }
    .sheet {
      width: 210mm;
      min-height: 297mm;
      background: #ffffff;
    }
    .stamp-spacer {
      width: 100%;
      height: ${topMarginMm}mm;
    }
    .stamp-guide {
      width: 100%;
      height: ${topMarginMm}mm;
      border-bottom: 1.5pt dashed #b45309;
      background: #fffbeb;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 4mm;
    }
    .guide-title {
      font-size: 10pt;
      font-weight: 800;
      color: #78350f;
    }
    .guide-sub {
      font-size: 8.5pt;
      color: #92400e;
      margin-top: 2mm;
    }
    .bond-body {
      padding-top: 4mm;
      padding-left: ${leftMarginMm}mm;
      padding-right: ${rightMarginMm}mm;
      padding-bottom: ${bottomMarginMm}mm;
      font-size: ${fontSizePt}pt;
      line-height: ${lineHeight};
      color: #000000;
    }
    .bond-heading {
      text-align: center;
      font-weight: 800;
      text-decoration: underline;
      text-underline-offset: 4px;
      font-size: ${fontSizePt + 2}pt;
      margin: 0 0 5mm 0;
    }
    .bond-text {
      white-space: pre-wrap;
      text-align: justify;
    }
    .sign-row {
      margin-top: 12mm;
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 10mm;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .place-date div {
      margin-top: 1.5mm;
    }
    .sign-box {
      text-align: center;
      min-width: 58mm;
    }
    .sign-line {
      border-bottom: 1pt solid #000000;
      height: 12mm;
      margin-bottom: 1.5mm;
    }
    .sign-label {
      font-weight: 700;
      font-size: ${Math.max(9.5, fontSizePt - 0.5)}pt;
    }
    .witness-grid {
      margin-top: 10mm;
      padding-top: 4mm;
      border-top: 0.75pt solid #94a3b8;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10mm;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .witness-col div {
      margin-top: 1.5mm;
    }
    .witness-title {
      font-weight: 700;
    }
  </style>
</head>
<body>
  <div class="sheet">
    ${guideHtml}
    <div class="bond-body">
      ${headingHtml}
      <div class="bond-text">${escapeHtml(bodyText)}</div>
      ${signHtml}
      ${witnessHtml}
    </div>
  </div>
</body>
</html>`;

      frameDoc.open();
      frameDoc.write(html);
      frameDoc.close();

      let triggered = false;
      const triggerPrint = () => {
        if (triggered) return;
        triggered = true;
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
          setPrintNotice('प्रिंट सेटिंग्जमध्ये Paper: A4 आणि Margins: None / Scale: 100% ठेवा.');
        } catch {
          setPrintNotice('प्रिंट विंडो उघडताना अडचण आली. कृपया पुन्हा प्रयत्न करा.');
        } finally {
          setIsPreparingPrint(false);
          window.setTimeout(() => iframe.remove(), 60000);
        }
      };

      const win = iframe.contentWindow as Window & { document: Document };
      const fontsReady = (win.document as Document & { fonts?: { ready?: Promise<unknown> } }).fonts?.ready;
      if (fontsReady) {
        Promise.race([
          fontsReady,
          new Promise((resolve) => window.setTimeout(resolve, 1400))
        ]).finally(() => window.setTimeout(triggerPrint, 120));
      } else {
        window.setTimeout(triggerPrint, 500);
      }
    } catch {
      setIsPreparingPrint(false);
      setPrintNotice('प्रिंट तयार करताना त्रुटी आली. कृपया पुन्हा प्रयत्न करा.');
    }
  };

  const handleCopy = () => {
    const full = `${heading}\n\n${bodyText}\n\nठिकाण: ${footerPlace}\nदिनांक: ${footerDate}`;
    navigator.clipboard?.writeText(full).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Scale preview smoothly: A4 = 210mm x 297mm -> use 2.6 px/mm for screen preview
  const activePresetMeta = BOND_PRESETS.find((p) => p.id === selectedPreset) || BOND_PRESETS[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print bg-gradient-to-r from-amber-900 via-orange-900 to-stone-900 text-white rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 text-xs font-semibold text-amber-200">
            <Sparkles className="w-3.5 h-3.5" />
            <span>प्रिंटर अचूक कॅलिब्रेशन · स्टॅम्प वाया जाणार नाही</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            ₹१०० / ₹५०० बॉण्ड पेपर प्रिंट सेटअप
          </h2>
          <p className="text-xs sm:text-sm text-amber-100/90 max-w-2xl">
            स्टॅम्प पेपरच्या वरच्या सरकारी डिझाइनखाली अचूक किती mm जागा सोडायची ते सेट करा, आधी कोऱ्या कागदावर चाचणी (Dry-Run) प्रिंट काढा आणि नंतर थेट खऱ्या बॉण्ड पेपरवर स्वच्छ मजकूर प्रिंट करा!
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'कॉपी झाले!' : 'मजकूर कॉपी'}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            disabled={isPreparingPrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 disabled:cursor-wait text-stone-950 text-xs font-extrabold shadow-sm cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>
              {isPreparingPrint
                ? 'प्रिंट तयार होत आहे...'
                : printGuideOnPaper
                ? 'चाचणी प्रिंट (रेषांसह)'
                : 'बॉण्डवर थेट प्रिंट'}
            </span>
          </button>
        </div>
      </div>

      {printNotice && (
        <div className="no-print rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-700 px-4 py-2.5 text-xs font-semibold text-amber-950 dark:text-amber-200 flex items-center justify-between gap-3">
          <span>{printNotice}</span>
          <button
            type="button"
            onClick={() => setPrintNotice('')}
            className="text-[11px] font-bold text-amber-800 dark:text-amber-300 hover:underline shrink-0 cursor-pointer"
          >
            बंद करा
          </button>
        </div>
      )}

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Controls Panel */}
        <div className="no-print xl:col-span-5 space-y-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          {/* Bond Type Presets */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
              १. स्टॅम्प पेपरचा प्रकार निवडा
            </label>
            <div className="grid grid-cols-2 gap-2">
              {BOND_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    selectedPreset === p.id
                      ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/40 ring-2 ring-amber-500/20'
                      : 'border-slate-200 dark:border-slate-700 hover:border-amber-400'
                  }`}
                >
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white">{p.label}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{p.sub} · {p.topMm} mm</div>
                </button>
              ))}
            </div>
          </div>

          {/* Ready Templates */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-amber-600" />
              <span>२. तयार मराठी मसुदा (Template) निवडा</span>
            </label>
            <select
              onChange={(e) => {
                const tpl = TEMPLATES.find((t) => t.id === e.target.value);
                if (tpl) applyTemplate(tpl);
              }}
              defaultValue={TEMPLATES[0].id}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
            >
              {TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          {/* Margin Sliders */}
          <div className="space-y-3 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/60 rounded-xl p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-950 dark:text-amber-200">
                ३. अचूक मार्जिन सेटिंग (mm मध्ये)
              </span>
              <button
                type="button"
                onClick={() => {
                  setTopMarginMm(78);
                  setLeftMarginMm(22);
                  setRightMarginMm(18);
                  setBottomMarginMm(18);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 dark:text-amber-300 hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                रीसेट
              </button>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-800 dark:text-slate-200">वरील कोरी जागा (स्टॅम्पखाली अंतर)</span>
                <span className="font-extrabold text-amber-700 dark:text-amber-400 tabular-nums">{topMarginMm} mm</span>
              </div>
              <input
                type="range"
                min={10}
                max={145}
                value={topMarginMm}
                onChange={(e) => setTopMarginMm(Number(e.target.value))}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">डावी: {leftMarginMm}mm</div>
                <input
                  type="range"
                  min={8}
                  max={45}
                  value={leftMarginMm}
                  onChange={(e) => setLeftMarginMm(Number(e.target.value))}
                  className="w-full accent-amber-600 cursor-pointer"
                />
              </div>
              <div>
                <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">उजवी: {rightMarginMm}mm</div>
                <input
                  type="range"
                  min={8}
                  max={45}
                  value={rightMarginMm}
                  onChange={(e) => setRightMarginMm(Number(e.target.value))}
                  className="w-full accent-amber-600 cursor-pointer"
                />
              </div>
              <div>
                <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">खालची: {bottomMarginMm}mm</div>
                <input
                  type="range"
                  min={10}
                  max={45}
                  value={bottomMarginMm}
                  onChange={(e) => setBottomMarginMm(Number(e.target.value))}
                  className="w-full accent-amber-600 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Font & Spacing */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-3">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">मराठी फॉन्ट शैली</label>
              <select
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
              >
                {FONTS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">अक्षर आकार ({fontSizePt}pt)</label>
              <input
                type="range"
                min={9}
                max={16}
                step={0.5}
                value={fontSizePt}
                onChange={(e) => setFontSizePt(Number(e.target.value))}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">ओळींमधील अंतर ({lineHeight})</label>
              <input
                type="range"
                min={1.3}
                max={2.4}
                step={0.1}
                value={lineHeight}
                onChange={(e) => setLineHeight(Number(e.target.value))}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => setShowGuideBox((v) => !v)}
                className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                {showGuideBox ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showGuideBox ? 'स्टॅम्प चौकट लपवा' : 'चौकट दाखवा'}</span>
              </button>
            </div>
          </div>

          {/* Content Editing */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">शीर्षक</label>
              <input
                type="text"
                value={heading}
                onChange={(e) => setHeading(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">मुख्य मजकूर (संपादित करा)</label>
              <textarea
                rows={7}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white leading-relaxed"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">ठिकाण</label>
                <input
                  type="text"
                  value={footerPlace}
                  onChange={(e) => setFooterPlace(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">दिनांक</label>
                <input
                  type="text"
                  value={footerDate}
                  onChange={(e) => setFooterDate(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input type="checkbox" checked={showSignBlock} onChange={(e) => setShowSignBlock(e.target.checked)} className="accent-amber-600" />
                <span>सही ब्लॉक</span>
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input type="checkbox" checked={showWitnesses} onChange={(e) => setShowWitnesses(e.target.checked)} className="accent-amber-600" />
                <span>साक्षीदार ब्लॉक</span>
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300 cursor-pointer">
                <input type="checkbox" checked={printGuideOnPaper} onChange={(e) => setPrintGuideOnPaper(e.target.checked)} className="accent-amber-600" />
                <span>चाचणीसाठी मार्गदर्शक रेषा प्रिंट करा</span>
              </label>
            </div>
          </div>
        </div>

        {/* Live A4 Bond Paper Preview */}
        <div className="xl:col-span-7 flex flex-col items-center">
          <div className="no-print w-full mb-2.5 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span className="font-bold">A4 लाईव्ह प्रिव्ह्यू ({activePresetMeta.label})</span>
            <span className="tabular-nums">210 × 297 mm · वरील कोरी जागा: <strong>{topMarginMm} mm</strong></span>
          </div>

          <div
            className="bg-white text-slate-900 shadow-xl border border-slate-300 print:border-0 print:shadow-none relative overflow-hidden"
            style={{
              width: '210mm',
              minHeight: '297mm',
              maxWidth: '100%',
              boxSizing: 'border-box',
              fontFamily: `'${fontFamily}', 'Noto Serif Devanagari', serif`
            }}
          >
            {/* Reserved Stamp Top Area (Guide only on screen or if dry-run checked) */}
            <div
              className={`w-full flex flex-col items-center justify-center border-b-2 border-dashed transition-all ${
                showGuideBox ? 'opacity-100' : 'opacity-0'
              } ${printGuideOnPaper ? '' : 'no-print'}`}
              style={{
                height: `${topMarginMm}mm`,
                background:
                  selectedPreset === 'estamp'
                    ? 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)'
                    : selectedPreset === 'plain'
                    ? 'transparent'
                    : 'linear-gradient(135deg, #fef3c7 0%, #fde68a 55%, #fcd34d 100%)',
                borderColor: '#b45309'
              }}
            >
              <div className="text-center px-4 select-none">
                <div className="text-xs font-extrabold uppercase tracking-wider text-amber-900/80">
                  {activePresetMeta.label} — राखीव कोरी जागा ({topMarginMm} mm)
                </div>
                <div className="text-[11px] text-amber-900/70 mt-1">
                  प्रिंट करताना हा भाग पूर्णपणे कोरा राहील (फक्त खालचा मजकूर प्रिंट होईल)
                </div>
              </div>
            </div>

            {/* Spacer for real print when guide is hidden */}
            {!printGuideOnPaper && (
              <div className="hidden print:block w-full" style={{ height: `${topMarginMm}mm` }} />
            )}

            {/* Printable Body Area */}
            <div
              style={{
                paddingLeft: `${leftMarginMm}mm`,
                paddingRight: `${rightMarginMm}mm`,
                paddingBottom: `${bottomMarginMm}mm`,
                paddingTop: '4mm',
                fontSize: `${fontSizePt}pt`,
                lineHeight
              }}
            >
              {heading && (
                <h1 className="text-center font-extrabold underline underline-offset-4 mb-5" style={{ fontSize: `${fontSizePt + 2}pt` }}>
                  {heading}
                </h1>
              )}
              <div className="whitespace-pre-wrap text-justify">{bodyText}</div>

              {/* Place / Date & Signature */}
              {showSignBlock && (
                <div className="mt-10 flex items-end justify-between gap-6">
                  <div className="space-y-1 text-left">
                    <div>
                      <strong>ठिकाण:</strong> {footerPlace}
                    </div>
                    <div>
                      <strong>दिनांक:</strong> {footerDate}
                    </div>
                  </div>
                  <div className="text-center min-w-[180px]">
                    <div className="border-b border-slate-700 h-10 mb-1" />
                    <div className="font-bold">प्रतिज्ञाकर्त्याची / लिहून देणाराची सही</div>
                  </div>
                </div>
              )}

              {/* Witness Block */}
              {showWitnesses && (
                <div className="mt-10 pt-4 border-t border-slate-300 grid grid-cols-2 gap-8">
                  <div className="space-y-1">
                    <div className="font-bold">साक्षीदार क्र. १:</div>
                    <div>नाव: __________________________</div>
                    <div>सही: __________________________</div>
                  </div>
                  <div className="space-y-1">
                    <div className="font-bold">साक्षीदार क्र. २:</div>
                    <div>नाव: __________________________</div>
                    <div>सही: __________________________</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
