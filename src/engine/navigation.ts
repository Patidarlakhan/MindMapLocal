import type { MindMapDocument, MindMapNode, NodeId } from '@/types/mindmap';

export type NavDirection = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';

export function resolveNodeSide(
  doc: MindMapDocument,
  nodeId: NodeId
): 'left' | 'right' | 'down' | 'center' {
  if (nodeId === doc.rootId) return 'center';

  if (doc.layout.type === 'logic-right') return 'right';
  if (doc.layout.type === 'logic-left') return 'left';
  if (doc.layout.type === 'org-chart') return 'down';

  const root = doc.nodes[doc.rootId];
  if (!root) return 'right';

  let currId: NodeId | null = nodeId;
  const seen = new Set<NodeId>();

  while (currId && !seen.has(currId)) {
    seen.add(currId);
    const node: MindMapNode | undefined = doc.nodes[currId];
    if (!node) break;
    if (node.parentId === doc.rootId) {
      if (node.side === 'left' || node.side === 'right') {
        return node.side;
      }
      const idx = root.childrenIds.indexOf(node.id);
      return idx % 2 === 1 ? 'left' : 'right';
    }
    currId = node.parentId;
  }

  return 'right';
}

export function findNavigationTarget(
  doc: MindMapDocument,
  currentId: NodeId,
  direction: NavDirection
): NodeId | null {
  const current = doc.nodes[currentId];
  if (!current) return null;

  // Top-down Org Chart navigation
  if (doc.layout.type === 'org-chart') {
    if (direction === 'ArrowUp') {
      return current.parentId;
    }
    if (direction === 'ArrowDown') {
      if (current.collapsed || current.childrenIds.length === 0) return null;
      return current.childrenIds[Math.floor(current.childrenIds.length / 2)] ?? null;
    }
    if (!current.parentId) return null;
    const parent = doc.nodes[current.parentId];
    if (!parent) return null;
    const siblings = parent.childrenIds.filter((id) => Boolean(doc.nodes[id]));
    const idx = siblings.indexOf(currentId);
    if (idx === -1) return null;
    if (direction === 'ArrowLeft') {
      return idx > 0 ? (siblings[idx - 1] ?? null) : null;
    }
    return idx < siblings.length - 1 ? (siblings[idx + 1] ?? null) : null;
  }

  // Horizontal Mind Map & Logic Chart navigation
  if (currentId === doc.rootId) {
    if (direction !== 'ArrowLeft' && direction !== 'ArrowRight') {
      return null;
    }
    const targetSide = direction === 'ArrowRight' ? 'right' : 'left';
    const candidates = current.childrenIds.filter(
      (id) => doc.nodes[id] && resolveNodeSide(doc, id) === targetSide
    );
    if (candidates.length === 0) return null;
    return candidates[Math.floor(candidates.length / 2)] ?? null;
  }

  const side = resolveNodeSide(doc, currentId);
  const towardParentKey: NavDirection =
    side === 'left' ? 'ArrowRight' : 'ArrowLeft';
  const towardChildKey: NavDirection =
    side === 'left' ? 'ArrowLeft' : 'ArrowRight';

  if (direction === towardParentKey) {
    return current.parentId;
  }

  if (direction === towardChildKey) {
    if (current.collapsed || current.childrenIds.length === 0) {
      return null;
    }
    const mid = Math.floor(current.childrenIds.length / 2);
    return current.childrenIds[mid] ?? null;
  }

  if (!current.parentId) return null;
  const parent = doc.nodes[current.parentId];
  if (!parent) return null;

  const siblings =
    parent.id === doc.rootId && doc.layout.type === 'mindmap'
      ? parent.childrenIds.filter(
          (id) => doc.nodes[id] && resolveNodeSide(doc, id) === side
        )
      : parent.childrenIds.filter((id) => Boolean(doc.nodes[id]));

  const idx = siblings.indexOf(currentId);
  if (idx === -1) return null;

  if (direction === 'ArrowUp') {
    return idx > 0 ? (siblings[idx - 1] ?? null) : null;
  }
  return idx < siblings.length - 1 ? (siblings[idx + 1] ?? null) : null;
}
