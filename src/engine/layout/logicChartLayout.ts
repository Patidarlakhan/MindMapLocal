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

export function computeLogicChartLayout(
  doc: MindMapDocument,
  side: 'left' | 'right',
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
  const validChildren: NodeId[] = [];

  for (const childId of root.childrenIds) {
    if (!doc.nodes[childId]) continue;
    measureHorizontalSubtrees(
      doc,
      childId,
      measuredSizes,
      doc.layout.verticalGap,
      subtreeHeights
    );
    validChildren.push(childId);
  }

  placeHorizontalChildren(
    doc,
    root.id,
    validChildren,
    side,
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

