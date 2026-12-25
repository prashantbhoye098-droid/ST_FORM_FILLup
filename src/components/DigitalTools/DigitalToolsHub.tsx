import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Zap,
  CheckCircle2,
  ArrowLeft,
  Lock
} from 'lucide-react';
import { AdminSettings } from '../../types/admin';
import { ToolLogoIcon } from './ToolLogoIcons';
import { HowToUseDiagram, getToolDiagramConfig } from '../HowToUseDiagram';
import { PvcCardMakerTool } from './PvcCardMakerTool';
import { PassportPhotoMakerTool } from './PassportPhotoMakerTool';
import { BackgroundRemoverTool } from './BackgroundRemoverTool';
import { PhotoResizerTool } from './PhotoResizerTool';
import { PdfCompressorTool } from './PdfCompressorTool';
import { PdfIncreaserTool } from './PdfIncreaserTool';
import { PdfToJpgTool } from './PdfToJpgTool';
import { JpgToPdfTool } from './JpgToPdfTool';
import { PdfMergeSplitTool } from './PdfMergeSplitTool';
import { DocumentScannerTool } from './DocumentScannerTool';
import { PhotoSignatureJoinerTool } from './PhotoSignatureJoinerTool';
import { PdfAdvancedTools, PdfAdvancedMode } from './PdfAdvancedTools';
import { ImageProStudio, ImageProMode } from './ImageProStudio';
import { ConverterUtilitiesStudio, UtilityMode } from './ConverterUtilitiesStudio';
import { PhotoPrintExtrasStudio, PhotoPrintExtraMode } from './PhotoPrintExtrasStudio';
import { CreativeDocsStudio, CreativeDocMode } from './CreativeDocsStudio';
import { AiTranslatorTool } from './AiTranslatorTool';
import { GovDraftSuiteTool } from './GovDraftSuiteTool';
import { BillReceiptMakerTool, RateCardMakerTool } from './BusinessBillingTools';
import { SmartCalculatorsTool, FormChecklistValidatorTool, MarathiTypingTool } from './SmartUtilitiesSuite';

export type DigitalToolType =
  | 'pvc-crop'
  | 'passport'
  | 'photo-sig-joiner'
  | 'doc-scanner'
  | 'bg-remover'
  | 'photo-resizer'
  | 'photo-print-sheet'
  | 'notary-photo'
  | 'joint-photo'
  | 'payment-qr-maker'
  | 'document-album'
  | 'marriage-biodata'
  | 'resume-maker'
  | 'id-card-maker'
  | 'application-maker'
  | 'poster-maker'
  | 'pdf-compress'
  | 'pdf-increase'
  | 'pdf-merge-split'
  | 'pdf-merge-image'
  | 'pdf-crop'
  | 'pdf-page-number'
  | 'pdf-watermark'
  | 'pdf-extract-images'
  | 'pdf-to-jpg'
  | 'jpg-to-pdf'
  | 'pdf-to-text'
  | 'text-to-pdf'
  | 'pdf-unlock'
  | 'pdf-protect'
  | 'img-compress'
  | 'img-convert'
  | 'img-crop'
  | 'img-crop-circle'
  | 'img-rotate'
  | 'img-merge'
  | 'images-to-gif'
  | 'gif-to-images'
  | 'zip-maker'
  | 'zip-extractor'
  | 'barcode-generator'
  | 'password-generator'
  | 'color-extractor'
  | 'ai-translator'
  | 'gov-draft-suite'
  | 'bill-receipt-maker'
  | 'rate-card-maker'
  | 'smart-calculators'
  | 'form-checklist-validator'
  | 'marathi-typing-tool';

type ToolSection = 'seva' | 'photo' | 'creative' | 'pdf' | 'image' | 'utility';
type ToolCategory = 'all' | ToolSection;
type ToolFeeKey = keyof NonNullable<AdminSettings['payment']['toolFees']>;

interface ToolDefinition {
  id: DigitalToolType;
  section: ToolSection;
  name: string;
  sub: string;
  keywords: string;
  feeKey: ToolFeeKey;
}

