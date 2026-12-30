export type KrushiFormType =
  | 'tractor_hamipatr'
  | 'joint_tractor_hamipatr'
  | 'change_component_affidavit'
  | 'onion_storage_bundle'
  | 'coowner_consent'
  | 'birsa_munda_bundle'
  | 'pik_vima_consent';

export interface KrushiCoOwner {
  id: string;
  name: string;
  age: string;
  address: string;
}

export interface BirsaFarmerRow {
  id: string;
  name: string;
  village: string;
  taluka: string;
  district: string;
  area: string;
  gatNo: string;
  surveyNo: string;
  bankAccount: string;
}

export interface KrushiFormData {
  formType: KrushiFormType;
  applicantName: string;
  applicantAge: string;
  applicantAddress: string;
  village: string;
  postOffice: string;
  taluka: string;
  district: string;
  officePlace: string;
  receiverType?: 'taluka' | 'district';
  receiverName?: string;
  receiverCustomText?: string;
  receiverTaluka?: string;
  receiverDistrict?: string;
  place: string;
  date: string;
  isAutoDateEnabled?: boolean;
  financialYear: string;
  mobile: string;

  // Land details
  gatNumber: string;
  surveyNumber: string;
  khataNumber: string;
  areaHectare: string;
  potKharaba: string;
  assessment: string;

  // Scheme / Equipment details
  schemeName: string;
  componentName: string;
  oldComponentName: string;
  newComponentName: string;
  subsidyAmount: string;
  prevYearRange: string;
  tractorNumber: string;

  // Onion storage (कांदाचाळ)
  onionCapacityMT: string;
  onionAreaHectare: string;

  // Witnesses
  witness1Name: string;
  witness1Address: string;
  witness2Name: string;
  witness2Address: string;

  // Co-owner consent (सामाईक ७/१२ संमतीपत्र)
  coOwners: KrushiCoOwner[];
  consentPurposeScheme: string;

  // Birsa Munda (बिरसा मुंडा कृषी क्रांती योजना)
  birsaCaste: string;
  birsaSchemeComponent: string;
  birsaGroupName: string;
  birsaFarmers: BirsaFarmerRow[];

  // Pik Vima (पीक विमा सामाईक संमतीपत्र)
  pikVimaSeason: string;
  pikVimaCrop: string;
  pikVimaTotalHolders: string;
  pikVimaMembers: string[];
}

export const KRUSHI_FORM_LIST: Array<{
  id: KrushiFormType;
  title: string;
  shortTitle: string;
  subtitle: string;
  pages: number;
}> = [
  {
    id: 'tractor_hamipatr',
    title: '१. ट्रॅक्टर व औजारे हमीपत्र (कृषी यांत्रिकीकरण)',
    shortTitle: 'ट्रॅक्टर/औजारे हमीपत्र',
    subtitle: 'MahaDBT लॉटरी निवड, ₹१ लाख मर्यादा व ६/३ वर्षे विक्री न करणे हमीपत्र',
    pages: 1,
  },
  {
    id: 'joint_tractor_hamipatr',
    title: '२. एकत्रित कुटुंब ट्रॅक्टर औजार हमीपत्र',
    shortTitle: 'एकत्रित कुटुंब हमीपत्र',
    subtitle: 'मा. तालुका कृषी अधिकारी यांच्यासाठी ब्लोअर/नांगर/रोटाव्हेटर/ट्रॉली हमीपत्र',
    pages: 1,
  },
  {
    id: 'change_component_affidavit',
    title: '३. यंत्र/औजार घटक बदलाबाबत प्रतिज्ञापत्र',
    shortTitle: 'घटक बदल प्रतिज्ञापत्र',
    subtitle: 'मंजूर घटकाऐवजी गरजेनुसार दुसरा घटक खरेदीसाठी संमती व प्रतिज्ञापत्र',
    pages: 1,
  },
  {
    id: 'onion_storage_bundle',
    title: '४. कांदाचाळ उभारणी हमीपत्र व बंधपत्र (प्रपत्र-२ व ३)',
    shortTitle: 'कांदाचाळ हमीपत्र संच',
    subtitle: 'एकात्मिक फलोत्पादन विकास अभियान — नियम १ ते १० व पूर्वसंमती बंधपत्र',
    pages: 3,
  },
  {
    id: 'coowner_consent',
    title: '५. सामाईक ७/१२ सहकब्जेदार संमतीपत्र',
    shortTitle: 'सामाईक संमतीपत्र',
    subtitle: 'अमर्यादित (५०+) सहखातेदार नावे, वय, पत्ता व स्वाक्षरी यादीसह ऑटो A4 पाने',
    pages: 2,
  },
  {
    id: 'birsa_munda_bundle',
    title: '६. बिरसा मुंडा कृषी क्रांती योजना (परिशिष्ट-५ व ६)',
    shortTitle: 'बिरसा मुंडा योजना',
    subtitle: 'शेतकरी हमीपत्र (परिशिष्ट-५) आणि सामूहिक करारनामा नमुना (परिशिष्ट-६)',
    pages: 2,
  },
  {
    id: 'pik_vima_consent',
    title: '७. प्रधानमंत्री पीक विमा — सामाईक संमतीपत्र',
    shortTitle: 'पीक विमा संमतीपत्र',
    subtitle: 'अमर्यादित (५०+) सहखातेदारांची नावे व स्वाक्षऱ्या — आपोआप अतिरिक्त A4 पाने',
    pages: 1,
  },
];

