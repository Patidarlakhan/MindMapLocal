import { resolveNodeSide } from '@/engine/navigation';
import { collectSubtreeIds } from '@/engine/treeOps';
import type { Point, Rect } from '@/types/layout';
import type { MindMapDocument, NodeId } from '@/types/mindmap';

export type DropTarget =
  | {
      type: 'reparent';
      targetId: NodeId;
      targetRect: Rect;
      side?: 'left' | 'right';
    }
  | {
      type: 'reorder';
      parentId: NodeId;
      insertIndex: number;
      lineStart: Point;
      lineEnd: Point;
    };

function pointInExpandedRect(
  pt: Point,
  rect: Rect,
  padX: number,
  padY: number
): boolean {
  return (
    pt.x >= rect.x - padX &&
    pt.x <= rect.x + rect.width + padX &&
    pt.y >= rect.y - padY &&
    pt.y <= rect.y + rect.height + padY
  );
}

function distanceToCenterSq(pt: Point, rect: Rect): number {
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;
  return (pt.x - cx) ** 2 + (pt.y - cy) ** 2;
}

export function findDropTarget(
  doc: MindMapDocument,
  rects: Record<NodeId, Rect>,
  draggedId: NodeId,
  pointerWorld: Point
): DropTarget | null {
  const draggedNode = doc.nodes[draggedId];
  if (!draggedNode || draggedId === doc.rootId) return null;

  const forbidden = new Set(collectSubtreeIds(doc, draggedId));

  // 1. Check direct node hit for reparenting
  let bestTargetId: NodeId | null = null;
  let bestRect: Rect | null = null;
  let bestDistSq = Infinity;

  for (const [candidateId, rect] of Object.entries(rects)) {
    if (forbidden.has(candidateId)) continue;
    if (!pointInExpandedRect(pointerWorld, rect, 6, 2)) continue;

    if (candidateId === draggedNode.parentId) {
      if (candidateId === doc.rootId && doc.layout.type === 'mindmap') {
        const hoverSide: 'left' | 'right' =
          pointerWorld.x < rect.x + rect.width / 2 ? 'left' : 'right';
        if (resolveNodeSide(doc, draggedId) === hoverSide) continue;
      } else {
        continue;
      }
    }

    const dSq = distanceToCenterSq(pointerWorld, rect);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestTargetId = candidateId;
      bestRect = rect;
    }
  }

  if (bestTargetId && bestRect) {
    const side =
      bestTargetId === doc.rootId && doc.layout.type === 'mindmap'
        ? pointerWorld.x < bestRect.x + bestRect.width / 2
          ? 'left'
          : 'right'
        : undefined;

    return {
      type: 'reparent',
      targetId: bestTargetId,
      targetRect: bestRect,
      ...(side ? { side } : {}),
    };
  }

  // 2. Check sibling reorder bands
  if (!draggedNode.parentId) return null;
  const parent = doc.nodes[draggedNode.parentId];
  if (!parent) return null;

  const isOrgChart = doc.layout.type === 'org-chart';
  const draggedSide = resolveNodeSide(doc, draggedId);

  for (let i = 0; i < parent.childrenIds.length; i++) {
    const sibId = parent.childrenIds[i]!;
    if (sibId === draggedId) continue;
    const sibRect = rects[sibId];
    if (!sibRect) continue;

    if (
      parent.id === doc.rootId &&
      doc.layout.type === 'mindmap' &&
      resolveNodeSide(doc, sibId) !== draggedSide
    ) {
      continue;
    }

    if (isOrgChart) {
      const withinY =
        pointerWorld.y >= sibRect.y - 16 &&
        pointerWorld.y <= sibRect.y + sibRect.height + 16;
      if (!withinY) continue;

      if (
        pointerWorld.x >= sibRect.x - 24 &&
        pointerWorld.x < sibRect.x
      ) {
        return {
          type: 'reorder',
          parentId: parent.id,
          insertIndex: i,
          lineStart: { x: sibRect.x - 8, y: sibRect.y },
          lineEnd: { x: sibRect.x - 8, y: sibRect.y + sibRect.height },
        };
      }

      if (
        pointerWorld.x > sibRect.x + sibRect.width &&
        pointerWorld.x <= sibRect.x + sibRect.width + 24
      ) {
        return {
          type: 'reorder',
          parentId: parent.id,
          insertIndex: i + 1,
          lineStart: { x: sibRect.x + sibRect.width + 8, y: sibRect.y },
          lineEnd: {
            x: sibRect.x + sibRect.width + 8,
            y: sibRect.y + sibRect.height,
          },
        };
      }
    } else {
      const withinX =
        pointerWorld.x >= sibRect.x - 20 &&
        pointerWorld.x <= sibRect.x + sibRect.width + 20;
      if (!withinX) continue;

      if (
        pointerWorld.y >= sibRect.y - 22 &&
        pointerWorld.y < sibRect.y
      ) {
        return {
          type: 'reorder',
          parentId: parent.id,
          insertIndex: i,
          lineStart: { x: sibRect.x, y: sibRect.y - 8 },
          lineEnd: { x: sibRect.x + sibRect.width, y: sibRect.y - 8 },
        };
      }

      if (
        pointerWorld.y > sibRect.y + sibRect.height &&
        pointerWorld.y <= sibRect.y + sibRect.height + 22
      ) {
        return {
          type: 'reorder',
          parentId: parent.id,
          insertIndex: i + 1,
          lineStart: { x: sibRect.x, y: sibRect.y + sibRect.height + 8 },
          lineEnd: {
            x: sibRect.x + sibRect.width,
            y: sibRect.y + sibRect.height + 8,
          },
        };
      }
    }
  }

  return null;
}
