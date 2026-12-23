import React, { useState, useEffect, useCallback } from 'react';
import { PDFDocument } from 'pdf-lib';
import { Upload, Download, CheckCircle2, Sparkles, RefreshCw, AlertCircle } from 'lucide-react';
import { dataUrlToUint8Array, downloadBlob, downloadDataUrl, loadImage } from '../../utils/imageProcessors';
import { AiApplicationResult, AiPosterResult, AiResumeResult, runAiWriter } from '../../utils/aiClient';
import { ToolLogoIcon } from './ToolLogoIcons';

export type CreativeDocMode =
  | 'marriage-biodata'
  | 'resume-maker'
  | 'id-card-maker'
  | 'application-maker'
  | 'poster-maker';

interface CreativeDocsStudioProps {
  mode: CreativeDocMode;
}

const APP_TEMPLATES: Record<string, { subject: string; to: string; body: string }> = {
  leave: {
    subject: 'रजा मिळणेबाबत विनंती अर्ज',
    to: 'प्रति,\nमाननीय मुख्याध्यापक / व्यवस्थापक साहेब,\n____________________________',
    body: 'महोदय,\n\nमी खालील सही करणार आपणास नम्र विनंती करतो/करते की, घरगुती अत्यावश्यक कामामुळे मला दि. ____/____/2026 ते ____/____/2026 या कालावधीत उपस्थित राहणे शक्य नाही.\n\nतरी कृपया मला सदर दिवसांची रजा मंजूर करावी, ही नम्र विनंती.'
  },
  bank: {
    subject: 'बँक खाते KYC अद्ययावत / चेकबुक मिळणेबाबत अर्ज',
    to: 'प्रति,\nमाननीय शाखा व्यवस्थापक,\n_____________________ बँक,\nशाखा: _________________',
    body: 'महोदय,\n\nमाझे आपल्या शाखेत बचत खाते क्रमांक ___________________ हे सुरू आहे. मला सदर खात्याचे नवीन चेकबुक / KYC अद्ययावत करून हवे आहे.\n\nसोबत आधार कार्ड व पॅन कार्डची छायाप्रत जोडली आहे. कृपया योग्य ती कार्यवाही करावी, ही विनंती.'
  },
  ration: {
    subject: 'रेशनकार्डमध्ये नाव जोडणे / दुरुस्ती करणेबाबत अर्ज',
    to: 'प्रति,\nमाननीय तहसीलदार / अन्न पुरवठा अधिकारी,\nतालुका: ___________, जिल्हा: ___________',
    body: 'महोदय,\n\nमाझे कुटुंबाचे रेशनकार्ड क्रमांक ________________ आहे. सदर कार्डामध्ये माझ्या कुटुंबातील सदस्याचे नाव जोडण्याची / दुरुस्ती करण्याची आवश्यकता आहे.\n\nसोबत आवश्यक सर्व कागदपत्रांच्या प्रती जोडल्या आहेत. कृपया योग्य ती दुरुस्ती करून नवीन रेशनकार्ड मिळावे, ही नम्र विनंती.'
  },
  electricity: {
    subject: 'नवीन वीज जोडणी / नावात बदल करणेबाबत अर्ज',
    to: 'प्रति,\nमाननीय अभियंता साहेब,\nमहाराष्ट्र राज्य विद्युत वितरण कंपनी (महावितरण),\nशाखा: _________________',
    body: 'महोदय,\n\nमी राहणार ___________________________ येथील रहिवासी आहे. माझ्या मालमत्तेवरील वीज ग्राहक क्रमांक ________________ च्या नावात बदल / नवीन जोडणी करून हवी आहे.\n\nसोबत ७/१२ उतारा व आधार कार्ड जोडले आहे. कृपया पुढील कार्यवाही करावी, ही विनंती.'
  }
};

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const result: string[] = [];
  for (const para of text.replace(/\r\n/g, '\n').split('\n')) {
    if (!para.trim()) { result.push(''); continue; }
    let line = '';
    for (const w of para.split(/\s+/)) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxW && line) {
        result.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) result.push(line);
  }
  return result;
}

