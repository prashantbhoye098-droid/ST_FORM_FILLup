import React, { useState } from 'react';
import {
  Languages,
  ArrowLeftRight,
  Copy,
  Check,
  Download,
  Loader2,
  Sparkles,
  FileText,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import { AiTranslateDirection, AiTranslateTone, runAiTranslate } from '../../utils/aiClient';

const DIRECTION_OPTIONS: Array<{
  id: AiTranslateDirection;
  label: string;
  inputPlaceholder: string;
  sample: string;
}> = [
  {
    id: 'mr-to-en',
    label: 'मराठी → इंग्रजी',
    inputPlaceholder: 'मराठी मजकूर येथे पेस्ट करा किंवा लिहा...',
    sample:
      'मा. तहसीलदार साहेब, सविनय सादर करण्यात येते की मी वरील पत्त्याचा कायमस्वरूपी रहिवासी असून मला पुढील शिक्षणासाठी उत्पन्नाचा दाखला आवश्यक आहे.',
  },
  {
    id: 'en-to-mr',
    label: 'इंग्रजी → मराठी',
    inputPlaceholder: 'Paste or type English text here...',
    sample:
      'Respected Sir, I am a permanent resident of the above address and kindly request you to issue my domicile certificate for higher education purposes.',
  },
  {
    id: 'polish-mr',
    label: 'मराठी शुद्धलेखन व सुधारणा',
    inputPlaceholder: 'तपासायचा किंवा औपचारिक करायचा मराठी मसुदा येथे टाका...',
    sample:
      'साहेबा मला राशन कार्ड मधे नाव बदलायच आहे कारण माझ लग्न झाल आहे तरी लवकर काम कराव ही विनंती.',
  },
  {
    id: 'polish-en',
    label: 'इंग्रजी शुद्धलेखन व सुधारणा',
    inputPlaceholder: 'Paste English draft to polish into official tone...',
    sample:
      'sir please give me bonafide certificate urgent for scholarship form i am student of ty bsc.',
  },
];

const TONE_OPTIONS: Array<{ id: AiTranslateTone; label: string; desc: string }> = [
  { id: 'official', label: 'शासकीय / औपचारिक', desc: 'अर्ज, पत्रव्यवहार व दाखल्यांसाठी' },
  { id: 'legal', label: 'कायदेशीर / प्रतिज्ञापत्र', desc: 'शपथपत्र, करार व कोर्ट कामासाठी' },
  { id: 'simple', label: 'सोपी भाषा', desc: 'दैनंदिन स्पष्ट संवादासाठी' },
];

export const AiTranslatorTool: React.FC = () => {
  const [direction, setDirection] = useState<AiTranslateDirection>('mr-to-en');
  const [tone, setTone] = useState<AiTranslateTone>('official');
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const activeDir = DIRECTION_OPTIONS.find((d) => d.id === direction) || DIRECTION_OPTIONS[0];

  const handleSwap = () => {
    if (direction === 'mr-to-en') setDirection('en-to-mr');
    else if (direction === 'en-to-mr') setDirection('mr-to-en');
    else if (direction === 'polish-mr') setDirection('polish-en');
    else setDirection('polish-mr');
    if (outputText) {
      setInputText(outputText);
      setOutputText('');
    }
    setError('');
  };

  const handleTranslate = async () => {
    const trimmed = inputText.trim();
    if (!trimmed) {
      setError('कृपया प्रथम मजकूर प्रविष्ट करा.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await runAiTranslate(trimmed, direction, tone);
      setOutputText(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI भाषांतर करताना त्रुटी आली.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!outputText) return;
    try {
      await navigator.clipboard.writeText(outputText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('कॉपी करता आले नाही. कृपया मजकूर सिलेक्ट करून कॉपी करा.');
    }
  };

  const downloadFile = (ext: 'txt' | 'doc') => {
    if (!outputText) return;
    const isDoc = ext === 'doc';
    const content = isDoc
      ? `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:"Noto Sans Devanagari",Arial,sans-serif;font-size:12pt;line-height:1.7;padding:24px;white-space:pre-wrap;}</style></head><body>${outputText
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')}</body></html>`
      : outputText;
    const blob = new Blob([content], {
      type: isDoc ? 'application/msword;charset=utf-8' : 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mauliservices-translated.${ext}`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white flex items-center justify-center shrink-0">
            <Languages className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              AI मराठी ↔ इंग्रजी भाषांतर व अर्ज सुधारणा
            </h2>
            <p className="text-xs text-slate-500">
              शासकीय अर्ज, प्रतिज्ञापत्रे व ईमेल अचूक भाषांतरित करा किंवा शुद्ध औपचारिक मराठीत सुधारा
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setInputText(activeDir.sample);
            setOutputText('');
            setError('');
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg cursor-pointer self-start sm:self-auto"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>नमुना मजकूर भरा</span>
        </button>
      </div>

      {/* Mode & Tone */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {DIRECTION_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setDirection(opt.id);
                setError('');
              }}
              className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                direction === opt.id
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
          <button
            type="button"
            onClick={handleSwap}
            title="भाषा अदलाबदल करा"
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>उलट करा</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {TONE_OPTIONS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTone(t.id)}
              className={`text-left px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                tone === t.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="text-xs font-bold">{t.label}</div>
              <div
                className={`text-[11px] ${
                  tone === t.id ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                {t.desc}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Input / Output Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700">मूळ मजकूर</label>
            <div className="flex items-center gap-2 text-[11px] text-slate-500 tabular-nums">
              <span>{inputText.length} / 5000</span>
              {inputText && (
                <button
                  type="button"
                  onClick={() => {
                    setInputText('');
                    setOutputText('');
                    setError('');
                  }}
                  className="inline-flex items-center gap-1 text-slate-500 hover:text-red-600 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>साफ</span>
                </button>
              )}
            </div>
          </div>
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value.slice(0, 5000))}
            rows={10}
            placeholder={activeDir.inputPlaceholder}
            className="w-full p-3.5 text-sm leading-relaxed text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
          />
          <button
            type="button"
            disabled={loading || !inputText.trim()}
            onClick={handleTranslate}
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>AI प्रक्रिया सुरू आहे...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>AI भाषांतर / सुधारणा करा</span>
              </>
            )}
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700">तयार झालेला मजकूर</label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!outputText}
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 rounded-lg cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'कॉपी झाले' : 'कॉपी'}</span>
              </button>
              <button
                type="button"
                disabled={!outputText}
                onClick={() => downloadFile('txt')}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>.TXT</span>
              </button>
              <button
                type="button"
                disabled={!outputText}
                onClick={() => downloadFile('doc')}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-blue-50 hover:bg-blue-100 disabled:opacity-40 text-blue-800 rounded-lg cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Word</span>
              </button>
            </div>
          </div>
          <textarea
            value={outputText}
            onChange={(e) => setOutputText(e.target.value)}
            rows={10}
            placeholder="AI ने तयार केलेला मराठी/इंग्रजी मजकूर येथे दिसेल..."
            className="w-full p-3.5 text-sm leading-relaxed text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-y"
          />
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
