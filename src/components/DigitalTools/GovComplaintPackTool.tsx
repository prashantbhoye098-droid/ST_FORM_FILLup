import React, { useState, useMemo } from 'react';
import { Printer, Copy, Check, Send, FileText, Sparkles } from 'lucide-react';

type DocTypeId =
  | 'rti-first'
  | 'rti-appeal'
  | 'police-lost'
  | 'msedcl-name'
  | 'msedcl-meter'
  | 'bank-kyc';

const DOC_TYPES: Array<{ id: DocTypeId; label: string; sub: string; office: string }> = [
  { id: 'rti-first', label: 'माहितीचा अधिकार (RTI अर्ज)', sub: 'कलम ६(१) नुसार प्रथम अर्ज', office: 'जन माहिती अधिकारी' },
  { id: 'rti-appeal', label: 'RTI प्रथम अपील अर्ज', sub: 'कलम १९(१) नुसार अपील', office: 'प्रथम अपीलीय अधिकारी' },
  { id: 'police-lost', label: 'गहाळ कागदपत्र तक्रार', sub: 'पोलीस स्टेशन नोंद अर्ज', office: 'पोलीस निरीक्षक' },
  { id: 'msedcl-name', label: 'वीजबिल नाव बदल अर्ज', sub: 'महावितरण (MSEDCL)', office: 'सहाय्यक अभियंता (महावितरण)' },
  { id: 'msedcl-meter', label: 'वीज मीटर तपासणी / जास्त बिल', sub: 'महावितरण तक्रार अर्ज', office: 'कार्यकारी अभियंता (महावितरण)' },
  { id: 'bank-kyc', label: 'बँक पासबुक/ATM गहाळ व KYC', sub: 'बँक शाखा व्यवस्थापक अर्ज', office: 'शाखा व्यवस्थापक' }
];

const LOST_ITEM_OPTIONS = [
  'आधार कार्ड',
  'पॅन कार्ड',
  'मतदान ओळखपत्र (Voter ID)',
  'ड्रायव्हिंग लायसन्स',
  'दहावी / बारावी मूळ गुणपत्रक',
  'शाळा सोडल्याचा दाखला (LC)',
  'रेशन कार्ड',
  'वाहन RC बुक',
  'बँक पासबुक',
  'जन्माचा दाखला'
];

const TODAY = new Date().toLocaleDateString('mr-IN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
});