export const CreativeDocsStudio: React.FC<CreativeDocsStudioProps> = ({ mode }) => {
  const [notice, setNotice] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLang, setAiLang] = useState<'marathi' | 'english'>('marathi');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');

  // Marriage Biodata
  const [bioTheme, setBioTheme] = useState('#881337');
  const [bioPhoto, setBioPhoto] = useState('');
  const [bioTitle, setBioTitle] = useState('॥ श्री गणेशाय नमः ॥');
  const [bioName, setBioName] = useState('');
  const [bioDob, setBioDob] = useState('');
  const [bioHeight, setBioHeight] = useState('');
  const [bioCaste, setBioCaste] = useState('');
  const [bioEdu, setBioEdu] = useState('');
  const [bioJob, setBioJob] = useState('');
  const [bioFather, setBioFather] = useState('');
  const [bioMother, setBioMother] = useState('');
  const [bioMama, setBioMama] = useState('');
  const [bioMobile, setBioMobile] = useState('');
  const [bioAddress, setBioAddress] = useState('');

  // Resume / CV
  const [resAccent, setResAccent] = useState('#1e3a8a');
  const [resPhoto, setResPhoto] = useState('');
  const [resName, setResName] = useState('');
  const [resRole, setResRole] = useState('');
  const [resPhone, setResPhone] = useState('');
  const [resEmail, setResEmail] = useState('');
  const [resAddress, setResAddress] = useState('');
  const [resSummary, setResSummary] = useState('');
  const [resEdu, setResEdu] = useState('');
  const [resExp, setResExp] = useState('');
  const [resSkills, setResSkills] = useState('');

  // Pro ID Card
  const [idTheme, setIdTheme] = useState('#1d4ed8');
  const [idOrg, setIdOrg] = useState('माऊली डिजिटल सेवा केंद्र');
  const [idPhoto, setIdPhoto] = useState('');
  const [idName, setIdName] = useState('');
  const [idRole, setIdRole] = useState('');
  const [idNumber, setIdNumber] = useState('ID-2026-001');
  const [idMobile, setIdMobile] = useState('');
  const [idBlood, setIdBlood] = useState('O+');
  const [idAddress, setIdAddress] = useState('');

  // Application Maker
  const [appTemplate, setAppTemplate] = useState<string>('leave');
  const [appTo, setAppTo] = useState(APP_TEMPLATES.leave.to);
  const [appSubject, setAppSubject] = useState(APP_TEMPLATES.leave.subject);
  const [appBody, setAppBody] = useState(APP_TEMPLATES.leave.body);
  const [appSender, setAppSender] = useState('');
  const [appDate, setAppDate] = useState(() => new Date().toLocaleDateString('en-IN'));

  // Shop Poster Maker
  const [posterTheme, setPosterTheme] = useState('#0f172a');
  const [posterAccent, setPosterAccent] = useState('#f59e0b');
  const [posterTitle, setPosterTitle] = useState('माऊली डिजिटल सेवा केंद्र');
  const [posterTagline, setPosterTagline] = useState('सर्व शासकीय व ऑनलाईन सेवा एकाच छताखाली');
  const [posterServices, setPosterServices] = useState(
    '• आधार / पॅन / मतदान कार्ड\n• जात, उत्पन्न, रहिवासी दाखले\n• पासपोर्ट फोटो व PVC कार्ड\n• झेरॉक्स, प्रिंट, स्कॅनिंग व PDF\n• शिष्यवृत्ती व ऑनलाईन अर्ज'
  );
  const [posterPhone, setPosterPhone] = useState('7083034607');
  const [posterAddress, setPosterAddress] = useState('मु.पो. पठावे दिगर, ता. बागलाण, जि. नाशिक');
  const [posterLogo, setPosterLogo] = useState('');

  const readFile = async (e: React.ChangeEvent<HTMLInputElement>, setter: (s: string) => void) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const r = new FileReader();
    r.onload = () => setter(r.result as string);
    r.readAsDataURL(f);
  };

  const handleAiGenerate = async (task: 'application' | 'resume' | 'poster') => {
    const prompt = aiPrompt.trim();
    if (!prompt) {
      setAiError('कृपया आधी थोडक्यात विषय किंवा माहिती लिहा.');
      return;
    }
    setAiBusy(true);
    setAiError('');
    setNotice('');
    try {
      if (task === 'application') {
        const res = await runAiWriter<AiApplicationResult>('application', prompt, aiLang);
        setAppTo(`${res.toTitle}\n${res.toAddress}`);
        setAppSubject(res.subject);
        setAppBody(res.body);
        setNotice('AI ने शासकीय अर्ज तयार केला! आवश्यक असल्यास थोडे बदल करा.');
      } else if (task === 'resume') {
        const res = await runAiWriter<AiResumeResult>('resume', prompt, aiLang);
        if (res.summary) setResSummary(res.summary);
        if (res.experience) setResExp(res.experience);
        if (res.skills) setResSkills(res.skills);
        setNotice('AI ने प्रोफेशनल रेझ्युमे मजकूर भरला!');
      } else {
        const res = await runAiWriter<AiPosterResult>('poster', prompt, aiLang);
        if (res.headline) setPosterTitle(res.headline);
        if (res.subheadline) setPosterTagline(res.subheadline);
        if (Array.isArray(res.bullets) && res.bullets.length) {
          setPosterServices(res.bullets.map((b) => (b.startsWith('•') ? b : `• ${b}`)).join('\n'));
        }
        setNotice('AI ने आकर्षक पोस्टर मजकूर तयार केला!');
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI लेखन अयशस्वी.');
    } finally {
      setAiBusy(false);
    }
  };

  const renderCanvas = useCallback(async () => {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
        // ignore font wait errors
      }
    }
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (mode === 'marriage-biodata') {
      canvas.width = 1240;
      canvas.height = 1754;
      ctx.fillStyle = '#fffaf5';
      ctx.fillRect(0, 0, 1240, 1754);

      // Decorative double frame
      ctx.strokeStyle = bioTheme;
      ctx.lineWidth = 14;
      ctx.strokeRect(44, 44, 1152, 1666);
      ctx.lineWidth = 4;
      ctx.strokeRect(66, 66, 1108, 1622);

      ctx.fillStyle = bioTheme;
      ctx.textAlign = 'center';
      ctx.font = 'bold 34px "Noto Sans Devanagari", Arial, sans-serif';
      ctx.fillText(bioTitle, 620, 148);
      ctx.font = 'bold 52px "Noto Sans Devanagari", Arial, sans-serif';
      ctx.fillText('वैयक्तिक परिचय (Biodata)', 620, 224);

      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(220, 256);
      ctx.lineTo(1020, 256);
      ctx.stroke();

      if (bioPhoto) {
        try {
          const img = await loadImage(bioPhoto);
          ctx.strokeStyle = bioTheme;
          ctx.lineWidth = 5;
          ctx.strokeRect(850, 300, 260, 320);
          ctx.drawImage(img, 854, 304, 252, 312);
        } catch { /* ignore */ }
      }

      const rows = [
        ['नाव', bioName],
        ['जन्मतारीख / वेळ', bioDob],
        ['उंची', bioHeight],
        ['जात / धर्म', bioCaste],
        ['शिक्षण', bioEdu],
        ['नोकरी / व्यवसाय', bioJob],
        ['वडिलांचे नाव', bioFather],
        ['आईचे नाव', bioMother],
        ['मामाचे नाव / गाव', bioMama],
        ['संपर्क मोबाईल', bioMobile],
        ['पत्ता', bioAddress]
      ];

      ctx.textAlign = 'left';
      let y = 350;
      for (const [k, v] of rows) {
        ctx.fillStyle = bioTheme;
        ctx.font = 'bold 28px "Noto Sans Devanagari", Arial, sans-serif';
        ctx.fillText(`${k}:`, 120, y);
        ctx.fillStyle = '#1e293b';
        ctx.font = '28px "Noto Sans Devanagari", Arial, sans-serif';
        const wrapped = wrapLines(ctx, v || '—', bioPhoto && y < 650 ? 450 : 680);
        wrapped.forEach((ln, idx) => ctx.fillText(ln, 400, y + idx * 42));
        y += Math.max(78, wrapped.length * 42 + 34);
      }
      setPreviewUrl(canvas.toDataURL('image/png'));
    }

    if (mode === 'resume-maker') {
      canvas.width = 1240;
      canvas.height = 1754;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 1240, 1754);

      // Left sidebar
      ctx.fillStyle = resAccent;
      ctx.fillRect(0, 0, 380, 1754);

      if (resPhoto) {
        try {
          const img = await loadImage(resPhoto);
          ctx.save();
          ctx.beginPath();
          ctx.arc(190, 170, 95, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(img, 95, 75, 190, 190);
          ctx.restore();
        } catch { /* ignore */ }
      }

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px Arial, sans-serif';
      ctx.fillText('CONTACT', 44, resPhoto ? 340 : 120);
      ctx.font = '22px Arial, sans-serif';
      let sy = resPhoto ? 390 : 170;
      [resPhone, resEmail, resAddress].filter(Boolean).forEach((line) => {
        wrapLines(ctx, line, 290).forEach((ln) => {
          ctx.fillText(ln, 44, sy);
          sy += 34;
        });
        sy += 12;
      });

      sy += 40;
      ctx.font = 'bold 28px Arial, sans-serif';
      ctx.fillText('SKILLS', 44, sy);
      sy += 48;
      ctx.font = '22px "Noto Sans Devanagari", Arial, sans-serif';
      wrapLines(ctx, resSkills || 'MS-CIT, Typing, Computer, Communication', 290).forEach((ln) => {
        ctx.fillText(ln, 44, sy);
        sy += 34;
      });

      // Right content
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 54px "Noto Sans Devanagari", Arial, sans-serif';
      ctx.fillText(resName || 'तुमचे पूर्ण नाव', 440, 140);
      ctx.fillStyle = resAccent;
      ctx.font = 'bold 28px "Noto Sans Devanagari", Arial, sans-serif';
      ctx.fillText(resRole || 'पद / क्षेत्र', 440, 196);

      let ry = 280;
      const drawSec = (title: string, body: string) => {
        ctx.fillStyle = resAccent;
        ctx.font = 'bold 28px Arial, sans-serif';
        ctx.fillText(title, 440, ry);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(440, ry + 14, 730, 3);
        ry += 62;
        ctx.fillStyle = '#334155';
        ctx.font = '25px "Noto Sans Devanagari", Arial, sans-serif';
        wrapLines(ctx, body || '—', 730).forEach((ln) => {
          ctx.fillText(ln, 440, ry);
          ry += 38;
        });
        ry += 54;
      };
      drawSec('SUMMARY / उद्दिष्ट', resSummary);
      drawSec('EDUCATION / शिक्षण', resEdu);
      drawSec('EXPERIENCE / अनुभव', resExp);
      setPreviewUrl(canvas.toDataURL('image/png'));
    }

    if (mode === 'id-card-maker') {
      // Exact CR80 ratio (85.6 × 54 mm)
      canvas.width = 1012;
      canvas.height = 638;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 1012, 638);
      ctx.fillStyle = idTheme;
      ctx.fillRect(0, 0, 1012, 145);
      ctx.fillRect(0, 590, 1012, 48);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = 'bold 42px "Noto Sans Devanagari", Arial, sans-serif';
      ctx.fillText(idOrg || 'संस्थेचे नाव', 506, 88);

      if (idPhoto) {
        try {
          const img = await loadImage(idPhoto);
          ctx.drawImage(img, 58, 195, 225, 280);
        } catch { /* ignore */ }
      } else {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(58, 195, 225, 280);
      }
      ctx.strokeStyle = idTheme;
      ctx.lineWidth = 4;
      ctx.strokeRect(58, 195, 225, 280);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 42px "Noto Sans Devanagari", Arial, sans-serif';
      ctx.fillText(idName || 'कर्मचारी / विद्यार्थी नाव', 330, 245);
      ctx.fillStyle = idTheme;
      ctx.font = 'bold 28px "Noto Sans Devanagari", Arial, sans-serif';
      ctx.fillText(idRole || 'पद / वर्ग', 330, 294);

      ctx.fillStyle = '#334155';
      ctx.font = '26px "Noto Sans Devanagari", Arial, sans-serif';
      ctx.fillText(`ID No: ${idNumber}`, 330, 355);
      ctx.fillText(`Mobile: ${idMobile || '—'}`, 330, 402);
      ctx.fillText(`Blood Group: ${idBlood}`, 330, 449);
      wrapLines(ctx, `Address: ${idAddress || '—'}`, 630).slice(0, 2).forEach((ln, i) => {
        ctx.fillText(ln, 330, 496 + i * 34);
      });

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = 'bold 20px Arial, sans-serif';
      ctx.fillText('AUTHORIZED IDENTITY CARD', 506, 622);
      setPreviewUrl(canvas.toDataURL('image/png'));
    }

    if (mode === 'application-maker') {
      canvas.width = 1240;
      canvas.height = 1754;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 1240, 1754);
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'right';
      ctx.font = '26px "Noto Sans Devanagari", Arial, sans-serif';
      ctx.fillText(`दिनांक: ${appDate}`, 1140, 120);

      ctx.textAlign = 'left';
      let y = 180;
      wrapLines(ctx, appTo, 1020).forEach((ln) => {
        ctx.fillText(ln, 100, y);
        y += 46;
      });
      y += 44;
      ctx.font = 'bold 30px "Noto Sans Devanagari", Arial, sans-serif';
      wrapLines(ctx, `विषय: ${appSubject}`, 1020).forEach((ln) => {
        ctx.fillText(ln, 100, y);
        y += 48;
      });
      y += 44;
      ctx.font = '28px "Noto Sans Devanagari", Arial, sans-serif';
      wrapLines(ctx, appBody, 1040).forEach((ln) => {
        ctx.fillText(ln, 100, y);
        y += 48;
      });
      y += 96;
      ctx.textAlign = 'right';
      ctx.font = 'bold 28px "Noto Sans Devanagari", Arial, sans-serif';
      ctx.fillText('आपला/आपली नम्र,', 1120, y);
      ctx.font = '28px "Noto Sans Devanagari", Arial, sans-serif';
      wrapLines(ctx, appSender || 'नाव व सही', 450).forEach((ln, i) => {
        ctx.fillText(ln, 1120, y + 52 + i * 42);
      });
      setPreviewUrl(canvas.toDataURL('image/png'));
    }

    if (mode === 'poster-maker') {
      canvas.width = 1080;
      canvas.height = 1350;
      ctx.fillStyle = posterTheme;
      ctx.fillRect(0, 0, 1080, 1350);

      ctx.fillStyle = posterAccent;
      ctx.fillRect(0, 0, 1080, 22);
      ctx.fillRect(0, 1328, 1080, 22);

      if (posterLogo) {
        try {
          const img = await loadImage(posterLogo);
          ctx.save();
          ctx.beginPath();
          ctx.arc(540, 145, 78, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(img, 462, 67, 156, 156);
          ctx.restore();
        } catch { /* ignore */ }
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = posterAccent;
      ctx.font = 'bold 62px "Noto Sans Devanagari", Arial, sans-serif';
      wrapLines(ctx, posterTitle, 960).slice(0, 2).forEach((ln, i) => {
        ctx.fillText(ln, 540, (posterLogo ? 305 : 210) + i * 74);
      });

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '32px "Noto Sans Devanagari", Arial, sans-serif';
      ctx.fillText(posterTagline, 540, posterLogo ? 430 : 340);

      // Services card
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(72, 490, 936, 560);
      ctx.strokeStyle = posterAccent;
      ctx.lineWidth = 6;
      ctx.strokeRect(72, 490, 936, 560);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 38px "Noto Sans Devanagari", Arial, sans-serif';
      let py = 576;
      wrapLines(ctx, posterServices, 820).slice(0, 8).forEach((ln) => {
        ctx.fillText(ln, 128, py);
        py += 62;
      });

      ctx.textAlign = 'center';
      ctx.fillStyle = posterAccent;
      ctx.font = 'bold 48px Arial, sans-serif';
      ctx.fillText(`📞 ${posterPhone}`, 540, 1165);
      ctx.fillStyle = '#f1f5f9';
      ctx.font = '28px "Noto Sans Devanagari", Arial, sans-serif';
      ctx.fillText(posterAddress, 540, 1235);
      setPreviewUrl(canvas.toDataURL('image/png'));
    }
  }, [
    mode, bioTheme, bioPhoto, bioTitle, bioName, bioDob, bioHeight, bioCaste, bioEdu, bioJob, bioFather, bioMother, bioMama, bioMobile, bioAddress,
    resAccent, resPhoto, resName, resRole, resPhone, resEmail, resAddress, resSummary, resEdu, resExp, resSkills,
    idTheme, idOrg, idPhoto, idName, idRole, idNumber, idMobile, idBlood, idAddress,
    appTo, appSubject, appBody, appSender, appDate,
    posterTheme, posterAccent, posterTitle, posterTagline, posterServices, posterPhone, posterAddress, posterLogo
  ]);

  useEffect(() => {
    void renderCanvas();
  }, [renderCanvas]);

  const handleDownloadPdf = async () => {
    if (!previewUrl) return;
    const doc = await PDFDocument.create();
    const embedded = await doc.embedPng(dataUrlToUint8Array(previewUrl));
    const isCard = mode === 'id-card-maker';
    const pageW = isCard ? 243 : 595.28;
    const pageH = isCard ? 153 : 841.89;
    const page = doc.addPage([pageW, pageH]);
    const r = Math.min(pageW / embedded.width, pageH / embedded.height);
    page.drawImage(embedded, {
      x: (pageW - embedded.width * r) / 2,
      y: (pageH - embedded.height * r) / 2,
      width: embedded.width * r,
      height: embedded.height * r
    });
    downloadBlob(new Blob([await doc.save() as BlobPart], { type: 'application/pdf' }), `${mode}.pdf`);
    setNotice('PDF यशस्वीरित्या डाउनलोड झाली!');
  };

  const titles: Record<CreativeDocMode, { title: string; sub: string }> = {
    'marriage-biodata': { title: 'Marriage Biodata Maker (विवाह बायोडाटा)', sub: 'फोटो व आकर्षक बॉर्डरसह मराठी विवाह बायोडाटा त्वरित तयार करा.' },
    'resume-maker': { title: 'Pro Resume / CV Maker', sub: 'नोकरीसाठी आकर्षक २-कॉलम प्रोफेशनल बायोडाटा / रेझ्युमे PDF.' },
    'id-card-maker': { title: 'Pro ID Card Maker (CR80 PVC साईज)', sub: 'शाळा, दुकान किंवा कर्मचाऱ्यांसाठी तयार स्मार्ट ओळखपत्र.' },
    'application-maker': { title: 'Application Maker (अर्ज मेकर)', sub: 'रजा, बँक KYC, रेशनकार्ड व महावितरणचे तयार मराठी अर्ज.' },
    'poster-maker': { title: 'Shop Poster / Promotion Maker', sub: 'डिजिटल सेवा केंद्र व दुकानासाठी WhatsApp व प्रिंट पोस्टर बनवा.' }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-5">
      <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
        <ToolLogoIcon toolId={mode} className="w-12 h-12 shrink-0" />
        <div>
          <h2 className="text-lg font-bold text-slate-900">{titles[mode].title}</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{titles[mode].sub}</p>
        </div>
      </div>

      {notice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {aiError && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs font-medium text-amber-900 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{aiError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          {mode === 'marriage-biodata' && (
            <>
              <div className="flex flex-wrap gap-2 items-center">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> फोटो अपलोड
                  <input type="file" accept="image/*" onChange={(e) => readFile(e, setBioPhoto)} className="hidden" />
                </label>
                {['#881337', '#1e3a8a', '#92400e', '#065f46'].map((c) => (
                  <button key={c} type="button" onClick={() => setBioTheme(c)} className={`w-7 h-7 rounded-full border-2 cursor-pointer ${bioTheme === c ? 'border-slate-900' : 'border-white shadow'}`} style={{ backgroundColor: c }} />
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                <input placeholder="शीर्षक" value={bioTitle} onChange={(e) => setBioTitle(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="पूर्ण नाव" value={bioName} onChange={(e) => setBioName(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="जन्मतारीख / वेळ" value={bioDob} onChange={(e) => setBioDob(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="उंची" value={bioHeight} onChange={(e) => setBioHeight(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="जात / धर्म" value={bioCaste} onChange={(e) => setBioCaste(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="शिक्षण" value={bioEdu} onChange={(e) => setBioEdu(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="नोकरी / व्यवसाय" value={bioJob} onChange={(e) => setBioJob(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="वडिलांचे नाव" value={bioFather} onChange={(e) => setBioFather(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="आईचे नाव" value={bioMother} onChange={(e) => setBioMother(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="मामाचे नाव / गाव" value={bioMama} onChange={(e) => setBioMama(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="मोबाईल नंबर" value={bioMobile} onChange={(e) => setBioMobile(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="संपूर्ण पत्ता" value={bioAddress} onChange={(e) => setBioAddress(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
              </div>
            </>
          )}

          {mode === 'resume-maker' && (
            <>
              <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-purple-950 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                    AI रेझ्युमे लेखक (1-Click)
                  </span>
                  <select
                    value={aiLang}
                    onChange={(e) => setAiLang(e.target.value as 'marathi' | 'english')}
                    className="text-[11px] font-bold px-2 py-0.5 border border-purple-300 rounded bg-white"
                  >
                    <option value="english">English</option>
                    <option value="marathi">मराठी</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  placeholder="तुमचे शिक्षण, पद व अनुभव थोडक्यात लिहा (उदा. B.Com, 2 वर्षे Computer Operator, MS-CIT, Marathi Typing)"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-purple-200 rounded-lg bg-white"
                />
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => handleAiGenerate('resume')}
                  className="w-full py-1.5 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {aiBusy ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  AI ने Summary, Experience व Skills लिहा
                </button>
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> फोटो अपलोड
                  <input type="file" accept="image/*" onChange={(e) => readFile(e, setResPhoto)} className="hidden" />
                </label>
                <input type="color" value={resAccent} onChange={(e) => setResAccent(e.target.value)} className="h-9 w-12 rounded border border-slate-300 cursor-pointer" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                <input placeholder="पूर्ण नाव" value={resName} onChange={(e) => setResName(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="पद (उदा. Computer Operator)" value={resRole} onChange={(e) => setResRole(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="मोबाईल नंबर" value={resPhone} onChange={(e) => setResPhone(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="ईमेल" value={resEmail} onChange={(e) => setResEmail(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
              </div>
              <input placeholder="पत्ता" value={resAddress} onChange={(e) => setResAddress(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <textarea rows={2} placeholder="Summary / करिअर उद्दिष्ट" value={resSummary} onChange={(e) => setResSummary(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <textarea rows={2} placeholder="शिक्षण (उदा. B.A., 12th, 10th)" value={resEdu} onChange={(e) => setResEdu(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <textarea rows={2} placeholder="अनुभव" value={resExp} onChange={(e) => setResExp(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <input placeholder="कौशल्ये (उदा. MS-CIT, Marathi Typing, Excel)" value={resSkills} onChange={(e) => setResSkills(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </>
          )}

          {mode === 'id-card-maker' && (
            <>
              <div className="flex flex-wrap gap-2 items-center">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> फोटो अपलोड
                  <input type="file" accept="image/*" onChange={(e) => readFile(e, setIdPhoto)} className="hidden" />
                </label>
                <input type="color" value={idTheme} onChange={(e) => setIdTheme(e.target.value)} className="h-9 w-12 rounded border border-slate-300 cursor-pointer" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                <input placeholder="संस्था / शाळा / केंद्र नाव" value={idOrg} onChange={(e) => setIdOrg(e.target.value)} className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="पूर्ण नाव" value={idName} onChange={(e) => setIdName(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="पद / इयत्ता" value={idRole} onChange={(e) => setIdRole(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="ID क्रमांक" value={idNumber} onChange={(e) => setIdNumber(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="मोबाईल" value={idMobile} onChange={(e) => setIdMobile(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="रक्तगट" value={idBlood} onChange={(e) => setIdBlood(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="पत्ता" value={idAddress} onChange={(e) => setIdAddress(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
              </div>
            </>
          )}

          {mode === 'application-maker' && (
            <>
              <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-purple-950 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                    AI अर्ज लेखक (कोणताही विषय लिहा)
                  </span>
                  <select
                    value={aiLang}
                    onChange={(e) => setAiLang(e.target.value as 'marathi' | 'english')}
                    className="text-[11px] font-bold px-2 py-0.5 border border-purple-300 rounded bg-white"
                  >
                    <option value="marathi">मराठी</option>
                    <option value="english">English</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  placeholder="उदा. तहसिलदारांना ७/१२ वरून नाव कमी करून वारस नोंदणी करण्यासाठी अर्ज लिहा"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-purple-200 rounded-lg bg-white"
                />
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => handleAiGenerate('application')}
                  className="w-full py-1.5 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {aiBusy ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  AI ने अधिकृत अर्ज तयार करा
                </button>
              </div>
              <select
                value={appTemplate}
                onChange={(e) => {
                  const key = e.target.value;
                  setAppTemplate(key);
                  const t = APP_TEMPLATES[key];
                  if (t) { setAppTo(t.to); setAppSubject(t.subject); setAppBody(t.body); }
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm"
              >
                <option value="leave">रजा अर्ज नमुना</option>
                <option value="bank">बँक KYC / चेकबुक अर्ज</option>
                <option value="ration">रेशनकार्ड नाव/दुरुस्ती अर्ज</option>
                <option value="electricity">वीज जोडणी / नावात बदल अर्ज</option>
              </select>
              <input placeholder="दिनांक" value={appDate} onChange={(e) => setAppDate(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <textarea rows={3} value={appTo} onChange={(e) => setAppTo(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <input placeholder="विषय" value={appSubject} onChange={(e) => setAppSubject(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <textarea rows={6} value={appBody} onChange={(e) => setAppBody(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <input placeholder="अर्जदाराचे नाव व मोबाईल" value={appSender} onChange={(e) => setAppSender(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </>
          )}

          {mode === 'poster-maker' && (
            <>
              <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 space-y-2">
                <span className="text-xs font-bold text-purple-950 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                  AI पोस्टर कॉपी रायटर
                </span>
                <textarea
                  rows={2}
                  placeholder="उदा. नवीन झेरॉक्स व ऑनलाईन सेवा केंद्रासाठी आकर्षक ऑफर पोस्टर लिहा"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-purple-200 rounded-lg bg-white"
                />
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => handleAiGenerate('poster')}
                  className="w-full py-1.5 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {aiBusy ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  AI ने आकर्षक पोस्टर मजकूर लिहा
                </button>
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> लोगो जोडा
                  <input type="file" accept="image/*" onChange={(e) => readFile(e, setPosterLogo)} className="hidden" />
                </label>
                <input type="color" value={posterTheme} onChange={(e) => setPosterTheme(e.target.value)} title="बॅकग्राउंड" className="h-9 w-12 rounded border border-slate-300 cursor-pointer" />
                <input type="color" value={posterAccent} onChange={(e) => setPosterAccent(e.target.value)} title="अॅक्सेंट" className="h-9 w-12 rounded border border-slate-300 cursor-pointer" />
              </div>
              <input placeholder="दुकानाचे नाव" value={posterTitle} onChange={(e) => setPosterTitle(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <input placeholder="टॅगलाईन" value={posterTagline} onChange={(e) => setPosterTagline(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <textarea rows={5} value={posterServices} onChange={(e) => setPosterServices(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                <input placeholder="मोबाईल नंबर" value={posterPhone} onChange={(e) => setPosterPhone(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
                <input placeholder="पत्ता" value={posterAddress} onChange={(e) => setPosterAddress(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
              </div>
            </>
          )}

          {previewUrl && (
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => downloadDataUrl(previewUrl, `${mode}.png`)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>PNG डाउनलोड</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>A4 PDF डाउनलोड</span>
              </button>
            </div>
          )}
        </div>

        <div className="bg-slate-100 rounded-xl p-4 flex items-center justify-center min-h-[360px]">
          {previewUrl && (
            <img src={previewUrl} alt="Live design preview" className="max-h-[480px] max-w-full rounded border border-slate-300 shadow bg-white" />
          )}
        </div>
      </div>
    </div>
  );
};
