import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';
import {
  X,
  Upload,
  FileText,
  Printer,
  Save,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FolderOpen,
  Edit3,
  Type,
  Copy,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  FileUp,
  ArrowLeft
} from 'lucide-react';
import {
  CustomFormField,
  CustomFormFieldType,
  CustomFormSection,
  ParsedFormTemplate,
  prepareImageForAi,
  runAiParseForm
} from '../utils/aiClient';
import { renderPdfPageToDataUrl, cloneBytes } from '../utils/pdfWorker';

export const CUSTOM_FORMS_STORAGE_KEY = 'mauli_custom_forms_v1';

export interface SavedCustomForm extends ParsedFormTemplate {
  id: string;
  sourceFileName: string;
  createdAt: string;
  updatedAt: string;
  values: Record<string, string>;
}

interface SmartFormStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFormId?: string | null;
  onLibraryChanged?: (forms: SavedCustomForm[]) => void;
}

const FIELD_TYPE_LABELS: Record<CustomFormFieldType, string> = {
  text: 'मजकूर (Text)',
  textarea: 'मोठा मजकूर (Area)',
  date: 'दिनांक (Date)',
  number: 'अंक (Number)',
  select: 'निवड यादी (Select)',
  checkbox: 'होय / नाही (Check)'
};

