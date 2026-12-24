import { NameDiscrepancyEntry, STFormData, VanshavalNode } from '../types/form';

let _discCounter = 1;
export const makeDiscrepancyId = (): string => {
  _discCounter += 1;
  return `nd-${Date.now().toString(36)}-${_discCounter}`;
};

export const DISCREPANCY_DOCUMENT_PRESETS: string[] = [
  'शाळा सोडल्याचा दाखला',
  'शाळेचा प्रवेश निर्गम उतारा (जनरल रजिस्टर)',
  '७/१२ उतारा',
  '८-अ उतारा',
  'फेरफार नक्कल',
  'जन्म नोंदणी दाखला (गाव नमुना १४)',
  'मृत्यू नोंदणी दाखला',
  'महसूल रेकॉर्ड / कोतवाल बुक',
  'मालमत्ता पत्रक / ग्रामपंचायत नमुना ८',
  'रेशन कार्ड',
  'आधार कार्ड',
  'मतदान ओळखपत्र',
  'जात प्रमाणपत्र / जात पडताळणी',
  'इतर शासकीय कागदपत्र',
];

export const DISCREPANCY_PERSON_PRESETS: string[] = [
  'माझे (अर्जदार)',
  'वडील',
  'आई',
  'आजोबा',
  'पणजोबा',
  'खापर पणजोबा',
  'चुलत आजोबा',
  'चुलत पणजोबा',
  'काका / चुलते',
  'आत्या',
  'सख्खा भाऊ',
  'सख्खी बहीण',
  'चुलत भाऊ',
  'चुलत बहीण',
  'मुलगा / मुलगी',
];

/** Flatten Vanshaval tree into pickable people list for 1-tap discrepancy entry */
export const flattenVanshavalPeople = (
  node: VanshavalNode,
  acc: Array<{ id: string; relation: string; name: string }> = []
): Array<{ id: string; relation: string; name: string }> => {
  if ((node.name || '').trim()) {
    acc.push({
      id: node.id,
      relation: node.relation || 'नातेवाईक',
      name: node.name.trim(),
    });
  }
  for (const ch of node.children || []) {
    flattenVanshavalPeople(ch, acc);
  }
  return acc;
};

/** Normalize legacy single-entry fields + new multi-entry array seamlessly */
export const getEffectiveNameDiscrepancies = (
  data: STFormData
): NameDiscrepancyEntry[] => {
  if (Array.isArray(data.nameDiscrepancies)) {
    return data.nameDiscrepancies;
  }
  const hasLegacy =
    Boolean((data.oldNameOnLC || '').trim()) ||
    Boolean((data.newNameOfficial || '').trim());
  if (!hasLegacy) return [];

  const legacyRel =
    data.nameDiscrepancyPerson === 'वडिलांच्या'
      ? 'वडील'
      : data.nameDiscrepancyPerson === 'आजोबांच्या'
      ? 'आजोबा'
      : 'माझे (अर्जदार)';

  return [
    {
      id: 'legacy-lc-1',
      personRelation: legacyRel,
      documentType: 'शाळा सोडल्याचा दाखला',
      docRefNo: '',
      oldName: data.oldNameOnLC || '',
      correctName: data.newNameOfficial || '',
    },
  ];
};

const MARATHI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
export const toMarathiNumeral = (num: number): string =>
  String(num)
    .split('')
    .map((ch) => {
      const n = Number(ch);
      return Number.isNaN(n) ? ch : MARATHI_DIGITS[n];
    })
    .join('');

/** Return natural Marathi possessive phrase before a document name (e.g. "माझ्या" / "माझ्या वडिलांच्या") */
export const getPersonBeforeDoc = (relation: string): string => {
  const r = (relation || '').trim();
  if (!r || r === 'माझे' || r.includes('अर्जदार') || r === 'स्वतः') {
    return 'माझ्या';
  }
  if (r === 'वडील' || r === 'वडिलांच्या') return 'माझ्या वडिलांच्या';
  if (r === 'आई' || r === 'आईच्या') return 'माझ्या आईच्या';
  if (r === 'आजोबा' || r === 'आजोबांच्या') return 'माझ्या आजोबांच्या';
  if (r === 'पणजोबा' || r === 'पणजोबांच्या') return 'माझ्या पणजोबांच्या';
  if (r === 'खापर पणजोबा' || r === 'खापर पणजोबांच्या') return 'माझ्या खापर पणजोबांच्या';
  if (r.includes('चुलत आजोबा')) return 'माझ्या चुलत आजोबांच्या';
  if (r.includes('चुलत पणजोबा')) return 'माझ्या चुलत पणजोबांच्या';
  if (r.includes('काका') || r.includes('चुलते') || r.includes('चुलत्या')) {
    return r.includes('मोठे')
      ? 'माझ्या मोठ्या काकांच्या (चुलत्यांच्या)'
      : r.includes('लहान')
      ? 'माझ्या लहान काकांच्या (चुलत्यांच्या)'
      : 'माझ्या काकांच्या (चुलत्यांच्या)';
  }
  if (r.includes('आत्या')) return 'माझ्या आत्याच्या';
  if (r.includes('चुलत भाऊ')) return 'माझ्या चुलत भावाच्या';
  if (r.includes('चुलत बहीण')) return 'माझ्या चुलत बहिणीच्या';
  if (r.includes('भाऊ') || r.includes('भावाच्या')) return 'माझ्या भावाच्या';
  if (r.includes('बहीण') || r.includes('बहिणीच्या')) return 'माझ्या बहिणीच्या';
  if (r.includes('मुलगा / मुलगी')) return 'माझ्या मुलाच्या / मुलीच्या';
  if (r.includes('मुलगा')) return 'माझ्या मुलाच्या';
  if (r.includes('मुलगी')) return 'माझ्या मुलीच्या';
  if (r.endsWith('च्या') || r.endsWith('ची') || r.endsWith('चे')) return r;
  return `${r} यांच्या`;
};

/** Return natural Marathi owner phrase (e.g. "माझी स्वतःची" / "माझ्या वडिलांची") */
export const getPersonOwnerPhrase = (relation: string): string => {
  const before = getPersonBeforeDoc(relation);
  if (before === 'माझ्या') return 'माझी स्वतःची';
  if (before === 'माझ्या मुलाच्या / मुलीच्या') return 'माझ्या मुलाची / मुलीची';
  if (before === 'माझ्या मोठ्या काकांच्या (चुलत्यांच्या)') {
    return 'माझ्या मोठ्या काकांची (चुलत्यांची)';
  }
  if (before === 'माझ्या लहान काकांच्या (चुलत्यांच्या)') {
    return 'माझ्या लहान काकांची (चुलत्यांची)';
  }
  if (before === 'माझ्या काकांच्या (चुलत्यांच्या)') {
    return 'माझ्या काकांची (चुलत्यांची)';
  }
  if (before.endsWith('च्या')) {
    return `${before.slice(0, -4)}ची`;
  }
  if (before.endsWith('चे')) {
    return `${before.slice(0, -2)}ची`;
  }
  if (before.endsWith('ची')) return before;
  return `${before} यांची`;
};