export const COOWNER_P1_WITH_TEXT_MAX = 14;
export const COOWNER_P1_FULL_MAX = 24;
export const COOWNER_CONT_FULL_MAX = 30;
export const COOWNER_CONT_WITH_TEXT_MAX = 14;

export const COOWNER_SIG_FULL_MAX = 22;
export const COOWNER_SIG_WITH_FOOTER_MAX = 14;

// Backward-compatible aliases
export const COOWNER_PAGE1_MAX_ROWS = COOWNER_P1_FULL_MAX;
export const COOWNER_CONT_ROWS_PER_PAGE = COOWNER_CONT_FULL_MAX;
export const COOWNER_SIG_ROWS_PER_PAGE = COOWNER_SIG_FULL_MAX;

export const PIK_VIMA_P1_WITH_TEXT_MAX = 12;
export const PIK_VIMA_P1_FULL_MAX = 20;
export const PIK_VIMA_CONT_FULL_MAX = 26;
export const PIK_VIMA_CONT_WITH_TEXT_MAX = 18;

// Backward-compatible aliases
export const PIK_VIMA_PAGE1_MAX_ROWS = PIK_VIMA_P1_FULL_MAX;
export const PIK_VIMA_CONT_ROWS_PER_PAGE = PIK_VIMA_CONT_FULL_MAX;

export function getCoOwnerPagination(totalRows: number) {
  const count = Math.max(1, totalRows);

  // Table slicing: fill Page 1 first, then continuation pages
  const tableChunks: Array<{ start: number; end: number }> = [];
  let legalOnPage1 = false;
  let legalOnLastTablePage = false;

  if (count <= COOWNER_P1_WITH_TEXT_MAX) {
    tableChunks.push({ start: 0, end: count });
    legalOnPage1 = true;
    legalOnLastTablePage = true;
  } else {
    const p1End = Math.min(count, COOWNER_P1_FULL_MAX);
    tableChunks.push({ start: 0, end: p1End });
    let cursor = p1End;
    while (cursor < count) {
      const nextEnd = Math.min(count, cursor + COOWNER_CONT_FULL_MAX);
      tableChunks.push({ start: cursor, end: nextEnd });
      cursor = nextEnd;
    }
    const lastChunk = tableChunks[tableChunks.length - 1];
    const lastChunkSize = lastChunk.end - lastChunk.start;
    if (tableChunks.length > 1 && lastChunkSize <= COOWNER_CONT_WITH_TEXT_MAX) {
      legalOnLastTablePage = true;
    }
  }

  const extraLegalPage = legalOnPage1 || legalOnLastTablePage ? 0 : 1;
  const tablePages = tableChunks.length;
  const legalPageNum = legalOnPage1
    ? 1
    : legalOnLastTablePage
    ? tablePages
    : tablePages + 1;

  // Signature slicing: fill each signature page to full A4 capacity
  const sigChunks: Array<{ start: number; end: number }> = [];
  let sCursor = 0;
  while (sCursor < count) {
    const sEnd = Math.min(count, sCursor + COOWNER_SIG_FULL_MAX);
    sigChunks.push({ start: sCursor, end: sEnd });
    sCursor = sEnd;
  }
  const lastSigChunk = sigChunks[sigChunks.length - 1];
  const lastSigSize = lastSigChunk.end - lastSigChunk.start;
  const witnessOnLastSigPage = lastSigSize <= COOWNER_SIG_WITH_FOOTER_MAX;
  const extraWitnessPage = witnessOnLastSigPage ? 0 : 1;

  const sigStartPage = tablePages + extraLegalPage + 1;
  const sigPages = sigChunks.length;
  const totalPages = tablePages + extraLegalPage + sigPages + extraWitnessPage;

  return {
    count,
    tableChunks,
    tablePages,
    legalOnPage1,
    legalOnLastTablePage,
    extraLegalPage,
    legalPageNum,
    sigChunks,
    sigStartPage,
    sigPages,
    witnessOnLastSigPage,
    extraWitnessPage,
    totalPages,
  };
}