function readStoredCustomForms(): SavedCustomForm[] {
  try {
    const raw = localStorage.getItem(CUSTOM_FORMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredCustomForms(forms: SavedCustomForm[]): void {
  try {
    localStorage.setItem(CUSTOM_FORMS_STORAGE_KEY, JSON.stringify(forms));
  } catch {
    // ignore storage quota errors
  }
}

function createBlankTemplate(): SavedCustomForm {
  const now = new Date().toISOString();
  return {
    id: `cf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: 'नवीन डिजिटल अर्ज / प्रमाणपत्र मसुदा',
    subtitle: 'माहिती भरून थेट A4 प्रिंट काढा',
    category: 'कस्टम फॉर्म',
    headerNote: 'प्रति,\nमा. संबंधित अधिकारी साहेब,',
    sections: [
      {
        heading: 'अर्जाचा मजकूर / घोषणापत्र',
        bodyText:
          'मी खाली सही करणार {{applicant_name}}, राहणार {{address}}, दिनांक {{app_date}} रोजी नम्र विनंती करतो/करते की, {{subject}} यासाठी माझा अर्ज विचारात घेण्यात यावा.'
      }
    ],
    fields: [
      { id: 'applicant_name', label: 'अर्जदाराचे पूर्ण नाव', type: 'text', placeholder: 'उदा. श्री. राजेंद्र पाटील', required: true },
      { id: 'mobile_no', label: 'मोबाईल नंबर', type: 'number', placeholder: '१० अंकी मोबाईल नंबर' },
      { id: 'address', label: 'पूर्ण पत्ता', type: 'textarea', placeholder: 'मु.पो., ता., जि.' },
      { id: 'app_date', label: 'दिनांक', type: 'date' },
      { id: 'subject', label: 'अर्जाचा विषय', type: 'text', placeholder: 'उदा. दाखला मिळणेबाबत' }
    ],
    footerNote: 'वरील सर्व माहिती माझी वैयक्तिक माहितीप्रमाणे खरी व बरोबर आहे.',
    signatureLabel: 'अर्जदाराची स्वाक्षरी',
    sourceFileName: 'मॅन्युअल मसुदा',
    createdAt: now,
    updatedAt: now,
    values: {}
  };
}

function renderInterpolatedText(
  text: string,
  fields: CustomFormField[],
  values: Record<string, string>
): React.ReactNode {
  const parts = String(text || '').split(/(\{\{[a-zA-Z0-9_]+\}\})/g);
  return parts.map((part, idx) => {
    const match = /^\{\{([a-zA-Z0-9_]+)\}\}$/.exec(part);
    if (!match) return <React.Fragment key={idx}>{part}</React.Fragment>;
    const key = match[1];
    const field = fields.find((f) => f.id === key);
    const val = (values[key] || '').trim();
    if (field?.type === 'checkbox') {
      return (
        <span key={idx} className="font-bold underline decoration-dotted px-1">
          {val === 'true' ? 'होय ✓' : 'नाही'}
        </span>
      );
    }
    if (val) {
      return (
        <span key={idx} className="font-semibold underline decoration-slate-400 underline-offset-2 px-0.5">
          {val}
        </span>
      );
    }
    return (
      <span
        key={idx}
        className="inline-block min-w-[110px] border-b border-dotted border-slate-600 text-transparent select-none"
      >
        __________
      </span>
    );
  });
}

async function extractPdfTextPreview(buf: ArrayBuffer): Promise<string> {
  try {
    const task = pdfjsLib.getDocument({
      data: cloneBytes(buf),
      useSystemFonts: true
    });
    const pdf = await task.promise;
    const maxPages = Math.min(pdf.numPages, 3);
    const chunks: string[] = [];
    for (let i = 1; i <= maxPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const lines = content.items
        .map((item: any) => (typeof item?.str === 'string' ? item.str : ''))
        .join(' ')
        .trim();
      if (lines) chunks.push(lines);
    }
    await pdf.destroy();
    return chunks.join('\n\n').slice(0, 12000);
  } catch {
    return '';
  }
}

export const SmartFormStudioModal: React.FC<SmartFormStudioModalProps> = ({
  isOpen,
  onClose,
  initialFormId,
  onLibraryChanged
}) => {
  const [library, setLibrary] = useState<SavedCustomForm[]>(() => readStoredCustomForms());
  const [activeForm, setActiveForm] = useState<SavedCustomForm | null>(null);
  const [editorMode, setEditorMode] = useState<'fill' | 'design'>('fill');
  const [isParsing, setIsParsing] = useState(false);
  const [parseStage, setParseStage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');
  const [lastExtractedText, setLastExtractedText] = useState('');
  const [lastFileName, setLastFileName] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [previewZoom, setPreviewZoom] = useState(0.84);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<'edit' | 'preview'>('edit');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const fresh = readStoredCustomForms();
    setLibrary(fresh);
    setErrorMsg('');
    setNoticeMsg('');
    if (initialFormId) {
      const found = fresh.find((f) => f.id === initialFormId);
      if (found) {
        setActiveForm(JSON.parse(JSON.stringify(found)));
        setEditorMode('fill');
        return;
      }
    }
    setActiveForm(null);
  }, [isOpen, initialFormId]);

  const inlineUsedFieldIds = useMemo(() => {
    const used = new Set<string>();
    if (!activeForm) return used;
    const combined = activeForm.sections.map((s) => s.bodyText).join('\n');
    const re = /\{\{([a-zA-Z0-9_]+)\}\}/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(combined)) !== null) {
      used.add(m[1]);
    }
    return used;
  }, [activeForm]);

  const tableFields = useMemo(() => {
    if (!activeForm) return [];
    return activeForm.fields.filter((f) => !inlineUsedFieldIds.has(f.id));
  }, [activeForm, inlineUsedFieldIds]);

  if (!isOpen) return null;

  const persistLibrary = (next: SavedCustomForm[]) => {
    setLibrary(next);
    writeStoredCustomForms(next);
    onLibraryChanged?.(next);
  };

  const handleSaveActiveForm = () => {
    if (!activeForm) return;
    const now = new Date().toISOString();
    const updated: SavedCustomForm = { ...activeForm, updatedAt: now };
    const exists = library.some((f) => f.id === updated.id);
    const next = exists
      ? library.map((f) => (f.id === updated.id ? updated : f))
      : [updated, ...library];
    persistLibrary(next);
    setActiveForm(updated);
    setNoticeMsg('फॉर्म तुमच्या "माझे अपलोड केलेले फॉर्म्स" मध्ये सुरक्षित सेव्ह झाला!');
    window.setTimeout(() => setNoticeMsg(''), 3000);
  };

  const handleDeleteSavedForm = (id: string) => {
    const next = library.filter((f) => f.id !== id);
    persistLibrary(next);
    setConfirmDeleteId(null);
    if (activeForm?.id === id) setActiveForm(null);
  };

  const handleDuplicateForm = (form: SavedCustomForm) => {
    const now = new Date().toISOString();
    const clone: SavedCustomForm = {
      ...JSON.parse(JSON.stringify(form)),
      id: `cf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: `${form.title} (प्रत)`,
      createdAt: now,
      updatedAt: now
    };
    const next = [clone, ...library];
    persistLibrary(next);
    setNoticeMsg('फॉर्मची प्रत तयार झाली.');
    window.setTimeout(() => setNoticeMsg(''), 2500);
  };

  const handlePrintCustomForm = () => {
    if (!activeForm) return;
    document.body.classList.add('printing-custom-form');
    const cleanup = () => {
      document.body.classList.remove('printing-custom-form');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.setTimeout(() => {
      window.print();
      window.setTimeout(cleanup, 1200);
    }, 120);
  };

  const handleOpenManualFromExtracted = () => {
    const blank = createBlankTemplate();
    if (lastFileName) {
      blank.title = lastFileName.replace(/\.[^.]+$/, '');
      blank.sourceFileName = lastFileName;
    }
    if (lastExtractedText) {
      blank.sections = [
        {
          heading: 'अपलोड केलेल्या फाईलचा मजकूर',
          bodyText: lastExtractedText.slice(0, 3500)
        }
      ];
    }
    setActiveForm(blank);
    setEditorMode('design');
    setErrorMsg('');
  };

  const handleFileUpload = async (file: File) => {
    setErrorMsg('');
    setNoticeMsg('');
    setLastExtractedText('');
    setLastFileName(file.name);

    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const isPdf = file.type === 'application/pdf' || ext === 'pdf';
    const isDocx =
      ext === 'docx' ||
      file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const isDocLegacy = ext === 'doc' || file.type === 'application/msword';
    const isText = ext === 'txt' || ext === 'md' || ext === 'rtf' || file.type.startsWith('text/');
    const isImage = file.type.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp'].includes(ext);

    if (!isPdf && !isDocx && !isDocLegacy && !isText && !isImage) {
      setErrorMsg('कृपया PDF, Word (.docx), मजकूर (.txt) किंवा फोटो (JPG/PNG/WebP) फाईल अपलोड करा.');
      return;
    }

    setIsParsing(true);
    try {
      let extractedText = '';
      let imageBase64: string | undefined;
      let mimeType: string | undefined;

      if (isPdf) {
        setParseStage('PDF वाचून पृष्ठ तयार होत आहे...');
        const buf = await file.arrayBuffer();
        extractedText = await extractPdfTextPreview(buf);
        setLastExtractedText(extractedText);
        const pageImg = await renderPdfPageToDataUrl(buf, 1, 1.6, 'image/jpeg', 0.85);
        const scaled = await prepareImageForAi(pageImg.dataUrl, 1600, 0.85);
        imageBase64 = scaled.dataUrl;
        mimeType = scaled.mimeType;
      } else if (isDocx) {
        setParseStage('Word (.docx) फाईलमधून मजकूर वाचला जात आहे...');
        const buf = await file.arrayBuffer();
        const res = await mammoth.extractRawText({ arrayBuffer: buf });
        extractedText = (res.value || '').trim();
        setLastExtractedText(extractedText);
        if (!extractedText) {
          throw new Error('या Word फाईलमध्ये वाचण्यायोग्य मजकूर सापडला नाही. कृपया PDF किंवा फोटो अपलोड करा.');
        }
      } else if (isDocLegacy) {
        setParseStage('जुन्या .doc फाईलमधील मजकूर तपासला जात आहे...');
        const rawText = await file.text();
        const cleaned = rawText
          .replace(/[^\x20-\x7E\u0900-\u097F\n\r\t]/g, ' ')
          .replace(/\s{3,}/g, '\n')
          .trim();
        extractedText = cleaned.slice(0, 12000);
        setLastExtractedText(extractedText);
        if (extractedText.length < 25) {
          throw new Error(
            'ही जुनी .doc फाईल आहे. कृपया ही Word मध्ये .docx किंवा PDF म्हणून Save करून पुन्हा अपलोड करा.'
          );
        }
      } else if (isText) {
        setParseStage('टेक्स्ट फाईल वाचली जात आहे...');
        extractedText = (await file.text()).trim().slice(0, 12000);
        setLastExtractedText(extractedText);
      } else if (isImage) {
        setParseStage('फॉर्मचा फोटो स्वच्छ व ऑप्टिमाईज होत आहे...');
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('फोटो वाचताना त्रुटी आली.'));
          reader.readAsDataURL(file);
        });
        const scaled = await prepareImageForAi(dataUrl, 1600, 0.86);
        imageBase64 = scaled.dataUrl;
        mimeType = scaled.mimeType;
      }

      setParseStage('AI फॉर्ममधील सर्व रकाने व मजकूर टाइप करण्यायोग्य डिझाईनमध्ये बनवत आहे...');
      const template = await runAiParseForm({
        fileName: file.name,
        extractedText: extractedText || undefined,
        imageBase64,
        mimeType
      });

      const now = new Date().toISOString();
      const created: SavedCustomForm = {
        ...template,
        id: `cf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        sourceFileName: file.name,
        createdAt: now,
        updatedAt: now,
        values: {}
      };
      const next = [created, ...library];
      persistLibrary(next);
      setActiveForm(created);
      setEditorMode('fill');
      setNoticeMsg('फॉर्म तयार होऊन तुमच्या "माझे अपलोड केलेले फॉर्म्स" यादीत जोडला गेला!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'फॉर्म वाचताना अडचण आली. कृपया पुन्हा प्रयत्न करा.');
    } finally {
      setIsParsing(false);
      setParseStage('');
    }
  };

  const updateFieldValue = (id: string, val: string) => {
    setActiveForm((prev) => (prev ? { ...prev, values: { ...prev.values, [id]: val } } : prev));
  };

  const updateFieldMeta = (idx: number, patch: Partial<CustomFormField>) => {
    setActiveForm((prev) => {
      if (!prev) return prev;
      const fields = [...prev.fields];
      fields[idx] = { ...fields[idx], ...patch };
      return { ...prev, fields };
    });
  };

  const moveField = (idx: number, dir: -1 | 1) => {
    setActiveForm((prev) => {
      if (!prev) return prev;
      const target = idx + dir;
      if (target < 0 || target >= prev.fields.length) return prev;
      const fields = [...prev.fields];
      [fields[idx], fields[target]] = [fields[target], fields[idx]];
      return { ...prev, fields };
    });
  };

  const addField = () => {
    setActiveForm((prev) => {
      if (!prev) return prev;
      const newId = `field_${prev.fields.length + 1}_${Math.random().toString(36).slice(2, 5)}`;
      return {
        ...prev,
        fields: [
          ...prev.fields,
          { id: newId, label: 'नवीन रकाना', type: 'text', placeholder: 'माहिती टाइप करा...' }
        ]
      };
    });
  };

  const removeField = (idx: number) => {
    setActiveForm((prev) => {
      if (!prev) return prev;
      return { ...prev, fields: prev.fields.filter((_, i) => i !== idx) };
    });
  };

  const updateSection = (idx: number, patch: Partial<CustomFormSection>) => {
    setActiveForm((prev) => {
      if (!prev) return prev;
      const sections = [...prev.sections];
      sections[idx] = { ...sections[idx], ...patch };
      return { ...prev, sections };
    });
  };

  const addSection = () => {
    setActiveForm((prev) =>
      prev
        ? {
            ...prev,
            sections: [...prev.sections, { heading: 'नवीन विभाग / परिच्छेद', bodyText: '' }]
          }
        : prev
    );
  };

  const removeSection = (idx: number) => {
    setActiveForm((prev) =>
      prev ? { ...prev, sections: prev.sections.filter((_, i) => i !== idx) } : prev
    );
  };

  const printableSheet = activeForm ? (
    <div className="a4-page bg-white text-black p-8 sm:p-10 mx-auto border border-slate-200 flex flex-col justify-between min-h-[297mm]">
      <div className="space-y-5">
        {/* Top Letterhead */}
        <div className="text-center border-b-2 border-black pb-3 space-y-1">
          {activeForm.category && (
            <div className="text-[11px] font-bold tracking-wider uppercase text-slate-700">
              {activeForm.category}
            </div>
          )}
          <h2 className="text-xl font-black text-black leading-snug">{activeForm.title}</h2>
          {activeForm.subtitle && (
            <p className="text-xs font-semibold text-slate-800">{activeForm.subtitle}</p>
          )}
        </div>

        {/* Header Note (e.g. प्रति, मा. तहसीलदार साहेब) */}
        {activeForm.headerNote && (
          <div className="text-sm font-semibold whitespace-pre-line leading-relaxed text-black">
            {renderInterpolatedText(activeForm.headerNote, activeForm.fields, activeForm.values)}
          </div>
        )}

        {/* Structured Key-Value Fields Table (for fields not inline inside paragraphs) */}
        {tableFields.length > 0 && (
          <table className="w-full border-collapse border border-black text-[12.5px]">
            <tbody>
              {tableFields.map((field, idx) => {
                const rawVal = (activeForm.values[field.id] || '').trim();
                const displayVal =
                  field.type === 'checkbox'
                    ? rawVal === 'true'
                      ? 'होय (✓)'
                      : 'नाही'
                    : rawVal;
                return (
                  <tr key={field.id}>
                    <td className="border border-black px-3 py-2 font-bold bg-slate-50 w-[38%] align-top text-black">
                      {idx + 1}. {field.label}
                    </td>
                    <td className="border border-black px-3 py-2 align-top text-black min-h-[28px] whitespace-pre-wrap">
                      {displayVal || <span className="text-slate-400">........................................</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {/* Formal Body Sections */}
        {activeForm.sections.map((sec, idx) => (
          <div key={idx} className="space-y-1.5 pt-1">
            {sec.heading && (
              <h3 className="text-sm font-black text-black underline underline-offset-4">
                {sec.heading}
              </h3>
            )}
            <p className="text-[13px] leading-[1.75] whitespace-pre-line text-black text-justify">
              {renderInterpolatedText(sec.bodyText, activeForm.fields, activeForm.values)}
            </p>
          </div>
        ))}
      </div>

      {/* Footer Note & Signature Block */}
      <div className="pt-8 space-y-8 mt-8 border-t border-slate-300">
        {activeForm.footerNote && (
          <p className="text-xs leading-relaxed text-slate-900 whitespace-pre-line">
            {renderInterpolatedText(activeForm.footerNote, activeForm.fields, activeForm.values)}
          </p>
        )}
        <div className="flex items-end justify-between text-xs font-bold text-black pt-4">
          <div className="space-y-1">
            <div>ठिकाण: ______________________</div>
            <div>दिनांक: ______________________</div>
          </div>
          <div className="text-center space-y-1">
            <div className="w-48 border-b border-black h-8" />
            <div>{activeForm.signatureLabel || 'अर्जदाराची स्वाक्षरी'}</div>
          </div>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-xs p-2 sm:p-4 no-print">
        <div className="bg-white dark:bg-slate-950 rounded-2xl shadow-2xl w-full max-w-[1440px] h-[94vh] flex flex-col border border-slate-200 dark:border-slate-800 overflow-hidden studio-stage-enter">
          {/* Ultra Pro Studio Top Bar */}
          <div className="brand-hero text-white px-4 sm:px-5 py-3 flex items-center justify-between gap-3 shrink-0 border-b border-white/10">
            <div className="flex items-center gap-3 min-w-0">
              {activeForm && (
                <button
                  type="button"
                  onClick={() => setActiveForm(null)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-amber-300" />
                  <span className="hidden sm:inline">लायब्ररी</span>
                </button>
              )}
              <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                <FileUp className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[10.5px] font-semibold text-amber-300/90 flex items-center gap-1.5">
                  <span>mauliservices.in</span>
                  <span aria-hidden="true">·</span>
                  <span>स्मार्ट फॉर्म अपलोड स्टुडिओ</span>
                </div>
                <h2 className="font-editorial text-sm sm:text-lg font-bold text-white truncate leading-tight">
                  {activeForm
                    ? activeForm.title
                    : 'कोणताही नवीन फॉर्म अपलोड करा — टाइप करून A4 प्रिंट काढा'}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {activeForm && (
                <>
                  <button
                    type="button"
                    onClick={handleSaveActiveForm}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/12 hover:bg-white/22 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    <Save className="w-3.5 h-3.5 text-emerald-300" />
                    <span className="hidden sm:inline">सेव्ह करा</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintCustomForm}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">प्रिंट / PDF</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="बंद करा"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Alerts / Notifications */}
          {(noticeMsg || errorMsg) && (
            <div className="px-4 sm:px-6 pt-3 shrink-0 space-y-2 bg-slate-50 dark:bg-slate-950">
              {noticeMsg && (
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-bold">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{noticeMsg}</span>
                </div>
              )}
              {errorMsg && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-bold">
                  <div className="flex items-start gap-2 min-w-0">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                    <span>{errorMsg}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenManualFromExtracted}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 text-[11px] font-black cursor-pointer whitespace-nowrap"
                  >
                    मॅन्युअल मसुदा उघडा
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Main Workspace */}
          {!activeForm ? (
            /* Upload & Saved Library Hub */
            <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-50 dark:bg-slate-950">
              <div className="max-w-5xl mx-auto space-y-8">
                {/* Upload Dropzone Card */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) void handleFileUpload(file);
                  }}
                  className={`rounded-2xl border-2 border-dashed p-6 sm:p-10 text-center transition-all ${
                    dragActive
                      ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30'
                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.doc,.txt,.jpg,.jpeg,.png,.webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) void handleFileUpload(file);
                    }}
                  />

                  {isParsing ? (
                    <div className="py-6 space-y-3">
                      <Loader2 className="w-10 h-10 animate-spin text-amber-500 mx-auto" />
                      <div className="font-editorial text-lg font-bold text-slate-900 dark:text-white">
                        फॉर्म तयार होत आहे...
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{parseStage}</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="w-14 h-14 rounded-2xl bg-slate-900 dark:bg-amber-400 text-amber-400 dark:text-slate-950 flex items-center justify-center mx-auto">
                        <Sparkles className="w-7 h-7" />
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="font-editorial text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                          तुमचा कोणताही फॉर्म इथे अपलोड करा
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                          PDF, Word (.docx), टेक्स्ट फाईल किंवा स्कॅन केलेला फोटो अपलोड करा — आमची सिस्टीम त्यातील सर्व रकाने ओळखून टाइप करून A4 प्रिंट काढण्यासाठी लगेच डिजिटल फॉर्म बनवून देईल.
                        </p>
                      </div>

                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        PDF · Word (.docx / .doc) · JPG / PNG / WebP · TXT
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl brand-btn font-extrabold text-sm cursor-pointer transition-colors"
                        >
                          <Upload className="w-4 h-4" />
                          <span>फाईल निवडा व ऑटो-डिझाईन करा</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const blank = createBlankTemplate();
                            setActiveForm(blank);
                            setEditorMode('design');
                          }}
                          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 font-bold text-sm cursor-pointer transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                          <span>कोरा फॉर्म स्वतः बनवा</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Saved Custom Forms Library */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                    <div>
                      <h3 className="font-editorial text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <FolderOpen className="w-5 h-5 text-amber-500" />
                        <span>माझे अपलोड केलेले फॉर्म्स</span>
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        एकूण सेव्ह केलेले फॉर्म्स: {library.length} · फक्त तुमच्या ब्राउझरमध्ये सुरक्षित
                      </p>
                    </div>
                  </div>

                  {library.length === 0 ? (
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                      अजून कोणताही फॉर्म अपलोड केलेला नाही. वरून तुमची पहिली PDF, Word किंवा फोटो फाईल अपलोड करा.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {library.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3 hover:border-amber-400 dark:hover:border-amber-500 transition-colors"
                        >
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
                              <span className="truncate">{item.category}</span>
                              <span className="tabular-nums shrink-0">{item.fields.length} रकाने</span>
                            </div>
                            <h4 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-2 leading-snug">
                              {item.title}
                            </h4>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {item.sourceFileName}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveForm(JSON.parse(JSON.stringify(item)));
                                setEditorMode('fill');
                              }}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg brand-btn text-xs font-bold cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>टाइप व प्रिंट</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDuplicateForm(item)}
                              title="प्रत बनवा"
                              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            {confirmDeleteId === item.id ? (
                              <button
                                type="button"
                                onClick={() => handleDeleteSavedForm(item.id)}
                                className="px-2.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                              >
                                हटवा?
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                title="हटवा"
                                className="p-2 rounded-lg bg-slate-100 hover:bg-rose-50 dark:bg-slate-800 dark:hover:bg-rose-950/60 text-slate-600 hover:text-rose-600 dark:text-slate-300 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* Split-Pane Pro Studio Editor + Live A4 Preview */
            <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
              {/* Mobile pane switcher */}
              <div className="lg:hidden flex items-center gap-1.5 p-2 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setMobilePane('edit')}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    mobilePane === 'edit'
                      ? 'bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  माहिती / डिझाईन
                </button>
                <button
                  type="button"
                  onClick={() => setMobilePane('preview')}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    mobilePane === 'preview'
                      ? 'bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  A4 प्रिव्ह्यू
                </button>
              </div>

              {/* Left Editor Pane */}
              <div
                className={`w-full lg:w-[440px] xl:w-[480px] shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col overflow-hidden mauli-form-studio ${
                  mobilePane === 'preview' ? 'hidden lg:flex' : 'flex'
                }`}
              >
                {/* Segmented Mode Toggle */}
                <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditorMode('fill')}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      editorMode === 'fill'
                        ? 'brand-btn'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Type className="w-3.5 h-3.5" />
                    <span>माहिती भरा (Type)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorMode('design')}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      editorMode === 'design'
                        ? 'brand-btn'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>डिझाईन बदला</span>
                  </button>
                </div>

                {/* Scrollable Fields / Designer */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {editorMode === 'fill' ? (
                    <>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                          एकूण रकाने: {activeForm.fields.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveForm({ ...activeForm, values: {} })}
                          className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-600 font-semibold cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>रिकामे करा</span>
                        </button>
                      </div>

                      {activeForm.fields.map((field) => {
                        const val = activeForm.values[field.id] || '';
                        return (
                          <div key={field.id} className="space-y-1">
                            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                              {field.label}
                              {field.required && <span className="text-rose-500 ml-1">*</span>}
                            </label>
                            {field.type === 'textarea' ? (
                              <textarea
                                rows={3}
                                value={val}
                                onChange={(e) => updateFieldValue(field.id, e.target.value)}
                                placeholder={field.placeholder || `${field.label} टाइप करा...`}
                                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                              />
                            ) : field.type === 'select' ? (
                              <select
                                value={val}
                                onChange={(e) => updateFieldValue(field.id, e.target.value)}
                                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                              >
                                <option value="">निवडा...</option>
                                {(field.options || []).map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : field.type === 'checkbox' ? (
                              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
                                <input
                                  type="checkbox"
                                  checked={val === 'true'}
                                  onChange={(e) => updateFieldValue(field.id, e.target.checked ? 'true' : 'false')}
                                  className="w-4 h-4 accent-amber-500"
                                />
                                <span>{field.placeholder || 'होय'}</span>
                              </label>
                            ) : (
                              <input
                                type={field.type === 'date' ? 'date' : field.type === 'number' ? 'text' : 'text'}
                                inputMode={field.type === 'number' ? 'decimal' : undefined}
                                value={val}
                                onChange={(e) => updateFieldValue(field.id, e.target.value)}
                                placeholder={field.placeholder || `${field.label} टाइप करा...`}
                                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                              />
                            )}
                          </div>
                        );
                      })}
                    </>
                  ) : (
                    /* Template Structure Designer */
                    <div className="space-y-5">
                      <div className="space-y-2.5 pb-4 border-b border-slate-200 dark:border-slate-800">
                        <div className="text-[11px] font-black text-slate-500 dark:text-slate-400">
                          शीर्षक व विभाग
                        </div>
                        <input
                          type="text"
                          value={activeForm.title}
                          onChange={(e) => setActiveForm({ ...activeForm, title: e.target.value })}
                          placeholder="फॉर्मचे नाव"
                          className="w-full px-3 py-2 text-xs font-bold bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          value={activeForm.subtitle}
                          onChange={(e) => setActiveForm({ ...activeForm, subtitle: e.target.value })}
                          placeholder="उपशीर्षक / कार्यालय"
                          className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          value={activeForm.category}
                          onChange={(e) => setActiveForm({ ...activeForm, category: e.target.value })}
                          placeholder="विभाग (उदा. महसूल / कृषी)"
                          className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                        />
                        <textarea
                          rows={2}
                          value={activeForm.headerNote}
                          onChange={(e) => setActiveForm({ ...activeForm, headerNote: e.target.value })}
                          placeholder="वरचा संदर्भ (उदा. प्रति, मा. तहसीलदार साहेब...)"
                          className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                        />
                      </div>

                      {/* Editable Fields List */}
                      <div className="space-y-2.5 pb-4 border-b border-slate-200 dark:border-slate-800">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-black text-slate-500 dark:text-slate-400">
                            टाइप करण्याचे रकाने ({activeForm.fields.length})
                          </span>
                          <button
                            type="button"
                            onClick={addField}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg brand-btn text-[11px] font-bold cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>रकाना जोडा</span>
                          </button>
                        </div>

                        <div className="space-y-2">
                          {activeForm.fields.map((field, idx) => (
                            <div
                              key={field.id}
                              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 space-y-2"
                            >
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={field.label}
                                  onChange={(e) => updateFieldMeta(idx, { label: e.target.value })}
                                  className="flex-1 px-2.5 py-1.5 text-xs font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                                />
                                <button
                                  type="button"
                                  onClick={() => moveField(idx, -1)}
                                  className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                                  title="वर न्या"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveField(idx, 1)}
                                  className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                                  title="खाली न्या"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeField(idx)}
                                  className="p-1 text-slate-500 hover:text-rose-600 cursor-pointer"
                                  title="काढून टाका"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <div className="flex items-center gap-2">
                                <select
                                  value={field.type}
                                  onChange={(e) =>
                                    updateFieldMeta(idx, {
                                      type: e.target.value as CustomFormFieldType
                                    })
                                  }
                                  className="flex-1 px-2 py-1 text-[11px] bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                                >
                                  {(Object.keys(FIELD_TYPE_LABELS) as CustomFormFieldType[]).map((k) => (
                                    <option key={k} value={k}>
                                      {FIELD_TYPE_LABELS[k]}
                                    </option>
                                  ))}
                                </select>
                                <code className="text-[10px] text-slate-500 dark:text-slate-400 font-mono truncate max-w-[130px]">
                                  {`{{${field.id}}}`}
                                </code>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Sections */}
                      <div className="space-y-2.5 pb-4 border-b border-slate-200 dark:border-slate-800">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-black text-slate-500 dark:text-slate-400">
                            परिच्छेद व मजकूर
                          </span>
                          <button
                            type="button"
                            onClick={addSection}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white text-[11px] font-bold cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>परिच्छेद जोडा</span>
                          </button>
                        </div>
                        {activeForm.sections.map((sec, idx) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 space-y-2"
                          >
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={sec.heading}
                                onChange={(e) => updateSection(idx, { heading: e.target.value })}
                                placeholder="परिच्छेद शीर्षक"
                                className="flex-1 px-2.5 py-1.5 text-xs font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                              />
                              <button
                                type="button"
                                onClick={() => removeSection(idx)}
                                className="p-1 text-slate-500 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <textarea
                              rows={4}
                              value={sec.bodyText}
                              onChange={(e) => updateSection(idx, { bodyText: e.target.value })}
                              placeholder="मजकूर... मध्ये {{field_id}} टाकल्यास टाइप केलेली माहिती आपोआप दिसेल."
                              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                            />
                          </div>
                        ))}
                      </div>

                      {/* Footer & Signature */}
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={activeForm.footerNote}
                          onChange={(e) => setActiveForm({ ...activeForm, footerNote: e.target.value })}
                          placeholder="तळटीप / घोषणापत्र ओळ"
                          className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          value={activeForm.signatureLabel}
                          onChange={(e) => setActiveForm({ ...activeForm, signatureLabel: e.target.value })}
                          placeholder="स्वाक्षरी लेबल (उदा. अर्जदाराची स्वाक्षरी)"
                          className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Action Dock */}
                <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleSaveActiveForm}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-black text-white text-xs font-bold cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5 text-emerald-400" />
                    <span>सेव्ह करा</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintCustomForm}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>प्रिंट / PDF</span>
                  </button>
                </div>
              </div>

              {/* Right Live A4 Drafting Desk */}
              <div
                className={`flex-1 studio-dot-grid flex flex-col overflow-hidden ${
                  mobilePane === 'edit' ? 'hidden lg:flex' : 'flex'
                }`}
              >
                <div className="px-4 py-2 border-b border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs flex items-center justify-between gap-2 shrink-0 text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    लाईव्ह A4 प्रिव्ह्यू
                  </span>
                  <div className="flex items-center gap-1.5 tabular-nums">
                    <button
                      type="button"
                      onClick={() => setPreviewZoom((z) => Math.max(0.55, +(z - 0.1).toFixed(2)))}
                      className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                      aria-label="झूम कमी करा"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-bold w-11 text-center text-slate-800 dark:text-slate-200">
                      {Math.round(previewZoom * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewZoom((z) => Math.min(1.15, +(z + 0.1).toFixed(2)))}
                      className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                      aria-label="झूम वाढवा"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="flex-1 overflow-auto p-4 sm:p-8 flex justify-center items-start">
                  <div
                    style={{
                      transform: `scale(${previewZoom})`,
                      transformOrigin: 'top center'
                    }}
                    className="studio-a4-frame mb-12"
                  >
                    {printableSheet}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Isolated A4 Print Portal */}
      {activeForm &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="custom-form-print-portal">
            <div className="print-sheet">{printableSheet}</div>
          </div>,
          document.body
        )}
    </>
  );
};
