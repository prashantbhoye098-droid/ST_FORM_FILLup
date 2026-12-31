import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Zap,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Clock,
  HelpCircle,
  Lock,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  LayoutGrid,
  ChevronRight,
  FileText,
  Upload,
  SlidersHorizontal,
  Download,
  GripVertical,
  X
} from 'lucide-react';
import { AdminSettings } from '../../types/admin';
import { ToolLogoIcon } from './ToolLogoIcons';
import { HowToUseDiagram, getToolDiagramConfig } from '../HowToUseDiagram';
import { useLanguage } from '../../i18n/LanguageContext';
import { ToolCommandPalette } from './ToolCommandPalette';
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
import { InvitationMakerTool } from './InvitationMakerTool';
import { SignatureCleanerTool } from './SignatureCleanerTool';
import { BondPaperPrinterTool } from './BondPaperPrinterTool';
import { DailyCashbookTool } from './DailyCashbookTool';
import { GovComplaintPackTool } from './GovComplaintPackTool';
import { EnvelopeTokenPrinterTool } from './EnvelopeTokenPrinterTool';
import { PdfSignEditStudio, PdfSignEditMode } from './PdfSignEditStudio';
import { PdfOrganizeProStudio, PdfOrganizeProMode } from './PdfOrganizeProStudio';
import { PdfConvertProStudio, PdfConvertProMode } from './PdfConvertProStudio';
import { ShippingLabelCropperTool, ShippingPlatform } from './ShippingLabelCropperTool';
import { MarathiFontConverterTool } from './MarathiFontConverterTool';
import { FestivalOfferPosterTool } from './FestivalOfferPosterTool';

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
  | 'marathi-typing-tool'
  | 'invitation-maker'
  | 'signature-cleaner'
  | 'bond-paper-printer'
  | 'daily-cashbook'
  | 'gov-complaint-pack'
  | 'envelope-token-printer'
  | 'pdf-merge-compress'
  | 'word-to-pdf'
  | 'excel-to-pdf'
  | 'pdf-to-excel'
  | 'pdf-ocr'
  | 'ppt-to-pdf'
  | 'ppt-viewer'
  | 'epub-to-pdf'
  | 'pdf-to-epub'
  | 'pdf-edit'
  | 'pdf-sign'
  | 'pdf-fill-form'
  | 'pdf-add-image'
  | 'pdf-highlight'
  | 'pdf-redact'
  | 'pdf-verify-sign'
  | 'pdf-rearrange'
  | 'pdf-delete-pages'
  | 'pdf-rotate-pages'
  | 'pdf-page-size'
  | 'pdf-n-up'
  | 'pdf-bates'
  | 'pdf-contrast'
  | 'pdf-bw'
  | 'pdf-word-count'
  | 'pdf-crop-image'
  | 'meesho-label-crop'
  | 'flipkart-label-crop'
  | 'amazon-label-crop'
  | 'font-converter'
  | 'festival-poster-maker';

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
  onRequestToolPayment?: (
    toolId: DigitalToolType,
    toolName: string,
    amount: number,
    postAction?: 'print' | 'pdf' | 'dual' | 'front' | 'back'
  ) => void;
  onResetToolUnlock?: (toolId: DigitalToolType) => void;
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
  { id: 'doc-scanner', section: 'seva', name: 'AI Document Crop / Scanner', sub: 'ऑटो सरळ, ID Front-Back व A4', keywords: 'ai document crop scanner camscanner xerox aadhaar id front back a4 straighten deskew', feeKey: 'docScannerFee' },
  { id: 'pvc-crop', section: 'seva', name: 'PVC Auto Crop', sub: 'Front व Back स्मार्ट कार्ड', keywords: 'pvc auto crop aadhar pan voter id card', feeKey: 'pvcCropFee' },
  { id: 'passport', section: 'seva', name: 'Passport Photo', sub: '4×6 व A4 फोटो शीट', keywords: 'passport photo sheet print', feeKey: 'passportFee' },
  { id: 'photo-resizer', section: 'seva', name: 'Photo Crop & Resize', sub: 'Pixels व अचूक KB फिक्सर', keywords: 'photo crop resize kb fixer', feeKey: 'photoResizerFee' },
  { id: 'payment-qr-maker', section: 'seva', name: 'Payment Lock QR', sub: 'फिक्स रक्कम UPI QR स्टँडी', keywords: 'payment lock qr upi phonepe gpay paytm', feeKey: 'photoPrintFee' },
  { id: 'document-album', section: 'seva', name: 'Document Album', sub: 'सर्व कागदपत्रे एक PDF अल्बम', keywords: 'document album pdf print pack', feeKey: 'photoPrintFee' },
  { id: 'gov-draft-suite', section: 'seva', name: 'सरकारी मसुदे (Domicile/EWS)', sub: 'रहिवासी, NCL, भाडेकरार व ७/१२', keywords: 'domicile ews ncl non creamy layer rent agreement farmer satbara pikvima varas', feeKey: 'creativeStudioFee' },
  { id: 'bill-receipt-maker', section: 'seva', name: 'Bill / पावती मेकर', sub: 'GST / Non-GST ग्राहक बिल PDF', keywords: 'bill receipt invoice gst paavti shop csc', feeKey: 'creativeStudioFee' },
  { id: 'rate-card-maker', section: 'seva', name: 'सेवा दरपत्रक पोस्टर', sub: 'दुकानाचे A4 रेट कार्ड PNG', keywords: 'rate card poster darpatrak shop price list', feeKey: 'creativeStudioFee' },
  { id: 'bond-paper-printer', section: 'seva', name: 'बॉण्ड पेपर प्रिंट सेटअप', sub: '₹१०० / ₹५०० / ई-स्टॅम्प कॅलिब्रेशन', keywords: 'bond stamp paper 100 500 e-stamp affidavit print setup calibration', feeKey: 'creativeStudioFee' },
  { id: 'daily-cashbook', section: 'seva', name: 'स्मार्ट दैनिक कॅशबुक', sub: 'उत्पन्न, खर्च, उधारी वही व WhatsApp', keywords: 'daily cashbook udhar khata ledger account hisob whatsapp', feeKey: 'utilitiesFee' },
  { id: 'gov-complaint-pack', section: 'seva', name: 'RTI व तक्रार अर्ज संच', sub: 'RTI, पोलीस गहाळ, वीजबिल व बँक KYC', keywords: 'rti complaint police missing lost document msedcl vijbil bank kyc', feeKey: 'creativeStudioFee' },
  { id: 'envelope-token-printer', section: 'seva', name: 'टपाल पाकीट व टोकन स्लिप', sub: 'DL/A5 लेबल व ग्राहक जॉब पावती', keywords: 'envelope label post token job slip receipt customer', feeKey: 'creativeStudioFee' },

  // Photo Print Tools
  { id: 'bg-remover', section: 'photo', name: 'Remove BG', sub: 'White / Blue / Transparent', keywords: 'remove bg background eraser', feeKey: 'bgRemoverFee' },
  { id: 'photo-print-sheet', section: 'photo', name: '4×6 व A4 Photo Print', sub: '4×6 on A4 कट-लाईन्ससह', keywords: 'a4 photo print 4x6 photos on a4 sheet', feeKey: 'photoPrintFee' },
  { id: 'notary-photo', section: 'photo', name: 'Notary Photo Maker', sub: 'गोल नोटरी स्टॅम्प व तारीख', keywords: 'notary photo maker stamp attested', feeKey: 'photoPrintFee' },
  { id: 'joint-photo', section: 'photo', name: 'Joint Photo Maker', sub: 'पती-पत्नी / कुटुंब २-फोटो', keywords: 'joint photo maker couple family kyc pf', feeKey: 'photoPrintFee' },
  { id: 'photo-sig-joiner', section: 'photo', name: 'Photo & Signature Join', sub: 'नाव-तारीख DOP व सही', keywords: 'photo signature dop name date joiner', feeKey: 'photoSigJoinerFee' },
  { id: 'signature-cleaner', section: 'photo', name: 'स्वाक्षरी व ठसा क्लीनर', sub: 'Transparent PNG व PAN/SSC KB', keywords: 'signature thumb cleaner transparent png pan mahadbt ssc police bharati sahi', feeKey: 'photoSigJoinerFee' },

  // Creative Design Studio
  { id: 'invitation-maker', section: 'creative', name: 'रंगीत निमंत्रण पत्रिका', sub: 'लग्न, वाढदिवस, बारसे व वास्तूशांती', keywords: 'lagna patrika invitation card wedding birthday engagement naming vastu satyanarayan marathi colorful', feeKey: 'creativeStudioFee' },
  { id: 'resume-maker', section: 'creative', name: 'Pro Resume Maker', sub: '२-कॉलम ATS-फ्रेंडली CV PDF', keywords: 'resume cv maker biodata job', feeKey: 'creativeStudioFee' },
  { id: 'marriage-biodata', section: 'creative', name: 'Marriage Biodata', sub: 'फोटो व बॉर्डरसह विवाह परिचय', keywords: 'marriage biodata maker vivah marathi', feeKey: 'creativeStudioFee' },
  { id: 'id-card-maker', section: 'creative', name: 'Pro ID Maker', sub: 'CR80 PVC ओळखपत्र तयार', keywords: 'pro id card maker school employee', feeKey: 'creativeStudioFee' },
  { id: 'application-maker', section: 'creative', name: 'Application Maker', sub: 'तयार मराठी शासकीय अर्ज', keywords: 'application maker arj leave bank ration', feeKey: 'creativeStudioFee' },
  { id: 'poster-maker', section: 'creative', name: 'Shop Poster Maker', sub: 'दुकानाचे प्रमोशन व WhatsApp पोस्टर', keywords: 'shop poster promotion banner maker', feeKey: 'creativeStudioFee' },
  { id: 'festival-poster-maker', section: 'creative', name: 'सण व ऑफर पोस्टर मेकर', sub: 'दिवाळी, गुढीपाडवा, जयंती व ऑफर', keywords: 'festival offer poster diwali gudhipadwa shivjayanti ambedkar ganesh whatsapp status banner shop', feeKey: 'creativeStudioFee' },

  // Smart PDF Tools — Pro+ Suite
  { id: 'pdf-compress', section: 'pdf', name: 'Compress PDF (Pro+)', sub: '20KB ते 10MB + Keeps Text सर्व एकाच टूलमध्ये', keywords: 'compress pdf keeps text reduce resize kb mb 20kb 25kb 30kb 40kb 50kb 100kb 150kb 200kb 250kb 300kb 400kb 500kb 1mb 2mb 3mb 4mb 5mb 10mb mahadbt', feeKey: 'pdfCompressFee' },
  { id: 'pdf-increase', section: 'pdf', name: 'Increase PDF Size (KB→MB)', sub: '100KB, 500KB, 1MB सुरक्षित वाढवा', keywords: 'increase pdf size kb mb bigger', feeKey: 'pdfIncreaseFee' },
  { id: 'pdf-merge-split', section: 'pdf', name: 'Merge & Split PDF (Pro+)', sub: 'मर्ज, रेंज स्प्लिट, रोटेट व ZIP', keywords: 'merge split extract pages rotate zip pdf', feeKey: 'pdfMergeSplitFee' },
  { id: 'pdf-merge-compress', section: 'pdf', name: 'Merge & Compress PDF', sub: 'एकत्र जोडा आणि अचूक KB मध्ये आणा', keywords: 'merge and compress pdf combine shrink size', feeKey: 'pdfMergeSplitFee' },
  { id: 'pdf-merge-image', section: 'pdf', name: 'Merge PDF & Image', sub: 'PDF आणि फोटो एकत्र जोडा', keywords: 'merge pdf image combine jpg', feeKey: 'pdfProFee' },
  { id: 'jpg-to-pdf', section: 'pdf', name: 'Image / JPG to PDF', sub: 'फोटो एकत्र करून A4 PDF', keywords: 'jpg png image to pdf convert', feeKey: 'jpgToPdfFee' },
  { id: 'pdf-to-jpg', section: 'pdf', name: 'PDF to JPG / PNG (Pro+)', sub: 'HD DPI, रेंज व सर्व पाने ZIP', keywords: 'pdf to jpg image png convert zip dpi', feeKey: 'pdfToJpgFee' },
  { id: 'word-to-pdf', section: 'pdf', name: 'Word to PDF (.docx)', sub: 'ऑफलाईन स्वच्छ Word → PDF', keywords: 'word docx doc odt rtf to pdf convert', feeKey: 'pdfProFee' },
  { id: 'excel-to-pdf', section: 'pdf', name: 'Excel to PDF (.xlsx)', sub: 'सर्व कॉलम एका पानावर बसवून PDF', keywords: 'excel xlsx xls csv to pdf convert', feeKey: 'pdfProFee' },
  { id: 'pdf-to-excel', section: 'pdf', name: 'PDF to Excel (.xlsx)', sub: 'PDF तक्ते थेट Excel मध्ये काढा', keywords: 'pdf to excel xlsx csv table extract', feeKey: 'pdfProFee' },
  { id: 'pdf-to-text', section: 'pdf', name: 'PDF to Text / Word', sub: '.TXT व Word (.doc) काढा', keywords: 'pdf to text word doc extract editable', feeKey: 'pdfProFee' },
  { id: 'text-to-pdf', section: 'pdf', name: 'Text to PDF', sub: 'मराठी युनिकोड ते A4 PDF', keywords: 'text csv md to pdf unicode', feeKey: 'pdfProFee' },
  { id: 'ppt-to-pdf', section: 'pdf', name: 'PowerPoint to PDF', sub: '.pptx स्लाईड्स थेट PDF करा', keywords: 'powerpoint ppt pptx to pdf slides', feeKey: 'pdfProFee' },
  { id: 'ppt-viewer', section: 'pdf', name: 'PPT Viewer (ऑनलाईन)', sub: 'PowerPoint शिवाय स्लाईड्स पहा', keywords: 'ppt pptx viewer present slides online', feeKey: 'pdfProFee' },
  { id: 'epub-to-pdf', section: 'pdf', name: 'EPUB to PDF', sub: 'ई-बुक प्रिंटयोग्य PDF करा', keywords: 'epub to pdf ebook convert', feeKey: 'pdfProFee' },
  { id: 'pdf-to-epub', section: 'pdf', name: 'PDF to EPUB', sub: 'PDF पासून .EPUB ई-बुक बनवा', keywords: 'pdf to epub ebook reader convert', feeKey: 'pdfProFee' },
  { id: 'pdf-ocr', section: 'pdf', name: 'OCR PDF (मराठी/हिंदी/ENG)', sub: 'स्कॅन PDF मधील अक्षरे वाचा', keywords: 'ocr pdf scanned searchable marathi hindi english text', feeKey: 'pdfProFee' },
  { id: 'pdf-word-count', section: 'pdf', name: 'Count Words in PDF', sub: 'शब्द, अक्षरे व वाचन वेळ मोजा', keywords: 'count words characters pdf stats', feeKey: 'pdfProFee' },
  { id: 'pdf-edit', section: 'pdf', name: 'Edit PDF Online (Pro+)', sub: 'मजकूर, सही, फोटो, हायलाईट व रिडॅक्ट', keywords: 'edit pdf online editor text image annotate', feeKey: 'pdfProFee' },
  { id: 'pdf-sign', section: 'pdf', name: 'Sign PDF (स्वाक्षरी)', sub: 'ड्रॉ, टाईप किंवा अपलोड करून सही', keywords: 'sign pdf signature draw type stamp', feeKey: 'pdfProFee' },
  { id: 'pdf-fill-form', section: 'pdf', name: 'Fill PDF Form', sub: 'मजकूर, ✓ टिक, तारीख व सही भरा', keywords: 'fill pdf form checkbox tick text date', feeKey: 'pdfProFee' },
  { id: 'pdf-add-image', section: 'pdf', name: 'Add Image / Stamp to PDF', sub: 'फोटो, लोगो किंवा शिक्का बसवा', keywords: 'add image logo stamp opacity pdf', feeKey: 'pdfProFee' },
  { id: 'pdf-highlight', section: 'pdf', name: 'PDF Highlighter', sub: 'आवडत्या रंगात मजकूर हायलाईट करा', keywords: 'pdf highlighter color mark text', feeKey: 'pdfProFee' },
  { id: 'pdf-redact', section: 'pdf', name: 'PDF Redactor', sub: 'गोपनीय भाग कायमचा काळा करा', keywords: 'pdf redact black out remove sensitive permanent', feeKey: 'pdfProFee' },
  { id: 'pdf-watermark', section: 'pdf', name: 'PDF Watermark', sub: 'मराठी/इंग्रजी वॉटरमार्क स्टॅम्प', keywords: 'add watermark stamp pdf preview', feeKey: 'pdfProFee' },
  { id: 'pdf-verify-sign', section: 'pdf', name: 'Verify Signed PDF', sub: 'स्वाक्षरी चिन्ह व SHA-256 तपासा', keywords: 'verify signed pdf signature hash integrity', feeKey: 'pdfProFee' },
  { id: 'pdf-contrast', section: 'pdf', name: 'PDF Contrast Editor', sub: 'फिकट स्कॅन उजळवा व गडद करा', keywords: 'pdf contrast brighten sharpen faded scan', feeKey: 'pdfProFee' },
  { id: 'pdf-bw', section: 'pdf', name: 'PDF to Black & White', sub: 'ग्रेस्केल किंवा शुद्ध B&W झेरॉक्स', keywords: 'pdf black and white grayscale bw xerox', feeKey: 'pdfProFee' },
  { id: 'pdf-rearrange', section: 'pdf', name: 'Rearrange PDF Pages', sub: 'पानांचा क्रम बदला व सेव्ह करा', keywords: 'rearrange reorder organize pdf pages', feeKey: 'pdfProFee' },
  { id: 'pdf-delete-pages', section: 'pdf', name: 'Delete PDF Pages', sub: 'नको असलेली पाने काढून टाका', keywords: 'delete remove pdf pages', feeKey: 'pdfProFee' },
  { id: 'pdf-rotate-pages', section: 'pdf', name: 'Rotate PDF Pages', sub: 'एकच किंवा सर्व पाने 90° फिरवा', keywords: 'rotate turn pdf pages 90 180', feeKey: 'pdfProFee' },
  { id: 'pdf-crop', section: 'pdf', name: 'Crop PDF Page', sub: 'बाहेरील मार्जिन कट करा', keywords: 'crop pdf page trim margin single', feeKey: 'pdfProFee' },
  { id: 'pdf-crop-image', section: 'pdf', name: 'Crop Image from PDF', sub: 'पानातून फोटो कट करून PNG घ्या', keywords: 'crop image picture from pdf cut png', feeKey: 'pdfProFee' },
  { id: 'pdf-page-size', section: 'pdf', name: 'Change PDF Page Size', sub: 'A4, Letter, Legal, A3 किंवा A5', keywords: 'change pdf page size a4 letter legal a3 a5', feeKey: 'pdfProFee' },
  { id: 'pdf-n-up', section: 'pdf', name: 'Multiple Pages Per Sheet', sub: '2, 4, 6 किंवा 9 पाने एका शीटवर', keywords: 'multiple pages per sheet 2 pages n-up print', feeKey: 'pdfProFee' },
  { id: 'pdf-page-number', section: 'pdf', name: 'Add Page Number', sub: 'सुबक पान क्रमांक जोडा', keywords: 'add page number pdf style position', feeKey: 'pdfProFee' },
  { id: 'pdf-bates', section: 'pdf', name: 'Bates Numbering PDF', sub: 'कोर्ट व लीगल कामासाठी Bates क्र.', keywords: 'bates numbering pdf legal prefix start number', feeKey: 'pdfProFee' },
  { id: 'pdf-extract-images', section: 'pdf', name: 'Extract PDF Images', sub: 'सर्व पाने ZIP मध्ये काढा', keywords: 'extract pdf images zip', feeKey: 'pdfProFee' },
  { id: 'pdf-unlock', section: 'pdf', name: 'Unlock PDF', sub: 'पासवर्डने लॉक PDF उघडा', keywords: 'unlock pdf remove password aadhar', feeKey: 'pdfProFee' },
  { id: 'pdf-protect', section: 'pdf', name: 'Protect PDF', sub: 'रीड-ओन्ली फ्लॅटन सुरक्षा', keywords: 'protect pdf password flatten secure', feeKey: 'pdfProFee' },
  { id: 'meesho-label-crop', section: 'pdf', name: 'Meesho Label Cropper', sub: '4×6 थर्मल किंवा A4 वर ४ लेबल्स', keywords: 'meesho shipping label cropper thermal 4x6 a4', feeKey: 'pdfProFee' },
  { id: 'flipkart-label-crop', section: 'pdf', name: 'Flipkart Label Cropper', sub: 'अमर्यादित साईज Flipkart लेबल्स', keywords: 'flipkart shipping label cropper thermal 4x6 a4', feeKey: 'pdfProFee' },
  { id: 'amazon-label-crop', section: 'pdf', name: 'Amazon Label Cropper', sub: 'Easy/Self Ship 4×6 + इनव्हॉईस वगळा', keywords: 'amazon easy ship self ship label cropper 4x6 invoice', feeKey: 'pdfProFee' },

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
  { id: 'marathi-typing-tool', section: 'utility', name: 'मराठी टायपिंग पॅड', sub: 'इंग्रजी → मराठी युनिकोड', keywords: 'marathi typing phonetic unicode manglish word', feeKey: 'utilitiesFee' },
  { id: 'font-converter', section: 'utility', name: 'मराठी फॉन्ट कन्व्हर्टर', sub: 'KrutiDev / ShreeLipi ↔ Unicode', keywords: 'font converter krutidev shreelipi unicode devlys ism marathi hindi mangal dtp', feeKey: 'utilitiesFee' }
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

