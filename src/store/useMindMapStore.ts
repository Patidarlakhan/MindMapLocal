import { create } from 'zustand';
import {
  addChildNode,
  addChildrenBatch as addChildrenBatchOp,
  addCrossLink as addCrossLinkOp,
  addSiblingNode,
  deleteNodesBatch,
  deleteSubtree,
  expandPathToNode as expandPathToNodeOp,
  removeCrossLink as removeCrossLinkOp,
  renameNode as renameNodeOp,
  reparentNode as reparentNodeOp,
  reorderSibling as reorderSiblingOp,
  resetAllManualOffsets,
  resetNodeStyle as resetNodeStyleOp,
  setNodeManualOffset as setNodeManualOffsetOp,
  toggleCollapseNode,
  updateLayoutConfig,
  updateNodeBranchColor,
  updateNodesBranchColorBatch,
  updateNodesStyleBatch,
  updateNodeStyle as updateNodeStyleOp,
  updateThemeConfig,
} from '@/engine/treeOps';
import { useUIStore } from '@/store/useUIStore';
import type {
  LayoutConfig,
  LinkId,
  MindMapDocument,
  NodeId,
  NodeStyle,
  ThemeConfig,
} from '@/types/mindmap';

export const MAX_HISTORY_ENTRIES = 100;

export interface HistoryState {
  past: MindMapDocument[];
  future: MindMapDocument[];
}

export function createInitialDocument(): MindMapDocument {
  const now = new Date().toISOString();
  const rootId = 'n_root';

  return {
    schemaVersion: 1,
    id: 'map_default',
    title: 'My central idea',
    rootId,
    layout: {
      type: 'mindmap',
      connectorStyle: 'rounded-elbow',
      horizontalGap: 68,
      verticalGap: 22,
    },
    theme: {
      mode: 'light',
      paletteId: 'studio-vibrant',
      showDotGrid: true,
    },
    viewport: {
      x: 0,
      y: 0,
      zoom: 1,
    },
    createdAt: now,
    updatedAt: now,
    nodes: {
      [rootId]: {
        id: rootId,
        parentId: null,
        childrenIds: [],
        text: 'My central idea',
        style: {
          shape: 'pill',
          backgroundColor: '#26145a',
          borderColor: '#eab308',
          borderWidth: 3,
          textColor: '#ffffff',
          fontSize: 18,
          fontWeight: 'bold',
        },
        createdAt: now,
        updatedAt: now,
      },
    },
    crossLinks: [],
  };
}

export interface MindMapStoreState {
  doc: MindMapDocument;
  history: HistoryState;
  setDocument: (doc: MindMapDocument) => void;
  resetDocument: () => void;
  commitDocument: (nextDoc: MindMapDocument) => void;
  undo: () => boolean;
  redo: () => boolean;
  addChild: (parentId: NodeId, text?: string) => NodeId | null;
  addChildrenBatch: (parentId: NodeId, labels: string[]) => NodeId[];
  addSibling: (targetId: NodeId, text?: string) => NodeId | null;
  renameNode: (nodeId: NodeId, text: string) => void;
  deleteNode: (targetId: NodeId) => NodeId | null;
  deleteNodes: (targetIds: NodeId[]) => NodeId | null;
  toggleCollapse: (nodeId: NodeId) => void;
  expandPathToNode: (nodeId: NodeId) => void;
  setLayoutConfig: (partial: Partial<LayoutConfig>) => void;
  setNodeManualOffset: (
    nodeId: NodeId,
    offset: { dx: number; dy: number } | undefined
  ) => void;
  resetManualOffsets: () => void;
  reparentNode: (
    nodeId: NodeId,
    newParentId: NodeId,
    options?: { insertIndex?: number; side?: 'left' | 'right' }
  ) => void;
  reorderSibling: (nodeId: NodeId, insertIndex: number) => void;
  addCrossLink: (
    sourceId: NodeId,
    targetId: NodeId,
    label?: string
  ) => LinkId | null;
  removeCrossLink: (linkId: LinkId) => void;
  setThemeConfig: (partial: Partial<ThemeConfig>) => void;
  setNodeStyle: (nodeId: NodeId, partial: Partial<NodeStyle>) => void;
  setNodesStyle: (nodeIds: NodeId[], partial: Partial<NodeStyle>) => void;
  resetNodeStyle: (nodeId: NodeId) => void;
  setNodeBranchColor: (nodeId: NodeId, color: string) => void;
  setNodesBranchColor: (nodeIds: NodeId[], color: string) => void;
}

const EMPTY_HISTORY: HistoryState = { past: [], future: [] };

