import { buildEdgePath } from '@/engine/edgeGeometry';
import type { ComputedEdge } from '@/types/layout';
import type { ConnectorStyle } from '@/types/mindmap';

export interface MindMapEdgeProps {
  edge: ComputedEdge;
  connectorStyle?: ConnectorStyle;
}

export function MindMapEdge({
  edge,
  connectorStyle = 'rounded-elbow',
}: MindMapEdgeProps) {
  const direction = edge.side === 'down' ? 'vertical' : 'horizontal';
  const d = buildEdgePath(
    edge.sourcePoint,
    edge.targetPoint,
    connectorStyle,
    direction
  );
  const strokeWidth = edge.depth === 1 ? 3.5 : 1.75;

  return (
    <path
      data-edge-id={edge.id}
      d={d}
      fill="none"
      stroke={edge.color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}
