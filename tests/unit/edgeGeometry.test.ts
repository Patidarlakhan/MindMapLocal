import { describe, expect, it } from 'vitest';
import {
  buildBezierPath,
  buildEdgePath,
  buildRoundedElbowPath,
} from '../../src/engine/edgeGeometry';

describe('edgeGeometry', () => {
  it('draws straight horizontal line when y coordinates align', () => {
    const d = buildRoundedElbowPath({ x: 0, y: 10 }, { x: 100, y: 10 });
    expect(d).toBe('M 0 10 L 100 10');
  });

  it('draws rounded elbow path with quadratic corners for vertical offsets', () => {
    const rightPath = buildRoundedElbowPath(
      { x: 100, y: 0 },
      { x: 200, y: 80 }
    );
    expect(rightPath).toContain('M 100 0');
    expect(rightPath).toContain('Q ');
    expect(rightPath).toContain('L 200 80');

    const leftPath = buildRoundedElbowPath(
      { x: -100, y: 0 },
      { x: -200, y: -80 }
    );
    expect(leftPath).toContain('M -100 0');
    expect(leftPath).toContain('Q ');
    expect(leftPath).toContain('L -200 -80');
  });

  it('supports bezier curves via buildEdgePath', () => {
    const d = buildEdgePath({ x: 0, y: 0 }, { x: 100, y: 50 }, 'bezier');
    expect(d).toBe(buildBezierPath({ x: 0, y: 0 }, { x: 100, y: 50 }));
    expect(d).toContain('C ');
  });

  it('supports vertical rounded-elbow and bezier paths for org-chart', () => {
    const elbow = buildEdgePath(
      { x: 0, y: 0 },
      { x: 80, y: 100 },
      'rounded-elbow',
      'vertical'
    );
    expect(elbow).toContain('M 0 0');
    expect(elbow).toContain('Q ');
    expect(elbow).toContain('L 80 100');

    const aligned = buildRoundedElbowPath(
      { x: 25, y: 0 },
      { x: 25, y: 100 },
      12,
      'vertical'
    );
    expect(aligned).toBe('M 25 0 L 25 100');

    const bezier = buildEdgePath(
      { x: 0, y: 0 },
      { x: 80, y: 100 },
      'bezier',
      'vertical'
    );
    expect(bezier).toBe('M 0 0 C 0 50, 80 50, 80 100');
  });
});

