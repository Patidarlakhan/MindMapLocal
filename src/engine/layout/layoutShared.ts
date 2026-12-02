import { resolveBranchColor } from '@/engine/treeOps';
import type { ComputedEdge, Rect, Size } from '@/types/layout';
import type { MindMapDocument, NodeId } from '@/types/mindmap';

export const DEFAULT_ROOT_SIZE: Size = { width: 190, height: 50 };
export const DEFAULT_NODE_SIZE: Size = { width: 144, height: 42 };

export interface PendingEdge {
  id: string;
  sourceId: NodeId;
  targetId: NodeId;
  color: string;
  depth: number;
  side: 'left' | 'right' | 'down';
}

export function getNodeSize(
  id: NodeId,
  isRoot: boolean,
  measuredSizes: Record<NodeId, Size>
): Size {
  const measured = measuredSizes[id];
  if (measured && measured.width > 0 && measured.height > 0) {
    return measured;
  }
  return isRoot ? DEFAULT_ROOT_SIZE : DEFAULT_NODE_SIZE;
}

export function applyManualOffsets(
  doc: MindMapDocument,
  rects: Record<NodeId, Rect>
): void {
  for (const id of Object.keys(rects)) {
    const rect = rects[id];
    const offset = doc.nodes[id]?.manualOffset;
    if (rect && offset) {
      rect.x += offset.dx;
      rect.y += offset.dy;
    }
  }
}

export function finalizeEdges(
  rects: Record<NodeId, Rect>,
  pendingEdges: PendingEdge[]
): ComputedEdge[] {
  const edges: ComputedEdge[] = [];

  for (const edge of pendingEdges) {
    const sourceRect = rects[edge.sourceId];
    const targetRect = rects[edge.targetId];
    if (!sourceRect || !targetRect) continue;

    if (edge.side === 'down') {
      edges.push({
        ...edge,
        sourcePoint: {
          x: sourceRect.x + sourceRect.width / 2,
          y: sourceRect.y + sourceRect.height,
        },
        targetPoint: {
          x: targetRect.x + targetRect.width / 2,
          y: targetRect.y,
        },
      });
    } else {
      edges.push({
        ...edge,
        sourcePoint: {
          x:
            edge.side === 'right'
              ? sourceRect.x + sourceRect.width
              : sourceRect.x,
          y: sourceRect.y + sourceRect.height / 2,
        },
        targetPoint: {
          x:
            edge.side === 'right'
              ? targetRect.x
              : targetRect.x + targetRect.width,
          y: targetRect.y + targetRect.height / 2,
        },
      });
    }
  }

  return edges;
}

export function computeBounds(rects: Record<NodeId, Rect>): Rect {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const r of Object.values(rects)) {
    minX = Math.min(minX, r.x);
    minY = Math.min(minY, r.y);
    maxX = Math.max(maxX, r.x + r.width);
    maxY = Math.max(maxY, r.y + r.height);
  }

  if (minX === Infinity) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

export function measureHorizontalSubtrees(
  doc: MindMapDocument,
  nodeId: NodeId,
  measuredSizes: Record<NodeId, Size>,
  verticalGap: number,
  outHeights: Map<NodeId, number>
): number {
  const node = doc.nodes[nodeId];
  if (!node) return 0;
  const size = getNodeSize(nodeId, nodeId === doc.rootId, measuredSizes);

  if (node.collapsed || node.childrenIds.length === 0) {
    outHeights.set(nodeId, size.height);
    return size.height;
  }

  let childrenSum = 0;
  let visibleCount = 0;
  for (const childId of node.childrenIds) {
    if (!doc.nodes[childId]) continue;
    childrenSum += measureHorizontalSubtrees(
      doc,
      childId,
      measuredSizes,
      verticalGap,
      outHeights
    );
    visibleCount += 1;
  }

  const totalChildrenHeight =
    visibleCount > 0 ? childrenSum + (visibleCount - 1) * verticalGap : 0;
  const height = Math.max(size.height, totalChildrenHeight);
  outHeights.set(nodeId, height);
  return height;
}

export function placeHorizontalChildren(
  doc: MindMapDocument,
  parentId: NodeId,
  childIds: NodeId[],
  side: 'left' | 'right',
  depth: number,
  measuredSizes: Record<NodeId, Size>,
  subtreeHeights: Map<NodeId, number>,
  rects: Record<NodeId, Rect>,
  pendingEdges: PendingEdge[]
): void {
  if (childIds.length === 0) return;
  const parentRect = rects[parentId];
  if (!parentRect) return;

  const { horizontalGap, verticalGap } = doc.layout;

  let blockHeight = 0;
  for (let i = 0; i < childIds.length; i++) {
    const id = childIds[i]!;
    blockHeight += subtreeHeights.get(id) ?? DEFAULT_NODE_SIZE.height;
    if (i > 0) blockHeight += verticalGap;
  }

  const parentCenterY = parentRect.y + parentRect.height / 2;
  let cursorY = parentCenterY - blockHeight / 2;

  for (const childId of childIds) {
    const child = doc.nodes[childId];
    if (!child) continue;

    const childSize = getNodeSize(childId, false, measuredSizes);
    const childSubtreeH = subtreeHeights.get(childId) ?? childSize.height;

    const x =
      side === 'right'
        ? parentRect.x + parentRect.width + horizontalGap
        : parentRect.x - horizontalGap - childSize.width;
    const y = cursorY + (childSubtreeH - childSize.height) / 2;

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
      side,
    });

    if (!child.collapsed && child.childrenIds.length > 0) {
      placeHorizontalChildren(
        doc,
        childId,
        child.childrenIds,
        side,
        depth + 1,
        measuredSizes,
        subtreeHeights,
        rects,
        pendingEdges
      );
    }

    cursorY += childSubtreeH + verticalGap;
  }
}

