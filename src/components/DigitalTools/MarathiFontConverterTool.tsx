import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Copy,
  Check,
  Download,
  Trash2,
  FileText,
  Sparkles,
  Info,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

type ConversionMode =
  | 'krutidev-to-unicode'
  | 'unicode-to-krutidev'
  | 'shreelipi-to-unicode'
  | 'unicode-to-shreelipi';

const MODE_LABELS: Record<ConversionMode, { title: string; source: string; target: string; desc: string }> = {
  'krutidev-to-unicode': {
    title: 'KrutiDev 010 → Unicode',
    source: 'KrutiDev 010 (जुन्या टाईपिंगचा मजकूर)',
    target: 'Unicode मराठी / हिंदी (मंगल / Noto)',
    desc: 'KrutiDev-010 किंवा DevLys मध्ये टाईप केलेला मजकूर मोबाईल, WhatsApp व सरकारी पोर्टलसाठी Unicode मध्ये बदला.'
  },
  'unicode-to-krutidev': {
    title: 'Unicode → KrutiDev 010',
    source: 'Unicode मराठी / हिंदी',
    target: 'KrutiDev 010 (MS Word / Photoshop)',
    desc: 'मंगल / युनिकोड मजकूर MS Word, PageMaker व Photoshop साठी KrutiDev-010 मध्ये रूपांतरित करा.'
  },
  'shreelipi-to-unicode': {
    title: 'ShreeLipi → Unicode',
    source: 'Shree-Dev-0714 / ShreeLipi',
    target: 'Unicode मराठी (मंगल / Noto)',
    desc: 'ShreeLipi / ISM मधील जुना मराठी मजकूर वेबसाईट, PDF आणि WhatsApp साठी Unicode मध्ये रूपांतरित करा.'
  },
  'unicode-to-shreelipi': {
    title: 'Unicode → ShreeLipi',
    source: 'Unicode मराठी',
    target: 'Shree-Dev-0714 / ShreeLipi',
    desc: 'मराठी युनिकोड मजकूर CorelDraw, DTP व ShreeLipi फॉन्टसाठी रूपांतरित करा.'
  }
};

const SAMPLES: Record<ConversionMode, string> = {
  'krutidev-to-unicode': 'egkjk"Vª "kklu] vkils ljdkj lsok dsanzkps Lokxr vkgs- uez fuosnu vkgs dh ek÷kk nk[kyk Rofjr feGkok-',
  'unicode-to-krutidev': 'महाराष्ट्र शासन, आपले सरकार व डिजिटल सेवा केंद्र. अर्जदार: प्रवीण प्रकाश कुलकर्णी. कृपया प्रमाणपत्र त्वरित मिळावे.',
  'shreelipi-to-unicode': '‘hmamïQ> eabZ, Amnbo gaHma gova H|$Ð. H¥$n`m nmIm©Mo H$mJXnÌ Vw[aV {‘imdo.',
  'unicode-to-shreelipi': 'महाराष्ट्र शासन, डिजिटल सेवा केंद्र. सर्व प्रकारचे ऑनलाइन अर्ज, पासपोर्ट फोटो व PDF कामे करून मिळतील.'
};