export const GovComplaintPackTool: React.FC = () => {
  const [docType, setDocType] = useState<DocTypeId>('rti-first');
  const [applicantName, setApplicantName] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [talukaDist, setTalukaDist] = useState<string>('');
  const [mobile, setMobile] = useState<string>('');
  const [officeName, setOfficeName] = useState<string>('तहसील कार्यालय / ग्रामपंचायत');
  const [officeCity, setOfficeCity] = useState<string>('');
  const [appDate, setAppDate] = useState<string>(TODAY);

  // Specific fields
  const [rtiInfo, setRtiInfo] = useState<string>('१. मागील ३ वर्षात गावात मंजूर झालेल्या रस्ते / पाणी योजनांचा निधी व खर्चाचा तपशील.\n२. संबंधित कामांचे मोजमाप पुस्तिका (MB) व प्रमाणित प्रती.');
  const [rtiPeriod, setRtiPeriod] = useState<string>('२०२३ ते २०२६');
  const [rtiFeeRef, setRtiFeeRef] = useState<string>('₹१० चे कोर्ट फी स्टॅम्प लावले आहे');
  const [originalRtiDate, setOriginalRtiDate] = useState<string>('');
  const [lostItems, setLostItems] = useState<string[]>(['आधार कार्ड', 'पॅन कार्ड']);
  const [lostDate, setLostDate] = useState<string>('');
  const [lostPlace, setLostPlace] = useState<string>('');
  const [consumerNo, setConsumerNo] = useState<string>('');
  const [meterNo, setMeterNo] = useState<string>('');
  const [oldName, setOldName] = useState<string>('');
  const [newName, setNewName] = useState<string>('');
  const [billMonth, setBillMonth] = useState<string>('');
  const [billAmount, setBillAmount] = useState<string>('');
  const [bankName, setBankName] = useState<string>('स्टेट बँक ऑफ इंडिया / बँक ऑफ महाराष्ट्र');
  const [accountNo, setAccountNo] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const toggleLostItem = (item: string) => {
    setLostItems((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const doc = useMemo(() => {
    const nm = applicantName.trim() || '..............................';
    const addr = address.trim() || '..............................';
    const dist = talukaDist.trim() || '..............................';
    const mob = mobile.trim() || '................';
    const offCity = officeCity.trim() || dist;

    switch (docType) {
      case 'rti-first':
        return {
          title: 'माहितीचा अधिकार अधिनियम, २००५ — कलम ६(१) अन्वये अर्ज',
          to: `प्रति,\nमा. जन माहिती अधिकारी,\n${officeName || 'संबंधित शासकीय कार्यालय'},\n${offCity}.`,
          subject: 'माहितीचा अधिकार अधिनियम, २००५ अंतर्गत माहिती मिळणेबाबत.',
          body: `महोदय,\n\nउपरोक्त विषयान्वये मी, ${nm}, रा. ${addr}, ता./जि. ${dist} माहितीचा अधिकार अधिनियम, २००५ च्या कलम ६(१) अन्वये खालील माहितीच्या प्रमाणित प्रतींची मागणी करीत आहे.\n\n• आवश्यक माहितीचा कालावधी: ${rtiPeriod}\n• मागणी केलेल्या माहितीचा तपशील:\n${rtiInfo}\n\n• अर्जासोबत ₹१० चा शुल्क तपशील: ${rtiFeeRef}.\n\nकृपया सदर माहिती मला ३० दिवसांच्या आत पोस्टाने किंवा प्रत्यक्ष देण्याची कृपा करावी. तसेच प्रमाणित प्रतींसाठी लागणारे अतिरिक्त शुल्क कळविल्यास ते भरण्यास मी तयार आहे. मी दारिद्र्य रेषेखालील असल्यास सदर माहिती मोफत देण्यात यावी.`
        };
      case 'rti-appeal':
        return {
          title: 'माहितीचा अधिकार अधिनियम, २००५ — कलम १९(१) अन्वये प्रथम अपील',
          to: `प्रति,\nमा. प्रथम अपीलीय अधिकारी,\n${officeName || 'संबंधित शासकीय कार्यालय'},\n${offCity}.`,
          subject: `कलम १९(१) अंतर्गत प्रथम अपील दाखल करणेबाबत (मूळ अर्ज दिनांक: ${originalRtiDate || '..........'}).`,
          body: `महोदय,\n\nमी यापूर्वी दिनांक ${originalRtiDate || '..........'} रोजी आपल्या कार्यालयातील जन माहिती अधिकारी यांच्याकडे माहितीचा अधिकार अधिनियम २००५ च्या कलम ६(१) अन्वये अर्ज केला होता (प्रत सोबत जोडली आहे).\n\nपरंतु ३० दिवसांचा विहित कालावधी पूर्ण होऊनही मला अद्याप समाधानकारक / कोणतीही माहिती प्राप्त झालेली नाही.\n\nत्यामुळे कृपया जन माहिती अधिकारी यांना मला त्वरित संपूर्ण व प्रमाणित माहिती देण्याचे आदेश द्यावेत, ही नम्र विनंती.\n\nमागणी केलेली मूळ माहिती:\n${rtiInfo}`
        };
      case 'police-lost':
        return {
          title: 'कागदपत्र गहाळ झाल्याबाबतची पोलीस तक्रार / नोंद अर्ज',
          to: `प्रति,\nमा. पोलीस निरीक्षक साहेब,\n${officeName || 'पोलीस स्टेशन'},\n${offCity}.`,
          subject: 'महत्त्वाची मूळ कागदपत्रे गहाळ झाल्याबाबतची नोंद करून मिळणेबाबत.',
          body: `महोदय,\n\nसविनय अर्ज सादर करतो/करते की, मी ${nm}, रा. ${addr}, ता./जि. ${dist}, मोबाईल क्र. ${mob}.\n\nदिनांक ${lostDate || '..........'} रोजी ${lostPlace || 'प्रवासादरम्यान / बाजारपेठेत'} माझी खालील मूळ कागदपत्रे चुकून गहाळ झाली आहेत:\n\n${lostItems.length > 0 ? lostItems.map((it, idx) => `${idx + 1}. ${it}`).join('\n') : '१. ............................'}\n\nसदर कागदपत्रे मी सर्वत्र शोधून पाहिली परंतु अद्याप ती मिळालेली नाहीत. सदर कागदपत्रांचा कोणाकडूनही गैरवापर होऊ नये व मला दुय्यम प्रत (Duplicate Copy) काढण्यासाठी आपल्या पोलीस स्टेशनची नोंद / पोचपावती (Lost Report) मिळणे आवश्यक आहे.\n\nतरी कृपया सदर गहाळ कागदपत्रांची नोंद घेऊन मला त्याची पोचपावती देण्याची कृपा करावी, ही विनंती.`
        };
      case 'msedcl-name':
        return {
          title: 'वीजबिल ग्राहक नाव बदल अर्ज (महावितरण / MSEDCL)',
          to: `प्रति,\nमा. सहाय्यक अभियंता,\nमहाराष्ट्र राज्य विद्युत वितरण कंपनी मर्या. (महावितरण),\n${officeName || 'उपविभाग कार्यालय'}, ${offCity}.`,
          subject: `वीज ग्राहक क्रमांक ${consumerNo || '..............'} च्या बिलावरील नाव बदलून मिळणेबाबत.`,
          body: `महोदय,\n\nउपरोक्त विषयान्वये मी नम्रपणे अर्ज करतो/करते की, ${addr}, ता./जि. ${dist} येथील जागेसाठी खालील वीज जोडणी कार्यरत आहे:\n\n• ग्राहक क्रमांक (Consumer No.): ${consumerNo || '..................'}\n• मीटर क्रमांक: ${meterNo || '..................'}\n• सध्याचे बिलावरील नाव: ${oldName || '........................'}\n• नवीन नोंद करावयाचे नाव: ${newName || nm}\n\nसदर जागेची खरेदी / वारसा / वाटप कायदेशीररीत्या माझ्या नावे झाल्याने वीजबिलावरील नाव "${newName || nm}" असे करून मिळावे, ही नम्र विनंती.\n\nसोबत जोडलेली कागदपत्रे:\n१. चालू वीजबिलाची प्रत  २. आधार कार्ड प्रत  ३. मालकी हक्काचा पुरावा (७/१२ / घर उतारा / खरेदीखत)  ४. आवश्यक असल्यास संमतीपत्र.`
        };
      case 'msedcl-meter':
        return {
          title: 'वीज मीटर तपासणी / जास्त वीजबिल तक्रार अर्ज',
          to: `प्रति,\nमा. कार्यकारी / उपकार्यकारी अभियंता,\nमहाराष्ट्र राज्य विद्युत वितरण कंपनी मर्या. (महावितरण),\n${officeName || 'विभागीय कार्यालय'}, ${offCity}.`,
          subject: `ग्राहक क्र. ${consumerNo || '..............'} चे मीटर तपासणी व अवास्तव वीजबिल दुरुस्तीबाबत.`,
          body: `महोदय,\n\nमी ${nm}, रा. ${addr}, ता./जि. ${dist}, महावितरणचा नियमित वीज ग्राहक आहे.\n\n• ग्राहक क्रमांक: ${consumerNo || '..................'}\n• मीटर क्रमांक: ${meterNo || '..................'}\n• तक्रारीचा महिना: ${billMonth || '............'}\n• आलेले वीजबिल रक्कम: ₹${billAmount || '........'}/-\n\nमाझ्या घरातील/दुकानातील नियमित वीजवापर अत्यंत कमी असतानाही या महिन्यात अचानक मोठ्या रकमेचे अवास्तव वीजबिल आले आहे. त्यामुळे मीटरची तांत्रिक तपासणी करून व वास्तविक रिडिंग घेऊन योग्य ते दुरुस्त बिल देण्याची कृपा करावी, ही विनंती.`
        };
      case 'bank-kyc':
      default:
        return {
          title: 'बँक पासबुक / ATM कार्ड गहाळ व KYC अद्ययावत अर्ज',
          to: `प्रति,\nमा. शाखा व्यवस्थापक,\n${bankName || 'संबंधित बँक'},\nशाखा: ${offCity}.`,
          subject: `खाते क्र. ${accountNo || '..............'} बाबत नवीन पासबुक / ATM कार्ड व KYC अद्ययावत करणेबाबत.`,
          body: `महोदय,\n\nसविनय अर्ज करतो/करते की, आपल्या शाखेत माझे बचत खाते कार्यरत आहे.\n\n• खातेदाराचे नाव: ${nm}\n• खाते क्रमांक: ${accountNo || '..................'}\n• नोंदणीकृत मोबाईल क्र.: ${mob}\n\nमाझे जुने पासबुक / ATM कार्ड गहाळ (किंवा जीर्ण) झाले असून कृपया मला नवीन पासबुक / ATM कार्ड देण्याची व माझ्या खात्याची ई-केवायसी (Re-KYC) अद्ययावत करण्याची कृपा करावी.\n\nसोबत जोडलेली कागदपत्रे:\n१. आधार कार्ड प्रत  २. पॅन कार्ड प्रत  ३. पासपोर्ट साईझ फोटो.`
        };
    }
  }, [docType, applicantName, address, talukaDist, mobile, officeName, officeCity, rtiInfo, rtiPeriod, rtiFeeRef, originalRtiDate, lostItems, lostDate, lostPlace, consumerNo, meterNo, oldName, newName, billMonth, billAmount, bankName, accountNo]);

  const fullText = `${doc.to}\n\nविषय: ${doc.subject}\n\n${doc.body}\n\nआपला/आपली विश्वासू,\n${applicantName || '........................'}\nमो. ${mobile || '................'}\nठिकाण: ${talukaDist || '............'} | दिनांक: ${appDate}`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(fullText).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="no-print bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-400/20 text-xs font-semibold text-indigo-200">
            <Sparkles className="w-3.5 h-3.5" />
            <span>६ तयार अधिकृत शासकीय A4 मराठी अर्ज</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            RTI / तक्रार / वीजबिल / बँक अर्ज संच
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
            फक्त नाव व तपशील भरा — माहितीचा अधिकार, पोलीस गहाळ तक्रार, महावितरण नाव बदल व मीटर तक्रार यांचे स्वच्छ A4 अर्ज एका सेकंदात प्रिंट किंवा WhatsApp वर शेअर करा!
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
          <a
            href={`https://wa.me/?text=${encodeURIComponent(fullText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold"
          >
            <Send className="w-4 h-4" />
            <span>WhatsApp</span>
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>A4 प्रिंट / PDF</span>
          </button>
        </div>
      </div>

      {/* Document Type Picker */}
      <div className="no-print grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {DOC_TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setDocType(t.id);
              setOfficeName(t.office);
            }}
            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
              docType === t.id
                ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 ring-2 ring-indigo-500/20'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-300'
            }`}
          >
            <FileText className={`w-4 h-4 mb-1 ${docType === t.id ? 'text-indigo-600' : 'text-slate-400'}`} />
            <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-snug">{t.label}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">{t.sub}</div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <div className="no-print xl:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3.5 shadow-sm">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">अर्जदाराची माहिती भरा</h3>

          <input
            type="text"
            value={applicantName}
            onChange={(e) => setApplicantName(e.target.value)}
            placeholder="अर्जदाराचे पूर्ण नाव"
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
          />
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="संपूर्ण पत्ता (मु. पो. / गल्ली / घर क्र.)"
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              value={talukaDist}
              onChange={(e) => setTalukaDist(e.target.value)}
              placeholder="तालुका व जिल्हा"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            />
            <input
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="मोबाईल क्र."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              value={officeName}
              onChange={(e) => setOfficeName(e.target.value)}
              placeholder="कार्यालयाचे नाव"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={officeCity}
              onChange={(e) => setOfficeCity(e.target.value)}
              placeholder="शहर / गाव"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            />
          </div>

          {/* Conditional Fields */}
          {(docType === 'rti-first' || docType === 'rti-appeal') && (
            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              {docType === 'rti-first' ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={rtiPeriod}
                    onChange={(e) => setRtiPeriod(e.target.value)}
                    placeholder="माहितीचा कालावधी"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    value={rtiFeeRef}
                    onChange={(e) => setRtiFeeRef(e.target.value)}
                    placeholder="शुल्क तपशील"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              ) : (
                <input
                  type="text"
                  value={originalRtiDate}
                  onChange={(e) => setOriginalRtiDate(e.target.value)}
                  placeholder="मूळ RTI अर्जाची दिनांक (उदा. 10/11/2026)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              )}
              <textarea
                rows={4}
                value={rtiInfo}
                onChange={(e) => setRtiInfo(e.target.value)}
                placeholder="नेमकी कोणती माहिती हवी ते लिहा..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
              />
            </div>
          )}

          {docType === 'police-lost' && (
            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={lostDate}
                  onChange={(e) => setLostDate(e.target.value)}
                  placeholder="गहाळ झाल्याची तारीख"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={lostPlace}
                  onChange={(e) => setLostPlace(e.target.value)}
                  placeholder="ठिकाण (उदा. बस स्टँड)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">गहाळ झालेली कागदपत्रे निवडा:</div>
              <div className="flex flex-wrap gap-1.5">
                {LOST_ITEM_OPTIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleLostItem(item)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      lostItems.includes(item)
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {lostItems.includes(item) ? '✔ ' : '+ '}
                    {item}
                  </button>
                ))}
              </div>
            </div>
          )}

          {(docType === 'msedcl-name' || docType === 'msedcl-meter') && (
            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={consumerNo}
                  onChange={(e) => setConsumerNo(e.target.value)}
                  placeholder="ग्राहक क्रमांक (12 अंकी)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={meterNo}
                  onChange={(e) => setMeterNo(e.target.value)}
                  placeholder="मीटर क्रमांक"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>
              {docType === 'msedcl-name' ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={oldName}
                    onChange={(e) => setOldName(e.target.value)}
                    placeholder="सध्याचे नाव"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="नवीन नाव"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={billMonth}
                    onChange={(e) => setBillMonth(e.target.value)}
                    placeholder="बिलाचा महिना"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    value={billAmount}
                    onChange={(e) => setBillAmount(e.target.value)}
                    placeholder="आलेले बिल ₹"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              )}
            </div>
          )}

          {docType === 'bank-kyc' && (
            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="बँकेचे नाव"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={accountNo}
                onChange={(e) => setAccountNo(e.target.value)}
                placeholder="बँक खाते क्रमांक"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">अर्जाची दिनांक</label>
            <input
              type="text"
              value={appDate}
              onChange={(e) => setAppDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {/* Live A4 Preview */}
        <div className="xl:col-span-7 flex justify-center">
          <div
            className="bg-white text-slate-900 border border-slate-300 shadow-xl print:shadow-none print:border-0"
            style={{
              width: '210mm',
              minHeight: '297mm',
              maxWidth: '100%',
              padding: '22mm 20mm',
              fontFamily: `'Noto Serif Devanagari', 'Tiro Devanagari Marathi', serif`,
              fontSize: '12.5pt',
              lineHeight: 1.85
            }}
          >
            <div className="text-center border-b-2 border-slate-800 pb-3 mb-6">
              <h1 className="text-lg font-extrabold">{doc.title}</h1>
            </div>

            <div className="flex justify-end mb-4 text-sm">
              <strong>दिनांक:</strong>&nbsp;{appDate}
            </div>

            <div className="whitespace-pre-wrap font-semibold mb-5">{doc.to}</div>

            <div className="font-extrabold mb-5 bg-slate-50 print:bg-transparent px-3 py-2 border-l-4 border-slate-800">
              विषय: {doc.subject}
            </div>

            <div className="whitespace-pre-wrap text-justify">{doc.body}</div>

            <div className="mt-14 flex items-end justify-between gap-6">
              <div>
                <div><strong>ठिकाण:</strong> {talukaDist || '____________'}</div>
                <div><strong>मोबाईल क्र.:</strong> {mobile || '____________'}</div>
              </div>
              <div className="text-center min-w-[200px]">
                <div className="h-12 border-b border-slate-700 mb-1" />
                <div className="font-bold">आपला/आपली विश्वासू</div>
                <div className="font-semibold">{applicantName || '(अर्जदाराचे नाव व सही)'}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
