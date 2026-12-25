import React from 'react';
import { STFormData, YesNo } from '../../types/form';

interface EducationEvidenceTabProps {
  data: STFormData;
  onChange: (updates: Partial<STFormData>) => void;
}

export const EducationEvidenceTab: React.FC<EducationEvidenceTabProps> = ({ data, onChange }) => {
  const isObcMode = data.activeFormCategory === 'OBC_SC_CASTE';
  const renderYesNoSwitch = (label: string, field: keyof STFormData, val: YesNo) => {
    return (
      <div className="flex items-center justify-between p-2.5 bg-white border border-slate-200 rounded-md">
        <span className="text-slate-800 text-xs font-medium pr-2">{label}</span>
        <div className="inline-flex rounded-md p-0.5 bg-slate-100 shrink-0">
          <button
            type="button"
            onClick={() => onChange({ [field]: 'होय' })}
            className={`px-2.5 py-1 text-xs font-bold rounded-sm transition-colors ${
              val === 'होय'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            होय
          </button>
          <button
            type="button"
            onClick={() => onChange({ [field]: 'नाही' })}
            className={`px-2.5 py-1 text-xs font-bold rounded-sm transition-colors ${
              val === 'नाही'
                ? 'bg-slate-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            नाही
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4 text-xs">
      {/* स्थलांतर माहिती */}
      <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-3">
        <div className="font-bold text-sm text-slate-800 border-b pb-1 border-slate-200">
          ४. इतर गावी वास्तव्याची माहिती (स्थलांतर)
        </div>

        <div className="flex items-center gap-4">
          <label className="font-semibold text-slate-700">
            मूळ गावाव्यतिरिक्त इतर गावात राहता का?
          </label>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1 cursor-pointer">
              <input
                type="radio"
                name="livingInOtherVillage"
                checked={data.livingInOtherVillage}
                onChange={() => onChange({ livingInOtherVillage: true })}
                className="text-indigo-600"
              />
              <span>होय</span>
            </label>
            <label className="flex items-center gap-1 cursor-pointer">
              <input
                type="radio"
                name="livingInOtherVillage"
                checked={!data.livingInOtherVillage}
                onChange={() => onChange({ livingInOtherVillage: false })}
                className="text-indigo-600"
              />
              <span>नाही (मूळ गावातच)</span>
            </label>
          </div>
        </div>

        {data.livingInOtherVillage && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                {isObcMode ? '४(ग) इतर गावाचे नाव' : '४(ब) इतर गावाचे नाव'}
              </label>
              <input
                type="text"
                value={data.otherVillageName}
                onChange={(e) => onChange({ otherVillageName: e.target.value })}
                placeholder="उदा. नाशिक"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                {isObcMode ? '४(घ) मूळ गाव / शहर सोडल्याचे वर्ष' : '४(क) मूळ गाव सोडल्याचे वर्ष'}
              </label>
              <input
                type="text"
                value={data.yearLeftOriginalVillage}
                onChange={(e) => onChange({ yearLeftOriginalVillage: e.target.value })}
                placeholder="उदा. २०१०"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              ४(ड) मूळ गाव / शहर सोडल्याचे कारण
            </label>
            <input
              list="reason-left-list"
              value={data.reasonLeftOriginalVillage}
              onChange={(e) => onChange({ reasonLeftOriginalVillage: e.target.value })}
              placeholder="उदा. शिक्षण / नोकरी / व्यवसाय"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
            />
            <datalist id="reason-left-list">
              <option value="शिक्षण" />
              <option value="नोकरी" />
              <option value="व्यवसाय" />
              <option value="कायमस्वरूपी वास्तव्य" />
              <option value="इतर" />
            </datalist>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              {isObcMode ? '४(च) सध्याच्या गावात / शहरात राहण्याची कारणे' : '४(ई) सध्याच्या गावात राहण्याचे कारण'}
            </label>
            <input
              list="reason-living-list"
              value={data.reasonLivingCurrentVillage}
              onChange={(e) => onChange({ reasonLivingCurrentVillage: e.target.value })}
              placeholder="उदा. कायमस्वरूपी वास्तव्य / शिक्षण"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
            />
            <datalist id="reason-living-list">
              <option value="शिक्षण" />
              <option value="नोकरी" />
              <option value="व्यवसाय" />
              <option value="कायमस्वरूपी वास्तव्य / शिक्षण" />
              <option value="इतर" />
            </datalist>
          </div>
        </div>

        <div>
          <label className="font-bold text-slate-800 block mb-1">
            {isObcMode ? '४(छ) जन्मठिकाण (Birth Place) *' : '४(फ) जन्म ठिकाण (Birth Place) *'}
          </label>
          <input
            type="text"
            value={data.birthPlace}
            onChange={(e) => onChange({ birthPlace: e.target.value })}
            placeholder="उदा. गाव, ता. ..., जि. ..."
            className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 font-medium"
          />
        </div>
      </div>

      {/* शाळा व महाविद्यालय माहिती (Education) */}
      <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-3">
        <div className="font-bold text-sm text-slate-800 border-b pb-1 border-slate-200">
          शिक्षण तपशील (Education Information)
        </div>

        <div>
          <label className="font-bold text-slate-800 block mb-1">
            {isObcMode ? '४(ज) प्राथमिक शाळेचे नाव *' : '४(ग) प्राथमिक शाळेचे नाव *'}
          </label>
          <input
            type="text"
            value={data.primarySchoolName}
            onChange={(e) => onChange({ primarySchoolName: e.target.value })}
            placeholder="उदा. शाळेचे नाव"
            className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 font-medium"
          />
        </div>

        <div>
          <label className="font-semibold text-slate-700 block mb-1">
            प्राथमिक शाळा गाव, तहसील व जिल्हा
          </label>
          <input
            type="text"
            value={data.primarySchoolVillageTalukaDist}
            onChange={(e) => onChange({ primarySchoolVillageTalukaDist: e.target.value })}
            placeholder="उदा. गाव, ता. ..., जि. ..."
            className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
          />
        </div>

        <div className="pt-1">
          <label className="font-bold text-slate-800 block mb-1">
            {isObcMode ? '४(झ) माध्यमिक शाळा / महाविद्यालयाचे नाव *' : '४(ह) माध्यमिक शाळा / महाविद्यालयाचे नाव *'}
          </label>
          <input
            type="text"
            value={data.secondarySchoolName}
            onChange={(e) => onChange({ secondarySchoolName: e.target.value })}
            placeholder="उदा. माध्यमिक शाळा / महाविद्यालयाचे नाव"
            className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 font-medium"
          />
        </div>

        <div>
          <label className="font-semibold text-slate-700 block mb-1">
            माध्यमिक शाळा / कॉलेज गाव, तहसील व जिल्हा
          </label>
          <input
            type="text"
            value={data.secondarySchoolVillageTalukaDist}
            onChange={(e) => onChange({ secondarySchoolVillageTalukaDist: e.target.value })}
            placeholder="उदा. गाव, ता. ..., जि. ..."
            className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
          />
        </div>
      </div>

      {/* ५. पुरावे तपासणी (Evidence Checklist) */}
      <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-2.5">
        <div className="flex items-center justify-between border-b pb-1 border-slate-200">
          <span className="font-bold text-sm text-slate-800">
            {isObcMode
              ? '५ व ६(१). पुष्ट्यर्थ पुरावा (पृष्ठ ३ व ४)'
              : '५. पुष्ट्यर्थ पुरावा (Evidence List - पृष्ठ २)'}
          </span>
          <span className="text-[11px] text-slate-500">होय / नाही पर्याय</span>
        </div>

        {isObcMode && (
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              ५. जातीच्या दाव्याच्या पुष्ट्यर्थ पुरावा (संक्षिप्त नोंद)
            </label>
            <input
              type="text"
              value={data.obcClaimEvidenceSummary || ''}
              onChange={(e) => onChange({ obcClaimEvidenceSummary: e.target.value })}
              placeholder="उदा. वडिलांचा शाळा सोडल्याचा दाखला, ७/१२ उतारा इ."
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white text-slate-900"
            />
          </div>
        )}

        {renderYesNoSwitch(
          isObcMode
            ? '६(१)(क)(एक) अर्जदार, वडील किंवा नातेवाईक यांचा जन्म नोंदवहीतील उतारा'
            : '५(अ)(१) जन्म नोंदवहीतील उतारा',
          'proofBirthRegister',
          data.proofBirthRegister
        )}
        {renderYesNoSwitch(
          isObcMode
            ? '६(१)(क)(दोन) प्राथमिक शाळा प्रवेश नोंदवहीतील उतारा'
            : '५(अ)(२) प्राथमिक शाळा प्रवेश नोंदवहीतील उतारा',
          'proofSchoolAdmissionRegister',
          data.proofSchoolAdmissionRegister
        )}
        {renderYesNoSwitch(
          isObcMode
            ? '६(१)(क)(तीन) प्राथमिक शाळा सोडल्याचा दाखला (LC)'
            : '५(अ)(३) शाळा सोडल्याचा दाखला (LC)',
          'proofSchoolLeavingCert',
          data.proofSchoolLeavingCert
        )}
        {renderYesNoSwitch(
          isObcMode
            ? '६(१)(ख) अधिसूचनेच्या दिनांकापूर्वीच्या सर्वसाधारण निवासाचा लेखी पुरावा'
            : '५(ब) १९५० पूर्वीचा रहिवासी पुरावा',
          'proof1950Residence',
          data.proof1950Residence
        )}
        {isObcMode && data.proof1950Residence === 'होय' && (
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              ६(१)(ख) अधिसूचना दिनांकापूर्वीच्या सर्वसाधारण निवासाचे ठिकाण
            </label>
            <input
              type="text"
              value={data.residence1950Place}
              onChange={(e) => onChange({ residence1950Place: e.target.value })}
              placeholder="उदा. गाव, ता. ..., जि. ..."
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white text-slate-900"
            />
          </div>
        )}
        {renderYesNoSwitch(
          isObcMode
            ? '६(१)(ग) शासकीय सेवेतील सेवापुस्तकातील उतारा'
            : '५(क) शासकीय सेवेतील सेवा पुस्तक उतारा',
          'proofServiceBookRecord',
          data.proofServiceBookRecord
        )}
        {renderYesNoSwitch(
          isObcMode
            ? '६(१)(घ) पडताळणी समितीने दिलेले वैधता प्रमाणपत्र (सत्यप्रत)'
            : '५(ड) जात छाननी समितीचे वैधता प्रमाणपत्र',
          'proofScrutinyValidityCert',
          data.proofScrutinyValidityCert
        )}
        {renderYesNoSwitch(
          isObcMode
            ? '६(१)(ड) महसुली किंवा ग्रामपंचायत अभिलेख (असल्यास प्रत)'
            : '५(ई) महसुली किंवा ग्रामपंचायत अभिलेख',
          'proofRevenueGramPanchayatRecord',
          data.proofRevenueGramPanchayatRecord
        )}
        {renderYesNoSwitch(
          isObcMode
            ? '६(१)(च) इतर संबंधित लेखी पुरावा असल्यास'
            : '५(फ) इतर संबंधित पुरावा',
          'proofOtherWrittenEvidence',
          data.proofOtherWrittenEvidence
        )}
      </div>
    </div>
  );
};
