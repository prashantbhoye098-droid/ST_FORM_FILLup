import React, { useState } from 'react';
import { STFormData, VanshavalNode, NameDiscrepancyEntry } from '../../types/form';
import {
  Plus,
  Trash2,
  GitBranch,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Users,
  Check,
  X,
  FileText,
} from 'lucide-react';
import {
  buildSmartTreeFromLegacy,
  getEffectiveVanshavalTree,
  syncNamesIntoTree,
  updateNodeById,
  addChildToNode,
  removeNodeById,
  moveNodeChild,
  findNodeById,
  countTreeNodes,
  getSmartRelationPresets,
  makeVanshavalId,
} from '../../utils/vanshavalHelpers';
import {
  DISCREPANCY_DOCUMENT_PRESETS,
  DISCREPANCY_PERSON_PRESETS,
  flattenVanshavalPeople,
  getEffectiveNameDiscrepancies,
  makeDiscrepancyId,
  toMarathiNumeral,
} from '../../utils/nameDiscrepancyHelpers';
import { NameDiscrepancyClause } from '../FormPreview/NameDiscrepancyClause';

interface VanshavalTreeEditorTabProps {
  data: STFormData;
  onChange: (updates: Partial<STFormData>) => void;
}

const SCALE_OPTIONS: Array<{
  value: 'auto' | 'normal' | 'compact' | 'ultra';
  label: string;
}> = [
  { value: 'auto', label: 'ऑटो-फिट' },
  { value: 'normal', label: 'मोठा' },
  { value: 'compact', label: 'मध्यम' },
  { value: 'ultra', label: 'खूप छोटा' },
];

