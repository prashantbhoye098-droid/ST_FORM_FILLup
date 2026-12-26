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
  | 'pdf-compress-text'
  | 'pdf-compress-20kb'
  | 'pdf-compress-50kb'
  | 'pdf-compress-100kb'
  | 'pdf-compress-200kb'
  | 'pdf-compress-500kb'
  | 'pdf-compress-1mb'
  | 'pdf-compress-2mb'
  | 'pdf-compress-5mb'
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
  | 'amazon-label-crop';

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

  // Smart PDF Tools — Pro+ Suite
  { id: 'pdf-compress', section: 'pdf', name: 'Compress PDF (Pro+)', sub: '20KB ते 10MB अचूक टार्गेट स्लायडर', keywords: 'compress pdf reduce resize kb mb 20kb 25kb 30kb 40kb 50kb 100kb 150kb 200kb 250kb 300kb 400kb 500kb 1mb 2mb 3mb 4mb 5mb 10mb mahadbt', feeKey: 'pdfCompressFee' },
  { id: 'pdf-compress-text', section: 'pdf', name: 'Compress PDF (Keeps Text)', sub: 'शब्द सिलेक्टेबल ठेवून लहान करा', keywords: 'compress pdf keeps text selectable lossless optimize', feeKey: 'pdfCompressFee' },
  { id: 'pdf-compress-20kb', section: 'pdf', name: 'Compress PDF to 20KB', sub: 'सही / ID स्कॅन 20KB खाली', keywords: 'compress pdf to 20kb 25kb 30kb 40kb under', feeKey: 'pdfCompressFee' },
  { id: 'pdf-compress-50kb', section: 'pdf', name: 'Compress PDF to 50KB', sub: 'सरकारी अर्जासाठी 50KB खाली', keywords: 'compress pdf to 50kb under mahadbt', feeKey: 'pdfCompressFee' },
  { id: 'pdf-compress-100kb', section: 'pdf', name: 'Compress PDF to 100KB', sub: 'नोकरी / प्रवेश फॉर्मसाठी 100KB', keywords: 'compress pdf to 100kb 150kb under job', feeKey: 'pdfCompressFee' },
  { id: 'pdf-compress-200kb', section: 'pdf', name: 'Compress PDF to 200KB', sub: 'सर्वाधिक वापरली जाणारी 200KB मर्यादा', keywords: 'compress pdf to 200kb 250kb 300kb under', feeKey: 'pdfCompressFee' },
  { id: 'pdf-compress-500kb', section: 'pdf', name: 'Compress PDF to 500KB', sub: 'ई-मेल व ऑनलाईन फॉर्मसाठी 500KB', keywords: 'compress pdf to 500kb 400kb under email', feeKey: 'pdfCompressFee' },
  { id: 'pdf-compress-1mb', section: 'pdf', name: 'Compress PDF to 1MB', sub: 'मोठी PDF 1MB खाली करा', keywords: 'compress pdf to 1mb resize mb', feeKey: 'pdfCompressFee' },
  { id: 'pdf-compress-2mb', section: 'pdf', name: 'Compress PDF to 2MB', sub: 'क्वालिटी न घालवता 2MB/3MB', keywords: 'compress pdf to 2mb 3mb 4mb resize mb', feeKey: 'pdfCompressFee' },
  { id: 'pdf-compress-5mb', section: 'pdf', name: 'Compress PDF to 5MB / 10MB', sub: 'प्रचंड मोठ्या PDF 5MB/10MB खाली', keywords: 'compress pdf to 5mb 10mb large pdf', feeKey: 'pdfCompressFee' },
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
      case 'pdf-compress-text': return <PdfCompressorTool initialMode="keeps-text" />;
      case 'pdf-compress-20kb': return <PdfCompressorTool initialTargetKb={20} />;
      case 'pdf-compress-50kb': return <PdfCompressorTool initialTargetKb={50} />;
      case 'pdf-compress-100kb': return <PdfCompressorTool initialTargetKb={100} />;
      case 'pdf-compress-200kb': return <PdfCompressorTool initialTargetKb={200} />;
      case 'pdf-compress-500kb': return <PdfCompressorTool initialTargetKb={500} />;
      case 'pdf-compress-1mb': return <PdfCompressorTool initialTargetKb={1024} />;
      case 'pdf-compress-2mb': return <PdfCompressorTool initialTargetKb={2048} />;
      case 'pdf-compress-5mb': return <PdfCompressorTool initialTargetKb={5120} />;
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