// Ordered KrutiDev 010 -> Unicode replacement pairs (longer/specific sequences FIRST)
const KRUTIDEV_PAIRS: Array<[string, string]> = [
  ['ñ', 'स्'], ['¨', 'ो'], ['®', '्र'], ['´', 'झ'], ['µ', 'ं'], ['¶', 'क्ष्'], ['·', '्र'],
  ['¼', '('], ['½', ')'], ['¾', '='], ['¿', '{'], ['À', '}'], ['Á', '़'],
  ['Ø', 'क्र'], ['Ù', 'त्त्'], ['Ú', 'क्त'], ['Û', 'त्त'], ['Ü', 'द्ध'], ['Ý', 'न्न्'],
  ['Þ', 'द्म'], ['ß', 'द्व'], ['à', 'प्र'], ['á', 'प्र'], ['â', 'द्भ'], ['ã', 'द्र'],
  ['ä', '्र'], ['å', 'र्'], ['æ', 'द्र'], ['ç', 'क्र'], ['è', 'ध्'], ['é', 'ैं'],
  ['ê', '्र'], ['ë', '्ह'], ['ì', '्य'], ['í', '्र'], ['î', '्र'],
  ['Q+Z', 'र्फ़'], ['Q+', 'फ़'], ['q', 'ु'], ['w', 'ू'], ['`', 'ृ'],
  ['s', 'े'], ['S', 'ै'], ['a', 'ं'], ['¡', 'ँ'], ['%', 'ः'], ['W', 'ॅ'], ['~', '्'],
  ['kW', 'ॉ'], ['ks', 'ो'], ['kS', 'ौ'], ['k', 'ा'],
  ['bZ', 'ई'], ['b', 'इ'], ['vks', 'ओ'], ['vkS', 'औ'], ['vk', 'आ'], ['v', 'अ'],
  ['m', 'उ'], ['Å', 'ऊ'], ['_', 'ऋ'], [',s', 'ऐ'], [',', 'ए'],
  ['d+', 'क़'], ['[k+', 'ख़'], ['x+', 'ग़'], ['t+', 'ज़'], ['M+', 'ड़'], ['<+', 'ढ़'],
  ['d', 'क'], ['D', 'क्'], ['[k', 'ख'], ['[', 'ख्'], ['x', 'ग'], ['X', 'ग्'],
  ['?k', 'घ'], ['?', 'घ्'], ['³', 'ङ'],
  ['p', 'च'], ['P', 'च्'], ['N', 'छ'], ['t', 'ज'], ['T', 'ज्'],
  ['>k', 'झ'], ['>', 'झ्'], ['¥', 'ञ'],
  ['V', 'ट'], ['B', 'ठ'], ['M', 'ड'], ['<', 'ढ'], ['.k', 'ण'], ['.', 'ण्'],
  ['r', 'त'], ['R', 'त्'], ['Fk', 'थ'], ['F', 'थ्'], ['n', 'द'],
  ['/k', 'ध'], ['/', 'ध्'], ['u', 'न'], ['U', 'न्'],
  ['i', 'प'], ['I', 'प्'], ['Q', 'फ'], ['¶', 'फ्'], ['c', 'ब'], ['C', 'ब्'],
  ['Hk', 'भ'], ['H', 'भ्'], ['e', 'म'], ['E', 'म्'],
  [';', 'य'], ['j', 'र'], ['y', 'ल'], ['Y', 'ल्'], ['o', 'व'], ['O', 'व्'],
  ['"k', 'ष'], ['"', 'ष्'], ["'k", 'श'], ["'", 'श्'], ['’', 'श्'],
  ['l', 'स'], ['L', 'स्'], ['g', 'ह'],
  ['G', 'ळ'], ['K', 'ज्ञ'], ['={k', 'त्र'], ['=', 'त्र्'], ['{k', 'क्ष'], ['{', 'क्ष्'],
  ['J', 'श्र'], ['÷', 'झ'], ['—', 'क्र'], ['-', '।'], ['\\', '?'], [']', ','],
  ['0', '०'], ['1', '१'], ['2', '२'], ['3', '३'], ['4', '४'],
  ['5', '५'], ['6', '६'], ['7', '७'], ['8', '८'], ['9', '९']
];

// Clean, focused ShreeLipi (Shree-Dev-0714) -> Unicode mapping pairs
const SHREELIPI_PAIRS: Array<[string, string]> = [
  ['Am{', 'ओ'], ['Am¡', 'औ'], ['Am°', 'ऑ'], ['Am', 'आ'], ['A', 'अ'],
  ['B©', 'ई'], ['B', 'इ'], ['C', 'उ'], ['D$', 'ऊ'], ['E', 'ए'], ['Eo', 'ऐ'],
  ['H$m', 'का'], ['H$', 'क'], ['I', 'ख'], ['J', 'ग'], ['K', 'घ'],
  ['M', 'च'], ['N>', 'छ'], ['O', 'ज'], ['P', 'झ'],
  ['Q>', 'ट'], ['R>', 'ठ'], ['S>', 'ड'], ['T>', 'ढ'], ['U', 'ण'],
  ['V', 'त'], ['W', 'थ'], ['X', 'द'], ['Y', 'ध'], ['Z', 'न'],
  ['n', 'प'], ['’$', 'फ'], ['~', 'ब'], ['^', 'भ'], ['‘', 'म'],
  ['`', 'य'], ['a', 'र'], ['b', 'ल'], ['d', 'व'], ['e', 'श'], ['f', 'ष'], ['g', 'स'], ['h', 'ह'],
  ['i', 'ळ'], ['j', 'क्ष'], ['k', 'ज्ञ'], ['Ì', 'त्र'], ['¶', 'द्य'], ['à', 'प्र'],
  ['H¥$', 'कृ'], ['¥', 'ृ'], ['m', 'ा'], ['r', 'ी'], ['w', 'ु'], ['y', 'ू'],
  ['o', 'ो'], ['¡', 'ौ'], ['>', ''], ['$', ''],
  ['.', '.'], ['§', 'ं'], ['¨', 'ँ'], ['%', 'ः'], ['°', 'ॅ'], ['्', '्'],
  ['0', '०'], ['1', '१'], ['2', '२'], ['3', '३'], ['4', '४'],
  ['5', '५'], ['6', '६'], ['7', '७'], ['8', '८'], ['9', '९']
];

