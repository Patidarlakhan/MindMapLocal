import {
  useCallback,
  useEffect,
  useRef,
  type PointerEvent,
  type RefObject,
} from 'react';
import { findDropTarget } from '@/engine/hitTest';
import { screenToWorld } from '@/engine/viewportMath';
import { useMindMapStore } from '@/store/useMindMapStore';
import { useUIStore } from '@/store/useUIStore';
import type { Rect } from '@/types/layout';
import type { NodeId } from '@/types/mindmap';

interface PendingDrag {
  nodeId: NodeId;
  pointerId: number;
  startX: number;
  startY: number;
  isAlt: boolean;
  active: boolean;
}

const DRAG_THRESHOLD_PX = 6;

export function useNodeDrag(
  containerRef: RefObject<HTMLDivElement | null>,
  rects: Record<NodeId, Rect>
) {
  const pendingRef = useRef<PendingDrag | null>(null);
  const rectsRef = useRef(rects);
  rectsRef.current = rects;

  const beginNodeDrag = useCallback(
    (nodeId: NodeId, e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      const doc = useMindMapStore.getState().doc;
      if (nodeId === doc.rootId) return;

      pendingRef.current = {
        nodeId,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        isAlt: e.altKey,
        active: false,
      };
    },
    []
  );

  useEffect(() => {
    const handlePointerMove = (e: globalThis.PointerEvent) => {
      const pending = pendingRef.current;
      if (!pending || pending.pointerId !== e.pointerId) return;

      const dxScreen = e.clientX - pending.startX;
      const dyScreen = e.clientY - pending.startY;

      if (!pending.active) {
        if (Math.hypot(dxScreen, dyScreen) < DRAG_THRESHOLD_PX) {
          return;
        }
        pending.active = true;
      }

      const el = containerRef.current;
      const containerRect = el?.getBoundingClientRect() ?? {
        left: 0,
        top: 0,
      };
      const viewport = useUIStore.getState().viewport;
      const pointerWorld = screenToWorld(
        {
          x: e.clientX - containerRect.left,
          y: e.clientY - containerRect.top,
        },
        viewport
      );
      const deltaWorld = {
        x: dxScreen / viewport.zoom,
        y: dyScreen / viewport.zoom,
      };

      const doc = useMindMapStore.getState().doc;
      const dropTarget = pending.isAlt
        ? null
        : findDropTarget(doc, rectsRef.current, pending.nodeId, pointerWorld);

      useUIStore.getState().setDragState({
        nodeId: pending.nodeId,
        mode: pending.isAlt ? 'manual' : 'reparent',
        pointerWorld,
        deltaWorld,
        dropTarget,
      });
    };

    const handlePointerUp = (e: globalThis.PointerEvent) => {
      const pending = pendingRef.current;
      if (!pending || pending.pointerId !== e.pointerId) return;

      if (pending.active) {
        const dragState = useUIStore.getState().dragState;
        const mindMapStore = useMindMapStore.getState();

        if (dragState) {
          if (dragState.mode === 'manual') {
            const existing =
              mindMapStore.doc.nodes[dragState.nodeId]?.manualOffset;
            mindMapStore.setNodeManualOffset(dragState.nodeId, {
              dx: Math.round((existing?.dx ?? 0) + dragState.deltaWorld.x),
              dy: Math.round((existing?.dy ?? 0) + dragState.deltaWorld.y),
            });
          } else if (dragState.dropTarget?.type === 'reparent') {
            mindMapStore.reparentNode(
              dragState.nodeId,
              dragState.dropTarget.targetId,
              dragState.dropTarget.side
                ? { side: dragState.dropTarget.side }
                : undefined
            );
          } else if (dragState.dropTarget?.type === 'reorder') {
            mindMapStore.reorderSibling(
              dragState.nodeId,
              dragState.dropTarget.insertIndex
            );
          }
        }
      }

      pendingRef.current = null;
      if (useUIStore.getState().dragState !== null) {
        useUIStore.getState().setDragState(null);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [containerRef]);

  return { beginNodeDrag };
}

