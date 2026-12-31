/**
 * Complete types for Maharashtra Seva Kendra Application Forms Suite
 */

export type FormCategory =
  | 'ST_CASTE' // अनुसूचित जमाती (ST) जात प्रमाणपत्र (६ पृष्ठे)
  | 'OBC_SC_CASTE' // OBC / SC / VJNT / SBC जात प्रमाणपत्र (७ पृष्ठे)
  | 'INCOME_DECLARATION' // उत्पन्नाचा दाखला - प्रपत्र-अ मिळकत स्वघोषणा
  | 'SELF_DECLARATIONS_16' // १८ विविध स्वयं घोषणापत्र दाखले (रहिवास, विधवा, स्वयं-साक्षांकन, लाभ न घेतल्याचे इ.)
  | 'PAN_CARD_49A' // पॅन कार्ड (PAN Form 49A / CR-01) २-पानी फोटो व स्वाक्षरी ऑटो-पेस्ट
  | 'KRUSHI_FORMS' // कृषी विभाग फॉर्म्स, हमीपत्रे व सहकब्जेदार संमतीपत्रे (७ नमुने)
  | 'GHARKUL_FORMS' // घरकुल व ग्रामपंचायत विभाग (रमाई ५ पाने / शबरी १२ पाने)
  | 'SHOKSANDESH' // शोकसंदेश पत्रिका मेकर (A4 १/२/४/६ ग्रिड, B&W + Stylish Fonts)
  | 'RESUME' // रेझ्युमे / बायोडाटा मेकर (A4 + फोटो सेक्शन)
  | 'SCHEME_FORMS' // महाराष्ट्र ऑफलाइन योजना फॉर्म — वेगळ्या विभागांत अर्ज/मसुदा संच
  | 'DIGITAL_TOOLS'; // डिजिटल सेवा केंद्र टूल्स (PVC कार्ड, पासपोर्ट फोटो, बॅकग्राउंड, PDF कॉम्प्रेसर, इ.)

export type YesNo = 'होय' | 'नाही';

export interface VanshavalNode {
  id: string;
  name: string;
  relation: string;
  isDeceased?: boolean;
  isApplicant?: boolean;
  isFather?: boolean;
  children: VanshavalNode[];
}

export interface NameDiscrepancyEntry {
  id: string;
  personRelation: string; // उदा. अर्जदार, वडील, आजोबा, पणजोबा, काका / चुलते, आत्या, भाऊ, इ.
  personLabel?: string; // ऐच्छिक: विशिष्ट व्यक्तीचे नाव ओळखण्यासाठी (उदा. मोठे काका)
  documentType: string; // उदा. शाळा सोडल्याचा दाखला, ७/१२ उतारा, ८-अ, फेरफार, जन्म दाखला, इ.
  docRefNo?: string; // ऐच्छिक: गट क्र. / रजि. क्र. / सन
  oldName: string;
  correctName: string;
}

export type ASSKLogoType = 'official_assk' | 'custom_uploaded' | 'csc_logo' | 'none';

// User Account & Authentication
export interface UserProfile {
  id: string;
  name: string;
  email: string;
  photoUrl: string;
  isLoggedIn: boolean;
  plan: 'free' | 'monthly' | 'quarterly' | 'yearly' | 'lifetime';
  walletBalance: number; // In Rupees (e.g. 50)
  planExpiryDate?: string;
  centerId?: string; // e.g. "MSK-1001"
  centerName?: string;
  mobile?: string;
  village?: string;
  isSubscribed?: boolean;
}

// Income Source Row for उत्पन्नाचा दाखला
export interface IncomeSourceRow {
  srNo: number;
  sourceName: string;
  year1Amount: number | string; // उदा. २०२३-२४
  year2Amount: number | string; // उदा. २०२४-२५
  year3Amount: number | string; // उदा. २०२५-२६
}