// Unicode -> KrutiDev 010 mapping
const UNICODE_TO_KRUTIDEV_MAP: Array<[string, string]> = [
  ['त्र', '={k'], ['त्र्', '='], ['क्ष', '{k'], ['क्ष्', '{'], ['ज्ञ', 'K'], ['श्र', 'J'],
  ['प्र', 'à'], ['क्र', 'Ø'], ['द्व', 'ß'], ['द्ध', 'Ü'], ['क्त', 'Ú'], ['त्त', 'Û'],
  ['क़', 'd+'], ['ख़', '[k+'], ['ग़', 'x+'], ['ज़', 't+'], ['ड़', 'M+'], ['ढ़', '<+'], ['फ़', 'Q+'],
  ['ओ', 'vks'], ['औ', 'vkS'], ['आ', 'vk'], ['अ', 'v'], ['ई', 'bZ'], ['इ', 'b'],
  ['ऊ', 'Å'], ['उ', 'm'], ['ऋ', '_'], ['ऐ', ',s'], ['ए', ','],
  ['क्', 'D'], ['क', 'd'], ['ख्', '['], ['ख', '[k'], ['ग्', 'X'], ['ग', 'x'],
  ['घ्', '?'], ['घ', '?k'], ['ङ', '³'],
  ['च्', 'P'], ['च', 'p'], ['छ', 'N'], ['ज्', 'T'], ['ज', 't'],
  ['झ्', '>'], ['झ', '>k'], ['ञ', '¥'],
  ['ट', 'V'], ['ठ', 'B'], ['ड', 'M'], ['ढ', '<'], ['ण्', '.'], ['ण', '.k'],
  ['त्', 'R'], ['त', 'r'], ['थ्', 'F'], ['थ', 'Fk'], ['द', 'n'],
  ['ध्', '/'], ['ध', '/k'], ['न्', 'U'], ['न', 'u'],
  ['प्', 'I'], ['प', 'i'], ['फ्', '¶'], ['फ', 'Q'], ['ब्', 'C'], ['ब', 'c'],
  ['भ्', 'H'], ['भ', 'Hk'], ['म्', 'E'], ['म', 'e'],
  ['य', ';'], ['र', 'j'], ['ल्', 'Y'], ['ल', 'y'], ['व्', 'O'], ['व', 'o'],
  ['श्', "'"], ['श', "'k"], ['ष्', '"'], ['ष', '"k'], ['स्', 'L'], ['स', 'l'], ['ह', 'g'],
  ['ळ', 'G'],
  ['ॉ', 'kW'], ['ो', 'ks'], ['ौ', 'kS'], ['ा', 'k'],
  ['ी', 'h'], ['ु', 'q'], ['ू', 'w'], ['ृ', '`'],
  ['े', 's'], ['ै', 'S'], ['ॅ', 'W'], ['ं', 'a'], ['ँ', '¡'], ['ः', '%'], ['्', '~'],
  ['।', '-'], ['(', '¼'], [')', '½'], [',', ']']
];

