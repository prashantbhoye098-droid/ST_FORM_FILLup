/**
 * Complete Admin Settings Types for ASSK Portal
 * Controls all text, watermarks, payment methods, branding, and tabs
 */

export interface SubscribedCenter {
  id: string; // e.g. "MSK-1082"
  password: string; // e.g. "Mauli@492"
  centerName: string;
  ownerName: string;
  mobile: string;
  village: string;
  taluka: string;
  district: string;
  plan: 'monthly' | 'quarterly' | 'yearly' | 'lifetime';
  amountPaid: number;
  utrNumber: string;
  registeredAt: string;
  expiresAt: string;
  status: 'active' | 'pending' | 'suspended';
  lastLoginAt?: string;
}

export interface AdminSettings {
  // Authentication
  adminId: string; // Master admin login ID (default: 'admin')
  adminPassword: string; // Master admin password (default: 'mauli@2024')

  // Watermark Settings
  watermark: {
    enabled: boolean;
    text: string; // Permanent: "MAULISERVICES.IN"
    subText: string;
    opacity: number; // 0.1 to 0.6
    color: string; // e.g. '#b91c1c'
    fontSize: number; // in pixels, e.g. 28
    rotation: number; // in degrees, e.g. -30
    antiScreenshotEnabled: boolean; // blocks right click, screen watermark
  };

  // Payment & Monetization Master Control (100% Paid Portal)
  payment: {
    isPaymentSystemActive: boolean; // Master toggle to activate/deactivate all payments
    enforcePaidLogin: boolean; // 100% Paid Gatekeeper: Forces ID/Password login before portal access
    autoApproveNewRegistrations: boolean; // Instantly activate newly purchased ID/Password
    isPayPerPageActive: boolean; // ₹10 / page option
    perPageFee: number; // Default: 10
    isWalletActive: boolean;
    isSubscriptionActive: boolean;
    monthlyPlanPrice: number; // Default: 199
    quarterlyPlanPrice: number; // Default: 499
    yearlyPlanPrice: number; // Default: 1499
    lifetimePlanPrice: number; // Default: 2999
    upiId: string; // Optional custom UPI ID (Default: empty)
    payeeName: string; // Default: 'mauliservices.in'
    customQrCodeUrl: string; // Admin can upload/paste custom QR code image
    allowFreeWatermarkedPrint: boolean; // If false, forces payment before any print

    // Specific Per-PDF Pricing (प्रतेक PDF फाईलचे वेगळे पेमेंट)
    docFees: {
      stCasteFee: number; // अनुसूचित जमाती (ST) जात प्रमाणपत्र व वंशावळ (६ पाने)
      obcScFee: number; // OBC / SC जात प्रमाणपत्र (७ पाने)
      incomeFee: number; // उत्पन्नाचा दाखला अर्ज (प्रपत्र-अ)
      selfDeclFee: number; // १८ विविध शासकीय स्वघोषणापत्र दाखले
      panCardFee: number; // पॅन कार्ड अर्ज (२-पानी फॉर्म)
      krushiFee?: number; // कृषी विभाग फॉर्म्स व संमतीपत्रे
      gharkulFee?: number; // घरकुल व ग्रामपंचायत विभाग (रमाई / शबरी)
      shoksandeshFee?: number; // शोकसंदेश पत्रिका मेकर (A4 B&W)
      resumeFee?: number; // रेझ्युमे / बायोडाटा मेकर (A4 + फोटो)
    };

    // Shop UPI QR Code Option On/Off Toggle (बिगर UTR प्रिंट रोखण्यासाठी)
    enableShopQrPayment: boolean; // चालू असल्यास ग्राहकांना थेट UPI QR कोड पेमेंट पर्याय दिसेल
    requireStrictUtrVerification: boolean; // QR चालू असताना किमान १२-अंकी UTR नंबर सक्तीचा

    // AmPay / MixPay Payment Gateway Toggle (Secret keys live ONLY in server env vars)
    mixpay?: {
      enabled: boolean;
    };

    // Digital / Seva Tools Per-Tool Pricing (० = मोफत, किंवा आपल्या इच्छेनुसार दर)
    toolFeesEnabled?: boolean;
    toolFees?: {
      pvcCropFee: number;
      passportFee: number;
      bgRemoverFee: number;
      photoResizerFee: number;
      pdfCompressFee: number;
      pdfIncreaseFee: number;
      pdfToJpgFee: number;
      jpgToPdfFee: number;
      pdfMergeSplitFee?: number;
      docScannerFee?: number;
      photoSigJoinerFee?: number;
      pdfProFee?: number;
      imageProFee?: number;
      utilitiesFee?: number;
      photoPrintFee?: number;
      creativeStudioFee?: number;
    };
  };