export function getPikVimaPagination(totalRows: number) {
  const count = Math.max(1, totalRows);
  const chunks: Array<{ start: number; end: number }> = [];
  let footerOnPage1 = false;
  let footerOnLastTablePage = false;

  if (count <= PIK_VIMA_P1_WITH_TEXT_MAX) {
    chunks.push({ start: 0, end: count });
    footerOnPage1 = true;
    footerOnLastTablePage = true;
  } else {
    const p1End = Math.min(count, PIK_VIMA_P1_FULL_MAX);
    chunks.push({ start: 0, end: p1End });
    let cursor = p1End;
    while (cursor < count) {
      const nextEnd = Math.min(count, cursor + PIK_VIMA_CONT_FULL_MAX);
      chunks.push({ start: cursor, end: nextEnd });
      cursor = nextEnd;
    }
    const lastChunk = chunks[chunks.length - 1];
    const lastChunkSize = lastChunk.end - lastChunk.start;
    if (chunks.length > 1 && lastChunkSize <= PIK_VIMA_CONT_WITH_TEXT_MAX) {
      footerOnLastTablePage = true;
    }
  }

  const extraFooterPage = footerOnPage1 || footerOnLastTablePage ? 0 : 1;
  const totalPages = chunks.length + extraFooterPage;

  return {
    count,
    chunks,
    tablePages: chunks.length,
    footerOnPage1,
    footerOnLastTablePage,
    extraFooterPage,
    totalPages,
  };
}

export const getKrushiPageCount = (
  formType: KrushiFormType,
  data?: Pick<KrushiFormData, 'coOwners' | 'pikVimaMembers'>
): number => {
  if (formType === 'coowner_consent' && data) {
    return getCoOwnerPagination(data.coOwners?.length || 0).totalPages;
  }
  if (formType === 'pik_vima_consent' && data) {
    return getPikVimaPagination(data.pikVimaMembers?.length || 0).totalPages;
  }
  const found = KRUSHI_FORM_LIST.find((f) => f.id === formType);
  return found ? found.pages : 1;
};