// Unicode -> ShreeLipi mapping
const UNICODE_TO_SHREELIPI_MAP: Array<[string, string]> = [
  ['प्र', 'à'], ['त्र', 'Ì'], ['क्ष', 'j'], ['ज्ञ', 'k'], ['द्य', '¶'],
  ['ओ', 'Am{'], ['औ', 'Am¡'], ['ऑ', 'Am°'], ['आ', 'Am'], ['अ', 'A'],
  ['ई', 'B©'], ['इ', 'B'], ['ऊ', 'D$'], ['उ', 'C'], ['ऐ', 'Eo'], ['ए', 'E'],
  ['का', 'H$m'], ['क', 'H$'], ['ख', 'I'], ['ग', 'J'], ['घ', 'K'],
  ['च', 'M'], ['छ', 'N>'], ['ज', 'O'], ['झ', 'P'],
  ['ट', 'Q>'], ['ठ', 'R>'], ['ड', 'S>'], ['ढ', 'T>'], ['ण', 'U'],
  ['त', 'V'], ['थ', 'W'], ['द', 'X'], ['ध', 'Y'], ['न', 'Z'],
  ['प', 'n'], ['फ', '’$'], ['ब', '~'], ['भ', '^'], ['म', '‘'],
  ['य', '`'], ['र', 'a'], ['ल', 'b'], ['व', 'd'], ['श', 'e'], ['ष', 'f'], ['स', 'g'], ['ह', 'h'],
  ['ळ', 'i'],
  ['ा', 'm'], ['ी', 'r'], ['ु', 'w'], ['ू', 'y'], ['ृ', '¥'],
  ['ो', 'o'], ['ौ', '¡'], ['े', '{'], ['ै', '¡'], ['ं', '§'], ['ँ', '¨'], ['ः', '%'], ['ॅ', '°']
];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function applyPairs(input: string, pairs: Array<[string, string]>): string {
  let out = input;
  for (const [from, to] of pairs) {
    if (!from) continue;
    out = out.replace(new RegExp(escapeRegExp(from), 'g'), to);
  }
  return out;
}

function krutiDevToUnicode(raw: string): string {
  if (!raw) return '';
  let text = raw;

  // Handle pre-composed short 'i' (f) marker + matras
  // Replace 'Z' reph after normalizing consonants
  text = text.replace(/f/g, '<<SHORT_I>>');
  text = text.replace(/Z/g, '<<REPH>>');
  text = text.replace(/h/g, 'ी');

  // Fix common KrutiDev multi-char clusters before base mapping
  text = text.replace(/vkS/g, 'औ').replace(/vks/g, 'ओ').replace(/vk/g, 'आ');
  text = applyPairs(text, KRUTIDEV_PAIRS);

  // Move <<SHORT_I>> (ि) AFTER the following consonant cluster (half + full consonant)
  text = text.replace(/<<SHORT_I>>((?:[\u0915-\u0939\u0958-\u095F]\u094D)*[\u0915-\u0939\u0958-\u095F])/g, '$1ि');
  text = text.replace(/<<SHORT_I>>/g, 'ि');

  // Move <<REPH>> (र्) BEFORE the preceding consonant cluster + matras
  text = text.replace(/([\u0915-\u0939\u0958-\u095F](?:\u094D[\u0915-\u0939\u0958-\u095F])*[\u093E-\u094C\u0962\u0963\u0902\u0903]*)<<REPH>>/g, 'र्$1');
  text = text.replace(/<<REPH>>/g, 'र्');

  // Clean accidental duplicate virama or misplaced matra combos
  text = text.replace(/ाे/g, 'ो').replace(/ाै/g, 'ौ').replace(/अा/g, 'आ');
  return text;
}

function unicodeToKrutiDev(raw: string): string {
  if (!raw) return '';
  let text = raw;

  // Move short-i (ि) BEFORE the consonant cluster
  text = text.replace(/((?:[\u0915-\u0939\u0958-\u095F]\u094D)*[\u0915-\u0939\u0958-\u095F])\u093F/g, '<<SHORT_I>>$1');
  // Move reph (र्) AFTER the following consonant cluster + matras
  text = text.replace(/\u0930\u094D([\u0915-\u0939\u0958-\u095F](?:\u094D[\u0915-\u0939\u0958-\u095F])*[\u093E-\u094C\u0902\u0903]*)/g, '$1<<REPH>>');

  text = applyPairs(text, UNICODE_TO_KRUTIDEV_MAP);
  text = text.replace(/<<SHORT_I>>/g, 'f').replace(/<<REPH>>/g, 'Z');
  return text;
}