interface DigitalToolsHubProps {
  initialTool?: DigitalToolType;
  openDirectly?: boolean;
  initialSearch?: string;
  initialSection?: ToolCategory;
  onBackToForms?: () => void;
  onBackToHome?: () => void;
  adminSettings?: AdminSettings;
  unlockedTools?: Record<string, boolean>;
  allToolsUnlocked?: boolean;
  onRequestToolPayment?: (toolId: DigitalToolType, toolName: string, amount: number) => void;
}

const SECTION_META: Record<
  ToolSection,
  {
    title: string;
    subtitle: string;
    barColor: string;
    headerTint: string;
    pedestal: string;
    cardHover: string;
    tabActive: string;
  }
> = {
  seva: {
    title: 'Essential आणि सेवा केंद्र टूल्स',
    subtitle: 'PVC कार्ड, स्कॅनर, पासपोर्ट फोटो, बिल व शासकीय मसुदे',
    barColor: 'bg-blue-600',
    headerTint: 'bg-blue-50/80 dark:bg-blue-950/30 border-blue-200/80 dark:border-blue-800/60',
    pedestal: 'bg-blue-50 dark:bg-blue-950/50',
    cardHover: 'hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50/30 hover:shadow-lg',
    tabActive: 'bg-blue-600 text-white'
  },
  photo: {
    title: 'Photo Print आणि स्मार्ट फोटो टूल्स',
    subtitle: 'बॅकग्राउंड रिमूव्ह, नोटरी फोटो, जॉईंट फोटो व 4×6 प्रिंट शीट',
    barColor: 'bg-emerald-600',
    headerTint: 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200/80 dark:border-emerald-800/60',
    pedestal: 'bg-emerald-50 dark:bg-emerald-950/50',
    cardHover: 'hover:border-emerald-400 dark:hover:border-emerald-500 hover:bg-emerald-50/30 hover:shadow-lg',
    tabActive: 'bg-emerald-600 text-white'
  },
  creative: {
    title: 'Creative Design स्टुडिओ',
    subtitle: 'बायोडेटा, रेझ्युमे CV, ID कार्ड, अर्ज व दुकान पोस्टर',
    barColor: 'bg-purple-600',
    headerTint: 'bg-purple-50/80 dark:bg-purple-950/30 border-purple-200/80 dark:border-purple-800/60',
    pedestal: 'bg-purple-50 dark:bg-purple-950/50',
    cardHover: 'hover:border-purple-400 dark:hover:border-purple-500 hover:bg-purple-50/30 hover:shadow-lg',
    tabActive: 'bg-purple-600 text-white'
  },
  pdf: {
    title: 'Smart PDF टूल्स',
    subtitle: 'कॉम्प्रेस KB, मर्ज, स्प्लिट, क्रॉप, वॉटरमार्क व अनलॉक',
    barColor: 'bg-orange-500',
    headerTint: 'bg-orange-50/85 dark:bg-orange-950/30 border-orange-200/80 dark:border-orange-800/60',
    pedestal: 'bg-orange-50 dark:bg-orange-950/50',
    cardHover: 'hover:border-orange-400 dark:hover:border-orange-500 hover:bg-orange-50/30 hover:shadow-lg',
    tabActive: 'bg-orange-500 text-white'
  },
  image: {
    title: 'Image एडिट व कन्व्हर्ट टूल्स',
    subtitle: 'बॅच कॉम्प्रेस, फॉरमॅट बदल, क्रॉप, सर्कल व कोलाज',
    barColor: 'bg-sky-600',
    headerTint: 'bg-sky-50/80 dark:bg-sky-950/30 border-sky-200/80 dark:border-sky-800/60',
    pedestal: 'bg-sky-50 dark:bg-sky-950/50',
    cardHover: 'hover:border-sky-400 dark:hover:border-sky-500 hover:bg-sky-50/30 hover:shadow-lg',
    tabActive: 'bg-sky-600 text-white'
  },
  utility: {
    title: 'GIF, ZIP व युटिलिटी टूल्स',
    subtitle: 'ट्रान्सलेटर, कॅल्क्युलेटर्स, मराठी टायपिंग, बारकोड व ZIP',
    barColor: 'bg-amber-500',
    headerTint: 'bg-amber-50/85 dark:bg-amber-950/30 border-amber-200/80 dark:border-amber-800/60',
    pedestal: 'bg-amber-50 dark:bg-amber-950/50',
    cardHover: 'hover:border-amber-400 dark:hover:border-amber-500 hover:bg-amber-50/30 hover:shadow-lg',
    tabActive: 'bg-amber-500 text-slate-950'
  }
};

