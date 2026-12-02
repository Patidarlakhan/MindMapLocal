import type { Point, Rect, Size } from '@/types/layout';
import type { ViewportState } from '@/types/mindmap';

export const MIN_ZOOM = 0.15;
export const MAX_ZOOM = 3.0;
export const ZOOM_STEP = 1.2;

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

export function screenToWorld(
  screenPoint: Point,
  viewport: ViewportState
): Point {
  return {
    x: (screenPoint.x - viewport.x) / viewport.zoom,
    y: (screenPoint.y - viewport.y) / viewport.zoom,
  };
}

export function worldToScreen(
  worldPoint: Point,
  viewport: ViewportState
): Point {
  return {
    x: worldPoint.x * viewport.zoom + viewport.x,
    y: worldPoint.y * viewport.zoom + viewport.y,
  };
}

/**
 * Zooms while keeping `screenAnchor` pinned to the exact same world point.
 */
export function zoomAtPoint(
  viewport: ViewportState,
  nextZoomRaw: number,
  screenAnchor: Point
): ViewportState {
  const nextZoom = clampZoom(nextZoomRaw);
  if (nextZoom === viewport.zoom) {
    return viewport;
  }

  const worldBefore = screenToWorld(screenAnchor, viewport);
  return {
    x: screenAnchor.x - worldBefore.x * nextZoom,
    y: screenAnchor.y - worldBefore.y * nextZoom,
    zoom: nextZoom,
  };
}

export function computeFitViewport(
  bounds: Rect,
  containerSize: Size,
  padding = 64
): ViewportState {
  if (containerSize.width <= 0 || containerSize.height <= 0) {
    return { x: 0, y: 0, zoom: 1 };
  }

  const availableWidth = Math.max(1, containerSize.width - padding * 2);
  const availableHeight = Math.max(1, containerSize.height - padding * 2);

  const safeW = Math.max(1, bounds.width);
  const safeH = Math.max(1, bounds.height);

  const fitZoom = clampZoom(
    Math.min(availableWidth / safeW, availableHeight / safeH, 1)
  );

  const boundsCenterX = bounds.x + bounds.width / 2;
  const boundsCenterY = bounds.y + bounds.height / 2;

  return {
    x: containerSize.width / 2 - boundsCenterX * fitZoom,
    y: containerSize.height / 2 - boundsCenterY * fitZoom,
    zoom: fitZoom,
  };
}

export function centerViewportAtWorldPoint(
  worldPoint: Point,
  containerSize: Size,
  zoom = 1
): ViewportState {
  const clamped = clampZoom(zoom);
  return {
    x: containerSize.width / 2 - worldPoint.x * clamped,
    y: containerSize.height / 2 - worldPoint.y * clamped,
    zoom: clamped,
  };
}

export function isRectVisibleInViewport(
  rect: Rect,
  viewport: ViewportState,
  containerSize: Size,
  marginPx = 240
): boolean {
  if (containerSize.width <= 0 || containerSize.height <= 0) {
    return true;
  }

  const worldLeft = (0 - marginPx - viewport.x) / viewport.zoom;
  const worldTop = (0 - marginPx - viewport.y) / viewport.zoom;
  const worldRight =
    (containerSize.width + marginPx - viewport.x) / viewport.zoom;
  const worldBottom =
    (containerSize.height + marginPx - viewport.y) / viewport.zoom;

  return (
    rect.x + rect.width >= worldLeft &&
    rect.x <= worldRight &&
    rect.y + rect.height >= worldTop &&
    rect.y <= worldBottom
  );
}