function shreeLipiToUnicode(raw: string): string {
  if (!raw) return '';
  let text = raw;

  // ShreeLipi short-i ('{') and reph ('©') markers
  text = text.replace(/\{/g, '<<SHORT_I>>');
  text = text.replace(/©/g, '<<REPH>>');

  text = applyPairs(text, SHREELIPI_PAIRS);

  text = text.replace(/<<SHORT_I>>((?:[\u0915-\u0939\u0958-\u095F]\u094D)*[\u0915-\u0939\u0958-\u095F])/g, '$1ि');
  text = text.replace(/<<SHORT_I>>/g, 'ि');

  text = text.replace(/([\u0915-\u0939\u0958-\u095F](?:\u094D[\u0915-\u0939\u0958-\u095F])*[\u093E-\u094C\u0902\u0903]*)<<REPH>>/g, 'र्$1');
  text = text.replace(/<<REPH>>/g, 'र्');

  return text;
}

function unicodeToShreeLipi(raw: string): string {
  if (!raw) return '';
  let text = raw;

  text = text.replace(/((?:[\u0915-\u0939\u0958-\u095F]\u094D)*[\u0915-\u0939\u0958-\u095F])\u093F/g, '<<SHORT_I>>$1');
  text = text.replace(/\u0930\u094D([\u0915-\u0939\u0958-\u095F](?:\u094D[\u0915-\u0939\u0958-\u095F])*[\u093E-\u094C\u0902\u0903]*)/g, '$1<<REPH>>');

  text = applyPairs(text, UNICODE_TO_SHREELIPI_MAP);
  text = text.replace(/<<SHORT_I>>/g, '{').replace(/<<REPH>>/g, '©');
  return text;
}

function convertText(text: string, mode: ConversionMode): string {
  switch (mode) {
    case 'krutidev-to-unicode':
      return krutiDevToUnicode(text);
    case 'unicode-to-krutidev':
      return unicodeToKrutiDev(text);
    case 'shreelipi-to-unicode':
      return shreeLipiToUnicode(text);
    case 'unicode-to-shreelipi':
      return unicodeToShreeLipi(text);
  }
}

export const MarathiFontConverterTool: React.FC = () => {
  const [mode, setMode] = useState<ConversionMode>('unicode-to-krutidev');
  const [inputText, setInputText] = useState<string>(SAMPLES['unicode-to-krutidev']);
  const [copied, setCopied] = useState(false);
  const [showTips, setShowTips] = useState(false);

  const outputText = useMemo(() => convertText(inputText, mode), [inputText, mode]);
  const meta = MODE_LABELS[mode];

  const handleModeChange = (nextMode: ConversionMode) => {
    setMode(nextMode);
    if (!inputText.trim()) {
      setInputText(SAMPLES[nextMode]);
    }
  };

  const handleSwap = () => {
    const swapMap: Record<ConversionMode, ConversionMode> = {
      'krutidev-to-unicode': 'unicode-to-krutidev',
      'unicode-to-krutidev': 'krutidev-to-unicode',
      'shreelipi-to-unicode': 'unicode-to-shreelipi',
      'unicode-to-shreelipi': 'shreelipi-to-unicode'
    };
    const next = swapMap[mode];
    const currentOut = outputText;
    setMode(next);
    setInputText(currentOut);
  };

  const handleCopy = async () => {
    if (!outputText) return;
    try {
      await navigator.clipboard.writeText(outputText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const ta = document.createElement('textarea');
      ta.value = outputText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const downloadFile = (ext: 'txt' | 'doc') => {
    if (!outputText.trim()) return;
    const isDoc = ext === 'doc';
    const content = isDoc
      ? `<!doctype html><html><head><meta charset="utf-8"><title>Converted Text</title></head><body style="font-size:14pt;line-height:1.6;">${outputText
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/\n/g, '<br/>')}</body></html>`
      : outputText;
    const blob = new Blob([content], {
      type: isDoc ? 'application/msword;charset=utf-8' : 'text/plain;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mauliservices-${mode}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const wordCount = inputText.trim() ? inputText.trim().split(/\s+/).length : 0;
  const isLegacyOutput = mode === 'unicode-to-krutidev' || mode === 'unicode-to-shreelipi';

  return (
    <div className="space-y-4">
      {/* Header & Mode Switcher */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              मराठी फॉन्ट कन्व्हर्टर (KrutiDev / ShreeLipi ↔ Unicode)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              {meta.desc}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="/marathi-font-converter/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-bold hover:bg-indigo-100 transition-colors"
            >
              <span>स्वतंत्र पेज ↗</span>
            </a>
            <button
              type="button"
              onClick={handleSwap}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>दिशा बदला (Swap)</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {(Object.keys(MODE_LABELS) as ConversionMode[]).map((key) => {
            const active = mode === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleModeChange(key)}
                className={`px-3.5 py-2.5 rounded-xl text-left text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                }`}
              >
                {MODE_LABELS[key].title}
              </button>
            );
          })}
        </div>
      </div>

      {/* Split Conversion Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Input Panel */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">इनपुट मजकूर</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{meta.source}</div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setInputText(SAMPLES[mode])}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[11px] font-bold hover:bg-amber-100 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>नमुना भरा</span>
              </button>
              <button
                type="button"
                onClick={() => setInputText('')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>साफ करा</span>
              </button>
            </div>
          </div>

          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="येथे मजकूर टाईप किंवा पेस्ट करा..."
            rows={10}
            className="w-full flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-3.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y font-sans"
          />

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            <span>शब्द: {wordCount} · अक्षरे: {inputText.length}</span>
            <span>१००% ऑफलाईन ब्राऊझर प्रक्रिया</span>
          </div>
        </div>

        {/* Output Panel */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">रूपांतरित आउटपुट</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{meta.target}</div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!outputText}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-bold cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'कॉपी झाले!' : 'कॉपी करा'}</span>
              </button>
              <button
                type="button"
                onClick={() => downloadFile('txt')}
                disabled={!outputText}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-800 dark:text-slate-100 text-[11px] font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>.TXT</span>
              </button>
              <button
                type="button"
                onClick={() => downloadFile('doc')}
                disabled={!outputText}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 disabled:opacity-50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[11px] font-bold cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>.DOC</span>
              </button>
            </div>
          </div>

          <textarea
            readOnly
            value={outputText}
            rows={10}
            placeholder="रूपांतरित मजकूर येथे दिसेल..."
            className={`w-full flex-1 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-3.5 text-sm leading-relaxed focus:outline-none resize-y ${
              isLegacyOutput ? 'font-mono' : 'font-sans'
            }`}
          />

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>
              {isLegacyOutput
                ? 'Word / Photoshop मध्ये कॉपी करून संबंधित फॉन्ट (KrutiDev-010 / Shree-Dev-0714) निवडा.'
                : 'हा युनिकोड मजकूर WhatsApp, Google, PDF व सरकारी पोर्टलवर थेट पेस्ट करा.'}
            </span>
          </div>
        </div>
      </div>

      {/* Helpful Collapsible Notes */}
      <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowTips((v) => !v)}
          className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Info className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>वापरण्यासाठी महत्त्वाच्या टिप्स (अचूक रूपांतरणासाठी)</span>
          </span>
          {showTips ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {showTips && (
          <div className="px-4 pb-4 text-xs text-slate-600 dark:text-slate-300 space-y-1.5 border-t border-slate-200 dark:border-slate-800 pt-3 leading-relaxed">
            <div>1. <strong>Unicode → KrutiDev / ShreeLipi</strong> केल्यानंतर स्क्रीनवर इंग्रजीसारखी अक्षरे दिसणे सामान्य आहे; MS Word किंवा CorelDraw मध्ये पेस्ट करून <em>KrutiDev-010</em> किंवा <em>Shree-Dev-0714</em> फॉन्ट निवडल्यावरच ती अचूक मराठी दिसतात.</div>
            <div>2. पहली वेलांटी (<strong>ि</strong>) आणि रफार (<strong>र्</strong>) यांची जागा हे टूल आपोआप पुढे-मागे करते.</div>
            <div>3. मोठ्या अर्जातील जोडाक्षरे रूपांतरानंतर एकदा नजरेखालून तपासून घ्या, विशेषतः जुने <em>ShreeLipi</em> व्हेरिएंट्स थोडे वेगळे असतात.</div>
          </div>
        )}
      </div>
    </div>
  );
};
