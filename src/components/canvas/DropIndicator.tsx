import type { DragSessionState } from '@/store/useUIStore';

export interface DropIndicatorProps {
  dragState: DragSessionState | null;
}

export function DropIndicator({ dragState }: DropIndicatorProps) {
  if (!dragState || dragState.mode !== 'reparent' || !dragState.dropTarget) {
    return null;
  }

  const { dropTarget, pointerWorld } = dragState;

  if (dropTarget.type === 'reparent') {
    const { targetRect } = dropTarget;
    const cx = targetRect.x + targetRect.width / 2;
    const cy = targetRect.y + targetRect.height / 2;

    return (
      <g data-testid="drop-indicator-reparent" className="pointer-events-none">
        <line
          x1={cx}
          y1={cy}
          x2={pointerWorld.x}
          y2={pointerWorld.y}
          stroke="#7c3aed"
          strokeWidth={2}
          strokeDasharray="5 4"
        />
        <rect
          x={targetRect.x - 5}
          y={targetRect.y - 5}
          width={targetRect.width + 10}
          height={targetRect.height + 10}
          rx={28}
          ry={28}
          fill="rgba(124, 58, 237, 0.08)"
          stroke="#7c3aed"
          strokeWidth={2.5}
        />
      </g>
    );
  }

  const { lineStart, lineEnd } = dropTarget;
  return (
    <g data-testid="drop-indicator-reorder" className="pointer-events-none">
      <line
        x1={lineStart.x}
        y1={lineStart.y}
        x2={lineEnd.x}
        y2={lineEnd.y}
        stroke="#7c3aed"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <circle cx={lineStart.x} cy={lineStart.y} r={4} fill="#7c3aed" />
      <circle cx={lineEnd.x} cy={lineEnd.y} r={4} fill="#7c3aed" />
    </g>
  );
}

