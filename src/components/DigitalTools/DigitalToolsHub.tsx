import React, { useState } from 'react';
import {
  CreditCard,
  Camera,
  Wand2,
  Scaling,
  FileArchive,
  ArrowUpRight,
  FileImage,
  FileUp,
  Sparkles
} from 'lucide-react';
import { PvcCardMakerTool } from './PvcCardMakerTool';
import { PassportPhotoMakerTool } from './PassportPhotoMakerTool';
import { BackgroundRemoverTool } from './BackgroundRemoverTool';
import { PhotoResizerTool } from './PhotoResizerTool';
import { PdfCompressorTool } from './PdfCompressorTool';
import { PdfIncreaserTool } from './PdfIncreaserTool';
import { PdfToJpgTool } from './PdfToJpgTool';
import { JpgToPdfTool } from './JpgToPdfTool';

export type DigitalToolType =
  | 'pvc-crop'
  | 'passport'
  | 'bg-remover'
  | 'photo-resizer'
  | 'pdf-compress'
  | 'pdf-increase'
  | 'pdf-to-jpg'
  | 'jpg-to-pdf';

interface DigitalToolsHubProps {
  initialTool?: DigitalToolType;
  onBackToForms?: () => void;
}

export const DigitalToolsHub: React.FC<DigitalToolsHubProps> = ({
  initialTool = 'pvc-crop',
  onBackToForms
}) => {
  const [activeTool, setActiveTool] = useState<DigitalToolType>(initialTool);

  const toolsList = [
    {
      id: 'pvc-crop' as DigitalToolType,
      name: 'PVC स्मार्ट कार्ड व ID क्रॉप',
      sub: 'Front व Back क्रॉप आणि कार्ड मेकर',
      icon: CreditCard,
      badge: 'विशेष',
      badgeColor: 'bg-emerald-500 text-white'
    },
    {
      id: 'passport' as DigitalToolType,
      name: 'पासपोर्ट फोटो मेकर',
      sub: '४x६ व A4 वर ८ ते १६ फोटो शीट',
      icon: Camera,
      badge: '४x६',
      badgeColor: 'bg-amber-500 text-white'
    },
    {
      id: 'bg-remover' as DigitalToolType,
      name: 'बॅकग्राउंड रिमूव्हर',
      sub: 'White / Blue / Transparent BG',
      icon: Wand2,
      badge: '१-क्लिक',
      badgeColor: 'bg-purple-500 text-white'
    },
    {
      id: 'photo-resizer' as DigitalToolType,
      name: 'फोटो रिझायझर व KB फिक्सर',
      sub: 'Pixels बदला व KB वाढवा/कमी करा',
      icon: Scaling,
      badge: 'KB फिक्स',
      badgeColor: 'bg-blue-500 text-white'
    },
    {
      id: 'pdf-compress' as DigitalToolType,
      name: 'PDF कॉम्प्रेसर',
      sub: 'महाडीबीटीसाठी ५०-१०० KB पर्यंत कमी करा',
      icon: FileArchive,
      badge: 'साईज कमी',
      badgeColor: 'bg-emerald-600 text-white'
    },
    {
      id: 'pdf-increase' as DigitalToolType,
      name: 'PDF साईज इन्क्रीझर',
      sub: 'पोर्टलसाठी आवश्यक किमान KB वाढवा',
      icon: ArrowUpRight,
      badge: 'साईज वाढवा',
      badgeColor: 'bg-indigo-500 text-white'
    },
    {
      id: 'pdf-to-jpg' as DigitalToolType,
      name: 'PDF to JPG',
      sub: 'सर्व पाने हाय-क्वालिटी JPG करा',
      icon: FileImage,
      badge: 'कन्व्हर्ट',
      badgeColor: 'bg-orange-500 text-white'
    },
    {
      id: 'jpg-to-pdf' as DigitalToolType,
      name: 'JPG to PDF',
      sub: 'फोटो एकत्र करून A4 PDF बनवा',
      icon: FileUp,
      badge: 'मर्ज',
      badgeColor: 'bg-rose-500 text-white'
    }
  ];

  return (
    <div className="w-full max-w-7xl mx-auto p-3 sm:p-6 space-y-6">
      {/* Top Welcome Card */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 sm:p-6 rounded-2xl shadow-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-amber-400 text-slate-950 text-xs font-black px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-xs">
              <Sparkles className="w-3.5 h-3.5" />
              डिजिटल सेवा केंद्र स्पेशल टूल्स
            </span>
            <span className="text-xs text-emerald-400 font-bold">१००% मोफत व अमर्यादित</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black mt-2 tracking-tight">
            माऊली डिजिटल सेवा केंद्र टूल्स हब
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
            शासकीय कामांसाठी लागणारे सर्व PDF, फोटो, पासपोर्ट शीट, आणि PVC स्मार्ट कार्ड टूल्स आता एकाच ठिकाणी.
          </p>
        </div>

        {onBackToForms && (
          <button
            type="button"
            onClick={onBackToForms}
            className="self-start md:self-center px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer"
          >
            ← मुख्य अर्ज व दाखले फॉर्म्सकडे जा
          </button>
        )}
      </div>

      {/* Horizontal Scrollable / Grid Tool Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {toolsList.map((tool) => {
          const Icon = tool.icon;
          const isActive = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => setActiveTool(tool.id)}
              className={`p-2.5 rounded-xl border text-left transition-all relative flex flex-col justify-between cursor-pointer ${
                isActive
                  ? 'bg-indigo-600 border-indigo-500 text-white shadow-md ring-2 ring-indigo-400'
                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800 shadow-2xs'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <div
                    className={`p-1.5 rounded-lg ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-indigo-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                      isActive ? 'bg-white text-indigo-900 font-black' : tool.badgeColor
                    }`}
                  >
                    {tool.badge}
                  </span>
                </div>
                <div className={`text-xs font-bold leading-tight ${isActive ? 'text-white' : 'text-slate-900'}`}>
                  {tool.name}
                </div>
              </div>
              <div
                className={`text-[10px] mt-1 line-clamp-1 ${
                  isActive ? 'text-indigo-100' : 'text-slate-500'
                }`}
              >
                {tool.sub}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Tool Render Container */}
      <div className="transition-all">
        {activeTool === 'pvc-crop' && <PvcCardMakerTool />}
        {activeTool === 'passport' && <PassportPhotoMakerTool />}
        {activeTool === 'bg-remover' && <BackgroundRemoverTool />}
        {activeTool === 'photo-resizer' && <PhotoResizerTool />}
        {activeTool === 'pdf-compress' && <PdfCompressorTool />}
        {activeTool === 'pdf-increase' && <PdfIncreaserTool />}
        {activeTool === 'pdf-to-jpg' && <PdfToJpgTool />}
        {activeTool === 'jpg-to-pdf' && <JpgToPdfTool />}
      </div>
    </div>
  );
};
