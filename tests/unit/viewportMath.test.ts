import { describe, expect, it } from 'vitest';
import {
  MAX_ZOOM,
  MIN_ZOOM,
  centerViewportAtWorldPoint,
  clampZoom,
  computeFitViewport,
  screenToWorld,
  worldToScreen,
  zoomAtPoint,
} from '../../src/engine/viewportMath';

describe('viewportMath', () => {
  it('clamps zoom within MIN_ZOOM and MAX_ZOOM', () => {
    expect(clampZoom(0.01)).toBe(MIN_ZOOM);
    expect(clampZoom(10)).toBe(MAX_ZOOM);
    expect(clampZoom(1.5)).toBe(1.5);
  });

  it('converts between screen and world coordinates symmetrically', () => {
    const vp = { x: 320, y: 180, zoom: 1.5 };
    const screen = { x: 470, y: 330 };
    const world = screenToWorld(screen, vp);
    expect(world).toEqual({ x: 100, y: 100 });
    expect(worldToScreen(world, vp)).toEqual(screen);
  });

  it('keeps the anchor world point fixed when zooming at cursor', () => {
    const vp = { x: 200, y: 150, zoom: 1 };
    const anchor = { x: 350, y: 270 };
    const worldBefore = screenToWorld(anchor, vp);

    const next = zoomAtPoint(vp, 2, anchor);
    const worldAfter = screenToWorld(anchor, next);

    expect(next.zoom).toBe(2);
    expect(worldAfter.x).toBeCloseTo(worldBefore.x, 6);
    expect(worldAfter.y).toBeCloseTo(worldBefore.y, 6);
  });

  it('centers world point in container', () => {
    const vp = centerViewportAtWorldPoint(
      { x: 0, y: 0 },
      { width: 1000, height: 600 },
      1
    );
    expect(vp).toEqual({ x: 500, y: 300, zoom: 1 });
  });

  it('computes fit viewport with padding and never zooms past 1x', () => {
    const smallContentFit = computeFitViewport(
      { x: -100, y: -40, width: 200, height: 80 },
      { width: 1000, height: 600 },
      64
    );
    expect(smallContentFit.zoom).toBe(1);
    expect(smallContentFit.x).toBe(500);
    expect(smallContentFit.y).toBe(300);

    const largeContentFit = computeFitViewport(
      { x: -1000, y: -500, width: 2000, height: 1000 },
      { width: 1128, height: 628 },
      64
    );
    expect(largeContentFit.zoom).toBeCloseTo(0.5, 5);
  });
});

