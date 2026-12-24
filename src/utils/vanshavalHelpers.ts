import { STFormData, VanshavalNode } from '../types/form';

let _idCounter = 1;
export const makeVanshavalId = (prefix = 'vn'): string => {
  _idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${_idCounter}`;
};

export const buildSmartTreeFromLegacy = (data: STFormData): VanshavalNode => {
  const v = data.vanshaval;

  const fatherChildren: VanshavalNode[] = [
    {
      id: 'node-applicant',
      name: data.applicantName || v.applicant || '',
      relation: 'अर्जदार',
      isApplicant: true,
      children: [],
    },
    ...(v.siblings || []).map((sib, idx) => ({
      id: `node-sib-${idx}`,
      name: sib,
      relation: 'सख्खा भाऊ / बहीण',
      children: [],
    })),
  ];

  const fatherNode: VanshavalNode = {
    id: 'node-father',
    name: data.fatherName || v.father || '',
    relation: 'वडील',
    isFather: true,
    children: fatherChildren,
  };

  const uncleNodes: VanshavalNode[] = (v.uncles || []).map((uncle, idx) => ({
    id: `node-uncle-${idx}`,
    name: uncle,
    relation: 'काका / चुलते',
    children:
      idx === 0 && (v.cousins || []).length > 0
        ? (v.cousins || []).map((cos, cIdx) => ({
            id: `node-cousin-${cIdx}`,
            name: cos,
            relation: 'चुलत भाऊ / बहीण',
            children: [],
          }))
        : [],
  }));

  return {
    id: 'node-root-gggf',
    name: v.greatGreatGrandfather || '',
    relation: 'खापर पणजोबा',
    children: [
      {
        id: 'node-ggf',
        name: v.greatGrandfather || '',
        relation: 'पणजोबा',
        children: [
          {
            id: 'node-gf',
            name: v.grandfather || '',
            relation: 'आजोबा',
            children: [fatherNode, ...uncleNodes],
          },
        ],
      },
    ],
  };
};

export const getEffectiveVanshavalTree = (data: STFormData): VanshavalNode => {
  const v = data.vanshaval;
  if (v.smartTree && v.smartTree.id) {
    return v.smartTree;
  }
  return buildSmartTreeFromLegacy(data);
};

export const syncNamesIntoTree = (
  node: VanshavalNode,
  applicantName: string,
  fatherName: string
): VanshavalNode => {
  const nextName = node.isApplicant
    ? applicantName || node.name
    : node.isFather
    ? fatherName || node.name
    : node.name;
  return {
    ...node,
    name: nextName,
    children: (node.children || []).map((ch) =>
      syncNamesIntoTree(ch, applicantName, fatherName)
    ),
  };
};

export const updateNodeById = (
  node: VanshavalNode,
  targetId: string,
  updater: (n: VanshavalNode) => VanshavalNode
): VanshavalNode => {
  if (node.id === targetId) {
    return updater(node);
  }
  return {
    ...node,
    children: (node.children || []).map((ch) => updateNodeById(ch, targetId, updater)),
  };
};

export const addChildToNode = (
  node: VanshavalNode,
  parentId: string,
  newChild: VanshavalNode
): VanshavalNode => {
  if (node.id === parentId) {
    return {
      ...node,
      children: [...(node.children || []), newChild],
    };
  }
  return {
    ...node,
    children: (node.children || []).map((ch) => addChildToNode(ch, parentId, newChild)),
  };
};

export const addSiblingAfterNode = (
  root: VanshavalNode,
  targetId: string,
  newSibling: VanshavalNode
): VanshavalNode => {
  const idx = (root.children || []).findIndex((c) => c.id === targetId);
  if (idx !== -1) {
    const next = [...root.children];
    next.splice(idx + 1, 0, newSibling);
    return { ...root, children: next };
  }
  return {
    ...root,
    children: (root.children || []).map((ch) =>
      addSiblingAfterNode(ch, targetId, newSibling)
    ),
  };
};

export const removeNodeById = (root: VanshavalNode, targetId: string): VanshavalNode => {
  return {
    ...root,
    children: (root.children || [])
      .filter((ch) => ch.id !== targetId)
      .map((ch) => removeNodeById(ch, targetId)),
  };
};

export const moveNodeChild = (
  root: VanshavalNode,
  targetId: string,
  direction: 'up' | 'down'
): VanshavalNode => {
  const children = root.children || [];
  const idx = children.findIndex((c) => c.id === targetId);
  if (idx !== -1) {
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx >= 0 && swapIdx < children.length) {
      const next = [...children];
      const temp = next[idx];
      next[idx] = next[swapIdx];
      next[swapIdx] = temp;
      return { ...root, children: next };
    }
    return root;
  }
  return {
    ...root,
    children: children.map((ch) => moveNodeChild(ch, targetId, direction)),
  };
};

export const findNodeById = (root: VanshavalNode, id: string): VanshavalNode | null => {
  if (root.id === id) return root;
  for (const ch of root.children || []) {
    const found = findNodeById(ch, id);
    if (found) return found;
  }
  return null;
};

export const countTreeNodes = (node: VanshavalNode): number => {
  return 1 + (node.children || []).reduce((acc, ch) => acc + countTreeNodes(ch), 0);
};

export const countTreeLeaves = (node: VanshavalNode): number => {
  if (!node.children || node.children.length === 0) return 1;
  return node.children.reduce((acc, ch) => acc + countTreeLeaves(ch), 0);
};

export const getTreeDepth = (node: VanshavalNode): number => {
  if (!node.children || node.children.length === 0) return 1;
  return 1 + Math.max(...node.children.map(getTreeDepth));
};

/** Smart Marathi relation suggestions based on parent's relation or depth */
export const getSmartRelationPresets = (parentRelation: string, depth: number): string[] => {
  const r = parentRelation || '';

  if (r.includes('खापर पणजोबा') || depth === 0) {
    return ['पणजोबा', 'चुलत पणजोबा', 'पणजोबांची बहीण (आत्या)', 'मुलगा', 'मुलगी'];
  }
  if (r.includes('पणजोबा') || depth === 1) {
    return ['आजोबा', 'चुलत आजोबा', 'आत्या (वडिलांची आत्या)', 'मोठे आजोबा', 'लहान आजोबा'];
  }
  if (r.includes('आजोबा') || depth === 2) {
    return ['वडील', 'काका / चुलते', 'मोठे काका / चुलते', 'आत्या', 'बहीण (आत्या)', 'चुलत काका'];
  }
  if (r.includes('वडील')) {
    return ['अर्जदार', 'सख्खा भाऊ', 'सख्खी बहीण', 'मोठा भाऊ', 'लहान भाऊ', 'मोठी बहीण', 'लहान बहीण'];
  }
  if (r.includes('काका') || r.includes('चुलते')) {
    return ['चुलत भाऊ', 'चुलत बहीण', 'चुलत पुतण्या', 'मुलगा', 'मुलगी'];
  }
  if (r.includes('आत्या')) {
    return ['आत्ये भाऊ', 'आत्ये बहीण', 'मुलगा', 'मुलगी'];
  }
  if (r.includes('अर्जदार') || r.includes('भाऊ') || r.includes('बहीण')) {
    return ['मुलगा', 'मुलगी', 'पुतण्या', 'पुतणी', 'भाचा', 'भाची', 'नातू', 'नात'];
  }
  return ['मुलगा', 'मुलगी', 'भाऊ', 'बहीण', 'काका / चुलते', 'आत्या', 'नातू', 'नात'];
};