const FAVORITES_STORAGE_KEY = 'mauli_favorite_tools_v1';
const RECENT_STORAGE_KEY = 'mauli_recent_tools_v1';
const DEFAULT_FAVORITES: DigitalToolType[] = ['doc-scanner', 'pvc-crop', 'passport', 'pdf-compress'];

/** Editors whose controls live in a popup drawer / bottom-sheet
 *  (their `.studio-control-panel` becomes the popup surface). */
const POPUP_EDIT_TOOLS: ReadonlySet<DigitalToolType> = new Set([
  'doc-scanner',
  'pdf-compress',
  'passport',
  'pvc-crop',
  'signature-cleaner',
  'photo-resizer'
]);

const NEXT_STEP_MAP: Partial<Record<DigitalToolType, DigitalToolType[]>> = {
  'doc-scanner': ['pdf-compress', 'jpg-to-pdf', 'pvc-crop'],
  'pvc-crop': ['doc-scanner', 'passport', 'bill-receipt-maker'],
  passport: ['bg-remover', 'photo-sig-joiner', 'photo-print-sheet'],
  'bg-remover': ['passport', 'photo-resizer', 'id-card-maker'],
  'photo-resizer': ['photo-sig-joiner', 'jpg-to-pdf', 'pdf-compress'],
  'photo-sig-joiner': ['photo-resizer', 'signature-cleaner', 'pdf-compress'],
  'pdf-compress': ['pdf-merge-split', 'pdf-protect', 'pdf-to-jpg'],
  'pdf-merge-split': ['pdf-compress', 'pdf-page-number', 'pdf-watermark'],
  'jpg-to-pdf': ['pdf-compress', 'pdf-merge-split', 'document-album'],
  'pdf-to-jpg': ['img-compress', 'pvc-crop', 'jpg-to-pdf'],
  'marriage-biodata': ['invitation-maker', 'pdf-compress', 'bill-receipt-maker'],
  'resume-maker': ['application-maker', 'photo-resizer', 'pdf-compress'],
  'bill-receipt-maker': ['daily-cashbook', 'rate-card-maker', 'payment-qr-maker']
};