// 16 Self Declaration types
export type SelfDeclarationType =
  | 'रहिवास प्रमाणपत्र'
  | 'विधवा असल्याचा दाखला'
  | 'परितक्त्या असल्याचा दाखला'
  | 'विभक्त कुटुंबाचा दाखला'
  | 'नोकरी व्यवसायासाठी ना-हरकत प्रमाणपत्र'
  | 'बेरोजगार प्रमाणपत्र'
  | 'हयातीचा दाखला'
  | 'शौचालय दाखला'
  | 'नळ जोडणीसाठी अनुमती प्रमाणपत्र'
  | 'चारित्र्याचा दाखला'
  | 'विजेच्या जोडणीसाठी ना-हरकत प्रमाणपत्र'
  | 'जिल्हा परिषद फंडातून कृषी साहित्य खरेदी'
  | 'राष्ट्रीय बायोगॅस व खत व्यवस्थापन कार्यक्रम'
  | 'बचत गटांना खेळते भाग भांडवल बँक मार्फत कर्ज पुरवठा'
  | 'कोणत्याही योजनेचा लाभ न घेतल्याचे प्रमाणपत्र'
  | 'निराधार योजनेसाठी वयाचा दाखला'
  | 'कोणत्याही योजनेचा लाभ न घेतल्याचे स्वयंघोषणापत्र (आरटीएस-२०१९)'
  | 'स्वयं-साक्षांकनासाठी स्वयंघोषणापत्र (प्रपत्र-ब)';

// Saved Village Profile for instant auto-fill of future applicants
export interface VillageProfile {
  id: string;
  profileName: string; // e.g. "गाव प्रोफाईल नाव"
  village: string;
  taluka: string;
  district: string;
  postOffice: string;
  residence1950Place: string;
  primarySchoolName: string;
  primarySchoolVillageTalukaDist: string;
  secondarySchoolName: string;
  secondarySchoolVillageTalukaDist: string;
  relativeVillages: string;
  deityNames: string;
  tribeName: string;
  subTribe: string;
  casteCategory: string;
}

export interface STFormData {
  // Active Form Mode
  activeFormCategory: FormCategory;
  activeSelfDeclarationType: SelfDeclarationType;

  // Center Details & Logo Options
  centerName: string;
  centerAddress: string;
  centerLogoUrl: string;
  centerContact: string;
  asskLogoOption: ASSKLogoType; // official / custom / csc / none
  customAsskLogoUrl: string;

  // Header Authority
  subDivisionalOffice: string; // e.g. "बागलाण"
  subDivisionPlace: string;

  // Watermark Settings (Permanent: "MAULISERVICES.IN")
  watermarkText: string;
  watermarkSubText?: string;
  watermarkColor?: string;
  watermarkOpacity?: number;
  watermarkFontSize?: number;
  watermarkRotation?: number;
  watermarkEnabled?: boolean;
  isWatermarkRemoved: boolean; // True when paid or subscribed

  // 1. अर्जदाराची माहिती (Applicant Details)
  applicantName: string;
  currentAddress: string;
  village: string;
  taluka: string;
  district: string;
  postOffice: string;
  gender: 'पुरुष' | 'स्त्री' | 'इतर';
  birthDate: string; // YYYY-MM-DD
  age: number;
  aadhaarNumber?: string;
  applicantCurrentOccupation: string;
  applicantCurrentOccupationOther?: string;
  applicantTraditionalOccupation: string;
  applicantTraditionalOccupationOther?: string;

  // 2. वडिलांची माहिती (Father Details)
  fatherName: string;
  fatherAddress: string;
  isFatherAlive: boolean;
  fatherLastResidenceIfDeceased?: string;
  fatherCurrentOccupation: string;
  fatherCurrentOccupationOther?: string;
  fatherTraditionalOccupation: string;
  fatherTraditionalOccupationOther?: string;

  // 3. जात व भाषा (Tribe & Caste)
  casteCategory:
    | 'अनुसूचित जमाती (ST)'
    | 'इतर मागासवर्ग (OBC)'
    | 'अनुसूचित जाती (SC)'
    | 'बौद्ध धर्मांतरीत अनुसूचित जाती'
    | 'विमुक्त जाती (VJ)'
    | 'भटक्या जमाती (NT)'
    | 'विशेष मागासप्रवर्ग (SBC)';
  strikeUnusedCategories?: boolean;
  beneficiaryFor?: 'स्वतःसाठी' | 'मुलासाठी' | 'मुलीसाठी';
  beneficiaryName?: string;
  stateName?: string;
  tribeName: string;
  subTribe: string;
  motherTongue: string;
  motherTongueOther?: string;
  spokenDialect: string;
  spokenDialectOther?: string;

