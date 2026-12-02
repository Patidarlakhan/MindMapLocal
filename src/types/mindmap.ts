export type NodeId = string;
export type LinkId = string;

export type LayoutType = 'mindmap' | 'logic-right' | 'logic-left' | 'org-chart';
export type ConnectorStyle = 'rounded-elbow' | 'bezier';
export type NodeShape = 'pill' | 'rounded-rect' | 'underline' | 'rectangle';
export type BranchSide = 'auto' | 'left' | 'right';

export interface NodeStyle {
  shape?: NodeShape;
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  textColor?: string;
  fontSize?: number;
  fontWeight?: 'normal' | 'medium' | 'semibold' | 'bold';
  fontStyle?: 'normal' | 'italic';
  textDecoration?: 'none' | 'underline';
}

export interface MindMapNode {
  id: NodeId;
  parentId: NodeId | null;
  childrenIds: NodeId[];
  text: string;
  side?: BranchSide;
  collapsed?: boolean;
  branchColor?: string;
  style?: NodeStyle;
  manualOffset?: { dx: number; dy: number };
  note?: string;
  url?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CrossLink {
  id: LinkId;
  sourceId: NodeId;
  targetId: NodeId;
  label?: string;
  color?: string;
  dashed?: boolean;
}

export interface ViewportState {
  x: number;
  y: number;
  zoom: number;
}

export interface ThemeConfig {
  mode: 'light' | 'dark';
  paletteId: string;
  canvasBackground?: string;
  showDotGrid: boolean;
}

export interface LayoutConfig {
  type: LayoutType;
  connectorStyle: ConnectorStyle;
  horizontalGap: number;
  verticalGap: number;
}

export interface MindMapDocument {
  schemaVersion: 1;
  id: string;
  title: string;
  rootId: NodeId;
  nodes: Record<NodeId, MindMapNode>;
  crossLinks: CrossLink[];
  layout: LayoutConfig;
  theme: ThemeConfig;
  viewport: ViewportState;
  createdAt: string;
  updatedAt: string;
}