export const INITIAL_KRUSHI_DATA: KrushiFormData = {
  formType: 'tractor_hamipatr',
  applicantName: '',
  applicantAge: '',
  applicantAddress: '',
  village: '',
  postOffice: '',
  taluka: '',
  district: '',
  officePlace: '',
  receiverType: 'taluka',
  receiverName: '',
  receiverCustomText: '',
  receiverTaluka: '',
  receiverDistrict: '',
  place: '',
  date: '',
  isAutoDateEnabled: true,
  financialYear: '२०२५-२६',
  mobile: '',
  gatNumber: '',
  surveyNumber: '',
  khataNumber: '',
  areaHectare: '',
  potKharaba: '',
  assessment: '',
  schemeName: '',
  componentName: '',
  oldComponentName: '',
  newComponentName: '',
  subsidyAmount: '',
  prevYearRange: '२०२५ - २०२६',
  tractorNumber: '',
  onionCapacityMT: '',
  onionAreaHectare: '',
  witness1Name: '',
  witness1Address: '',
  witness2Name: '',
  witness2Address: '',
  coOwners: [
    { id: 'co-1', name: '', age: '', address: '' },
    { id: 'co-2', name: '', age: '', address: '' },
    { id: 'co-3', name: '', age: '', address: '' },
    { id: 'co-4', name: '', age: '', address: '' },
  ],
  consentPurposeScheme: '',
  birsaCaste: '',
  birsaSchemeComponent: 'नवीन विहीर / वीज जोडणी / सूक्ष्म सिंचन',
  birsaGroupName: '',
  birsaFarmers: [
    { id: 'bf-1', name: '', village: '', taluka: '', district: '', area: '', gatNo: '', surveyNo: '', bankAccount: '' },
    { id: 'bf-2', name: '', village: '', taluka: '', district: '', area: '', gatNo: '', surveyNo: '', bankAccount: '' },
    { id: 'bf-3', name: '', village: '', taluka: '', district: '', area: '', gatNo: '', surveyNo: '', bankAccount: '' },
  ],
  pikVimaSeason: 'खरीप २०२६',
  pikVimaCrop: '',
  pikVimaTotalHolders: '',
  pikVimaMembers: ['', '', '', '', ''],
};

/* ---------------- Gharkul & Grampanchayat Forms ---------------- */

export type GharkulFormType = 'ramai_5page' | 'shabari_12page';

export interface RationMemberRow {
  id: string;
  name: string;
  prevBenefit: string;
  remark: string;
}

export interface GharkulFormData {
  formType: GharkulFormType;

  // Common beneficiary & location
  beneficiaryName: string;
  fatherOrHusbandName: string;
  address: string;
  gramPanchayat: string;
  village: string;
  postOffice: string;
  taluka: string;
  district: string;
  officePlace: string;
  place: string;
  date: string;
  isAutoDateEnabled?: boolean;
  mobile: string;

  // Scheme & approval details
  schemeName: string;
  sanctionYear: string;
  regNumber: string;
  category: string;
  caste: string;
  subCaste: string;
  dob: string;
  age: string;
  gender: string;
  maritalStatus: string;
  education: string;
  familyCount: string;
  childrenCount: string;
  benefitType: string;
  aadhaarLast4: string;
  rationCardNo: string;

  // Economic / BPL details
  bplCardNo: string;
  bplScore: string;
  annualIncome: string;
  occupation: string;
  ownLandStatus: string;
  plotNumber: string;
  plotAreaSqft: string;
  prevBenefitStatus: string;
  isDisability: boolean;
  isWidow: boolean;
  isPrimitiveTribe: boolean;
  isDisasterAffected: boolean;

  // Bank details
  bankName: string;
  bankBranch: string;
  bankAccount: string;
  ifscCode: string;

  // House valuation / completion (Ramai 5-page)
  houseAreaSqft: string;
  houseLengthFt: string;
  houseWidthFt: string;
  roofType: string;
  floorType: string;
  wallType: string;
  toiletStatus: string;
  valuationAmount: string;
  stage1Amount: string;
  stage2Amount: string;
  stage3Amount: string;
  stage4Amount: string;
  stage5Amount: string;
  totalSpentAmount: string;
  lastInstallmentAmount: string;
  engineerName: string;
  gramsevakName: string;
  sarpanchName: string;

  // Shabari 12-page specific
  yearsLiving: string;
  prioritySerialNo: string;
  houseNo: string;
  houseOwnerName: string;
  rentFromYear: string;
  monthlyRent: string;
  rationMembers: RationMemberRow[];

  // Photos (optional data URLs)
  toiletPhotoUrl: string;
  houseFrontPhotoUrl: string;
  familyPhotoUrl: string;
}