export const useMindMapStore = create<MindMapStoreState>((set, get) => ({
  doc: createInitialDocument(),
  history: EMPTY_HISTORY,

  setDocument: (doc) => set({ doc, history: EMPTY_HISTORY }),

  resetDocument: () =>
    set({ doc: createInitialDocument(), history: EMPTY_HISTORY }),

  commitDocument: (nextDoc) => {
    const { doc: prevDoc, history } = get();
    if (nextDoc === prevDoc) return;

    const nextPast = [...history.past, prevDoc];
    if (nextPast.length > MAX_HISTORY_ENTRIES) {
      nextPast.shift();
    }

    set({
      doc: nextDoc,
      history: {
        past: nextPast,
        future: [],
      },
    });
  },

  undo: () => {
    const { doc, history } = get();
    if (history.past.length === 0) return false;

    const previous = history.past[history.past.length - 1]!;
    const nextPast = history.past.slice(0, -1);

    set({
      doc: previous,
      history: {
        past: nextPast,
        future: [doc, ...history.future].slice(0, MAX_HISTORY_ENTRIES),
      },
    });
    useUIStore.getState().reconcileWithDocument(previous);
    return true;
  },

  redo: () => {
    const { doc, history } = get();
    if (history.future.length === 0) return false;

    const next = history.future[0]!;
    const nextFuture = history.future.slice(1);
    const nextPast = [...history.past, doc];
    if (nextPast.length > MAX_HISTORY_ENTRIES) {
      nextPast.shift();
    }

    set({
      doc: next,
      history: {
        past: nextPast,
        future: nextFuture,
      },
    });
    useUIStore.getState().reconcileWithDocument(next);
    return true;
  },

  addChild: (parentId, text) => {
    const { doc, createdId } = addChildNode(get().doc, parentId, text);
    if (createdId) {
      get().commitDocument(doc);
    }
    return createdId;
  },

  addChildrenBatch: (parentId, labels) => {
    const { doc, createdIds } = addChildrenBatchOp(get().doc, parentId, labels);
    if (createdIds.length > 0) {
      get().commitDocument(doc);
    }
    return createdIds;
  },

  addSibling: (targetId, text) => {
    const { doc, createdId } = addSiblingNode(get().doc, targetId, text);
    if (createdId) {
      get().commitDocument(doc);
    }
    return createdId;
  },

  renameNode: (nodeId, text) => {
    const next = renameNodeOp(get().doc, nodeId, text);
    get().commitDocument(next);
  },

  deleteNode: (targetId) => {
    const { doc, nextSelectedId } = deleteSubtree(get().doc, targetId);
    get().commitDocument(doc);
    return nextSelectedId;
  },

  deleteNodes: (targetIds) => {
    const { doc, nextSelectedId } = deleteNodesBatch(get().doc, targetIds);
    get().commitDocument(doc);
    return nextSelectedId;
  },

  toggleCollapse: (nodeId) => {
    const next = toggleCollapseNode(get().doc, nodeId);
    get().commitDocument(next);
  },

  expandPathToNode: (nodeId) => {
    const next = expandPathToNodeOp(get().doc, nodeId);
    if (next !== get().doc) {
      set({ doc: next });
    }
  },

  setLayoutConfig: (partial) => {
    const next = updateLayoutConfig(get().doc, partial);
    get().commitDocument(next);
  },

  setNodeManualOffset: (nodeId, offset) => {
    const next = setNodeManualOffsetOp(get().doc, nodeId, offset);
    get().commitDocument(next);
  },

  resetManualOffsets: () => {
    const next = resetAllManualOffsets(get().doc);
    get().commitDocument(next);
  },

  reparentNode: (nodeId, newParentId, options) => {
    const next = reparentNodeOp(get().doc, nodeId, newParentId, options);
    get().commitDocument(next);
  },

  reorderSibling: (nodeId, insertIndex) => {
    const next = reorderSiblingOp(get().doc, nodeId, insertIndex);
    get().commitDocument(next);
  },

  addCrossLink: (sourceId, targetId, label) => {
    const { doc, createdId } = addCrossLinkOp(
      get().doc,
      sourceId,
      targetId,
      label
    );
    if (createdId) {
      get().commitDocument(doc);
    }
    return createdId;
  },

  removeCrossLink: (linkId) => {
    const next = removeCrossLinkOp(get().doc, linkId);
    get().commitDocument(next);
  },

  setThemeConfig: (partial) => {
    const next = updateThemeConfig(get().doc, partial);
    get().commitDocument(next);
  },

  setNodeStyle: (nodeId, partial) => {
    const next = updateNodeStyleOp(get().doc, nodeId, partial);
    get().commitDocument(next);
  },

  setNodesStyle: (nodeIds, partial) => {
    const next = updateNodesStyleBatch(get().doc, nodeIds, partial);
    get().commitDocument(next);
  },

  resetNodeStyle: (nodeId) => {
    const next = resetNodeStyleOp(get().doc, nodeId);
    get().commitDocument(next);
  },

  setNodeBranchColor: (nodeId, color) => {
    const next = updateNodeBranchColor(get().doc, nodeId, color);
    get().commitDocument(next);
  },

  setNodesBranchColor: (nodeIds, color) => {
    const next = updateNodesBranchColorBatch(get().doc, nodeIds, color);
    get().commitDocument(next);
  },
}));
