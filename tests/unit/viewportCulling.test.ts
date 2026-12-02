import { describe, expect, it } from 'vitest';
import { isRectVisibleInViewport } from '../../src/engine/viewportMath';

describe('viewport culling (isRectVisibleInViewport)', () => {
  const container = { width: 1000, height: 600 };
  const viewport = { x: 500, y: 300, zoom: 1 };

  it('keeps rects inside or within margin and culls offscreen rects', () => {
    // Centered at (0, 0) -> screen (500, 300)
    expect(
      isRectVisibleInViewport(
        { x: -50, y: -20, width: 100, height: 40 },
        viewport,
        container,
        200
      )
    ).toBe(true);

    // Within 200px margin outside right edge (worldRight = 700)
    expect(
      isRectVisibleInViewport(
        { x: 650, y: 0, width: 100, height: 40 },
        viewport,
        container,
        200
      )
    ).toBe(true);

    // Far offscreen (x = 1200 > worldRight = 700)
    expect(
      isRectVisibleInViewport(
        { x: 1200, y: 0, width: 100, height: 40 },
        viewport,
        container,
        200
      )
    ).toBe(false);
  });
});

