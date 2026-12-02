import { useCallback, useEffect, type RefObject } from 'react';
import type { Rect } from '@/types/layout';
import {
  ZOOM_STEP,
  centerViewportAtWorldPoint,
  computeFitViewport,
  zoomAtPoint,
} from '@/engine/viewportMath';
import { useUIStore } from '@/store/useUIStore';

export function useViewport(
  containerRef: RefObject<HTMLElement | null>,
  contentBounds?: Rect
) {
  const viewport = useUIStore((s) => s.viewport);
  const isFullscreen = useUIStore((s) => s.isFullscreen);
  const setViewport = useUIStore((s) => s.setViewport);
  const setFullscreen = useUIStore((s) => s.setFullscreen);

  const getContainerCenter = useCallback(() => {
    const el = containerRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return { x: rect.width / 2, y: rect.height / 2 };
  }, [containerRef]);

  const zoomIn = useCallback(() => {
    const anchor = getContainerCenter();
    setViewport((prev) => zoomAtPoint(prev, prev.zoom * ZOOM_STEP, anchor));
  }, [getContainerCenter, setViewport]);

  const zoomOut = useCallback(() => {
    const anchor = getContainerCenter();
    setViewport((prev) => zoomAtPoint(prev, prev.zoom / ZOOM_STEP, anchor));
  }, [getContainerCenter, setViewport]);

  const fitToScreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const containerSize = { width: rect.width, height: rect.height };
    if (contentBounds && contentBounds.width > 0 && contentBounds.height > 0) {
      setViewport(computeFitViewport(contentBounds, containerSize));
    } else {
      setViewport(centerViewportAtWorldPoint({ x: 0, y: 0 }, containerSize, 1));
    }
  }, [containerRef, contentBounds, setViewport]);

  const toggleFullscreen = useCallback(async () => {
    if (typeof document === 'undefined') return;
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial in restricted environments/tests
    }
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onFullscreenChange = () => {
      setFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, [setFullscreen]);

  return {
    viewport,
    isFullscreen,
    zoomIn,
    zoomOut,
    fitToScreen,
    toggleFullscreen,
  };
}

