import { resolveBranchColor } from '@/engine/treeOps';
import type { LayoutResult, Rect, Size } from '@/types/layout';
import type { MindMapDocument, NodeId } from '@/types/mindmap';
import {
  DEFAULT_NODE_SIZE,
  applyManualOffsets,
  computeBounds,
  finalizeEdges,
  getNodeSize,
  type PendingEdge,
} from './layoutShared';

export function computeOrgChartLayout(
  doc: MindMapDocument,
  measuredSizes: Record<NodeId, Size> = {}
): LayoutResult {
  const rects: Record<NodeId, Rect> = {};
  const pendingEdges: PendingEdge[] = [];
  const root = doc.nodes[doc.rootId];

  if (!root) {
    return { rects, edges: [], bounds: { x: 0, y: 0, width: 0, height: 0 } };
  }

  const siblingGap = Math.max(20, doc.layout.verticalGap);
  const levelGap = Math.max(54, doc.layout.horizontalGap * 0.85);
  const subtreeWidths = new Map<NodeId, number>();

  const measureSubtreeWidth = (nodeId: NodeId): number => {
    const node = doc.nodes[nodeId];
    if (!node) return 0;
    const size = getNodeSize(nodeId, nodeId === doc.rootId, measuredSizes);
    if (node.collapsed || node.childrenIds.length === 0) {
      subtreeWidths.set(nodeId, size.width);
      return size.width;
    }

    let childrenSum = 0;
    let visibleCount = 0;
    for (const childId of node.childrenIds) {
      if (!doc.nodes[childId]) continue;
      childrenSum += measureSubtreeWidth(childId);
      visibleCount += 1;
    }

    const totalChildrenWidth =
      visibleCount > 0 ? childrenSum + (visibleCount - 1) * siblingGap : 0;
    const width = Math.max(size.width, totalChildrenWidth);
    subtreeWidths.set(nodeId, width);
    return width;
  };

  measureSubtreeWidth(root.id);

  const rootSize = getNodeSize(root.id, true, measuredSizes);
  rects[root.id] = {
    x: -rootSize.width / 2,
    y: -rootSize.height / 2,
    width: rootSize.width,
    height: rootSize.height,
  };

  const placeChildren = (
    parentId: NodeId,
    childIds: NodeId[],
    depth: number
  ) => {
    const validChildren = childIds.filter((id) => Boolean(doc.nodes[id]));
    if (validChildren.length === 0) return;
    const parentRect = rects[parentId];
    if (!parentRect) return;

    let blockWidth = 0;
    for (let i = 0; i < validChildren.length; i++) {
      const id = validChildren[i]!;
      blockWidth += subtreeWidths.get(id) ?? DEFAULT_NODE_SIZE.width;
      if (i > 0) blockWidth += siblingGap;
    }

    const parentCenterX = parentRect.x + parentRect.width / 2;
    let cursorX = parentCenterX - blockWidth / 2;
    const y = parentRect.y + parentRect.height + levelGap;

    for (const childId of validChildren) {
      const child = doc.nodes[childId]!;
      const childSize = getNodeSize(childId, false, measuredSizes);
      const childSubtreeW = subtreeWidths.get(childId) ?? childSize.width;

      const x = cursorX + (childSubtreeW - childSize.width) / 2;
      rects[childId] = {
        x,
        y,
        width: childSize.width,
        height: childSize.height,
      };

      pendingEdges.push({
        id: `${parentId}->${childId}`,
        sourceId: parentId,
        targetId: childId,
        color: resolveBranchColor(doc, childId),
        depth,
        side: 'down',
      });

      if (!child.collapsed && child.childrenIds.length > 0) {
        placeChildren(childId, child.childrenIds, depth + 1);
      }

      cursorX += childSubtreeW + siblingGap;
    }
  };

  placeChildren(root.id, root.childrenIds, 1);
  applyManualOffsets(doc, rects);

  return {
    rects,
    edges: finalizeEdges(rects, pendingEdges),
    bounds: computeBounds(rects),
  };
}