  // 4. मूळ गाव व स्थलांतर
  originalVillage: string;
  originalTaluka: string;
  originalDistrict: string;
  residence1950Place: string;
  livingInOtherVillage: boolean;
  otherVillageName: string;
  yearLeftOriginalVillage: string;
  reasonLeftOriginalVillage: string;
  reasonLivingCurrentVillage: string;
  birthPlace: string;

  // शिक्षण माहिती
  primarySchoolName: string;
  primarySchoolVillageTalukaDist: string;
  secondarySchoolName: string;
  secondarySchoolVillageTalukaDist: string;

  // पुरावे
  proofBirthRegister: YesNo;
  proofSchoolAdmissionRegister: YesNo;
  proofSchoolLeavingCert: YesNo;
  proof1950Residence: YesNo;
  proofServiceBookRecord: YesNo;
  proofScrutinyValidityCert: YesNo;
  proofRevenueGramPanchayatRecord: YesNo;
  proofOtherWrittenEvidence: YesNo;

  // इतर माहिती (पृष्ठ ३)
  relativeVillages: string;
  deityNames: string;
  convertedDeityNames: string;
  fatherAncestorOriginalVillage: string;
  hasOriginalVillageProof: YesNo;
  hasGovtBenefitsOrCert: YesNo;
  affidavitFormA1Attached: YesNo;
  hasPreviousApplication: YesNo;
  previousApplicationDetails?: string;
  hasRelativeValidityCert: YesNo;
  relativeValidityDetails?: string;

  // ठिकाण व दिनांक
  declarationPlace: string;
  customDate?: string;
  isAutoDateEnabled: boolean;

  // नमुना अ-१ व २ शपथपत्र
  applicantReligion: string;
  hasAppliedOtherState: YesNo;
  hasReceivedOtherStateCert: YesNo;
  relativeWithValidityName: string;
  relativeWithValidityName2?: string;
  relativeWithValidityRelation: string;
  obcClaimEvidenceSummary?: string;
  obcAnthropologicalNotes?: string;

  // वंशावळ व नाव बदल / तफावत (अनेक व्यक्ती व सर्व महसूल/शाळा कागदपत्रे)
  nameDiscrepancyPerson: string;
  oldNameOnLC: string;
  newNameOfficial: string;
  nameDiscrepancies?: NameDiscrepancyEntry[];
  vanshaval: {
    greatGreatGrandfather: string;
    greatGrandfather: string;
    grandfather: string;
    father: string;
    uncles: string[];
    applicant: string;
    siblings: string[];
    cousins: string[];
    smartTree?: VanshavalNode;
    diagramScale?: 'auto' | 'normal' | 'compact' | 'ultra';
    useSmartTree?: boolean;
  };

  // साक्षीदार
  witnessName: string;
  witnessAddress?: string;
  witnessSignatureUrl: string;

  // स्वाक्षरी व फोटो
  applicantPhotoUrl: string;
  applicantSignatureUrl: string;
  fatherSignatureUrl: string;
  fatherNameAsGuardian: string;

  // प्रपत्र-अ (उत्पन्नाचा दाखला तपशील)
  incomeFamilyMembersCount: number | string;
  incomeLandHectare: string; // हे.आर. जमीन
  hasLand: boolean;
  incomeYears: [string, string, string]; // उदा. ['२०२३', '२०२४', '२०२५']
  incomeRows: IncomeSourceRow[];
  incomePurpose: string; // उदा. 'शैक्षणिक/शासकीय/प्रकरण कामी'

  // पॅन कार्ड (PAN Form 49A / Correction CR-01) फोटो व सही पेस्टिंग
  panFormType?: 'NEW_49A' | 'CORRECTION_CR01';
  panPdfFileName?: string;
  panPdfBytes?: Uint8Array;
  panPage1ImageUrl?: string;
  panPage2ImageUrl?: string;
  panCrossSignEnabled?: boolean;
  panPhoto1X?: number; // X offset percentage
  panPhoto1Y?: number; // Y offset percentage
  panPhoto1Width?: number; // width %
  panPhoto1Height?: number; // height %
  panPhoto2X?: number;
  panPhoto2Y?: number;
  panPhoto2Width?: number;
  panPhoto2Height?: number;
  panSignPage2X?: number;
  panSignPage2Y?: number;
  panSignPage2Width?: number;
  panSignPage2Height?: number;
}
