import React, { useState } from 'react';
import {
  X,
  MessageSquarePlus,
  CheckCircle2,
  Send,
  AlertCircle
} from 'lucide-react';
import { FormRequestCategory, submitFormRequestToCloud } from '../firebase';

interface FormRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const REQUEST_COOLDOWN_KEY = 'mauli_form_request_last_ts';
const COOLDOWN_MS = 60 * 1000;

const CATEGORY_OPTIONS: { value: FormRequestCategory; label: string }[] = [
  { value: 'gov_form', label: 'नवीन शासकीय फॉर्म' },
  { value: 'digital_tool', label: 'नवीन डिजिटल टूल' },
  { value: 'correction', label: 'फॉर्म दुरुस्ती / बदल' },
  { value: 'other', label: 'इतर सूचना' }
];

export const FormRequestModal: React.FC<FormRequestModalProps> = ({ isOpen, onClose }) => {
  const [category, setCategory] = useState<FormRequestCategory>('gov_form');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [requesterName, setRequesterName] = useState('');
  const [requesterMobile, setRequesterMobile] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleClose = () => {
    setError('');
    setSubmittedId(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanTitle = title.trim();
    if (cleanTitle.length < 3) {
      setError('कृपया आवश्यक फॉर्म किंवा टूलचे नाव किमान ३ अक्षरे लिहा.');
      return;
    }

    try {
      const lastTs = Number(localStorage.getItem(REQUEST_COOLDOWN_KEY) || '0');
      const remaining = Math.ceil((COOLDOWN_MS - (Date.now() - lastTs)) / 1000);
      if (lastTs > 0 && remaining > 0) {
        setError(`कृपया नवीन विनंती पाठवण्यापूर्वी ${remaining} सेकंद थांबा.`);
        return;
      }
    } catch {
      // ignore storage restrictions
    }

    setSubmitting(true);
    try {
      const id = await submitFormRequestToCloud({
        title: cleanTitle,
        category,
        details,
        requesterName,
        requesterMobile
      });
      try {
        localStorage.setItem(REQUEST_COOLDOWN_KEY, String(Date.now()));
      } catch {
        // ignore
      }
      setSubmittedId(id);
      setTitle('');
      setDetails('');
      setRequesterName('');
      setRequesterMobile('');
      setCategory('gov_form');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setError(
        msg.includes('Missing or insufficient permissions')
          ? 'सध्या विनंती सेव्ह करता आली नाही. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा.'
          : 'विनंती पाठवताना त्रुटी आली. कृपया इंटरनेट कनेक्शन तपासून पुन्हा प्रयत्न करा.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-3 sm:p-5 no-print animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 dark:border-slate-700">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              <MessageSquarePlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base tracking-tight">
                नवीन फॉर्म / टूलची मागणी नोंदवा
              </h3>
              <p className="text-[11px] text-slate-300">
                तुम्हाला कोणता नवीन मराठी फॉर्म किंवा बदल हवा आहे ते आम्हाला कळवा
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="बंद करा"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {submittedId ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                तुमची मागणी यशस्वीरीत्या नोंदवली गेली!
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                धन्यवाद! तुमची विनंती थेट ॲडमीन पॅनेलवर पोहोचली आहे. आम्ही शक्य तितक्या लवकर हा फॉर्म/बदल पोर्टलवर जोडण्याचा प्रयत्न करू.
              </p>
              <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 pt-1">
                संदर्भ क्रमांक: {submittedId}
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="px-6 py-2.5 bg-slate-900 dark:bg-amber-500 dark:text-slate-950 hover:bg-slate-800 text-white rounded-xl font-bold text-xs transition-colors cursor-pointer"
            >
              ठीक आहे, बंद करा
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
            {/* Category Selector */}
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                मागणीचा प्रकार:
              </label>
              <div className="grid grid-cols-2 gap-2">
                {CATEGORY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setCategory(opt.value)}
                    className={`px-3 py-2 rounded-xl font-bold text-[11px] border transition-all text-left cursor-pointer ${
                      category === opt.value
                        ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                फॉर्म किंवा टूलचे नाव: <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={160}
                required
                placeholder="उदा. रहिवासी दाखला अर्ज, रेशन कार्ड नाव वाढ अर्ज, NCl अर्ज..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            {/* Details */}
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                थोडक्यात माहिती / तपशील (ऐच्छिक):
              </label>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                maxLength={800}
                rows={3}
                placeholder="किती पाने असावीत, कोणती माहिती हवी किंवा सध्याच्या फॉर्ममध्ये कोणता बदल हवा ते लिहा..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none"
              />
            </div>

            {/* Optional contact details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                  तुमचे नाव (ऐच्छिक):
                </label>
                <input
                  type="text"
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  maxLength={120}
                  placeholder="उदा. राहुल पाटील"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                  WhatsApp नंबर (ऐच्छिक):
                </label>
                <input
                  type="tel"
                  value={requesterMobile}
                  onChange={(e) => setRequesterMobile(e.target.value.replace(/[^\d+\-\s]/g, ''))}
                  maxLength={15}
                  placeholder="उदा. 98XXXXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-medium focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
            </div>

            {error && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-bold flex items-start gap-2 text-[11px]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                रद्द करा
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-slate-950 font-black shadow-sm transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'पाठवत आहे...' : 'मागणी पाठवा'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
