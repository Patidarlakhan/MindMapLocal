import type { NodeId } from './mindmap';

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Rect extends Point, Size {}

export interface ComputedEdge {
  id: string;
  sourceId: NodeId;
  targetId: NodeId;
  sourcePoint: Point;
  targetPoint: Point;
  color: string;
  depth: number;
  side: 'left' | 'right' | 'down';
}

export interface LayoutResult {
  rects: Record<NodeId, Rect>;
  edges: ComputedEdge[];
  bounds: Rect;
}

