import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from 'react';
import { computeLayout } from '@/engine/layout/layoutEngine';
import { getNodeDepth, resolveBranchColor } from '@/engine/treeOps';
import {
  centerViewportAtWorldPoint,
  isRectVisibleInViewport,
  zoomAtPoint,
} from '@/engine/viewportMath';
import { useNodeDrag } from '@/hooks/useNodeDrag';
import { useMindMapStore } from '@/store/useMindMapStore';
import { useUIStore } from '@/store/useUIStore';
import type { LayoutResult } from '@/types/layout';
import { CrossLinkLayer } from './CrossLinkLayer';
import { DropIndicator } from './DropIndicator';
import { MindMapEdge } from './MindMapEdge';
import { MindMapNode } from './MindMapNode';

export interface MindMapCanvasProps {
  containerRef: RefObject<HTMLDivElement | null>;
  onLayoutComputed?: (layout: LayoutResult) => void;
}

interface PanSession {
  pointerId: number;
  startX: number;
  startY: number;
  originViewportX: number;
  originViewportY: number;
  moved: boolean;
}

export function MindMapCanvas({
  containerRef,
  onLayoutComputed,
}: MindMapCanvasProps) {
  const doc = useMindMapStore((s) => s.doc);
  const viewport = useUIStore((s) => s.viewport);
  const viewportInitialized = useUIStore((s) => s.viewportInitialized);
  const nodeSizes = useUIStore((s) => s.nodeSizes);
  const dragState = useUIStore((s) => s.dragState);
  const linkingFromId = useUIStore((s) => s.linkingFromId);
  const setViewport = useUIStore((s) => s.setViewport);
  const markViewportInitialized = useUIStore((s) => s.markViewportInitialized);
  const clearSelection = useUIStore((s) => s.clearSelection);

  const panRef = useRef<PanSession | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  const layoutResult = useMemo(
    () => computeLayout(doc, nodeSizes),
    [doc, nodeSizes]
  );

  const { beginNodeDrag } = useNodeDrag(containerRef, layoutResult.rects);

  useEffect(() => {
    onLayoutComputed?.(layoutResult);
  }, [layoutResult, onLayoutComputed]);

  // Center root at (0, 0) on first mount
  useEffect(() => {
    if (viewportInitialized) return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      setViewport(
        centerViewportAtWorldPoint(
          { x: 0, y: 0 },
          { width: rect.width, height: rect.height },
          1
        )
      );
      markViewportInitialized();
    }
  }, [
    containerRef,
    viewportInitialized,
    setViewport,
    markViewportInitialized,
  ]);

  // Non-passive wheel handler for smooth trackpad pan and pinch/Ctrl+wheel zoom-to-cursor
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();

      if (e.ctrlKey || e.metaKey) {
        const rect = el.getBoundingClientRect();
        const anchor = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        };
        const scaleFactor = Math.exp(-e.deltaY * 0.006);
        setViewport((prev) =>
          zoomAtPoint(prev, prev.zoom * scaleFactor, anchor)
        );
        return;
      }

      const dx = e.shiftKey && e.deltaX === 0 ? e.deltaY : e.deltaX;
      const dy = e.shiftKey && e.deltaX === 0 ? 0 : e.deltaY;

      setViewport((prev) => ({
        ...prev,
        x: prev.x - dx,
        y: prev.y - dy,
      }));
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [containerRef, setViewport]);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.button !== 1) return;

    e.currentTarget.setPointerCapture?.(e.pointerId);
    panRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originViewportX: viewport.x,
      originViewportY: viewport.y,
      moved: false,
    };
    setIsPanning(true);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const session = panRef.current;
    if (!session || session.pointerId !== e.pointerId) return;

    const dx = e.clientX - session.startX;
    const dy = e.clientY - session.startY;
    if (!session.moved && Math.hypot(dx, dy) > 3) {
      session.moved = true;
    }

    if (session.moved) {
      setViewport((prev) => ({
        ...prev,
        x: session.originViewportX + dx,
        y: session.originViewportY + dy,
      }));
    }
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const session = panRef.current;
    if (!session || session.pointerId !== e.pointerId) return;

    if (!session.moved && e.button === 0) {
      clearSelection();
    }

    e.currentTarget.releasePointerCapture?.(e.pointerId);
    panRef.current = null;
    setIsPanning(false);
  };

  const edgeSideByTarget = useMemo(() => {
    const map = new Map<string, 'left' | 'right' | 'down'>();
    for (const edge of layoutResult.edges) {
      map.set(edge.targetId, edge.side);
    }
    return map;
  }, [layoutResult.edges]);

  // Viewport culling for large maps (> 150 visible nodes) when container dimensions are available
  const { visibleNodes, visibleEdges } = useMemo(() => {
    const entries = Object.entries(layoutResult.rects);
    const el = containerRef.current;
    const containerSize = el
      ? { width: el.clientWidth, height: el.clientHeight }
      : { width: 0, height: 0 };

    if (
      entries.length <= 150 ||
      containerSize.width <= 0 ||
      containerSize.height <= 0
    ) {
      return {
        visibleNodes: entries,
        visibleEdges: layoutResult.edges,
      };
    }

    const visibleIds = new Set<string>();
    const filteredNodes = entries.filter(([nodeId, rect]) => {
      const visible = isRectVisibleInViewport(rect, viewport, containerSize);
      if (visible) visibleIds.add(nodeId);
      return visible;
    });

    const filteredEdges = layoutResult.edges.filter(
      (edge) => visibleIds.has(edge.sourceId) || visibleIds.has(edge.targetId)
    );

    return {
      visibleNodes: filteredNodes,
      visibleEdges: filteredEdges,
    };
  }, [layoutResult, viewport, containerRef]);

  const gridSpacing = 24 * viewport.zoom;
  const dotRadius = Math.max(0.8, Math.min(2, 1.25 * viewport.zoom));

  return (
    <div
      ref={containerRef}
      role="tree"
      aria-label="Mind map canvas"
      data-testid="mindmap-canvas"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative h-full w-full overflow-hidden touch-none ${
        isPanning ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      style={{
        backgroundColor: 'var(--canvas-bg)',
        backgroundImage: doc.theme.showDotGrid
          ? `radial-gradient(circle, var(--canvas-dot) ${dotRadius}px, transparent ${dotRadius}px)`
          : 'none',
        backgroundSize: `${gridSpacing}px ${gridSpacing}px`,
        backgroundPosition: `${viewport.x}px ${viewport.y}px`,
      }}
    >
      <div
        data-testid="canvas-world"
        className="absolute top-0 left-0"
        style={{
          transform: `translate3d(${viewport.x}px, ${viewport.y}px, 0) scale(${viewport.zoom})`,
          transformOrigin: '0 0',
        }}
      >
        <svg
          data-testid="edges-layer"
          className="absolute top-0 left-0 overflow-visible pointer-events-none"
          width="1"
          height="1"
        >
          {visibleEdges.map((edge) => (
            <MindMapEdge
              key={edge.id}
              edge={edge}
              connectorStyle={doc.layout.connectorStyle}
            />
          ))}
          <CrossLinkLayer rects={layoutResult.rects} />
          <DropIndicator dragState={dragState} />
        </svg>

        {visibleNodes.map(([nodeId, rect]) => (
          <MindMapNode
            key={nodeId}
            nodeId={nodeId}
            x={rect.x}
            y={rect.y}
            branchColor={resolveBranchColor(doc, nodeId)}
            depth={getNodeDepth(doc, nodeId)}
            side={edgeSideByTarget.get(nodeId) ?? 'right'}
            onStartDrag={beginNodeDrag}
          />
        ))}
      </div>

      {linkingFromId && (
        <div
          role="status"
          className="absolute top-3 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-full text-xs font-medium bg-violet-700 text-white shadow-md pointer-events-none"
        >
          Click another node to create a link (Esc to cancel)
        </div>
      )}
    </div>
  );
}