export const GHARKUL_FORM_LIST: Array<{
  id: GharkulFormType;
  title: string;
  shortTitle: string;
  subtitle: string;
  pages: number;
}> = [
  {
    id: 'ramai_5page',
    title: '१. रमाई / शबरी घरकुल — अंतिम हप्ता व पूर्णत्वाचा संच',
    shortTitle: 'घरकुल पूर्णत्व (५ पाने)',
    subtitle: 'नजरपाहणी अहवाल, मूल्यांकन तक्ता, भौतिक पूर्णत्व दाखला, ताबा पावती व फोटो पेज',
    pages: 5,
  },
  {
    id: 'shabari_12page',
    title: '२. शबरी आदिवासी घरकुल योजना — संपूर्ण प्रस्ताव संच',
    shortTitle: 'शबरी प्रस्ताव (१२ पाने)',
    subtitle: 'अर्ज (१८ प्रश्न), २० कागदपत्र चेकलिस्ट, पंचनामा, सर्व दाखले, फोटो हमीपत्र व रेशनकार्ड तक्ता',
    pages: 12,
  },
];

export const getGharkulPageCount = (formType: GharkulFormType): number => {
  return formType === 'ramai_5page' ? 5 : 12;
};

export const INITIAL_GHARKUL_DATA: GharkulFormData = {
  formType: 'ramai_5page',
  beneficiaryName: '',
  fatherOrHusbandName: '',
  address: '',
  gramPanchayat: '',
  village: '',
  postOffice: '',
  taluka: '',
  district: '',
  officePlace: '',
  place: '',
  date: '',
  isAutoDateEnabled: true,
  mobile: '',
  schemeName: 'रमाई आवास योजना',
  sanctionYear: '२०२५-२६',
  regNumber: '',
  category: 'अनुसूचित जाती / अनुसूचित जमाती',
  caste: '',
  subCaste: '',
  dob: '',
  age: '',
  gender: 'पुरुष / स्त्री',
  maritalStatus: 'विवाहित',
  education: '',
  familyCount: '',
  childrenCount: '',
  benefitType: 'नवीन घरकुल बांधकाम',
  aadhaarLast4: '',
  rationCardNo: '',
  bplCardNo: '',
  bplScore: '',
  annualIncome: '',
  occupation: 'शेतमजुरी / मजुरी',
  ownLandStatus: 'होय',
  plotNumber: '',
  plotAreaSqft: '',
  prevBenefitStatus: 'नाही',
  isDisability: false,
  isWidow: false,
  isPrimitiveTribe: false,
  isDisasterAffected: false,
  bankName: '',
  bankBranch: '',
  bankAccount: '',
  ifscCode: '',
  houseAreaSqft: '२६९.००',
  houseLengthFt: '',
  houseWidthFt: '',
  roofType: 'आर.सी.सी. / पत्रा',
  floorType: 'सिमेंट / फरशी',
  wallType: 'वीट बांधकाम',
  toiletStatus: 'पूर्ण / वापरात आहे',
  valuationAmount: '',
  stage1Amount: '',
  stage2Amount: '',
  stage3Amount: '',
  stage4Amount: '',
  stage5Amount: '',
  totalSpentAmount: '',
  lastInstallmentAmount: '',
  engineerName: '',
  gramsevakName: '',
  sarpanchName: '',
  yearsLiving: '',
  prioritySerialNo: '',
  houseNo: '',
  houseOwnerName: '',
  rentFromYear: '',
  monthlyRent: '',
  rationMembers: [
    { id: 'rm-1', name: '', prevBenefit: 'नाही', remark: '' },
    { id: 'rm-2', name: '', prevBenefit: 'नाही', remark: '' },
    { id: 'rm-3', name: '', prevBenefit: 'नाही', remark: '' },
    { id: 'rm-4', name: '', prevBenefit: 'नाही', remark: '' },
    { id: 'rm-5', name: '', prevBenefit: 'नाही', remark: '' },
    { id: 'rm-6', name: '', prevBenefit: 'नाही', remark: '' },
    { id: 'rm-7', name: '', prevBenefit: 'नाही', remark: '' },
    { id: 'rm-8', name: '', prevBenefit: 'नाही', remark: '' },
    { id: 'rm-9', name: '', prevBenefit: 'नाही', remark: '' },
  ],
  toiletPhotoUrl: '',
  houseFrontPhotoUrl: '',
  familyPhotoUrl: '',
};