const TOOLS_CATALOG: ToolDefinition[] = [
  // Essential & Seva
  { id: 'doc-scanner', section: 'seva', name: 'AI Document Crop / Scanner', sub: 'मॅजिक फिल्टर, झेरॉक्स व PDF', keywords: 'ai document crop scanner camscanner xerox', feeKey: 'docScannerFee' },
  { id: 'pvc-crop', section: 'seva', name: 'PVC Auto Crop', sub: 'Front व Back स्मार्ट कार्ड', keywords: 'pvc auto crop aadhar pan voter id card', feeKey: 'pvcCropFee' },
  { id: 'passport', section: 'seva', name: 'Passport Photo', sub: '4×6 व A4 फोटो शीट', keywords: 'passport photo sheet print', feeKey: 'passportFee' },
  { id: 'photo-resizer', section: 'seva', name: 'Photo Crop & Resize', sub: 'Pixels व अचूक KB फिक्सर', keywords: 'photo crop resize kb fixer', feeKey: 'photoResizerFee' },
  { id: 'payment-qr-maker', section: 'seva', name: 'Payment Lock QR', sub: 'फिक्स रक्कम UPI QR स्टँडी', keywords: 'payment lock qr upi phonepe gpay paytm', feeKey: 'photoPrintFee' },
  { id: 'document-album', section: 'seva', name: 'Document Album', sub: 'सर्व कागदपत्रे एक PDF अल्बम', keywords: 'document album pdf print pack', feeKey: 'photoPrintFee' },
  { id: 'gov-draft-suite', section: 'seva', name: 'सरकारी मसुदे (Domicile/EWS)', sub: 'रहिवासी, NCL, भाडेकरार व ७/१२', keywords: 'domicile ews ncl non creamy layer rent agreement farmer satbara pikvima varas', feeKey: 'creativeStudioFee' },
  { id: 'bill-receipt-maker', section: 'seva', name: 'Bill / पावती मेकर', sub: 'GST / Non-GST ग्राहक बिल PDF', keywords: 'bill receipt invoice gst paavti shop csc', feeKey: 'creativeStudioFee' },
  { id: 'rate-card-maker', section: 'seva', name: 'सेवा दरपत्रक पोस्टर', sub: 'दुकानाचे A4 रेट कार्ड PNG', keywords: 'rate card poster darpatrak shop price list', feeKey: 'creativeStudioFee' },

  // Photo Print Tools
  { id: 'bg-remover', section: 'photo', name: 'Remove BG', sub: 'White / Blue / Transparent', keywords: 'remove bg background eraser', feeKey: 'bgRemoverFee' },
  { id: 'photo-print-sheet', section: 'photo', name: '4×6 व A4 Photo Print', sub: '4×6 on A4 कट-लाईन्ससह', keywords: 'a4 photo print 4x6 photos on a4 sheet', feeKey: 'photoPrintFee' },
  { id: 'notary-photo', section: 'photo', name: 'Notary Photo Maker', sub: 'गोल नोटरी स्टॅम्प व तारीख', keywords: 'notary photo maker stamp attested', feeKey: 'photoPrintFee' },
  { id: 'joint-photo', section: 'photo', name: 'Joint Photo Maker', sub: 'पती-पत्नी / कुटुंब २-फोटो', keywords: 'joint photo maker couple family kyc pf', feeKey: 'photoPrintFee' },
  { id: 'photo-sig-joiner', section: 'photo', name: 'Photo & Signature Join', sub: 'नाव-तारीख DOP व सही', keywords: 'photo signature dop name date joiner', feeKey: 'photoSigJoinerFee' },

  // Creative Design Studio
  { id: 'resume-maker', section: 'creative', name: 'Pro Resume Maker', sub: '२-कॉलम ATS-फ्रेंडली CV PDF', keywords: 'resume cv maker biodata job', feeKey: 'creativeStudioFee' },
  { id: 'marriage-biodata', section: 'creative', name: 'Marriage Biodata', sub: 'फोटो व बॉर्डरसह विवाह परिचय', keywords: 'marriage biodata maker vivah marathi', feeKey: 'creativeStudioFee' },
  { id: 'id-card-maker', section: 'creative', name: 'Pro ID Maker', sub: 'CR80 PVC ओळखपत्र तयार', keywords: 'pro id card maker school employee', feeKey: 'creativeStudioFee' },
  { id: 'application-maker', section: 'creative', name: 'Application Maker', sub: 'तयार मराठी शासकीय अर्ज', keywords: 'application maker arj leave bank ration', feeKey: 'creativeStudioFee' },
  { id: 'poster-maker', section: 'creative', name: 'Shop Poster Maker', sub: 'दुकानाचे प्रमोशन व WhatsApp पोस्टर', keywords: 'shop poster promotion banner maker', feeKey: 'creativeStudioFee' },

  // Smart PDF Tools
  { id: 'jpg-to-pdf', section: 'pdf', name: 'JPG To PDF', sub: 'फोटो एकत्र करून A4 PDF', keywords: 'jpg png image to pdf convert', feeKey: 'jpgToPdfFee' },
  { id: 'pdf-to-jpg', section: 'pdf', name: 'PDF To JPG', sub: 'पाने हाय-क्वालिटी इमेज करा', keywords: 'pdf to jpg image png convert', feeKey: 'pdfToJpgFee' },
  { id: 'pdf-merge-split', section: 'pdf', name: 'Merge, Split & Delete PDF', sub: 'जोडा, वेगळे करा, फिरवा', keywords: 'merge split delete organize rotate pdf page', feeKey: 'pdfMergeSplitFee' },
  { id: 'pdf-compress', section: 'pdf', name: 'Compress PDF', sub: '50–100 KB पर्यंत कमी करा', keywords: 'compress pdf reduce kb mahadbt', feeKey: 'pdfCompressFee' },
  { id: 'pdf-increase', section: 'pdf', name: 'PDF Size Increaser', sub: 'आवश्यक किमान KB वाढवा', keywords: 'increase pdf size kb', feeKey: 'pdfIncreaseFee' },
  { id: 'pdf-merge-image', section: 'pdf', name: 'Merge PDF & Image', sub: 'PDF आणि फोटो एकत्र जोडा', keywords: 'merge pdf image combine', feeKey: 'pdfProFee' },
  { id: 'pdf-crop', section: 'pdf', name: 'Crop PDF Page', sub: 'बाहेरील मार्जिन कट करा', keywords: 'crop pdf page trim margin', feeKey: 'pdfProFee' },
  { id: 'pdf-page-number', section: 'pdf', name: 'Add Page Number', sub: 'सुबक पान क्रमांक जोडा', keywords: 'add page number pdf', feeKey: 'pdfProFee' },
  { id: 'pdf-watermark', section: 'pdf', name: 'Add Watermark', sub: 'मराठी/इंग्रजी वॉटरमार्क', keywords: 'add watermark stamp pdf', feeKey: 'pdfProFee' },
  { id: 'pdf-extract-images', section: 'pdf', name: 'Extract PDF Images', sub: 'सर्व पाने ZIP मध्ये काढा', keywords: 'extract pdf images zip', feeKey: 'pdfProFee' },
  { id: 'pdf-to-text', section: 'pdf', name: 'PDF to Text / Word', sub: '.TXT व Word (.doc) काढा', keywords: 'pdf to text word doc extract', feeKey: 'pdfProFee' },
  { id: 'text-to-pdf', section: 'pdf', name: 'Text / CSV to PDF', sub: 'मराठी युनिकोड ते A4 PDF', keywords: 'text csv md to pdf unicode', feeKey: 'pdfProFee' },
  { id: 'pdf-unlock', section: 'pdf', name: 'Unlock PDF', sub: 'पासवर्डने लॉक PDF उघडा', keywords: 'unlock pdf remove password aadhar', feeKey: 'pdfProFee' },
  { id: 'pdf-protect', section: 'pdf', name: 'Protect PDF', sub: 'रीड-ओन्ली फ्लॅटन सुरक्षा', keywords: 'protect pdf flatten secure', feeKey: 'pdfProFee' },

  // Image Tools
  { id: 'img-compress', section: 'image', name: 'Compress Image (बॅच)', sub: 'JPG/PNG/WEBP + ZIP', keywords: 'compress image jpg png jpeg webp batch', feeKey: 'imageProFee' },
  { id: 'img-convert', section: 'image', name: 'Image Converter (बॅच)', sub: 'PNG ↔ JPG ↔ WEBP', keywords: 'image converter png to jpg jpg to png webp', feeKey: 'imageProFee' },
  { id: 'img-crop', section: 'image', name: 'Image Crop', sub: 'हवा तेवढा भाग क्रॉप करा', keywords: 'image crop cut', feeKey: 'imageProFee' },
  { id: 'img-crop-circle', section: 'image', name: 'Image Crop Circle', sub: 'गोल DP/लोगो PNG बनवा', keywords: 'image crop circle round avatar', feeKey: 'imageProFee' },
  { id: 'img-rotate', section: 'image', name: 'Image Rotate & Flip', sub: '90° फिरवा किंवा उलटा करा', keywords: 'image rotate flip angle', feeKey: 'imageProFee' },
  { id: 'img-merge', section: 'image', name: 'Image Merge / Collage', sub: 'आडवे, उभे किंवा ग्रिड फोटो', keywords: 'image merge collage join', feeKey: 'imageProFee' },

  // GIF, ZIP & Utility Tools
  { id: 'images-to-gif', section: 'utility', name: 'Images to GIF', sub: 'अॅनिमेटेड .GIF तयार करा', keywords: 'images to gif animation', feeKey: 'utilitiesFee' },
  { id: 'gif-to-images', section: 'utility', name: 'GIF to Images', sub: 'फ्रेम्स वेगळ्या करून ZIP', keywords: 'gif to images frames zip', feeKey: 'utilitiesFee' },
  { id: 'zip-maker', section: 'utility', name: 'ZIP Maker', sub: 'फाईल्सची एक .ZIP बनवा', keywords: 'zip maker archive compress', feeKey: 'utilitiesFee' },
  { id: 'zip-extractor', section: 'utility', name: 'ZIP Extractor', sub: '.ZIP उघडून डाउनलोड करा', keywords: 'zip extractor unzip open', feeKey: 'utilitiesFee' },
  { id: 'barcode-generator', section: 'utility', name: 'Barcode Generator', sub: 'CODE128/EAN13 PNG & SVG', keywords: 'barcode generator code128 ean13', feeKey: 'utilitiesFee' },
  { id: 'password-generator', section: 'utility', name: 'Password Generator', sub: 'अतिसुरक्षित रँडम पासवर्ड', keywords: 'password generator secure random', feeKey: 'utilitiesFee' },
  { id: 'color-extractor', section: 'utility', name: 'Color Extractor', sub: 'फोटोतील HEX/RGB रंग पिकर', keywords: 'color extractor palette hex rgb', feeKey: 'utilitiesFee' },
  { id: 'ai-translator', section: 'utility', name: 'AI मराठी↔इंग्रजी भाषांतर', sub: 'अर्ज सुधारणा व शासकीय भाषा', keywords: 'ai translate marathi english polish grammar', feeKey: 'utilitiesFee' },
  { id: 'smart-calculators', section: 'utility', name: 'स्मार्ट कॅल्क्युलेटर्स', sub: 'वय, गुंठे-एकर व व्याज/EMI', keywords: 'age dob calculator land guntha acre hectare bigha interest emi', feeKey: 'utilitiesFee' },
  { id: 'form-checklist-validator', section: 'utility', name: 'चेकलिस्ट व Validator', sub: 'PAN/आधार/IFSC तपासणी', keywords: 'checklist validator pan aadhaar ifsc mobile pincode verify', feeKey: 'utilitiesFee' },
  { id: 'marathi-typing-tool', section: 'utility', name: 'मराठी टायपिंग पॅड', sub: 'इंग्रजी → मराठी युनिकोड', keywords: 'marathi typing phonetic unicode manglish word', feeKey: 'utilitiesFee' }
];