function loadStoredToolIds(key: string, fallback: DigitalToolType[], max = 6): DigitalToolType[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return fallback;
    const valid = new Set(TOOLS_CATALOG.map((item) => item.id));
    const cleaned = parsed.filter((id): id is DigitalToolType => valid.has(id)).slice(0, max);
    return cleaned.length > 0 ? cleaned : fallback;
  } catch {
    return fallback;
  }
}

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
  onRequestToolPayment,
  onResetToolUnlock
}) => {
  const { t } = useLanguage();
  const [activeTool, setActiveTool] = useState<DigitalToolType>(initialTool);
  const [categoryFilter, setCategoryFilter] = useState<ToolCategory>(initialSection);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [showWorkspace, setShowWorkspace] = useState(openDirectly);
  const [showGuide, setShowGuide] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [isMobileRailOpen, setIsMobileRailOpen] = useState(false);
  const [railSearch, setRailSearch] = useState('');
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isEditPopupOpen, setIsEditPopupOpen] = useState(false);
  const editPopupTriggerRef = useRef<HTMLButtonElement | null>(null);
  const editPopupCloseRef = useRef<HTMLButtonElement | null>(null);
  const editPopupChromeRef = useRef<HTMLDivElement | null>(null);
  // Draggable popup position (null = default right drawer / bottom sheet).
  // Remembered while the same tool session continues; reset on tool change.
  const [editPopupPos, setEditPopupPos] = useState<{ x: number; y: number } | null>(null);
  const editPopupDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    width: number;
  } | null>(null);

  const clampEditPopupPos = useCallback((x: number, y: number, width: number) => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (vw < 768) {
      // Mobile bottom-sheet: vertical drag only.
      return { x: 0, y: Math.min(Math.max(56, y), Math.max(56, vh - 180)) };
    }
    return {
      x: Math.min(Math.max(0, x), Math.max(0, vw - width)),
      y: Math.min(Math.max(0, y), Math.max(0, vh - 84))
    };
  }, []);

  const handleEditPopupPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if ((e.target as HTMLElement).closest('button')) return;
      const rect = editPopupChromeRef.current?.getBoundingClientRect();
      if (!rect) return;
      editPopupDragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        originX: rect.left,
        originY: rect.top,
        width: rect.width
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    []
  );

  const handleEditPopupPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = editPopupDragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      setEditPopupPos(
        clampEditPopupPos(
          drag.originX + (e.clientX - drag.startX),
          drag.originY + (e.clientY - drag.startY),
          drag.width
        )
      );
    },
    [clampEditPopupPos]
  );

  const handleEditPopupPointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = editPopupDragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      editPopupDragRef.current = null;
      // Mobile: dragging the sheet far down dismisses it.
      if (window.innerWidth < 768 && e.clientY > window.innerHeight * 0.78) {
        setIsEditPopupOpen(false);
        setEditPopupPos(null);
      }
    },
    []
  );
  const [favoriteIds, setFavoriteIds] = useState<DigitalToolType[]>(() =>
    loadStoredToolIds(FAVORITES_STORAGE_KEY, DEFAULT_FAVORITES, 4)
  );
  const [recentIds, setRecentIds] = useState<DigitalToolType[]>(() =>
    loadStoredToolIds(RECENT_STORAGE_KEY, [], 6)
  );

  const sectionLabels: Record<ToolSection, { title: string; subtitle: string }> = {
    seva: { title: t.toolsHub.sections.sevaTitle, subtitle: t.toolsHub.sections.sevaSub },
    photo: { title: t.toolsHub.sections.photoTitle, subtitle: t.toolsHub.sections.photoSub },
    creative: { title: t.toolsHub.sections.creativeTitle, subtitle: t.toolsHub.sections.creativeSub },
    pdf: { title: t.toolsHub.sections.pdfTitle, subtitle: t.toolsHub.sections.pdfSub },
    image: { title: t.toolsHub.sections.imageTitle, subtitle: t.toolsHub.sections.imageSub },
    utility: { title: t.toolsHub.sections.utilityTitle, subtitle: t.toolsHub.sections.utilitySub }
  };

  const recordRecentTool = useCallback((id: DigitalToolType) => {
    setRecentIds((prev) => {
      const next = [id, ...prev.filter((item) => item !== id)].slice(0, 6);
      try {
        localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  }, []);

  const openTool = useCallback(
    (id: DigitalToolType) => {
      setActiveTool(id);
      setShowWorkspace(true);
      setShowGuide(false);
      setIsMobileRailOpen(false);
      recordRecentTool(id);
    },
    [recordRecentTool]
  );

  const toggleFavorite = useCallback((id: DigitalToolType) => {
    setFavoriteIds((prev) => {
      let next: DigitalToolType[];
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev;
        next = prev.filter((item) => item !== id);
      } else {
        next = prev.length >= 4 ? [...prev.slice(1), id] : [...prev, id];
      }
      try {
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Popup editing panel: close whenever the tool/workspace changes
  useEffect(() => {
    setIsEditPopupOpen(false);
    setEditPopupPos(null);
  }, [activeTool, showWorkspace]);

  // Publish drag position as CSS vars so both the chrome header and the
  // tool's own .studio-control-panel (different DOM branches) move together.
  useEffect(() => {
    const root = document.documentElement;
    const vars = ['--ep-left', '--ep-right', '--ep-top', '--ep-panel-top', '--ep-panel-height', '--ep-bottom'];
    if (!editPopupPos) {
      vars.forEach((v) => root.style.removeProperty(v));
      return;
    }
    const apply = () => {
      const vh = window.innerHeight;
      const panelTop = editPopupPos.y + 60;
      root.style.setProperty('--ep-left', `${editPopupPos.x}px`);
      root.style.setProperty('--ep-right', 'auto');
      root.style.setProperty('--ep-top', `${editPopupPos.y}px`);
      root.style.setProperty('--ep-panel-top', `${panelTop}px`);
      root.style.setProperty('--ep-panel-height', `${Math.max(180, vh - panelTop - 10)}px`);
      root.style.setProperty('--ep-bottom', 'auto');
    };
    apply();
    window.addEventListener('resize', apply);
    return () => {
      window.removeEventListener('resize', apply);
      vars.forEach((v) => root.style.removeProperty(v));
    };
  }, [editPopupPos]);

  useEffect(() => {
    if (!isEditPopupOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsEditPopupOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    editPopupCloseRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      editPopupTriggerRef.current?.focus();
    };
  }, [isEditPopupOpen]);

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
      recordRecentTool(initialTool);
    } else if (initialTool && unlockedTools[initialTool]) {
      setActiveTool(initialTool);
      setShowWorkspace(true);
      recordRecentTool(initialTool);
    }
  }, [initialTool, openDirectly, unlockedTools, recordRecentTool]);

  const toolPaymentsActive =
    Boolean(adminSettings?.payment?.isPaymentSystemActive) &&
    adminSettings?.payment?.toolFeesEnabled !== false;

  const getToolFee = useCallback(
    (tool: ToolDefinition): number => {
      if (!toolPaymentsActive) return 0;
      const raw = adminSettings?.payment?.toolFees?.[tool.feeKey] ?? 0;
      return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
    },
    [adminSettings?.payment?.toolFees, toolPaymentsActive]
  );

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

  const currentToolMeta = TOOLS_CATALOG.find((item) => item.id === activeTool) || TOOLS_CATALOG[0];
  const currentToolFee = getToolFee(currentToolMeta);
  const isCurrentToolLocked =
    !allToolsUnlocked && currentToolFee > 0 && !unlockedTools[activeTool];
  const isCurrentPinned = favoriteIds.includes(activeTool);
  const hasPopupEditor = POPUP_EDIT_TOOLS.has(activeTool) && !isCurrentToolLocked;

  const paletteTools = useMemo(
    () =>
      TOOLS_CATALOG.map((item) => ({
        id: item.id,
        sectionLabel: t.toolsHub.tabs[item.section],
        name: item.name,
        sub: item.sub,
        keywords: item.keywords,
        fee: getToolFee(item),
        isUnlocked: allToolsUnlocked || Boolean(unlockedTools[item.id])
      })),
    [allToolsUnlocked, getToolFee, t.toolsHub.tabs, unlockedTools]
  );

  const recentToolsList = useMemo(
    () =>
      recentIds
        .map((id) => TOOLS_CATALOG.find((item) => item.id === id))
        .filter((item): item is ToolDefinition => Boolean(item)),
    [recentIds]
  );

  const favoriteToolsList = useMemo(
    () =>
      favoriteIds
        .map((id) => TOOLS_CATALOG.find((item) => item.id === id))
        .filter((item): item is ToolDefinition => Boolean(item)),
    [favoriteIds]
  );

  const railTools = useMemo(() => {
    const q = railSearch.trim().toLowerCase();
    if (!q) {
      return TOOLS_CATALOG.filter((item) => item.section === currentToolMeta.section);
    }
    return TOOLS_CATALOG.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.sub.toLowerCase().includes(q) ||
        item.keywords.includes(q)
    ).slice(0, 20);
  }, [currentToolMeta.section, railSearch]);

  const nextStepTools = useMemo(() => {
    const mapped = NEXT_STEP_MAP[activeTool];
    const fallbackIds = TOOLS_CATALOG.filter(
      (item) => item.section === currentToolMeta.section && item.id !== activeTool
    )
      .slice(0, 3)
      .map((item) => item.id);
    const ids = mapped || fallbackIds;
    return ids
      .map((id) => TOOLS_CATALOG.find((item) => item.id === id))
      .filter((item): item is ToolDefinition => Boolean(item))
      .filter((item) => item.id !== activeTool);
  }, [activeTool, currentToolMeta.section]);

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
      case 'pdf-merge-split': return <PdfMergeSplitTool initialMode="merge" />;
      case 'pdf-merge-compress': return <PdfMergeSplitTool initialMode="merge-compress" />;
      case 'pdf-to-jpg': return <PdfToJpgTool />;
      case 'jpg-to-pdf': return <JpgToPdfTool />;
      case 'pdf-edit':
      case 'pdf-sign':
      case 'pdf-fill-form':
      case 'pdf-add-image':
      case 'pdf-highlight':
      case 'pdf-redact':
      case 'pdf-verify-sign':
        return <PdfSignEditStudio mode={activeTool as PdfSignEditMode} />;
      case 'pdf-rearrange':
      case 'pdf-delete-pages':
      case 'pdf-rotate-pages':
      case 'pdf-page-size':
      case 'pdf-n-up':
      case 'pdf-bates':
      case 'pdf-contrast':
      case 'pdf-bw':
      case 'pdf-word-count':
      case 'pdf-crop-image':
        return <PdfOrganizeProStudio mode={activeTool as PdfOrganizeProMode} />;
      case 'word-to-pdf':
      case 'excel-to-pdf':
      case 'pdf-to-excel':
      case 'pdf-ocr':
      case 'ppt-to-pdf':
      case 'ppt-viewer':
      case 'epub-to-pdf':
      case 'pdf-to-epub':
        return <PdfConvertProStudio mode={activeTool as PdfConvertProMode} />;
      case 'meesho-label-crop': return <ShippingLabelCropperTool platform={'meesho' as ShippingPlatform} />;
      case 'flipkart-label-crop': return <ShippingLabelCropperTool platform={'flipkart' as ShippingPlatform} />;
      case 'amazon-label-crop': return <ShippingLabelCropperTool platform={'amazon' as ShippingPlatform} />;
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
      case 'invitation-maker': return <InvitationMakerTool />;
      case 'signature-cleaner': return <SignatureCleanerTool />;
      case 'bond-paper-printer': return <BondPaperPrinterTool />;
      case 'daily-cashbook': return <DailyCashbookTool />;
      case 'gov-complaint-pack': return <GovComplaintPackTool />;
      case 'envelope-token-printer': return <EnvelopeTokenPrinterTool />;
      case 'font-converter': return <MarathiFontConverterTool />;
      case 'festival-poster-maker': return <FestivalOfferPosterTool />;
      default:
        return <DocumentScannerTool />;
    }
  };

  return (
    <div
      className={`mauli-tools-studio w-full mx-auto px-2.5 sm:px-5 lg:px-6 ${showWorkspace ? 'py-2.5 sm:py-3 space-y-3' : 'py-4 sm:py-6 space-y-5'} ${
        showWorkspace ? 'max-w-[1620px]' : 'max-w-[1380px]'
      }`}
    >
      {/* Quick-Jump Command Palette (Ctrl+K) */}
      <ToolCommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        tools={paletteTools}
        recentIds={recentIds}
        favoriteIds={favoriteIds}
        onSelectTool={openTool}
      />

      {/* DIRECTORY VIEW — Editorial Pro Studio Catalog */}
      {!showWorkspace && (
        <div className="space-y-6">
          {/* Sahyadri Navy Studio Header */}
          <div className="brand-hero studio-hero relative overflow-hidden rounded-[28px] border border-white/10 p-5 sm:p-8 text-white shadow-[0_30px_70px_-32px_rgba(8,20,38,0.9)]">
            <div className="hero-architectural-grid absolute inset-0 pointer-events-none" aria-hidden="true" />
            <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-xs text-amber-300/90 font-medium">
                  <span>mauliservices.in</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{TOOLS_CATALOG.length} {t.toolsHub.proTools}</span>
                  <span aria-hidden="true">·</span>
                  <span>{t.toolsHub.safeBrowser}</span>
                </div>
                <h1 className="font-editorial text-[clamp(1.7rem,3.4vw,2.6rem)] font-black tracking-tight text-white [text-wrap:balance]">
                  {t.toolsHub.title}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsPaletteOpen(true)}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/15 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5 text-amber-300" />
                  <span>त्वरित शोधा</span>
                  <span className="hidden sm:inline font-mono text-[10px] text-white/60 border border-white/20 rounded px-1.5 py-0.5">
                    Ctrl+K
                  </span>
                </button>
                {onBackToHome && (
                  <button
                    type="button"
                    onClick={onBackToHome}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/15 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{t.toolsHub.homeBtn}</span>
                  </button>
                )}
                {onBackToForms && (
                  <button
                    type="button"
                    onClick={onBackToForms}
                    className="px-4 py-2.5 min-h-[42px] bg-orange-600 hover:bg-orange-500 text-white rounded-xl text-xs font-bold shadow-[0_10px_24px_-10px_rgba(249,115,22,0.95)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t.toolsHub.formsBtn}
                  </button>
                )}
              </div>
            </div>

            {/* Live Search + Category Filter Integrated cleanly */}
            <div className="relative mt-5 pt-5 border-t border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {CATEGORY_TABS.map((tab) => {
                  const isSelected = categoryFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCategoryFilter(tab.id)}
                      className={`px-4 py-2 min-h-[40px] rounded-full text-xs sm:text-[13px] font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer border border-white/10 ${
                        isSelected
                          ? 'bg-gradient-to-r from-orange-500 to-amber-400 text-white shadow-[0_10px_24px_-10px_rgba(249,115,22,0.95)]'
                          : 'text-slate-200 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {t.toolsHub.tabs[tab.id]}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full md:w-72 shrink-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.toolsHub.searchPlaceholder}
                  className="w-full pl-10 pr-3 py-3 min-h-[48px] text-sm sm:text-base bg-white/95 backdrop-blur text-slate-900 placeholder:text-slate-500 font-semibold border border-white/50 rounded-2xl shadow-[0_18px_40px_-18px_rgba(0,0,0,0.65)] focus:outline-none focus:ring-4 focus:ring-orange-500/40"
                />
              </div>
            </div>
          </div>

          {/* Recent Used Quick Launch Row (only when operator has real history and no search active) */}
          {recentToolsList.length > 0 && !searchQuery.trim() && categoryFilter === 'all' && (
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <Clock className="w-3.5 h-3.5" />
                <span>अलीकडे वापरलेली टूल्स</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {recentToolsList.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => openTool(tool.id)}
                    className="mauli-tool-card studio-tool-card group flex items-center gap-3 p-3.5 min-h-[64px] rounded-[20px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-orange-400 dark:hover:border-orange-400/70 transition-all text-left cursor-pointer"
                  >
                    <ToolLogoIcon toolId={tool.id} className="w-8 h-8 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[12px] font-bold text-slate-900 dark:text-slate-100 truncate">
                        {tool.name}
                      </div>
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                        {tool.sub}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Hairline-Organized Tool Directory */}
          <div className="space-y-8">
            {sectionsToRender.map((sec) => {
              const items = filteredBySection.filter((item) => item.section === sec);
              if (!items.length) return null;
              return (
                <section key={sec} className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 pb-2.5 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-baseline gap-2.5">
                      <h2 className="font-editorial text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                        {sectionLabels[sec].title}
                      </h2>
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                        {items.length}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {sectionLabels[sec].subtitle}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {sec === 'seva' && onBackToForms && !searchQuery.trim() && (
                      <button
                        type="button"
                        onClick={onBackToForms}
                        className="group bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 rounded-xl border border-slate-900 dark:border-amber-300 hover:bg-slate-800 dark:hover:bg-amber-300 transition-colors flex items-center gap-3 p-3.5 text-left min-w-0 cursor-pointer"
                      >
                        <div className="w-11 h-11 rounded-xl bg-amber-400/20 dark:bg-slate-950/15 border border-amber-400/40 dark:border-slate-950/20 flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                          <FileText className="w-5 h-5 text-amber-300 dark:text-slate-950" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="text-[13px] font-bold truncate">
                            View Forms
                          </div>
                          <div className="text-[11px] text-slate-300 dark:text-slate-800 truncate">
                            सर्व शासकीय व अर्ज फॉर्म्स पहा
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-amber-300 dark:text-slate-950 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                      </button>
                    )}
                    {items.map((tool) => {
                      const fee = getToolFee(tool);
                      const isUnlocked = allToolsUnlocked || Boolean(unlockedTools[tool.id]);
                      const pinned = favoriteIds.includes(tool.id);
                      return (
                        <div
                          key={tool.id}
                          className="mauli-tool-card studio-tool-card group relative bg-white dark:bg-slate-900 rounded-[22px] border border-slate-200 dark:border-slate-800 hover:border-orange-400 dark:hover:border-orange-400/70 transition-all flex items-center"
                        >
                          <button
                            type="button"
                            onClick={() => openTool(tool.id)}
                            className="flex-1 flex items-center gap-3.5 p-4 text-left min-w-0 cursor-pointer min-h-[76px]"
                          >
                            <div className="studio-icon-tile w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-50 via-white to-amber-100 dark:from-orange-500/15 dark:via-slate-800 dark:to-amber-500/10 border border-orange-100 dark:border-orange-400/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_22px_-14px_rgba(249,115,22,0.8)] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                              <ToolLogoIcon toolId={tool.id} className="w-7 h-7" />
                            </div>
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                                {tool.name}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                {tool.sub}
                              </div>
                              {fee > 0 && (
                                <div className="inline-flex w-fit items-center rounded-full bg-orange-50 dark:bg-orange-500/10 border border-orange-100 dark:border-orange-400/20 px-2 py-0.5 text-[11px] font-extrabold tabular-nums text-orange-700 dark:text-amber-300">
                                  {isUnlocked ? t.toolsHub.unlocked : `₹${fee}`}
                                </div>
                              )}
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleFavorite(tool.id)}
                            title={pinned ? 'होम डेस्कवरून काढा' : 'होम डेस्कवर पिन करा'}
                            aria-label={pinned ? 'होम डेस्कवरून काढा' : 'होम डेस्कवर पिन करा'}
                            className={`mr-2.5 p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                              pinned
                                ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/50'
                                : 'text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            <Bookmark className={`w-3.5 h-3.5 ${pinned ? 'fill-amber-500' : ''}`} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}

            {filteredBySection.length === 0 && (
              <div className="py-14 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{t.toolsHub.notFound}</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCategoryFilter('all');
                  }}
                  className="mt-3 px-4 py-2.5 min-h-[42px] text-xs font-bold text-white bg-orange-600 hover:bg-orange-500 rounded-xl cursor-pointer"
                >
                  {t.toolsHub.showAllAgain}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ACTIVE TOOL PRO STUDIO WORKSPACE */}
      {showWorkspace && (
        <div className="studio-workspace space-y-2.5">
          {/* Sleek Sahyadri Navy Studio Top Bar */}
          <div className="studio-workspace-topbar brand-hero studio-hero rounded-[20px] border border-white/10 px-3 sm:px-4 py-2.5 shadow-[0_24px_55px_-30px_rgba(8,20,38,0.95)] text-white flex flex-wrap items-center justify-between gap-3">
            {/* Left: Back + Breadcrumb + Active Tool Identity */}
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setShowWorkspace(false)}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                title={t.toolsHub.allToolsBtn}
              >
                <LayoutGrid className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden sm:inline">{t.toolsHub.allToolsBtn}</span>
              </button>

              <ChevronRight className="w-3.5 h-3.5 text-white/35 shrink-0 hidden sm:block" />

              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white/95 flex items-center justify-center shrink-0">
                  <ToolLogoIcon toolId={activeTool} className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10.5px] text-amber-300/90 font-medium truncate">
                    {t.toolsHub.tabs[currentToolMeta.section]} · mauliservices.in
                  </div>
                  <h1 className="text-sm sm:text-base font-bold text-white truncate leading-tight">
                    {currentToolMeta.name}
                  </h1>
                  <div className="hidden sm:flex items-center gap-2 mt-0.5 min-w-0">
                    <span className="text-[11px] text-slate-300 truncate">{currentToolMeta.sub}</span>
                    {currentToolFee > 0 ? (
                      <span className="shrink-0 text-[10px] font-extrabold tabular-nums px-1.5 py-0.5 rounded-full bg-orange-500/20 text-amber-300 border border-orange-400/30">₹{currentToolFee}</span>
                    ) : (
                      <span className="shrink-0 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">मोफत</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Studio Controls */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsPaletteOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                title="दुसऱ्या टूलवर जा (Ctrl+K)"
              >
                <Search className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden md:inline">टूल बदला</span>
                <span className="hidden lg:inline font-mono text-[10px] text-white/60 border border-white/20 rounded px-1">
                  Ctrl+K
                </span>
              </button>

              <button
                type="button"
                onClick={() => toggleFavorite(activeTool)}
                className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                  isCurrentPinned
                    ? 'bg-amber-400/20 border-amber-400/50 text-amber-300'
                    : 'bg-white/10 border-white/10 text-slate-200 hover:bg-white/20'
                }`}
                title={isCurrentPinned ? 'होम डेस्कवरून काढा' : 'होम डेस्कवर पिन करा'}
                aria-label={isCurrentPinned ? 'होम डेस्कवरून काढा' : 'होम डेस्कवर पिन करा'}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isCurrentPinned ? 'fill-amber-300' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => setShowGuide((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  showGuide
                    ? 'bg-gradient-to-r from-orange-500 to-amber-400 text-white shadow-[0_10px_24px_-10px_rgba(249,115,22,0.95)]'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
                title="वापरण्याची सोपी माहिती"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">मार्गदर्शक</span>
              </button>

              <button
                type="button"
                onClick={() => setIsFocusMode((v) => !v)}
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                title={isFocusMode ? 'साईडबार पुन्हा दाखवा' : 'फुल स्क्रीन फोकस मोड'}
              >
                {isFocusMode ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5 text-amber-300" />
                    <span>साईडबार</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5 text-amber-300" />
                    <span>फोकस मोड</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsMobileRailOpen((v) => !v)}
                className="xl:hidden p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                aria-label="इतर टूल्स"
                title="इतर टूल्स"
              >
                {isMobileRailOpen ? (
                  <PanelLeftClose className="w-4 h-4" />
                ) : (
                  <PanelLeftOpen className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Studio workflow steps (visual guide to the existing flow) */}
          <div className="studio-steps-strip flex items-center gap-2 sm:gap-3 rounded-[16px] border border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 backdrop-blur px-3 sm:px-4 py-1.5 shadow-[0_16px_38px_-30px_rgba(8,20,38,0.6)]" aria-label="कामाची पद्धत">
            {[
              { icon: Upload, label: '१ · अपलोड', hint: 'फाईल निवडा' },
              { icon: SlidersHorizontal, label: '२ · एडिट', hint: 'सेटिंग्ज तपासा' },
              { icon: Download, label: '३ · डाउनलोड / प्रिंट', hint: 'आउटपुट मिळवा' }
            ].map((step, i) => (
              <React.Fragment key={step.label}>
                {i > 0 && <span className="h-px flex-1 bg-gradient-to-r from-orange-200 to-amber-200 dark:from-orange-500/30 dark:to-amber-500/30" aria-hidden="true" />}
                <span className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-extrabold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                  <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-orange-500 to-amber-400 text-white flex items-center justify-center shadow-[0_10px_22px_-12px_rgba(249,115,22,0.95)]">
                    <step.icon className="w-4 h-4" />
                  </span>
                  <span className="flex flex-col leading-tight">
                    <span>{step.label}</span>
                    <span className="hidden md:block text-[10px] font-semibold text-slate-500 dark:text-slate-400">{step.hint}</span>
                  </span>
                </span>
              </React.Fragment>
            ))}
          </div>

          {/* Collapsible Guide (Closed by default so tool stays immediately above the fold!) */}
          {showGuide && (
            <div className="studio-stage-enter">
              <HowToUseDiagram
                {...getToolDiagramConfig(activeTool, currentToolMeta.section)}
                defaultOpen={true}
              />
            </div>
          )}

          {/* Mobile Quick Switcher Drawer */}
          {isMobileRailOpen && (
            <div className="xl:hidden bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3 space-y-2.5 studio-stage-enter">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={railSearch}
                  onChange={(e) => setRailSearch(e.target.value)}
                  placeholder="इतर टूल शोधा..."
                  className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-lg border border-slate-200 dark:border-slate-700 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-56 overflow-y-auto">
                {railTools.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openTool(item.id)}
                    className={`flex items-center gap-2 p-2 rounded-lg text-left text-xs font-semibold cursor-pointer ${
                      item.id === activeTool
                        ? 'bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950'
                        : 'bg-slate-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <ToolLogoIcon toolId={item.id} className="w-5 h-5 shrink-0" />
                    <span className="truncate">{item.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Main Pro Studio Split: Left Quick Rail + Right Framed Canvas */}
          <div className="flex items-start gap-4">
            {/* Desktop Left Studio Rail */}
            {!isFocusMode && (
              <aside className="hidden xl:flex flex-col w-[224px] shrink-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur rounded-[24px] border shadow-[0_22px_50px_-36px_rgba(8,20,38,0.65)] border-slate-200 dark:border-slate-800 overflow-hidden sticky top-20 max-h-[calc(100vh-6rem)]">
                {/* Rail Search */}
                <div className="p-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={railSearch}
                      onChange={(e) => setRailSearch(e.target.value)}
                      placeholder="या स्टुडिओत शोधा..."
                      className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-amber-400"
                    />
                  </div>
                </div>

                <div className="overflow-y-auto p-2.5 space-y-4">
                  {/* View Forms Shortcut (Replaces removed Farmer ID Card Studio slot) */}
                  {onBackToForms && (
                    <button
                      type="button"
                      onClick={onBackToForms}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-400 hover:bg-slate-800 dark:hover:bg-amber-300 text-white dark:text-slate-950 transition-colors cursor-pointer text-left"
                    >
                      <FileText className="w-4 h-4 text-amber-300 dark:text-slate-950 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold leading-tight truncate">View Forms</div>
                        <div className="text-[10.5px] text-slate-300 dark:text-slate-800 leading-tight truncate">
                          सर्व शासकीय फॉर्म्स पहा
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-amber-300 dark:text-slate-950 shrink-0" />
                    </button>
                  )}

                  {/* Pinned Favorites */}
                  {!railSearch.trim() && favoriteToolsList.length > 0 && (
                    <div className="space-y-1">
                      <div className="px-2 pb-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Bookmark className="w-3 h-3 text-amber-500" />
                        <span>पिन केलेली टूल्स</span>
                      </div>
                      {favoriteToolsList.map((item) => {
                        const isActive = item.id === activeTool;
                        return (
                          <button
                            key={`fav-${item.id}`}
                            type="button"
                            onClick={() => openTool(item.id)}
                            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950'
                                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            <ToolLogoIcon toolId={item.id} className="w-5 h-5 shrink-0" />
                            <span className="text-xs font-semibold truncate">{item.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Same-Category / Search Results */}
                  <div className="space-y-1">
                    <div className="px-2 pb-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between">
                      <span>
                        {railSearch.trim()
                          ? 'शोध परिणाम'
                          : t.toolsHub.tabs[currentToolMeta.section]}
                      </span>
                      <span className="tabular-nums">{railTools.length}</span>
                    </div>
                    {railTools.map((item) => {
                      const isActive = item.id === activeTool;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => openTool(item.id)}
                          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950'
                              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <ToolLogoIcon toolId={item.id} className="w-5 h-5 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold truncate">{item.name}</div>
                          </div>
                        </button>
                      );
                    })}
                    {railTools.length === 0 && (
                      <div className="px-2 py-4 text-xs text-slate-500 dark:text-slate-400 text-center">
                        टूल सापडले नाही
                      </div>
                    )}
                  </div>

                  {/* Quick Switch Category Links */}
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
                    <div className="px-2 pb-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      इतर विभाग
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {(['seva', 'photo', 'creative', 'pdf', 'image', 'utility'] as ToolSection[]).map(
                        (sec) => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => {
                              setCategoryFilter(sec);
                              setShowWorkspace(false);
                            }}
                            className={`px-2 py-1.5 rounded-md text-[11px] font-semibold text-left truncate transition-colors cursor-pointer ${
                              sec === currentToolMeta.section
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                            }`}
                          >
                            {t.toolsHub.tabs[sec]}
                          </button>
                        )
                      )}
                    </div>
                    {onBackToForms && (
                      <button
                        type="button"
                        onClick={onBackToForms}
                        className="w-full mt-2 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer text-center"
                      >
                        {t.toolsHub.formsBtn}
                      </button>
                    )}
                  </div>
                </div>
              </aside>
            )}

            {/* Right Framed Tool Stage */}
            <main className="flex-1 min-w-0 space-y-3">
              {currentToolFee > 0 && (allToolsUnlocked || unlockedTools[activeTool]) && (
                <div className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-xl px-4 py-2.5 flex items-center gap-2 text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>
                    {currentToolMeta.name} —{' '}
                    {allToolsUnlocked ? t.toolsHub.subUnlocked : t.toolsHub.paidUnlocked}
                  </span>
                </div>
              )}

              {isCurrentToolLocked ? (
                <div className="studio-dot-grid rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-12">
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 sm:p-10 max-w-lg mx-auto text-center space-y-5 shadow-md">
                    <div className="w-20 h-20 mx-auto rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center relative">
                      <ToolLogoIcon toolId={activeTool} className="w-12 h-12" />
                      <div className="absolute -bottom-2 -right-2 w-7 h-7 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center border-2 border-white dark:border-slate-900">
                        <Lock className="w-3.5 h-3.5" />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <h2 className="font-editorial text-xl font-bold text-slate-900 dark:text-white">
                        {currentToolMeta.name}
                      </h2>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {currentToolMeta.sub}
                      </p>
                    </div>
                    <div className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                      ₹{currentToolFee}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onRequestToolPayment?.(activeTool, currentToolMeta.name, currentToolFee)
                      }
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 bg-slate-900 dark:bg-amber-400 hover:bg-slate-800 dark:hover:bg-amber-300 text-white dark:text-slate-950 font-bold text-sm rounded-xl transition-colors cursor-pointer"
                    >
                      <Zap className="w-4 h-4 text-amber-400 dark:text-slate-950" />
                      <span>
                        {t.toolsHub.payPrefix} ₹{currentToolFee} {t.toolsHub.paySuffix}
                      </span>
                    </button>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t.toolsHub.payHint}
                    </p>
                  </div>
                </div>
              ) : (
                <div
                  key={activeTool}
                  data-tool={activeTool}
                  className={`mauli-studio-canvas studio-dot-grid studio-stage-enter rounded-[22px] border border-slate-200/80 dark:border-slate-800 shadow-[0_28px_65px_-40px_rgba(8,20,38,0.7)] p-2 sm:p-3 text-slate-900 ${hasPopupEditor ? 'has-edit-popup' : ''} ${hasPopupEditor && isEditPopupOpen ? 'edit-popup-open' : ''}`}
                >
                  {renderActiveTool()}
                </div>
              )}

              {/* Popup editing panel trigger + backdrop + drawer chrome.
                  The tool's own .studio-control-panel becomes the popup
                  surface via CSS, so all controls keep the same state. */}
              {hasPopupEditor && !isEditPopupOpen && (
                <button
                  ref={editPopupTriggerRef}
                  type="button"
                  onClick={() => setIsEditPopupOpen(true)}
                  aria-haspopup="dialog"
                  aria-expanded={false}
                  className="edit-popup-trigger"
                >
                  <SlidersHorizontal className="w-5 h-5" />
                  एडिट करा
                </button>
              )}
              {hasPopupEditor && isEditPopupOpen && (
                <>
                  <button
                    type="button"
                    aria-label="एडिट पॅनेल बंद करा"
                    onClick={() => setIsEditPopupOpen(false)}
                    className="edit-popup-backdrop"
                  />
                  <div
                    ref={editPopupChromeRef}
                    className="edit-popup-chrome"
                    role="dialog"
                    aria-label="एडिट पॅनेल — ड्रॅग करून हलवा"
                    onPointerDown={handleEditPopupPointerDown}
                    onPointerMove={handleEditPopupPointerMove}
                    onPointerUp={handleEditPopupPointerUp}
                    onPointerCancel={handleEditPopupPointerUp}
                    onDoubleClick={() => setEditPopupPos(null)}
                  >
                    <span className="edit-popup-chrome-title">
                      <GripVertical className="w-4 h-4 text-orange-400 shrink-0" />
                      एडिट पॅनेल
                      <span className="edit-popup-chrome-sub">{currentToolMeta.name}</span>
                      <span className="edit-popup-drag-hint">⋮⋮ ड्रॅग करा</span>
                    </span>
                    <button
                      ref={editPopupCloseRef}
                      type="button"
                      onClick={() => setIsEditPopupOpen(false)}
                      aria-label="बंद करा"
                      className="edit-popup-close"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </>
              )}

              {/* Context-Aware Next-Step Workflow Strip */}
              {nextStepTools.length > 0 && (
                <div className="studio-next-step bg-gradient-to-r from-white via-orange-50/60 to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 rounded-[22px] border border-orange-100 dark:border-slate-800 shadow-[0_20px_44px_-34px_rgba(249,115,22,0.6)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                    यानंतर पुढे काय करायचे?
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {nextStepTools.map((next) => (
                      <button
                        key={next.id}
                        type="button"
                        onClick={() => openTool(next.id)}
                        className="group inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
                      >
                        <ToolLogoIcon toolId={next.id} className="w-4 h-4 shrink-0" />
                        <span>{next.name}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </main>
          </div>
        </div>
      )}
    </div>
  );
};