/* ---------------- Shoksandesh Patrika Maker ---------------- */

export type ShoksandeshFont =
  | 'Yatra One'
  | 'Rozha One'
  | 'Eczar'
  | 'Khand'
  | 'Noto Serif Devanagari'
  | 'Mukta';

export type ShoksandeshLayout = 1 | 2 | 4 | 6;

export type ShoksandeshBorder = 'double_ornate' | 'single' | 'corner_frame' | 'simple';

export type ShoksandeshOrientation = 'portrait' | 'landscape';

export interface ShoksandeshData {
  topVillage: string;
  topDate: string;
  isAutoDateEnabled?: boolean;
  heading: string;
  introLine: string;
  deceasedName: string;
  deathDayDate: string;
  deathTime: string;
  age: string;
  prayerLine: string;
  ritualTitle: string;
  ritualDayDate: string;
  ritualTime: string;
  ritualPlace: string;
  mournersHeading: string;
  mourners: string[];
  familyGroupLine: string;
  extraEventLine: string;
  footerVillage: string;
  footerTaluka: string;
  footerDistrict: string;
  photoUrl: string;
  photoGrayscale: boolean;
  photoContrast: number;
  photoBrightness: number;
  headingFontFamily: ShoksandeshFont;
  fontFamily: ShoksandeshFont;
  borderStyle: ShoksandeshBorder;
  layout: ShoksandeshLayout;
  orientation?: ShoksandeshOrientation;
  showCutLines: boolean;
}

export const SHOKSANDESH_FONTS: Array<{
  family: ShoksandeshFont;
  label: string;
  sample: string;
}> = [
  { family: 'Yatra One', label: 'यात्रा वन (पारंपारिक ठळक)', sample: 'शोकसंदेश' },
  { family: 'Rozha One', label: 'रोझा वन (क्लासिक सेरिफ)', sample: 'शोकसंदेश' },
  { family: 'Eczar', label: 'एक्झार (धार्मिक लेखन)', sample: 'शोकसंदेश' },
  { family: 'Khand', label: 'खंड (सुटसुटीत ठळक)', sample: 'शोकसंदेश' },
  { family: 'Noto Serif Devanagari', label: 'नोटो सेरिफ (औपचारिक)', sample: 'शोकसंदेश' },
  { family: 'Mukta', label: 'मुक्ता (साधे व स्वच्छ)', sample: 'शोकसंदेश' },
];

export const INITIAL_SHOKSANDESH_DATA: ShoksandeshData = {
  topVillage: '',
  topDate: '',
  isAutoDateEnabled: true,
  heading: 'शोकसंदेश',
  introLine: 'कळविण्यात अत्यंत दुःख होते की,',
  deceasedName: '',
  deathDayDate: '',
  deathTime: '',
  age: '',
  prayerLine: 'यांचे दुःखद निधन झाले. ईश्वर त्यांच्या आत्म्यास चिरशांती देवो हीच प्रार्थना.',
  ritualTitle: 'यांचा दशक्रिया विधी',
  ritualDayDate: '',
  ritualTime: '',
  ritualPlace: '',
  mournersHeading: 'आपले शोकाकुल',
  mourners: ['', '', '', '', '', ''],
  familyGroupLine: 'समस्त ____ परिवार',
  extraEventLine: '',
  footerVillage: '',
  footerTaluka: '',
  footerDistrict: '',
  photoUrl: '',
  photoGrayscale: true,
  photoContrast: 115,
  photoBrightness: 105,
  headingFontFamily: 'Yatra One',
  fontFamily: 'Noto Serif Devanagari',
  borderStyle: 'double_ornate',
  layout: 4,
  orientation: 'portrait',
  showCutLines: true,
};

// =============================================================================
// ९. रेझ्युमे / बायोडाटा मेकर (A4 + फोटो सेक्शन) — 100% Blank Template
// =============================================================================

export type ResumeBorderStyle = 'thick' | 'double' | 'simple';
export type ResumeFontSize = 'compact' | 'normal' | 'large';
export type ResumePhotoShape = 'rect' | 'rounded';

