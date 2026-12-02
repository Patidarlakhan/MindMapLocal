import { useMindMapStore } from '@/store/useMindMapStore';
import { useUIStore } from '@/store/useUIStore';
import type { Rect } from '@/types/layout';
import type { NodeId } from '@/types/mindmap';

export interface CrossLinkLayerProps {
  rects: Record<NodeId, Rect>;
}

export function CrossLinkLayer({ rects }: CrossLinkLayerProps) {
  const crossLinks = useMindMapStore((s) => s.doc.crossLinks);
  const removeCrossLink = useMindMapStore((s) => s.removeCrossLink);
  const selectedLinkId = useUIStore((s) => s.selectedLinkId);
  const selectLink = useUIStore((s) => s.selectLink);

  if (crossLinks.length === 0) return null;

  return (
    <g data-testid="crosslinks-layer">
      <defs>
        <marker
          id="crosslink-arrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 8 5 L 0 9 z" fill="#7c3aed" />
        </marker>
      </defs>

      {crossLinks.map((link) => {
        const src = rects[link.sourceId];
        const dst = rects[link.targetId];
        if (!src || !dst) return null;

        const sx = src.x + src.width / 2;
        const sy = src.y + src.height / 2;
        const tx = dst.x + dst.width / 2;
        const ty = dst.y + dst.height / 2;

        const dx = tx - sx;
        const dy = ty - sy;
        const dist = Math.hypot(dx, dy) || 1;
        const arcOffset = Math.min(48, Math.max(20, dist * 0.16));
        const nx = -dy / dist;
        const ny = dx / dist;

        const cx = (sx + tx) / 2 + nx * arcOffset;
        const cy = (sy + ty) / 2 + ny * arcOffset;

        // Quadratic curve midpoint t=0.5
        const midX = 0.25 * sx + 0.5 * cx + 0.25 * tx;
        const midY = 0.25 * sy + 0.5 * cy + 0.25 * ty;

        const pathD = `M ${sx} ${sy} Q ${cx} ${cy} ${tx} ${ty}`;
        const isSelected = selectedLinkId === link.id;
        const strokeColor = isSelected ? '#6d28d9' : link.color ?? '#8b5cf6';

        return (
          <g key={link.id} data-crosslink-id={link.id}>
            <path
              d={pathD}
              fill="none"
              stroke="transparent"
              strokeWidth={14}
              className="pointer-events-auto cursor-pointer"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                selectLink(link.id);
              }}
            />
            <path
              d={pathD}
              fill="none"
              stroke={strokeColor}
              strokeWidth={isSelected ? 2.5 : 1.75}
              strokeDasharray={link.dashed !== false ? '6 4' : undefined}
              markerEnd="url(#crosslink-arrow)"
              className="pointer-events-none"
            />
            {isSelected && (
              <g
                role="button"
                aria-label="Remove link"
                className="pointer-events-auto cursor-pointer"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  removeCrossLink(link.id);
                  selectLink(null);
                }}
              >
                <circle
                  cx={midX}
                  cy={midY}
                  r={10}
                  fill="#ffffff"
                  stroke="#6d28d9"
                  strokeWidth={1.5}
                />
                <text
                  x={midX}
                  y={midY + 3.5}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="bold"
                  fill="#6d28d9"
                >
                  ×
                </text>
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}

