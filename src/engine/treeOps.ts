import { produce } from 'immer';
import type {
  CrossLink,
  LayoutConfig,
  LinkId,
  MindMapDocument,
  MindMapNode,
  NodeId,
  NodeStyle,
  ThemeConfig,
} from '@/types/mindmap';
import { getPaletteById, STUDIO_VIBRANT_PALETTE } from '@/types/theme';

export function createNodeId(): NodeId {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return `n_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `n_${Math.random().toString(36).slice(2, 10)}`;
}

export function getNextBranchColor(doc: MindMapDocument): string {
  const root = doc.nodes[doc.rootId];
  const palette = getPaletteById(doc.theme.paletteId).colors;
  const count = root ? root.childrenIds.length : 0;
  return palette[count % palette.length] ?? '#7c3aed';
}

export function countSubtreeNodes(
  doc: MindMapDocument,
  nodeId: NodeId,
  visited = new Set<NodeId>()
): number {
  if (visited.has(nodeId)) return 0;
  visited.add(nodeId);
  const node = doc.nodes[nodeId];
  if (!node) return 0;
  let total = 1;
  for (const childId of node.childrenIds) {
    total += countSubtreeNodes(doc, childId, visited);
  }
  return total;
}

export function pickBalancedSide(doc: MindMapDocument): 'left' | 'right' {
  const root = doc.nodes[doc.rootId];
  if (!root) return 'right';

  let rightWeight = 0;
  let leftWeight = 0;

  for (let i = 0; i < root.childrenIds.length; i++) {
    const childId = root.childrenIds[i]!;
    const child = doc.nodes[childId];
    if (!child) continue;
    const weight = countSubtreeNodes(doc, childId);
    const resolvedSide =
      child.side === 'left' || child.side === 'right'
        ? child.side
        : i % 2 === 0
          ? 'right'
          : 'left';
    if (resolvedSide === 'left') {
      leftWeight += weight;
    } else {
      rightWeight += weight;
    }
  }

  return rightWeight <= leftWeight ? 'right' : 'left';
}

export function resolveBranchColor(
  doc: MindMapDocument,
  nodeId: NodeId
): string {
  let currId: NodeId | null = nodeId;
  const seen = new Set<NodeId>();

  while (currId && !seen.has(currId)) {
    seen.add(currId);
    const node: MindMapNode | undefined = doc.nodes[currId];
    if (!node) break;
    if (node.branchColor) return node.branchColor;
    if (node.parentId === doc.rootId) {
      return STUDIO_VIBRANT_PALETTE.colors[0] ?? '#7c3aed';
    }
    currId = node.parentId;
  }

  return '#7c3aed';
}

export function getNodeDepth(doc: MindMapDocument, nodeId: NodeId): number {
  let depth = 0;
  let currId: NodeId | null = nodeId;
  const seen = new Set<NodeId>();

  while (currId && !seen.has(currId)) {
    seen.add(currId);
    const node: MindMapNode | undefined = doc.nodes[currId];
    if (!node || node.parentId === null) break;
    depth += 1;
    currId = node.parentId;
  }

  return depth;
}

export function collectSubtreeIds(
  doc: MindMapDocument,
  rootNodeId: NodeId
): NodeId[] {
  const result: NodeId[] = [];
  const stack: NodeId[] = [rootNodeId];
  const seen = new Set<NodeId>();

  while (stack.length > 0) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    const node = doc.nodes[id];
    if (!node) continue;
    seen.add(id);
    result.push(id);
    for (let i = node.childrenIds.length - 1; i >= 0; i--) {
      stack.push(node.childrenIds[i]!);
    }
  }

  return result;
}

export function addChildNode(
  doc: MindMapDocument,
  parentId: NodeId,
  text = 'New idea'
): { doc: MindMapDocument; createdId: NodeId | null } {
  if (!doc.nodes[parentId]) {
    return { doc, createdId: null };
  }

  const createdId = createNodeId();
  const now = new Date().toISOString();
  const isDirectChildOfRoot = parentId === doc.rootId;
  const branchColor = isDirectChildOfRoot
    ? getNextBranchColor(doc)
    : undefined;
  const side = isDirectChildOfRoot ? pickBalancedSide(doc) : undefined;

  const nextDoc = produce(doc, (draft) => {
    const parent = draft.nodes[parentId];
    if (!parent) return;

    draft.nodes[createdId] = {
      id: createdId,
      parentId,
      childrenIds: [],
      text,
      ...(side ? { side } : {}),
      ...(branchColor ? { branchColor } : {}),
      createdAt: now,
      updatedAt: now,
    };

    parent.childrenIds.push(createdId);
    parent.collapsed = false;
    parent.updatedAt = now;
    draft.updatedAt = now;
  });

  return { doc: nextDoc, createdId };
}

export function addSiblingNode(
  doc: MindMapDocument,
  targetId: NodeId,
  text = 'New idea'
): { doc: MindMapDocument; createdId: NodeId | null } {
  const target = doc.nodes[targetId];
  if (!target || target.parentId === null) {
    return { doc, createdId: null };
  }

  const parentId = target.parentId;
  const parent = doc.nodes[parentId];
  if (!parent) {
    return { doc, createdId: null };
  }

  const createdId = createNodeId();
  const now = new Date().toISOString();
  const isDirectChildOfRoot = parentId === doc.rootId;
  const branchColor = isDirectChildOfRoot
    ? getNextBranchColor(doc)
    : undefined;
  const side = isDirectChildOfRoot
    ? target.side === 'left' || target.side === 'right'
      ? target.side
      : 'right'
    : undefined;

  const nextDoc = produce(doc, (draft) => {
    const draftParent = draft.nodes[parentId];
    if (!draftParent) return;

    draft.nodes[createdId] = {
      id: createdId,
      parentId,
      childrenIds: [],
      text,
      ...(side ? { side } : {}),
      ...(branchColor ? { branchColor } : {}),
      createdAt: now,
      updatedAt: now,
    };

    const idx = draftParent.childrenIds.indexOf(targetId);
    if (idx === -1) {
      draftParent.childrenIds.push(createdId);
    } else {
      draftParent.childrenIds.splice(idx + 1, 0, createdId);
    }
    draftParent.updatedAt = now;
    draft.updatedAt = now;
  });

  return { doc: nextDoc, createdId };
}

export function deleteSubtree(
  doc: MindMapDocument,
  targetId: NodeId
): { doc: MindMapDocument; nextSelectedId: NodeId | null } {
  if (targetId === doc.rootId) {
    return { doc, nextSelectedId: doc.rootId };
  }

  const target = doc.nodes[targetId];
  if (!target || target.parentId === null) {
    return { doc, nextSelectedId: null };
  }

  const parent = doc.nodes[target.parentId];
  if (!parent) {
    return { doc, nextSelectedId: null };
  }

  const siblingIdx = parent.childrenIds.indexOf(targetId);
  const nextSiblingId =
    parent.childrenIds[siblingIdx + 1] ??
    parent.childrenIds[siblingIdx - 1] ??
    parent.id;

  const toDelete = new Set(collectSubtreeIds(doc, targetId));
  const now = new Date().toISOString();

  const nextDoc = produce(doc, (draft) => {
    const draftParent = draft.nodes[parent.id];
    if (draftParent) {
      draftParent.childrenIds = draftParent.childrenIds.filter(
        (id) => id !== targetId
      );
      draftParent.updatedAt = now;
    }

    for (const id of toDelete) {
      delete draft.nodes[id];
    }

    draft.crossLinks = draft.crossLinks.filter(
      (link) => !toDelete.has(link.sourceId) && !toDelete.has(link.targetId)
    );
    draft.updatedAt = now;
  });

  return { doc: nextDoc, nextSelectedId: nextSiblingId };
}

export function toggleCollapseNode(
  doc: MindMapDocument,
  nodeId: NodeId
): MindMapDocument {
  if (nodeId === doc.rootId) return doc;
  const node = doc.nodes[nodeId];
  if (!node || node.childrenIds.length === 0) return doc;

  const now = new Date().toISOString();
  return produce(doc, (draft) => {
    const target = draft.nodes[nodeId];
    if (!target) return;
    target.collapsed = !target.collapsed;
    target.updatedAt = now;
    draft.updatedAt = now;
  });
}

export function renameNode(
  doc: MindMapDocument,
  nodeId: NodeId,
  newText: string
): MindMapDocument {
  const existing = doc.nodes[nodeId];
  if (!existing) return doc;

  const trimmedCheck = newText.trim();
  const finalText = trimmedCheck.length > 0 ? newText : existing.text;
  if (finalText === existing.text) return doc;

  const now = new Date().toISOString();
  return produce(doc, (draft) => {
    const target = draft.nodes[nodeId];
    if (!target) return;
    target.text = finalText;
    target.updatedAt = now;
    if (nodeId === draft.rootId) {
      draft.title = finalText;
    }
    draft.updatedAt = now;
  });
}

export function updateLayoutConfig(
  doc: MindMapDocument,
  partial: Partial<LayoutConfig>
): MindMapDocument {
  const now = new Date().toISOString();
  return produce(doc, (draft) => {
    draft.layout = { ...draft.layout, ...partial };
    draft.updatedAt = now;
  });
}

export function setNodeManualOffset(
  doc: MindMapDocument,
  nodeId: NodeId,
  offset: { dx: number; dy: number } | undefined
): MindMapDocument {
  if (!doc.nodes[nodeId]) return doc;
  const now = new Date().toISOString();
  return produce(doc, (draft) => {
    const target = draft.nodes[nodeId];
    if (!target) return;
    if (offset && (offset.dx !== 0 || offset.dy !== 0)) {
      target.manualOffset = offset;
    } else {
      delete target.manualOffset;
    }
    target.updatedAt = now;
    draft.updatedAt = now;
  });
}

export function resetAllManualOffsets(doc: MindMapDocument): MindMapDocument {
  const hasAny = Object.values(doc.nodes).some((n) => Boolean(n.manualOffset));
  if (!hasAny) return doc;
  const now = new Date().toISOString();
  return produce(doc, (draft) => {
    for (const node of Object.values(draft.nodes)) {
      if (node.manualOffset) {
        delete node.manualOffset;
        node.updatedAt = now;
      }
    }
    draft.updatedAt = now;
  });
}

export function isDescendantOrSelf(
  doc: MindMapDocument,
  candidateId: NodeId,
  ancestorId: NodeId
): boolean {
  if (candidateId === ancestorId) return true;
  let currId: NodeId | null = candidateId;
  const seen = new Set<NodeId>();

  while (currId && !seen.has(currId)) {
    seen.add(currId);
    const node: MindMapNode | undefined = doc.nodes[currId];
    if (!node) return false;
    if (node.parentId === ancestorId) return true;
    currId = node.parentId;
  }

  return false;
}

export function reparentNode(
  doc: MindMapDocument,
  nodeId: NodeId,
  newParentId: NodeId,
  options?: { insertIndex?: number; side?: 'left' | 'right' }
): MindMapDocument {
  if (nodeId === doc.rootId) return doc;
  const node = doc.nodes[nodeId];
  const newParent = doc.nodes[newParentId];
  if (!node || !newParent || !node.parentId) return doc;

  // Cycle protection: cannot attach node under itself or its own descendant
  if (isDescendantOrSelf(doc, newParentId, nodeId)) {
    return doc;
  }

  const oldParentId = node.parentId;
  const isSameParent = oldParentId === newParentId;
  const nextSide =
    newParentId === doc.rootId
      ? options?.side ?? node.side ?? 'right'
      : undefined;

  if (
    isSameParent &&
    options?.insertIndex === undefined &&
    (newParentId !== doc.rootId || node.side === nextSide)
  ) {
    return doc;
  }

  const now = new Date().toISOString();
  const l1Color =
    newParentId === doc.rootId
      ? node.branchColor ?? getNextBranchColor(doc)
      : undefined;

  return produce(doc, (draft) => {
    const draftNode = draft.nodes[nodeId];
    const draftOldParent = draft.nodes[oldParentId];
    const draftNewParent = draft.nodes[newParentId];
    if (!draftNode || !draftOldParent || !draftNewParent) return;

    const oldIdx = draftOldParent.childrenIds.indexOf(nodeId);
    if (oldIdx !== -1) {
      draftOldParent.childrenIds.splice(oldIdx, 1);
      draftOldParent.updatedAt = now;
    }

    if (options?.insertIndex !== undefined) {
      let targetIdx = Math.max(
        0,
        Math.min(options.insertIndex, draftNewParent.childrenIds.length)
      );
      if (isSameParent && oldIdx !== -1 && oldIdx < options.insertIndex) {
        targetIdx = Math.max(0, options.insertIndex - 1);
      }
      draftNewParent.childrenIds.splice(targetIdx, 0, nodeId);
    } else {
      draftNewParent.childrenIds.push(nodeId);
    }

    draftNewParent.collapsed = false;
    draftNewParent.updatedAt = now;

    draftNode.parentId = newParentId;
    delete draftNode.manualOffset;

    if (newParentId === draft.rootId) {
      draftNode.side = nextSide;
      draftNode.branchColor = l1Color;
    } else {
      delete draftNode.side;
      delete draftNode.branchColor;
    }

    draftNode.updatedAt = now;
    draft.updatedAt = now;
  });
}

export function reorderSibling(
  doc: MindMapDocument,
  nodeId: NodeId,
  insertIndex: number
): MindMapDocument {
  const node = doc.nodes[nodeId];
  if (!node || !node.parentId) return doc;
  const parent = doc.nodes[node.parentId];
  if (!parent) return doc;

  const oldIndex = parent.childrenIds.indexOf(nodeId);
  if (oldIndex === -1) return doc;

  const boundedTarget = Math.max(
    0,
    Math.min(insertIndex, parent.childrenIds.length)
  );
  const adjustedIndex =
    oldIndex < boundedTarget ? boundedTarget - 1 : boundedTarget;

  if (adjustedIndex === oldIndex) return doc;

  const now = new Date().toISOString();
  return produce(doc, (draft) => {
    const draftParent = draft.nodes[node.parentId!];
    if (!draftParent) return;
    draftParent.childrenIds.splice(oldIndex, 1);
    draftParent.childrenIds.splice(adjustedIndex, 0, nodeId);
    draftParent.updatedAt = now;
    draft.updatedAt = now;
  });
}

export function addCrossLink(
  doc: MindMapDocument,
  sourceId: NodeId,
  targetId: NodeId,
  label?: string
): { doc: MindMapDocument; createdId: LinkId | null } {
  if (sourceId === targetId) return { doc, createdId: null };
  if (!doc.nodes[sourceId] || !doc.nodes[targetId]) {
    return { doc, createdId: null };
  }

  const duplicate = doc.crossLinks.some(
    (link) =>
      (link.sourceId === sourceId && link.targetId === targetId) ||
      (link.sourceId === targetId && link.targetId === sourceId)
  );
  if (duplicate) return { doc, createdId: null };

  const createdId: LinkId = `link_${createNodeId().slice(2)}`;
  const now = new Date().toISOString();
  const newLink: CrossLink = {
    id: createdId,
    sourceId,
    targetId,
    ...(label ? { label } : {}),
    dashed: true,
  };

  const nextDoc = produce(doc, (draft) => {
    draft.crossLinks.push(newLink);
    draft.updatedAt = now;
  });

  return { doc: nextDoc, createdId };
}

export function removeCrossLink(
  doc: MindMapDocument,
  linkId: LinkId
): MindMapDocument {
  if (!doc.crossLinks.some((l) => l.id === linkId)) return doc;
  const now = new Date().toISOString();
  return produce(doc, (draft) => {
    draft.crossLinks = draft.crossLinks.filter((l) => l.id !== linkId);
    draft.updatedAt = now;
  });
}

export function updateThemeConfig(
  doc: MindMapDocument,
  partial: Partial<ThemeConfig>
): MindMapDocument {
  const now = new Date().toISOString();
  const paletteChanged =
    partial.paletteId !== undefined &&
    partial.paletteId !== doc.theme.paletteId;

  return produce(doc, (draft) => {
    draft.theme = { ...draft.theme, ...partial };
    if (paletteChanged) {
      const palette = getPaletteById(draft.theme.paletteId).colors;
      const root = draft.nodes[draft.rootId];
      if (root) {
        root.childrenIds.forEach((childId, idx) => {
          const child = draft.nodes[childId];
          if (child) {
            child.branchColor = palette[idx % palette.length] ?? '#7c3aed';
            child.updatedAt = now;
          }
        });
      }
    }
    draft.updatedAt = now;
  });
}

export function updateNodeStyle(
  doc: MindMapDocument,
  nodeId: NodeId,
  partial: Partial<NodeStyle>
): MindMapDocument {
  if (!doc.nodes[nodeId]) return doc;
  const now = new Date().toISOString();
  return produce(doc, (draft) => {
    const target = draft.nodes[nodeId];
    if (!target) return;
    target.style = { ...(target.style ?? {}), ...partial };
    target.updatedAt = now;
    draft.updatedAt = now;
  });
}

export function resetNodeStyle(
  doc: MindMapDocument,
  nodeId: NodeId
): MindMapDocument {
  const existing = doc.nodes[nodeId];
  if (!existing || !existing.style) return doc;
  const now = new Date().toISOString();
  return produce(doc, (draft) => {
    const target = draft.nodes[nodeId];
    if (!target) return;
    if (nodeId === draft.rootId) {
      target.style = {
        shape: 'pill',
        backgroundColor: '#26145a',
        borderColor: '#eab308',
        borderWidth: 3,
        textColor: '#ffffff',
        fontSize: 18,
        fontWeight: 'bold',
      };
    } else {
      delete target.style;
    }
    target.updatedAt = now;
    draft.updatedAt = now;
  });
}

export function updateNodeBranchColor(
  doc: MindMapDocument,
  nodeId: NodeId,
  color: string
): MindMapDocument {
  const targetNode = doc.nodes[nodeId];
  if (!targetNode) return doc;
  const now = new Date().toISOString();
  return produce(doc, (draft) => {
    const target = draft.nodes[nodeId];
    if (!target) return;
    if (nodeId === draft.rootId) {
      target.style = { ...(target.style ?? {}), borderColor: color };
    } else {
      target.branchColor = color;
      if (target.style?.borderColor) {
        delete target.style.borderColor;
      }
    }
    target.updatedAt = now;
    draft.updatedAt = now;
  });
}

export function updateNodesBranchColorBatch(
  doc: MindMapDocument,
  nodeIds: NodeId[],
  color: string
): MindMapDocument {
  const validIds = nodeIds.filter((id) => Boolean(doc.nodes[id]));
  if (validIds.length === 0) return doc;
  const now = new Date().toISOString();
  return produce(doc, (draft) => {
    for (const id of validIds) {
      const target = draft.nodes[id];
      if (!target) continue;
      if (id === draft.rootId) {
        target.style = { ...(target.style ?? {}), borderColor: color };
      } else {
        target.branchColor = color;
        if (target.style?.borderColor) {
          delete target.style.borderColor;
        }
      }
      target.updatedAt = now;
    }
    draft.updatedAt = now;
  });
}

export function addChildrenBatch(
  doc: MindMapDocument,
  parentId: NodeId,
  labels: string[]
): { doc: MindMapDocument; createdIds: NodeId[] } {
  const cleaned = labels.map((l) => l.trim()).filter((l) => l.length > 0);
  if (!doc.nodes[parentId] || cleaned.length === 0) {
    return { doc, createdIds: [] };
  }

  let workingDoc = doc;
  const createdIds: NodeId[] = [];
  for (const label of cleaned) {
    const res = addChildNode(workingDoc, parentId, label);
    workingDoc = res.doc;
    if (res.createdId) {
      createdIds.push(res.createdId);
    }
  }

  return { doc: workingDoc, createdIds };
}

export function deleteNodesBatch(
  doc: MindMapDocument,
  targetIds: NodeId[]
): { doc: MindMapDocument; nextSelectedId: NodeId | null } {
  const filtered = targetIds.filter(
    (id) => id !== doc.rootId && Boolean(doc.nodes[id])
  );
  if (filtered.length === 0) {
    return { doc, nextSelectedId: doc.rootId };
  }

  let workingDoc = doc;
  let lastNext: NodeId | null = doc.rootId;

  for (const id of filtered) {
    if (!workingDoc.nodes[id]) continue;
    const res = deleteSubtree(workingDoc, id);
    workingDoc = res.doc;
    lastNext = res.nextSelectedId;
  }

  return { doc: workingDoc, nextSelectedId: lastNext };
}

export function updateNodesStyleBatch(
  doc: MindMapDocument,
  nodeIds: NodeId[],
  partial: Partial<NodeStyle>
): MindMapDocument {
  const validIds = nodeIds.filter((id) => Boolean(doc.nodes[id]));
  if (validIds.length === 0) return doc;
  const now = new Date().toISOString();

  return produce(doc, (draft) => {
    for (const id of validIds) {
      const target = draft.nodes[id];
      if (!target) continue;
      target.style = { ...(target.style ?? {}), ...partial };
      target.updatedAt = now;
    }
    draft.updatedAt = now;
  });
}

export function expandPathToNode(
  doc: MindMapDocument,
  nodeId: NodeId
): MindMapDocument {
  if (!doc.nodes[nodeId]) return doc;

  const ancestorsToExpand: NodeId[] = [];
  let currId: NodeId | null = doc.nodes[nodeId]?.parentId ?? null;
  const seen = new Set<NodeId>();

  while (currId && !seen.has(currId)) {
    seen.add(currId);
    const parent: MindMapNode | undefined = doc.nodes[currId];
    if (!parent) break;
    if (parent.collapsed) {
      ancestorsToExpand.push(currId);
    }
    currId = parent.parentId;
  }

  if (ancestorsToExpand.length === 0) return doc;

  const now = new Date().toISOString();
  return produce(doc, (draft) => {
    for (const id of ancestorsToExpand) {
      const node = draft.nodes[id];
      if (node) {
        node.collapsed = false;
        node.updatedAt = now;
      }
    }
    draft.updatedAt = now;
  });
}

export function validateTreeIntegrity(doc: MindMapDocument): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const root = doc.nodes[doc.rootId];
  if (!root) {
    errors.push(`Missing root node "${doc.rootId}"`);
    return { valid: false, errors };
  }
  if (root.parentId !== null) {
    errors.push(`Root node "${doc.rootId}" must have parentId === null`);
  }

  const visited = new Set<NodeId>();
  const stack: NodeId[] = [doc.rootId];

  while (stack.length > 0) {
    const id = stack.pop()!;
    if (visited.has(id)) {
      errors.push(`Cycle or duplicate reference detected at "${id}"`);
      continue;
    }
    visited.add(id);

    const node = doc.nodes[id];
    if (!node) {
      errors.push(`Referenced node "${id}" does not exist`);
      continue;
    }

    for (const childId of node.childrenIds) {
      const child = doc.nodes[childId];
      if (!child) {
        errors.push(`Missing child "${childId}" of "${id}"`);
        continue;
      }
      if (child.parentId !== id) {
        errors.push(
          `Child "${childId}" parentId is "${child.parentId}", expected "${id}"`
        );
      }
      stack.push(childId);
    }
  }

  for (const id of Object.keys(doc.nodes)) {
    if (!visited.has(id)) {
      errors.push(`Orphaned node "${id}" is unreachable from root`);
    }
  }

  return { valid: errors.length === 0, errors };
}

