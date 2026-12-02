import type { LayoutResult, Rect, Size } from '@/types/layout';
import type { MindMapDocument, NodeId } from '@/types/mindmap';
import {
  applyManualOffsets,
  computeBounds,
  finalizeEdges,
  getNodeSize,
  measureHorizontalSubtrees,
  placeHorizontalChildren,
  type PendingEdge,
} from './layoutShared';

export function computeMindMapLayout(
  doc: MindMapDocument,
  measuredSizes: Record<NodeId, Size> = {}
): LayoutResult {
  const rects: Record<NodeId, Rect> = {};
  const pendingEdges: PendingEdge[] = [];
  const root = doc.nodes[doc.rootId];

  if (!root) {
    return { rects, edges: [], bounds: { x: 0, y: 0, width: 0, height: 0 } };
  }

  const rootSize = getNodeSize(root.id, true, measuredSizes);
  rects[root.id] = {
    x: -rootSize.width / 2,
    y: -rootSize.height / 2,
    width: rootSize.width,
    height: rootSize.height,
  };

  const subtreeHeights = new Map<NodeId, number>();
  const rightL1: NodeId[] = [];
  const leftL1: NodeId[] = [];

  for (let i = 0; i < root.childrenIds.length; i++) {
    const childId = root.childrenIds[i]!;
    const child = doc.nodes[childId];
    if (!child) continue;

    measureHorizontalSubtrees(
      doc,
      childId,
      measuredSizes,
      doc.layout.verticalGap,
      subtreeHeights
    );

    const side =
      child.side === 'left' || child.side === 'right'
        ? child.side
        : i % 2 === 0
          ? 'right'
          : 'left';
    if (side === 'left') {
      leftL1.push(childId);
    } else {
      rightL1.push(childId);
    }
  }

  placeHorizontalChildren(
    doc,
    root.id,
    rightL1,
    'right',
    1,
    measuredSizes,
    subtreeHeights,
    rects,
    pendingEdges
  );
  placeHorizontalChildren(
    doc,
    root.id,
    leftL1,
    'left',
    1,
    measuredSizes,
    subtreeHeights,
    rects,
    pendingEdges
  );

  applyManualOffsets(doc, rects);

  return {
    rects,
    edges: finalizeEdges(rects, pendingEdges),
    bounds: computeBounds(rects),
  };
}
