import React from 'react';
import { STFormData, VanshavalNode } from '../../types/form';
import {
  getEffectiveVanshavalTree,
  syncNamesIntoTree,
  countTreeLeaves,
  getTreeDepth,
} from '../../utils/vanshavalHelpers';

interface VanshavalTreeDiagramProps {
  data: STFormData;
}

type ScaleTier = 'normal' | 'compact' | 'ultra';

const TIER_STYLES: Record<
  ScaleTier,
  {
    boxPad: string;
    boxMaxW: string;
    boxMinW: string;
    relText: string;
    nameText: string;
    stemH: string;
    colPadX: string;
    headingText: string;
    containerPad: string;
  }
> = {
  normal: {
    boxPad: 'px-2 py-0.5',
    boxMaxW: 'max-w-[140px]',
    boxMinW: 'min-w-[88px]',
    relText: 'text-[8.5px] leading-tight',
    nameText: 'text-[10.5px] leading-tight',
    stemH: 'h-2.5',
    colPadX: 'px-1',
    headingText: 'text-xs',
    containerPad: 'px-1.5 py-1.5',
  },
  compact: {
    boxPad: 'px-1.5 py-0.5',
    boxMaxW: 'max-w-[108px]',
    boxMinW: 'min-w-[66px]',
    relText: 'text-[7.5px] leading-tight',
    nameText: 'text-[9px] leading-tight',
    stemH: 'h-2',
    colPadX: 'px-[3px]',
    headingText: 'text-[11px]',
    containerPad: 'px-1 py-1',
  },
  ultra: {
    boxPad: 'px-1 py-[2px]',
    boxMaxW: 'max-w-[82px]',
    boxMinW: 'min-w-[46px]',
    relText: 'text-[6.5px] leading-[1.1]',
    nameText: 'text-[7.8px] leading-[1.12]',
    stemH: 'h-1.5',
    colPadX: 'px-[2px]',
    headingText: 'text-[10.5px]',
    containerPad: 'px-0.5 py-1',
  },
};

const formatDisplayName = (node: VanshavalNode): string => {
  const raw = (node.name || '').trim();
  if (!raw) return '________';
  if (node.isDeceased && !raw.startsWith('कै.') && !raw.startsWith('कै ')) {
    return `कै. ${raw}`;
  }
  return raw;
};

const getNodeBoxClasses = (node: VanshavalNode): string => {
  if (node.isApplicant) {
    return 'border-2 border-indigo-900 bg-indigo-50/90 text-slate-950';
  }
  if (node.isFather) {
    return 'border-2 border-slate-900 bg-amber-50/80 text-slate-950';
  }
  const rel = node.relation || '';
  if (rel.includes('आत्या')) {
    return 'border border-slate-800 bg-rose-50/40 text-slate-900';
  }
  if (rel.includes('काका') || rel.includes('चुलते')) {
    return 'border border-slate-800 bg-slate-50 text-slate-950';
  }
  return 'border border-slate-900 bg-white text-slate-950';
};

interface TreeBranchNodeProps {
  node: VanshavalNode;
  tier: ScaleTier;
  isOnlyChild?: boolean;
}

const TreeBranchNode: React.FC<TreeBranchNodeProps> = ({ node, tier }) => {
  const s = TIER_STYLES[tier];
  const children = node.children || [];
  const hasChildren = children.length > 0;
  const displayName = formatDisplayName(node);

  return (
    <div className="flex flex-col items-center shrink-0">
      {/* Person Box */}
      <div
        className={`${getNodeBoxClasses(node)} ${s.boxPad} ${s.boxMinW} ${s.boxMaxW} text-center rounded-[2px] break-words`}
      >
        <div
          className={`${s.relText} ${
            node.isApplicant ? 'font-bold text-indigo-900' : 'font-normal text-slate-700'
          }`}
        >
          {node.relation || 'नातेवाईक'}
        </div>
        <div
          className={`${s.nameText} ${
            node.isApplicant || node.isFather ? 'font-bold' : 'font-semibold'
          } text-slate-950`}
        >
          {displayName}
        </div>
      </div>

      {/* Children Branches */}
      {hasChildren && (
        <div className="flex flex-col items-center w-full">
          {/* Vertical stem down from parent box */}
          <div className={`w-[1.5px] ${s.stemH} bg-slate-900 shrink-0`} />

          {children.length === 1 ? (
            <TreeBranchNode node={children[0]} tier={tier} isOnlyChild />
          ) : (
            /* Zero-gap flex row so horizontal borders meet seamlessly across all siblings */
            <div className="flex items-start justify-center">
              {children.map((child, idx) => (
                <div key={child.id} className="flex flex-col items-center">
                  {/* T-junction connector bar */}
                  <div className={`w-full ${s.stemH} flex items-stretch`}>
                    <div
                      className={`flex-1 ${
                        idx > 0 ? 'border-t-[1.5px] border-slate-900' : ''
                      }`}
                    />
                    <div className="w-[1.5px] h-full bg-slate-900 shrink-0" />
                    <div
                      className={`flex-1 ${
                        idx < children.length - 1 ? 'border-t-[1.5px] border-slate-900' : ''
                      }`}
                    />
                  </div>
                  {/* Child subtree with inner padding only (keeps connector bar continuous) */}
                  <div className={s.colPadX}>
                    <TreeBranchNode node={child} tier={tier} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const VanshavalTreeDiagram: React.FC<VanshavalTreeDiagramProps> = ({ data }) => {
  const v = data.vanshaval;
  const rawTree = getEffectiveVanshavalTree(data);
  const syncedTree = syncNamesIntoTree(
    rawTree,
    data.applicantName || v.applicant || '',
    data.fatherName || v.father || ''
  );

  const leafCount = countTreeLeaves(syncedTree);
  const depth = getTreeDepth(syncedTree);

  const requestedScale = v.diagramScale || 'auto';
  let tier: ScaleTier = 'normal';
  if (requestedScale === 'auto') {
    if (leafCount >= 8 || depth >= 7) {
      tier = 'ultra';
    } else if (leafCount >= 5 || depth >= 6) {
      tier = 'compact';
    } else {
      tier = 'normal';
    }
  } else {
    tier = requestedScale;
  }

  const s = TIER_STYLES[tier];

  return (
    <div
      className={`w-full my-1.5 ${s.containerPad} border border-slate-800 bg-white overflow-hidden`}
    >
      <div className={`text-center font-bold ${s.headingText} mb-1.5 tracking-wide underline text-slate-950`}>
        कुटुंबाची वंशावळ (Family Tree)
      </div>

      {/* Centered flex wrapper so tree fits cleanly inside A4 without clipping */}
      <div className="w-full flex justify-center items-start">
        <div className="inline-flex flex-col items-center max-w-full">
          <TreeBranchNode node={syncedTree} tier={tier} />
        </div>
      </div>

      {/* Compact legend row for print clarity */}
      <div className="mt-1.5 pt-1 border-t border-dashed border-slate-300 flex items-center justify-center gap-3 text-[7.5px] text-slate-600 flex-wrap">
        <span className="inline-flex items-center gap-1">
          <span className="inline-block w-2.5 h-2 border-2 border-indigo-900 bg-indigo-50" />
          अर्जदार
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block w-2.5 h-2 border-2 border-slate-900 bg-amber-50" />
          वडील
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block w-2.5 h-2 border border-slate-800 bg-slate-50" />
          काका / चुलते
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block w-2.5 h-2 border border-slate-800 bg-rose-50/60" />
          आत्या
        </span>
        <span>(कै. = मयत)</span>
      </div>
    </div>
  );
};