export interface ResumeEducationRow {
  id: string;
  degree: string;
  board: string;
  year: string;
  percentage: string;
}

export interface ResumeData {
  title: string;
  fullName: string;
  mobile: string;
  email: string;
  address: string;
  photoUrl: string;
  showPhotoBox: boolean;
  photoShape: ResumePhotoShape;
  careerObjectiveHeading: string;
  careerObjective: string;
  educationHeading: string;
  educationRows: ResumeEducationRow[];
  computerSkillsHeading: string;
  computerSkills: string[];
  showComputerSkills?: boolean;
  sportSkillsHeading: string;
  sportSkillTitle: string;
  sportSkillDetails: string;
  extraSkillsHeading: string;
  extraSkillsText: string;
  personalHeading: string;
  motherName: string;
  fatherName: string;
  dob: string;
  gender: string;
  maritalStatus: string;
  nationality: string;
  religion: string;
  caste: string;
  languages: string;
  personalAddress: string;
  declarationHeading: string;
  declarationText: string;
  date: string;
  place: string;
  signatureName: string;
  signatureImageUrl: string;
  accentColor: string;
  borderStyle: ResumeBorderStyle;
  fontSize: ResumeFontSize;
}

export const RESUME_OBJECTIVE_PRESETS: Array<{ id: string; label: string; text: string }> = [
  {
    id: 'general',
    label: 'सामान्य (General)',
    text: 'To seek a dynamic and challenging career in an organization that strives for excellence with my knowledge and team effort while making a positive contribution to promote individual opportunity and professional growth.',
  },
  {
    id: 'fresher',
    label: 'फ्रेशर (Fresher)',
    text: 'To secure a responsible entry-level position in a reputed organization where I can utilize my skills, learn continuously, and contribute effectively to organizational growth.',
  },
  {
    id: 'teacher',
    label: 'शिक्षक (Teaching)',
    text: 'To obtain a teaching position where I can utilize my academic knowledge, dedication, and communication skills to nurture students and support institutional excellence.',
  },
  {
    id: 'computer',
    label: 'ऑपरेटर / ऑफिस',
    text: 'To work in a progressive organization as a Computer Operator / Office Assistant where my typing accuracy, computer skills, and sincerity can add value.',
  },
];

export const INITIAL_RESUME_DATA: ResumeData = {
  title: 'RESUME',
  fullName: '',
  mobile: '',
  email: '',
  address: '',
  photoUrl: '',
  showPhotoBox: true,
  photoShape: 'rect',
  careerObjectiveHeading: 'CAREER OBJECTIVE:-',
  careerObjective:
    'To seek a dynamic and challenging career in an organization that strives for excellence with my knowledge and team effort while making a positive contribution to promote individual opportunity and professional growth.',
  educationHeading: 'ACADEMIC QUALIFICATION:-',
  educationRows: [
    { id: 'edu-1', degree: '', board: '', year: '', percentage: '' },
    { id: 'edu-2', degree: '', board: '', year: '', percentage: '' },
    { id: 'edu-3', degree: '', board: '', year: '', percentage: '' },
    { id: 'edu-4', degree: '', board: '', year: '', percentage: '' },
  ],
  computerSkillsHeading: 'Computer Skill:-',
  computerSkills: [''],
  showComputerSkills: true,
  sportSkillsHeading: 'Sport Skill:-',
  sportSkillTitle: '',
  sportSkillDetails: '',
  extraSkillsHeading: 'Experience / Strengths:-',
  extraSkillsText: '',
  personalHeading: 'PERSONAL DETAILS:-',
  motherName: '',
  fatherName: '',
  dob: '',
  gender: '',
  maritalStatus: '',
  nationality: 'Indian',
  religion: '',
  caste: '',
  languages: '',
  personalAddress: '',
  declarationHeading: 'DECLARATION',
  declarationText: 'I hereby declare that the above information is true to the best of my knowledge.',
  date: '',
  place: '',
  signatureName: '',
  signatureImageUrl: '',
  accentColor: '#000000',
  borderStyle: 'thick',
  fontSize: 'normal',
};