  // Anti-Theft & Anti-Copy Protection
  antiCopy: {
    disableRightClick: boolean;
    disableInspectShortcuts: boolean;
    disableTextSelection: boolean;
  };

  // Branding & Header
  branding: {
    portalTitle: string; // e.g. 'आपले सरकार सेवा केंद्र'
    portalTagline: string; // e.g. 'डिजिटल शासकीय फॉर्म्स व वंशावळ जनरेटर'
    headerBadgeText: string; // e.g. 'पोर्टल २०२४'
    headerLogoText: string; // e.g. 'महा'
    centerName: string;
    centerAddress: string;
    centerContact: string;
    supportWhatsapp: string;
    centerLogoUrl: string;
    asskLogoOption: 'official_assk' | 'custom_uploaded' | 'csc_logo' | 'none';
    customAsskLogoUrl: string;
  };

  // Header Buttons On/Off Toggles
  headerButtons: {
    showDemoButton: boolean;
    showResetButton: boolean;
    showProfilesButton: boolean;
    showWalletButton: boolean;
    showAuthButton: boolean;
    showPageNavigation: boolean;
    showFormSelector: boolean;
  };

  // Top Announcement Banner
  announcement: {
    enabled: boolean;
    message: string;
    type: 'info' | 'warning' | 'success';
  };

  // Tabs & Forms Label Customization
  tabs: {
    // Form Categories
    stFormEnabled: boolean;
    stFormLabel: string;
    obcFormEnabled: boolean;
    obcFormLabel: string;
    incomeFormEnabled: boolean;
    incomeFormLabel: string;
    selfDeclFormEnabled: boolean;
    selfDeclFormLabel: string;
    panFormEnabled: boolean;
    panFormLabel: string;
    krushiFormEnabled?: boolean;
    krushiFormLabel?: string;
    gharkulFormEnabled?: boolean;
    gharkulFormLabel?: string;
    shoksandeshEnabled?: boolean;
    shoksandeshLabel?: string;
    resumeEnabled?: boolean;
    resumeLabel?: string;
    digitalToolsEnabled: boolean;
    digitalToolsLabel: string;

    // Left Tab Titles
    tabCenter: string;
    tabApplicant: string;
    tabFamily: string;
    tabEducation: string;
    tabOther: string;
    tabVanshaval: string;
    tabSignatures: string;
    tabIncome: string;
    tabSelfDecl: string;
    tabPanCard: string;
  };

  // Google AdSense Monetization Settings
  adsense: {
    enabled: boolean;
    publisherId: string; // e.g. "ca-pub-XXXXXXXXXXXXXXXX"
    showTopBanner: boolean;
    showSidebarBanner: boolean;
    showBottomBanner: boolean;
    topAdSlot?: string;
    sidebarAdSlot?: string;
    bottomAdSlot?: string;
  };

  // General Text Overrides dictionary
  textOverrides: {
    governmentTitle: string; // महाराष्ट्र शासन
    affidavitTitle: string; // स्वयं घोषणापत्र
    vanshavalTitle: string; // नमुना ३ (वंशावळ)
    submitButtonText: string;
    printButtonText: string;
  };
}

export const PERMANENT_WATERMARK_TEXT = 'MAULISERVICES.IN';
export const PERMANENT_WATERMARK_SUBTEXT = 'डिजिटल फॉर्म्स, PDF, फोटो व सेवा टूल्स पोर्टल';