const CATEGORY_TABS: Array<{ id: ToolCategory; label: string }> = [
  { id: 'all', label: 'सर्व टूल्स' },
  { id: 'seva', label: 'सेवा केंद्र' },
  { id: 'photo', label: 'फोटो प्रिंट' },
  { id: 'creative', label: 'डिझाइन स्टुडिओ' },
  { id: 'pdf', label: 'Smart PDF' },
  { id: 'image', label: 'इमेज टूल्स' },
  { id: 'utility', label: 'GIF / ZIP / इतर' }
];

export const DigitalToolsHub: React.FC<DigitalToolsHubProps> = ({
  initialTool = 'doc-scanner',
  openDirectly = false,
  initialSearch = '',
  initialSection = 'all',
  onBackToForms,
  onBackToHome,
  adminSettings,
  unlockedTools = {},
  allToolsUnlocked = false,
  onRequestToolPayment
}) => {
  const [activeTool, setActiveTool] = useState<DigitalToolType>(initialTool);
  const [categoryFilter, setCategoryFilter] = useState<ToolCategory>(initialSection);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [showWorkspace, setShowWorkspace] = useState(openDirectly);

  useEffect(() => {
    setCategoryFilter(initialSection);
  }, [initialSection]);

  useEffect(() => {
    if (initialSearch) {
      setSearchQuery(initialSearch);
      setShowWorkspace(false);
    }
  }, [initialSearch]);

  // Sync when opening a specific tool from HomePage or returning from AmPay redirect
  useEffect(() => {
    if (openDirectly && initialTool) {
      setActiveTool(initialTool);
      setShowWorkspace(true);
    } else if (initialTool && unlockedTools[initialTool]) {
      setActiveTool(initialTool);
      setShowWorkspace(true);
    }
  }, [initialTool, openDirectly, unlockedTools]);

  const toolPaymentsActive =
    Boolean(adminSettings?.payment?.isPaymentSystemActive) &&
    adminSettings?.payment?.toolFeesEnabled !== false;

  const getToolFee = (tool: ToolDefinition): number => {
    if (!toolPaymentsActive) return 0;
    const raw = adminSettings?.payment?.toolFees?.[tool.feeKey] ?? 0;
    return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
  };

  const filteredBySection = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TOOLS_CATALOG.filter((tool) => {
      if (categoryFilter !== 'all' && tool.section !== categoryFilter) return false;
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.sub.toLowerCase().includes(q) ||
        tool.keywords.includes(q)
      );
    });
  }, [categoryFilter, searchQuery]);

  const sectionsToRender: ToolSection[] =
    categoryFilter === 'all'
      ? ['seva', 'photo', 'creative', 'pdf', 'image', 'utility']
      : [categoryFilter];

  const currentToolMeta = TOOLS_CATALOG.find((t) => t.id === activeTool) || TOOLS_CATALOG[0];
  const currentToolFee = getToolFee(currentToolMeta);
  const isCurrentToolLocked = !allToolsUnlocked && currentToolFee > 0 && !unlockedTools[activeTool];

  const renderActiveTool = () => {
    switch (activeTool) {
      case 'pvc-crop': return <PvcCardMakerTool />;
      case 'passport': return <PassportPhotoMakerTool />;
      case 'photo-sig-joiner': return <PhotoSignatureJoinerTool />;
      case 'doc-scanner': return <DocumentScannerTool />;
      case 'bg-remover': return <BackgroundRemoverTool />;
      case 'photo-resizer': return <PhotoResizerTool />;
      case 'photo-print-sheet':
      case 'notary-photo':
      case 'joint-photo':
      case 'payment-qr-maker':
      case 'document-album':
        return <PhotoPrintExtrasStudio mode={activeTool as PhotoPrintExtraMode} />;
      case 'marriage-biodata':
      case 'resume-maker':
      case 'id-card-maker':
      case 'application-maker':
      case 'poster-maker':
        return <CreativeDocsStudio mode={activeTool as CreativeDocMode} />;
      case 'pdf-compress': return <PdfCompressorTool />;
      case 'pdf-increase': return <PdfIncreaserTool />;
      case 'pdf-merge-split': return <PdfMergeSplitTool />;
      case 'pdf-to-jpg': return <PdfToJpgTool />;
      case 'jpg-to-pdf': return <JpgToPdfTool />;
      case 'pdf-merge-image':
      case 'pdf-crop':
      case 'pdf-page-number':
      case 'pdf-watermark':
      case 'pdf-extract-images':
      case 'pdf-unlock':
      case 'pdf-protect':
      case 'pdf-to-text':
      case 'text-to-pdf':
        return <PdfAdvancedTools mode={activeTool as PdfAdvancedMode} />;
      case 'img-compress':
      case 'img-convert':
      case 'img-crop':
      case 'img-crop-circle':
      case 'img-rotate':
      case 'img-merge':
        return <ImageProStudio mode={activeTool as ImageProMode} />;
      case 'images-to-gif':
      case 'gif-to-images':
      case 'zip-maker':
      case 'zip-extractor':
      case 'barcode-generator':
      case 'password-generator':
      case 'color-extractor':
        return <ConverterUtilitiesStudio mode={activeTool as UtilityMode} />;
      case 'ai-translator': return <AiTranslatorTool />;
      case 'gov-draft-suite': return <GovDraftSuiteTool />;
      case 'bill-receipt-maker': return <BillReceiptMakerTool />;
      case 'rate-card-maker': return <RateCardMakerTool />;
      case 'smart-calculators': return <SmartCalculatorsTool />;
      case 'form-checklist-validator': return <FormChecklistValidatorTool />;
      case 'marathi-typing-tool': return <MarathiTypingTool />;
      default:
        return <DocumentScannerTool />;
    }
  };

  return (
    <div className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-6">
      {/* Top Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
            <span>MAULISERVICES.IN</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{TOOLS_CATALOG.length} प्रोफेशनल टूल्स</span>
            <span aria-hidden="true">·</span>
            <span>१००% ब्राउझरमध्ये सुरक्षित</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            डिजिटल सेवा व क्रिएटिव्ह टूल्स हब
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onBackToHome && (
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>होम पेज</span>
            </button>
          )}
          {showWorkspace && (
            <button
              type="button"
              onClick={() => setShowWorkspace(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>सर्व टूल्स पहा</span>
            </button>
          )}
          {onBackToForms && (
            <button
              type="button"
              onClick={onBackToForms}
              className="px-4 py-2 brand-btn rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              मुख्य डिजिटल फॉर्म्स
            </button>
          )}
        </div>
      </div>

      {/* Category Filter + Live Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto shadow-2xs">
          {CATEGORY_TABS.map((tab) => {
            const isSelected = categoryFilter === tab.id;
            const activeCls =
              tab.id === 'all'
                ? 'bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 shadow-xs'
                : `${SECTION_META[tab.id].tabActive} shadow-xs`;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setCategoryFilter(tab.id);
                  setShowWorkspace(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isSelected
                    ? activeCls
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (e.target.value.trim()) setShowWorkspace(false);
            }}
            placeholder="टूल शोधा (उदा. Notary, Biodata, QR)..."
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Colorful Illustrated Logo Directory (Grouped by Section like Reference Screenshots) */}
      {!showWorkspace && (
        <div className="space-y-8">
          {sectionsToRender.map((sec) => {
            const items = filteredBySection.filter((t) => t.section === sec);
            if (!items.length) return null;
            const sMeta = SECTION_META[sec];
            return (
              <section key={sec} className="space-y-4">
                <div
                  className={`rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 ${sMeta.headerTint}`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${sMeta.barColor}`} aria-hidden="true" />
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
                      {sMeta.title}
                    </h2>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      ({items.length})
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{sMeta.subtitle}</p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
                  {items.map((tool) => {
                    const fee = getToolFee(tool);
                    const isUnlocked = allToolsUnlocked || Boolean(unlockedTools[tool.id]);
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => {
                          setActiveTool(tool.id);
                          setShowWorkspace(true);
                        }}
                        className={`group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-3 py-4.5 flex flex-col items-center justify-center text-center gap-2.5 transition-all duration-150 hover:-translate-y-0.5 cursor-pointer ${sMeta.cardHover}`}
                      >
                        <div
                          className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-transform duration-150 group-hover:scale-105 ${sMeta.pedestal}`}
                        >
                          <ToolLogoIcon toolId={tool.id} className="w-10 h-10" />
                        </div>
                        <div className="space-y-0.5 min-w-0 w-full">
                          <div className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">
                            {tool.name}
                          </div>
                          <div className="text-[10.5px] text-slate-500 dark:text-slate-400 line-clamp-1">
                            {tool.sub}
                          </div>
                          {fee > 0 && (
                            <div className="text-[11px] font-extrabold tabular-nums text-blue-700 dark:text-amber-400 pt-0.5">
                              {isUnlocked ? 'अनलॉक झाले' : `₹${fee}`}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {filteredBySection.length === 0 && (
            <div className="py-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">या शोधाशी जुळणारे टूल सापडले नाही.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('all');
                }}
                className="mt-3 px-4 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-200 bg-indigo-50 dark:bg-indigo-950 hover:bg-indigo-100 dark:hover:bg-indigo-900 rounded-lg cursor-pointer"
              >
                सर्व टूल्स पुन्हा दाखवा
              </button>
            </div>
          )}
        </div>
      )}

      {/* Active Tool Workspace */}
      {showWorkspace && (
        <div className="space-y-4">
          {/* Colorful Marathi Step-by-Step Diagram Box for Active Tool */}
          <HowToUseDiagram
            {...getToolDiagramConfig(activeTool, currentToolMeta.section)}
            defaultOpen={true}
          />

          {currentToolFee > 0 && (allToolsUnlocked || unlockedTools[activeTool]) && (
            <div className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-xl px-4 py-2.5 flex items-center gap-2 text-xs font-semibold text-emerald-900 dark:text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                {currentToolMeta.name} —{' '}
                {allToolsUnlocked
                  ? 'तुमच्या सक्रिय सबस्क्रिप्शन प्लॅनमुळे हे टूल मोफत खुले आहे.'
                  : 'पेमेंट पूर्ण झाले आहे. टूल वापरण्यासाठी खुले आहे.'}
              </span>
            </div>
          )}

          {isCurrentToolLocked ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 sm:p-10 max-w-xl mx-auto text-center space-y-5 shadow-md">
              <div className="w-20 h-20 mx-auto rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center relative">
                <ToolLogoIcon toolId={activeTool} className="w-12 h-12" />
                <div className="absolute -bottom-2 -right-2 w-7 h-7 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center border-2 border-white dark:border-slate-900">
                  <Lock className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">{currentToolMeta.name}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">{currentToolMeta.sub}</p>
              </div>
              <div className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                ₹{currentToolFee}
              </div>
              <button
                type="button"
                onClick={() =>
                  onRequestToolPayment?.(activeTool, currentToolMeta.name, currentToolFee)
                }
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl transition-colors cursor-pointer"
              >
                <Zap className="w-4 h-4 text-amber-300" />
                <span>AmPay ने ₹{currentToolFee} भरून टूल सुरू करा</span>
              </button>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                सुरक्षित ऑनलाईन पेमेंट पूर्ण होताच हे टूल तात्काळ अनलॉक होईल.
              </p>
            </div>
          ) : (
            <div className="text-slate-900">
              {renderActiveTool()}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