export const VanshavalTreeEditorTab: React.FC<VanshavalTreeEditorTabProps> = ({
  data,
  onChange,
}) => {
  const v = data.vanshaval;

  // Currently expanded add-branch drawer (parent node id)
  const [addingUnderId, setAddingUnderId] = useState<string | null>(null);
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchRelation, setNewBranchRelation] = useState('');
  const [newBranchDeceased, setNewBranchDeceased] = useState(false);

  // Collapsed node ids (default all expanded so users see full tree)
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});

  // Inline reset confirmation (no window.confirm)
  const [confirmReset, setConfirmReset] = useState(false);

  // Effective live-synced tree
  const activeTree = syncNamesIntoTree(
    getEffectiveVanshavalTree(data),
    data.applicantName || v.applicant || '',
    data.fatherName || v.father || ''
  );
  const totalPeople = countTreeNodes(activeTree);

  const commitTree = (
    nextTree: VanshavalNode,
    extraRootUpdates?: Partial<STFormData>,
    extraVanshavalUpdates?: Partial<STFormData['vanshaval']>
  ) => {
    const gggf = nextTree.name;
    const ggf = findNodeById(nextTree, 'node-ggf')?.name;
    const gf = findNodeById(nextTree, 'node-gf')?.name;

    onChange({
      ...extraRootUpdates,
      vanshaval: {
        ...v,
        greatGreatGrandfather: gggf !== undefined ? gggf : v.greatGreatGrandfather,
        ...(ggf !== undefined ? { greatGrandfather: ggf } : {}),
        ...(gf !== undefined ? { grandfather: gf } : {}),
        ...extraVanshavalUpdates,
        smartTree: nextTree,
        useSmartTree: true,
      },
    });
  };

  const handlePrimaryFieldChange = (
    targetId: string,
    legacyKey: 'greatGreatGrandfather' | 'greatGrandfather' | 'grandfather' | 'father' | 'applicant',
    value: string
  ) => {
    const baseTree = getEffectiveVanshavalTree(data);
    const updatedTree = updateNodeById(baseTree, targetId, (n) => ({ ...n, name: value }));
    const rootUpdates: Partial<STFormData> = {};
    if (legacyKey === 'father') rootUpdates.fatherName = value;
    if (legacyKey === 'applicant') rootUpdates.applicantName = value;
    commitTree(updatedTree, rootUpdates, { [legacyKey]: value });
  };

  const handleNodeFieldEdit = (
    node: VanshavalNode,
    patch: Partial<Pick<VanshavalNode, 'name' | 'relation' | 'isDeceased'>>
  ) => {
    const baseTree = getEffectiveVanshavalTree(data);
    const updatedTree = updateNodeById(baseTree, node.id, (n) => ({ ...n, ...patch }));
    const rootUpdates: Partial<STFormData> = {};
    const vUpdates: Partial<STFormData['vanshaval']> = {};
    if (patch.name !== undefined) {
      if (node.isFather) {
        rootUpdates.fatherName = patch.name;
        vUpdates.father = patch.name;
      }
      if (node.isApplicant) {
        rootUpdates.applicantName = patch.name;
        vUpdates.applicant = patch.name;
      }
    }
    commitTree(updatedTree, rootUpdates, vUpdates);
  };

  const openAddDrawer = (node: VanshavalNode, depth: number, preset?: string) => {
    const suggestions = getSmartRelationPresets(node.relation, depth);
    setAddingUnderId(node.id);
    setNewBranchRelation(preset || suggestions[0] || 'मुलगा');
    setNewBranchName('');
    setNewBranchDeceased(false);
    // Ensure parent is expanded
    if (collapsedIds[node.id]) {
      setCollapsedIds((prev) => ({ ...prev, [node.id]: false }));
    }
  };

  const handleConfirmAddBranch = (parentId: string) => {
    const trimmedName = newBranchName.trim();
    const trimmedRel = newBranchRelation.trim() || 'नातेवाईक';
    if (!trimmedName) return;

    const newChild: VanshavalNode = {
      id: makeVanshavalId('vn'),
      name: trimmedName,
      relation: trimmedRel,
      isDeceased: newBranchDeceased,
      children: [],
    };
    const baseTree = getEffectiveVanshavalTree(data);
    const updatedTree = addChildToNode(baseTree, parentId, newChild);
    commitTree(updatedTree);

    // Clear name so user can add multiple relatives under the same branch in seconds!
    setNewBranchName('');
    setNewBranchDeceased(false);
  };

  const handleDeleteNode = (nodeId: string) => {
    const baseTree = getEffectiveVanshavalTree(data);
    const updatedTree = removeNodeById(baseTree, nodeId);
    commitTree(updatedTree);
    if (addingUnderId === nodeId) {
      setAddingUnderId(null);
    }
  };

  const handleMoveNode = (nodeId: string, direction: 'up' | 'down') => {
    const baseTree = getEffectiveVanshavalTree(data);
    const updatedTree = moveNodeChild(baseTree, nodeId, direction);
    commitTree(updatedTree);
  };

  const handleRebuildFromLegacy = () => {
    const rebuilt = buildSmartTreeFromLegacy(data);
    commitTree(rebuilt);
    setConfirmReset(false);
    setAddingUnderId(null);
    setCollapsedIds({});
  };

  const toggleCollapse = (nodeId: string) => {
    setCollapsedIds((prev) => ({ ...prev, [nodeId]: !prev[nodeId] }));
  };

  const handleQuickJumpAdd = (targetId: string, defaultPreset: string, depth: number) => {
    const targetNode = findNodeById(activeTree, targetId);
    if (!targetNode) return;
    openAddDrawer(targetNode, depth, defaultPreset);
  };

  const getBadgeStyle = (node: VanshavalNode) => {
    if (node.isApplicant) return 'bg-indigo-100 text-indigo-900 border-indigo-300';
    if (node.isFather) return 'bg-amber-100 text-amber-900 border-amber-300';
    const r = node.relation || '';
    if (r.includes('आत्या')) return 'bg-rose-50 text-rose-800 border-rose-200';
    if (r.includes('काका') || r.includes('चुलते')) return 'bg-slate-200 text-slate-900 border-slate-300';
    return 'bg-emerald-50 text-emerald-900 border-emerald-200';
  };

  const renderTreeNode = (
    node: VanshavalNode,
    depth: number,
    indexInParent: number,
    siblingCount: number
  ): React.ReactNode => {
    const children = node.children || [];
    const hasChildren = children.length > 0;
    const isCollapsed = !!collapsedIds[node.id];
    const isRoot = depth === 0;
    const isAddingHere = addingUnderId === node.id;
    const presets = getSmartRelationPresets(node.relation, depth);
    const canDelete = !isRoot && !node.isApplicant && !node.isFather;

    return (
      <div key={node.id} className={depth > 0 ? 'ml-3 pl-2.5 border-l-2 border-indigo-200' : ''}>
        <div
          className={`mt-1.5 rounded-lg border bg-white p-2 shadow-2xs transition-colors ${
            node.isApplicant
              ? 'border-indigo-400 bg-indigo-50/30'
              : node.isFather
              ? 'border-amber-400 bg-amber-50/30'
              : 'border-slate-200'
          }`}
        >
          {/* Row 1: Expand toggle, relation badge/input, quick action buttons */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {hasChildren ? (
              <button
                type="button"
                onClick={() => toggleCollapse(node.id)}
                className="p-0.5 rounded hover:bg-slate-100 text-slate-600 shrink-0"
                title={isCollapsed ? 'उघडा' : 'बंद करा'}
              >
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            ) : (
              <span className="w-4 shrink-0 inline-flex justify-center text-slate-300">•</span>
            )}

            <input
              type="text"
              value={node.relation}
              onChange={(e) => handleNodeFieldEdit(node, { relation: e.target.value })}
              className={`px-1.5 py-0.5 text-[10.5px] font-bold rounded border w-[112px] focus:outline-hidden focus:ring-1 focus:ring-indigo-500 ${getBadgeStyle(
                node
              )}`}
              title="नाते बदला"
            />

            <div className="flex items-center gap-1 ml-auto">
              {/* Deceased (कै.) toggle */}
              <button
                type="button"
                onClick={() => handleNodeFieldEdit(node, { isDeceased: !node.isDeceased })}
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                  node.isDeceased
                    ? 'bg-slate-800 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                }`}
                title="मयत असल्यास 'कै.' लावा"
              >
                कै.
              </button>

              {/* Reorder left/right in diagram */}
              {!isRoot && siblingCount > 1 && (
                <>
                  <button
                    type="button"
                    disabled={indexInParent === 0}
                    onClick={() => handleMoveNode(node.id, 'up')}
                    className="p-0.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                    title="डावीकडे / वर घ्या"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={indexInParent === siblingCount - 1}
                    onClick={() => handleMoveNode(node.id, 'down')}
                    className="p-0.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                    title="उजवीकडे / खाली घ्या"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                </>
              )}

              {/* Add smart branch directly under this person */}
              <button
                type="button"
                onClick={() =>
                  isAddingHere ? setAddingUnderId(null) : openAddDrawer(node, depth)
                }
                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors ${
                  isAddingHere
                    ? 'bg-slate-700 text-white'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                }`}
                title="या व्यक्तीच्या खाली नवीन शाखा जोडा"
              >
                <Plus className="w-3 h-3" />
                शाखा
              </button>

              {/* Delete button (protected on root, father, applicant) */}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => handleDeleteNode(node.id)}
                  className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                  title="ही व्यक्ती व तिची उप-शाखा काढा"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* Row 2: Full name input */}
          <div className="mt-1.5 pl-5">
            <input
              type="text"
              value={node.name}
              onChange={(e) => handleNodeFieldEdit(node, { name: e.target.value })}
              placeholder={`${node.relation || 'व्यक्ती'} यांचे पूर्ण नाव`}
              className="w-full px-2.5 py-1 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 font-semibold text-xs"
            />
          </div>

          {/* Inline Smart Branch Drawer */}
          {isAddingHere && (
            <div className="mt-2 ml-5 p-2.5 rounded-md bg-indigo-50/80 border border-indigo-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold text-indigo-950">
                  "{node.name || node.relation}" यांच्या खाली नवीन नातेवाईक जोडा:
                </span>
                <button
                  type="button"
                  onClick={() => setAddingUnderId(null)}
                  className="text-slate-500 hover:text-slate-800 p-0.5"
                  title="बंद करा"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Smart Marathi Relation Presets */}
              <div className="flex flex-wrap gap-1">
                {presets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setNewBranchRelation(preset)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-colors ${
                      newBranchRelation === preset
                        ? 'bg-indigo-600 text-white border-indigo-700'
                        : 'bg-white text-indigo-900 border-indigo-200 hover:bg-indigo-100'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <input
                  type="text"
                  value={newBranchRelation}
                  onChange={(e) => setNewBranchRelation(e.target.value)}
                  placeholder="नाते लिहा (उदा. आत्या, चुलत आजोबा)"
                  className="px-2 py-1 border border-indigo-300 rounded bg-white text-[11px] font-semibold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
                <input
                  type="text"
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleConfirmAddBranch(node.id);
                    }
                  }}
                  placeholder="पूर्ण नाव लिहा (Enter दाबून जोडा)"
                  autoFocus
                  className="px-2 py-1 border border-indigo-300 rounded bg-white text-[11px] font-semibold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <label className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newBranchDeceased}
                    onChange={(e) => setNewBranchDeceased(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  कै. (मयत व्यक्ती)
                </label>

                <button
                  type="button"
                  onClick={() => handleConfirmAddBranch(node.id)}
                  disabled={!newBranchName.trim()}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-[11px] font-bold transition-colors"
                >
                  <Check className="w-3.5 h-3.5" />
                  जोडा
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Recursive children */}
        {hasChildren && !isCollapsed && (
          <div className="pb-0.5">
            {children.map((ch, idx) => renderTreeNode(ch, depth + 1, idx, children.length))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Header Banner */}
      <div className="bg-indigo-50 border border-indigo-200 p-3 rounded-lg text-indigo-950 flex items-start gap-2">
        <GitBranch className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
        <div className="flex-1">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-bold text-sm">स्मार्ट वंशावळ बिल्डर (पृष्ठ ५ / ६)</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
              <Users className="w-3 h-3" />
              एकूण व्यक्ती: {totalPeople}
            </span>
          </div>
          <p className="text-[11px] text-indigo-800 mt-0.5 leading-relaxed">
            खापर पणजोबा, चुलत आजोबा, सर्व काका/चुलते, आत्या, सख्खे भाऊ-बहीण, चुलत भावंडे (अचूक काकांच्या खाली!), मुले-नातू — कोणाच्याही नावापुढील <b>"+ शाखा"</b> बटण दाबून अमर्याद नातेवाईक जोडा.
          </p>
        </div>
      </div>

      {/* Diagram Scale & Rebuild Controls */}
      <div className="border border-slate-200 rounded-lg p-2.5 bg-white flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="font-bold text-[11px] text-slate-700">
            A4 प्रिंट आकार (मोठ्या वंशावळीसाठी):
          </span>
          <div className="flex items-center gap-1 flex-wrap">
            {SCALE_OPTIONS.map((opt) => {
              const active = (v.diagramScale || 'auto') === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    onChange({
                      vanshaval: {
                        ...v,
                        diagramScale: opt.value,
                      },
                    })
                  }
                  className={`px-2 py-1 rounded text-[10.5px] font-bold border transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-700'
                      : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-2">
          <span className="text-[10px] text-slate-500">
            ST जात (पृष्ठ ५) व OBC/SC/VJNT दोन्ही फॉर्मवर आपोआप लागू होते.
          </span>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-600 hover:text-red-600 underline shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              बेसिकवरून पुन्हा बनवा
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-red-700 font-bold">रीसेट करायचे?</span>
              <button
                type="button"
                onClick={handleRebuildFromLegacy}
                className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold hover:bg-red-700"
              >
                होय
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-0.5 rounded bg-slate-200 text-slate-800 text-[10px] font-bold hover:bg-slate-300"
              >
                नाही
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Quick Primary Lineage Inputs (5 core fields synced to tree) */}
      <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-2.5">
        <div className="font-bold text-xs text-slate-800 border-b pb-1 border-slate-200">
          मुख्य मूळ पिढी (जलद एंट्री — ट्रीमध्ये आपोआप अपडेट होते)
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className="font-semibold text-slate-700 block mb-0.5 text-[11px]">
              १. खापर पणजोबा
            </label>
            <input
              type="text"
              value={activeTree.name}
              onChange={(e) =>
                handlePrimaryFieldChange(activeTree.id, 'greatGreatGrandfather', e.target.value)
              }
              placeholder="खापर पणजोबांचे नाव"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 font-semibold"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-0.5 text-[11px]">
              २. पणजोबा
            </label>
            <input
              type="text"
              value={findNodeById(activeTree, 'node-ggf')?.name ?? v.greatGrandfather}
              onChange={(e) =>
                handlePrimaryFieldChange('node-ggf', 'greatGrandfather', e.target.value)
              }
              placeholder="पणजोबांचे नाव"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 font-semibold"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-0.5 text-[11px]">
              ३. आजोबा
            </label>
            <input
              type="text"
              value={findNodeById(activeTree, 'node-gf')?.name ?? v.grandfather}
              onChange={(e) =>
                handlePrimaryFieldChange('node-gf', 'grandfather', e.target.value)
              }
              placeholder="आजोबांचे नाव"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 font-semibold"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-0.5 text-[11px]">
              ४. वडील (अर्जाशी सिंक)
            </label>
            <input
              type="text"
              value={data.fatherName || v.father}
              onChange={(e) => handlePrimaryFieldChange('node-father', 'father', e.target.value)}
              placeholder="वडिलांचे पूर्ण नाव"
              className="w-full px-2.5 py-1.5 border border-amber-300 rounded-md bg-amber-50/40 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 font-semibold"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="font-semibold text-indigo-900 block mb-0.5 text-[11px]">
              ५. अर्जदार (अर्जाशी सिंक)
            </label>
            <input
              type="text"
              value={data.applicantName || v.applicant}
              onChange={(e) =>
                handlePrimaryFieldChange('node-applicant', 'applicant', e.target.value)
              }
              placeholder="अर्जदाराचे पूर्ण नाव"
              className="w-full px-2.5 py-1.5 border border-indigo-300 rounded-md bg-indigo-50/40 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 font-bold"
            />
          </div>
        </div>
      </div>

      {/* 1-Tap Quick Branch Shortcuts */}
      <div className="border border-indigo-200 rounded-lg p-2.5 bg-indigo-50/50 space-y-1.5">
        <div className="font-bold text-[11px] text-indigo-950">
          जलद शाखा जोडा (१ क्लिकमध्ये योग्य जागी जोडा):
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => handleQuickJumpAdd(activeTree.id, 'चुलत पणजोबा', 0)}
            className="px-2 py-1 rounded bg-white border border-indigo-300 hover:bg-indigo-100 text-indigo-900 text-[10.5px] font-bold"
          >
            + चुलत पणजोबा
          </button>
          <button
            type="button"
            onClick={() => handleQuickJumpAdd('node-ggf', 'चुलत आजोबा', 1)}
            className="px-2 py-1 rounded bg-white border border-indigo-300 hover:bg-indigo-100 text-indigo-900 text-[10.5px] font-bold"
          >
            + चुलत आजोबा
          </button>
          <button
            type="button"
            onClick={() => handleQuickJumpAdd('node-gf', 'काका / चुलते', 2)}
            className="px-2 py-1 rounded bg-white border border-slate-300 hover:bg-slate-100 text-slate-900 text-[10.5px] font-bold"
          >
            + काका / चुलते
          </button>
          <button
            type="button"
            onClick={() => handleQuickJumpAdd('node-gf', 'आत्या', 2)}
            className="px-2 py-1 rounded bg-white border border-rose-300 hover:bg-rose-50 text-rose-800 text-[10.5px] font-bold"
          >
            + आत्या (वडिलांची बहीण)
          </button>
          <button
            type="button"
            onClick={() => handleQuickJumpAdd('node-father', 'सख्खा भाऊ', 3)}
            className="px-2 py-1 rounded bg-white border border-emerald-300 hover:bg-emerald-50 text-emerald-900 text-[10.5px] font-bold"
          >
            + सख्खा भाऊ / बहीण
          </button>
          <button
            type="button"
            onClick={() => handleQuickJumpAdd('node-applicant', 'मुलगा', 4)}
            className="px-2 py-1 rounded bg-white border border-indigo-300 hover:bg-indigo-100 text-indigo-900 text-[10.5px] font-bold"
          >
            + अर्जदाराचे मूल
          </button>
        </div>
      </div>

      {/* Recursive Interactive Tree Builder */}
      <div className="border border-slate-200 rounded-lg p-2.5 bg-slate-50/70">
        <div className="font-bold text-xs text-slate-900 mb-1.5 flex items-center justify-between">
          <span>संपूर्ण कुटुंब शाखा रचना (कोणाच्याही खाली अमर्याद शाखा)</span>
          <span className="text-[10px] font-normal text-slate-500">
            ↑↓ क्रम बदला | कै. मयत
          </span>
        </div>

        {renderTreeNode(activeTree, 0, 0, 1)}
      </div>

      {/* नाव बदल / तफावत — स्मार्ट बहु-व्यक्ती व सर्व महसूल/शाळा कागदपत्रे */}
      {(() => {
        const discrepancies = getEffectiveNameDiscrepancies(data);
        const treePeople = flattenVanshavalPeople(activeTree);

        const persistDiscrepancies = (nextList: NameDiscrepancyEntry[]) => {
          const first = nextList[0];
          onChange({
            nameDiscrepancies: nextList,
            // Keep legacy single fields synced with entry #1 for backwards compatibility
            oldNameOnLC: first ? first.oldName : '',
            newNameOfficial: first ? first.correctName : '',
            nameDiscrepancyPerson: first
              ? first.personRelation.includes('वडील')
                ? 'वडिलांच्या'
                : first.personRelation.includes('आजोबा')
                ? 'आजोबांच्या'
                : 'माझे'
              : 'माझे',
          });
        };

        const handleAddDiscrepancy = (preset?: { relation: string; name: string }) => {
          const newEntry: NameDiscrepancyEntry = {
            id: makeDiscrepancyId(),
            personRelation: preset?.relation || 'माझे (अर्जदार)',
            documentType: 'शाळा सोडल्याचा दाखला',
            docRefNo: '',
            oldName: '',
            correctName: preset?.name || '',
          };
          persistDiscrepancies([...discrepancies, newEntry]);
        };

        const handleUpdateDiscrepancy = (
          id: string,
          patch: Partial<NameDiscrepancyEntry>
        ) => {
          const next = discrepancies.map((item) =>
            item.id === id ? { ...item, ...patch } : item
          );
          persistDiscrepancies(next);
        };

        const handleRemoveDiscrepancy = (id: string) => {
          persistDiscrepancies(discrepancies.filter((item) => item.id !== id));
        };

        const handleClearAllDiscrepancies = () => {
          persistDiscrepancies([]);
        };

        return (
          <div className="border border-amber-300 rounded-lg p-3 bg-amber-50/50 space-y-3">
            <div className="flex items-start justify-between gap-2 border-b pb-2 border-amber-200">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-sm text-slate-900">
                    नाव बदल / तफावत (सर्व व्यक्ती व सर्व कागदपत्रे)
                  </div>
                  <p className="text-[11px] text-slate-700 mt-0.5 leading-snug">
                    फक्त शाळा सोडल्याचा दाखलाच नाही तर <b>७/१२, ८-अ, फेरफार, कोतवाल बुक, जन्म दाखला, महसूल नोंद, रेशन/आधार</b> अशा कोणत्याही कागदपत्रावर <b>अर्जदारापासून सर्व नातेवाईकांचे</b> एकापेक्षा जास्त नाव बदल जोडा.
                  </p>
                </div>
              </div>
              {discrepancies.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAllDiscrepancies}
                  className="text-[10.5px] font-bold text-red-600 hover:text-red-800 underline shrink-0"
                >
                  सर्व काढा
                </button>
              )}
            </div>

            {/* 1-Tap smart picker from existing Vanshaval relatives */}
            {treePeople.length > 0 && (
              <div className="bg-white/80 border border-amber-200 rounded-md p-2 space-y-1.5">
                <div className="text-[10.5px] font-bold text-amber-950 flex items-center gap-1">
                  <FileText className="w-3 h-3" />
                  वंशावळीतील व्यक्तींवर क्लिक करून थेट नाव तफावत जोडा:
                </div>
                <div className="flex flex-wrap gap-1">
                  {treePeople.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        handleAddDiscrepancy({
                          relation: p.relation === 'अर्जदार' ? 'माझे (अर्जदार)' : p.relation,
                          name: p.name,
                        })
                      }
                      className="px-2 py-0.5 rounded-full bg-amber-100/70 hover:bg-amber-200 border border-amber-300 text-amber-950 text-[10px] font-semibold transition-colors"
                      title={`${p.relation}: ${p.name} यांच्यासाठी नवीन नाव तफावत नोंद जोडा`}
                    >
                      + {p.relation}: {p.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Existing Discrepancy Entry Cards */}
            <div className="space-y-2.5">
              {discrepancies.map((entry, idx) => (
                <div
                  key={entry.id}
                  className="rounded-lg border border-amber-300 bg-white p-2.5 space-y-2 shadow-2xs"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-1">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-900">
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300">
                        तफावत क्र. {toMarathiNumeral(idx + 1)}
                      </span>
                      <span className="text-slate-700 font-semibold truncate max-w-[180px]">
                        {entry.personRelation || 'व्यक्ती'} — {entry.documentType || 'कागदपत्र'}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveDiscrepancy(entry.id)}
                      className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-red-600 hover:text-red-800 px-1.5 py-0.5 rounded hover:bg-red-50"
                      title="ही नोंद काढा"
                    >
                      <Trash2 className="w-3 h-3" />
                      काढा
                    </button>
                  </div>

                  {/* Row 1: Who (Relation dropdown + custom) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-0.5 text-[10.5px]">
                        कोणाच्या नावात तफावत आहे? (नाते)
                      </label>
                      <select
                        value={
                          DISCREPANCY_PERSON_PRESETS.includes(entry.personRelation)
                            ? entry.personRelation
                            : '__custom__'
                        }
                        onChange={(e) => {
                          if (e.target.value !== '__custom__') {
                            handleUpdateDiscrepancy(entry.id, {
                              personRelation: e.target.value,
                            });
                          }
                        }}
                        className="w-full px-2 py-1 border border-slate-300 rounded bg-white text-[11px] font-semibold text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                      >
                        {DISCREPANCY_PERSON_PRESETS.map((rel) => (
                          <option key={rel} value={rel}>
                            {rel}
                          </option>
                        ))}
                        <option value="__custom__">इतर नाते (खाली टाईप करा)</option>
                      </select>
                      <input
                        type="text"
                        value={entry.personRelation}
                        onChange={(e) =>
                          handleUpdateDiscrepancy(entry.id, {
                            personRelation: e.target.value,
                          })
                        }
                        placeholder="उदा. मोठे काका, चुलत आजोबा, आत्या"
                        className="mt-1 w-full px-2 py-1 border border-slate-200 rounded bg-slate-50 text-[10.5px] text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>

                    {/* Document Type dropdown + custom */}
                    <div>
                      <label className="font-semibold text-slate-700 block mb-0.5 text-[10.5px]">
                        कोणत्या कागदपत्रावर / महसूल पुराव्यावर?
                      </label>
                      <select
                        value={
                          DISCREPANCY_DOCUMENT_PRESETS.includes(entry.documentType)
                            ? entry.documentType
                            : '__custom__'
                        }
                        onChange={(e) => {
                          if (e.target.value !== '__custom__') {
                            handleUpdateDiscrepancy(entry.id, {
                              documentType: e.target.value,
                            });
                          }
                        }}
                        className="w-full px-2 py-1 border border-slate-300 rounded bg-white text-[11px] font-semibold text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                      >
                        {DISCREPANCY_DOCUMENT_PRESETS.map((doc) => (
                          <option key={doc} value={doc}>
                            {doc}
                          </option>
                        ))}
                        <option value="__custom__">इतर कागदपत्र (खाली टाईप करा)</option>
                      </select>
                      <input
                        type="text"
                        value={entry.documentType}
                        onChange={(e) =>
                          handleUpdateDiscrepancy(entry.id, {
                            documentType: e.target.value,
                          })
                        }
                        placeholder="कागदपत्राचे नाव लिहा (उदा. फेरफार उतारा)"
                        className="mt-1 w-full px-2 py-1 border border-slate-200 rounded bg-slate-50 text-[10.5px] text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  {/* Row 2: Optional document reference number / year */}
                  <div>
                    <label className="font-semibold text-slate-700 block mb-0.5 text-[10.5px]">
                      गट क्र. / फेरफार क्र. / रजिस्टर क्र. / वर्ष (ऐच्छिक)
                    </label>
                    <input
                      type="text"
                      value={entry.docRefNo || ''}
                      onChange={(e) =>
                        handleUpdateDiscrepancy(entry.id, { docRefNo: e.target.value })
                      }
                      placeholder="उदा. गट क्र. १४५ / फेरफार क्र. ३२० / सन १९६५"
                      className="w-full px-2 py-1 border border-slate-300 rounded bg-white text-[11px] text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  {/* Row 3: Old Name vs Correct Name */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-0.5 text-[10.5px]">
                        कागदपत्रावरील जुने / वेगळे नाव *
                      </label>
                      <input
                        type="text"
                        value={entry.oldName}
                        onChange={(e) =>
                          handleUpdateDiscrepancy(entry.id, { oldName: e.target.value })
                        }
                        placeholder="उदा. कागदपत्रावरील नोंदलेले नाव"
                        className="w-full px-2.5 py-1.5 border border-amber-300 rounded bg-amber-50/40 text-[11.5px] font-semibold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 block mb-0.5 text-[10.5px]">
                        बरोबर / अधिकृत नाव *
                      </label>
                      <input
                        type="text"
                        value={entry.correctName}
                        onChange={(e) =>
                          handleUpdateDiscrepancy(entry.id, {
                            correctName: e.target.value,
                          })
                        }
                        placeholder="उदा. आधार / वंशावळीतील बरोबर नाव"
                        className="w-full px-2.5 py-1.5 border border-emerald-300 rounded bg-emerald-50/40 text-[11.5px] font-semibold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Add Another Discrepancy Entry Button */}
            <button
              type="button"
              onClick={() => handleAddDiscrepancy()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              {discrepancies.length === 0
                ? 'नाव बदल / तफावत नोंद जोडा'
                : 'अजून एका व्यक्तीची / कागदपत्राची तफावत जोडा'}
            </button>

            {/* Live exact affidavit preview */}
            <div>
              <div className="text-[10.5px] font-bold text-slate-700 mb-1">
                फॉर्मवर दिसणारा थेट मजकूर (Live Preview):
              </div>
              <NameDiscrepancyClause
                data={data}
                entriesOverride={discrepancies}
                compact
              />
            </div>
          </div>
        );
      })()}
    </div>
  );
};