export const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  adminId: 'admin',
  adminPassword: '',

  watermark: {
    enabled: true,
    text: PERMANENT_WATERMARK_TEXT,
    subText: PERMANENT_WATERMARK_SUBTEXT,
    opacity: 0.25,
    color: '#b91c1c',
    fontSize: 30,
    rotation: -30,
    antiScreenshotEnabled: true
  },

  payment: {
    isPaymentSystemActive: true, // Always ON by default for all browsers, mobiles, and computers
    enforcePaidLogin: false,
    autoApproveNewRegistrations: true,
    isPayPerPageActive: true,
    perPageFee: 10,
    isWalletActive: false,
    isSubscriptionActive: false,
    monthlyPlanPrice: 199,
    quarterlyPlanPrice: 499,
    yearlyPlanPrice: 1199,
    lifetimePlanPrice: 2999,
    upiId: '',
    payeeName: 'mauliservices.in',
    customQrCodeUrl: '',
    allowFreeWatermarkedPrint: true, // Visitors can preview/print watermarked copy or pay via AmPay for clean PDF
    docFees: {
      stCasteFee: 20,
      obcScFee: 20,
      incomeFee: 10,
      selfDeclFee: 10,
      panCardFee: 15,
      krushiFee: 10,
      gharkulFee: 20,
      shoksandeshFee: 10,
      resumeFee: 10
    },
    enableShopQrPayment: false,
    requireStrictUtrVerification: false,
    mixpay: {
      enabled: true
    },
    toolFeesEnabled: true,
    toolFees: {
      pvcCropFee: 0,
      passportFee: 0,
      bgRemoverFee: 0,
      photoResizerFee: 0,
      pdfCompressFee: 0,
      pdfIncreaseFee: 0,
      pdfToJpgFee: 0,
      jpgToPdfFee: 0,
      pdfMergeSplitFee: 0,
      docScannerFee: 0,
      photoSigJoinerFee: 0,
      pdfProFee: 0,
      imageProFee: 0,
      utilitiesFee: 0,
      photoPrintFee: 0,
      creativeStudioFee: 0
    }
  },

  antiCopy: {
    disableRightClick: false,
    disableInspectShortcuts: false,
    disableTextSelection: false
  },

  branding: {
    portalTitle: 'MAULISERVICES.IN',
    portalTagline: 'डिजिटल फॉर्म्स, PDF, फोटो व सेवा टूल्स पोर्टल',
    headerBadgeText: '',
    headerLogoText: 'M',
    centerName: 'mauliservices.in',
    centerAddress: 'mauliservices.in',
    centerContact: '',
    supportWhatsapp: '9284464660',
    centerLogoUrl: '',
    asskLogoOption: 'official_assk',
    customAsskLogoUrl: ''
  },

  headerButtons: {
    showDemoButton: true,
    showResetButton: true,
    showProfilesButton: true,
    showWalletButton: false,
    showAuthButton: false,
    showPageNavigation: true,
    showFormSelector: true
  },

  announcement: {
    enabled: true,
    message: 'सूचना: सर्व २०२४-२५ सुधारित जात प्रमाणपत्र व उत्पन्नाचे फॉर्म्स उपलब्ध झाले आहेत.',
    type: 'info'
  },

  tabs: {
    stFormEnabled: true,
    stFormLabel: '१. अनुसूचित जमाती (ST) जात प्रमाणपत्र (६ पाने)',
    obcFormEnabled: true,
    obcFormLabel: '२. OBC / SC / VJNT / SBC जात प्रमाणपत्र (७ पाने)',
    incomeFormEnabled: true,
    incomeFormLabel: '३. उत्पन्नाचा दाखला - प्रपत्र-अ (३ वर्षे उत्पन्न)',
    selfDeclFormEnabled: true,
    selfDeclFormLabel: '४. शासकीय स्वयं घोषणापत्र (१८ दाखले)',
    panFormEnabled: true,
    panFormLabel: '५. पॅन कार्ड (PAN) फोटो व सही पेस्ट',
    krushiFormEnabled: true,
    krushiFormLabel: 'कृषी विभाग फॉर्म्स व संमतीपत्रे (७ नमुने)',
    gharkulFormEnabled: true,
    gharkulFormLabel: 'घरकुल व ग्रामपंचायत विभाग (रमाई / शबरी)',
    shoksandeshEnabled: true,
    shoksandeshLabel: 'शोकसंदेश पत्रिका मेकर (A4 · ४/६ ग्रिड)',
    resumeEnabled: true,
    resumeLabel: '९. रेझ्युमे / बायोडाटा मेकर (A4 + फोटो)',
    digitalToolsEnabled: true,
    digitalToolsLabel: 'डिजिटल सेवा केंद्र टूल्स (PVC कार्ड, फोटो, PDF)',

    tabCenter: 'केंद्र व लोगो',
    tabApplicant: '१. अर्जदार',
    tabFamily: '२. कुटुंब व जात',
    tabEducation: '३. शिक्षण व पुरावे',
    tabOther: '४. इतर व पृष्ठ ३',
    tabVanshaval: '५. वंशावळ व नाव बदल',
    tabSignatures: '६. स्वाक्षरी व फोटो',
    tabIncome: '२. ३ वर्षे उत्पन्न तक्ता',
    tabSelfDecl: '२. १६ दाखले निवड',
    tabPanCard: '२. PAN फोटो व सही सेटिंग'
  },

  adsense: {
    enabled: true,
    publisherId: 'ca-pub-7119343724100715',
    showTopBanner: true,
    showSidebarBanner: true,
    showBottomBanner: true,
    topAdSlot: '',
    sidebarAdSlot: '',
    bottomAdSlot: ''
  },

  textOverrides: {
    governmentTitle: 'महाराष्ट्र शासन',
    affidavitTitle: 'स्वयं घोषणापत्र',
    vanshavalTitle: 'नमुना ३ (वंशावळ)',
    submitButtonText: 'जतन करा',
    printButtonText: 'PDF डाउनलोड / प्रिंट'
  }
};
