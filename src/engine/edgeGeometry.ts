import type { Point } from '@/types/layout';
import type { ConnectorStyle } from '@/types/mindmap';

export type EdgeDirection = 'horizontal' | 'vertical';

export function buildRoundedElbowPath(
  source: Point,
  target: Point,
  cornerRadius = 12,
  direction: EdgeDirection = 'horizontal'
): string {
  const dx = target.x - source.x;
  const dy = target.y - source.y;

  if (direction === 'vertical') {
    if (Math.abs(dx) < 0.5) {
      return `M ${source.x} ${source.y} L ${target.x} ${target.y}`;
    }

    const midY = source.y + dy * 0.45;
    const dirX = dx >= 0 ? 1 : -1;
    const dirY = dy >= 0 ? 1 : -1;

    const r = Math.max(
      0,
      Math.min(
        cornerRadius,
        Math.abs(dx) / 2,
        Math.abs(midY - source.y),
        Math.abs(target.y - midY)
      )
    );

    return [
      `M ${source.x} ${source.y}`,
      `L ${source.x} ${midY - dirY * r}`,
      `Q ${source.x} ${midY} ${source.x + dirX * r} ${midY}`,
      `L ${target.x - dirX * r} ${midY}`,
      `Q ${target.x} ${midY} ${target.x} ${midY + dirY * r}`,
      `L ${target.x} ${target.y}`,
    ].join(' ');
  }

  if (Math.abs(dy) < 0.5) {
    return `M ${source.x} ${source.y} L ${target.x} ${target.y}`;
  }

  const midX = source.x + dx * 0.42;
  const dirX = dx >= 0 ? 1 : -1;
  const dirY = dy >= 0 ? 1 : -1;

  const r = Math.max(
    0,
    Math.min(
      cornerRadius,
      Math.abs(dy) / 2,
      Math.abs(midX - source.x),
      Math.abs(target.x - midX)
    )
  );

  return [
    `M ${source.x} ${source.y}`,
    `L ${midX - dirX * r} ${source.y}`,
    `Q ${midX} ${source.y} ${midX} ${source.y + dirY * r}`,
    `L ${midX} ${target.y - dirY * r}`,
    `Q ${midX} ${target.y} ${midX + dirX * r} ${target.y}`,
    `L ${target.x} ${target.y}`,
  ].join(' ');
}

export function buildBezierPath(
  source: Point,
  target: Point,
  direction: EdgeDirection = 'horizontal'
): string {
  if (direction === 'vertical') {
    const dy = target.y - source.y;
    const c1y = source.y + dy * 0.5;
    const c2y = target.y - dy * 0.5;
    return `M ${source.x} ${source.y} C ${source.x} ${c1y}, ${target.x} ${c2y}, ${target.x} ${target.y}`;
  }

  const dx = target.x - source.x;
  const c1x = source.x + dx * 0.5;
  const c2x = target.x - dx * 0.5;
  return `M ${source.x} ${source.y} C ${c1x} ${source.y}, ${c2x} ${target.y}, ${target.x} ${target.y}`;
}

export function buildEdgePath(
  source: Point,
  target: Point,
  style: ConnectorStyle = 'rounded-elbow',
  direction: EdgeDirection = 'horizontal'
): string {
  return style === 'bezier'
    ? buildBezierPath(source, target, direction)
    : buildRoundedElbowPath(source, target, 12, direction);
}
