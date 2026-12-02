import { create } from 'zustand';
import type { DropTarget } from '@/engine/hitTest';
import type { Point, Size } from '@/types/layout';
import type {
  LinkId,
  MindMapDocument,
  NodeId,
  ViewportState,
} from '@/types/mindmap';

export type ActivePopover =
  | 'maps'
  | 'layout'
  | 'style'
  | 'export'
  | 'search'
  | 'ai'
  | null;

export interface DragSessionState {
  nodeId: NodeId;
  mode: 'reparent' | 'manual';
  pointerWorld: Point;
  deltaWorld: Point;
  dropTarget: DropTarget | null;
}

export interface UIStoreState {
  selectedNodeIds: NodeId[];
  primarySelectedId: NodeId | null;
  highlightedNodeIds: NodeId[];
  selectedLinkId: LinkId | null;
  editingNodeId: NodeId | null;
  editInitialDraft: string | null;
  linkingFromId: NodeId | null;
  dragState: DragSessionState | null;
  activePopover: ActivePopover;
  viewport: ViewportState;
  viewportInitialized: boolean;
  isFullscreen: boolean;
  nodeSizes: Record<NodeId, Size>;

  selectNode: (id: NodeId) => void;
  toggleSelectNode: (id: NodeId) => void;
  setHighlightedNodeIds: (ids: NodeId[]) => void;
  selectLink: (id: LinkId | null) => void;
  clearSelection: () => void;
  startEditing: (id: NodeId, initialDraft?: string | null) => void;
  stopEditing: () => void;
  setLinkingFromId: (id: NodeId | null) => void;
  setDragState: (drag: DragSessionState | null) => void;
  setActivePopover: (popover: ActivePopover) => void;
  setViewport: (
    updater: ViewportState | ((prev: ViewportState) => ViewportState)
  ) => void;
  markViewportInitialized: () => void;
  setFullscreen: (value: boolean) => void;
  setNodeSize: (id: NodeId, size: Size) => void;
  reconcileWithDocument: (doc: MindMapDocument) => void;
  resetUI: () => void;
}

const DEFAULT_VIEWPORT: ViewportState = { x: 0, y: 0, zoom: 1 };

export const useUIStore = create<UIStoreState>((set) => ({
  selectedNodeIds: ['n_root'],
  primarySelectedId: 'n_root',
  highlightedNodeIds: [],
  selectedLinkId: null,
  editingNodeId: null,
  editInitialDraft: null,
  linkingFromId: null,
  dragState: null,
  activePopover: null,
  viewport: DEFAULT_VIEWPORT,
  viewportInitialized: false,
  isFullscreen: false,
  nodeSizes: {},

  selectNode: (id) =>
    set((state) => ({
      selectedNodeIds: [id],
      primarySelectedId: id,
      selectedLinkId: null,
      editingNodeId: state.editingNodeId === id ? state.editingNodeId : null,
      editInitialDraft:
        state.editingNodeId === id ? state.editInitialDraft : null,
    })),

  toggleSelectNode: (id) =>
    set((state) => {
      const exists = state.selectedNodeIds.includes(id);
      const nextSelected = exists
        ? state.selectedNodeIds.filter((x) => x !== id)
        : [...state.selectedNodeIds, id];
      const nextPrimary = exists
        ? nextSelected[nextSelected.length - 1] ?? null
        : id;
      return {
        selectedNodeIds: nextSelected,
        primarySelectedId: nextPrimary,
        selectedLinkId: null,
        editingNodeId: null,
        editInitialDraft: null,
      };
    }),

  setHighlightedNodeIds: (ids) => set({ highlightedNodeIds: ids }),

  selectLink: (id) =>
    set({
      selectedLinkId: id,
      ...(id
        ? {
            selectedNodeIds: [],
            primarySelectedId: null,
            editingNodeId: null,
            editInitialDraft: null,
          }
        : {}),
    }),

  clearSelection: () =>
    set({
      selectedNodeIds: [],
      primarySelectedId: null,
      selectedLinkId: null,
      editingNodeId: null,
      editInitialDraft: null,
      linkingFromId: null,
      activePopover: null,
    }),

  startEditing: (id, initialDraft = null) =>
    set({
      selectedNodeIds: [id],
      primarySelectedId: id,
      selectedLinkId: null,
      editingNodeId: id,
      editInitialDraft: initialDraft,
      linkingFromId: null,
    }),

  stopEditing: () =>
    set({
      editingNodeId: null,
      editInitialDraft: null,
    }),

  setLinkingFromId: (id) => set({ linkingFromId: id }),

  setDragState: (drag) => set({ dragState: drag }),

  setActivePopover: (popover) => set({ activePopover: popover }),

  setViewport: (updater) =>
    set((state) => ({
      viewport:
        typeof updater === 'function' ? updater(state.viewport) : updater,
    })),

  markViewportInitialized: () => set({ viewportInitialized: true }),

  setFullscreen: (value) => set({ isFullscreen: value }),

  setNodeSize: (id, size) =>
    set((state) => {
      const prev = state.nodeSizes[id];
      const w = Math.round(size.width);
      const h = Math.round(size.height);
      if (prev && prev.width === w && prev.height === h) {
        return state;
      }
      return {
        nodeSizes: {
          ...state.nodeSizes,
          [id]: { width: w, height: h },
        },
      };
    }),

  reconcileWithDocument: (doc) =>
    set((state) => {
      const validSelected = state.selectedNodeIds.filter((id) =>
        Boolean(doc.nodes[id])
      );
      const nextPrimary =
        state.primarySelectedId && doc.nodes[state.primarySelectedId]
          ? state.primarySelectedId
          : validSelected[0] ?? (doc.nodes[doc.rootId] ? doc.rootId : null);

      const nextSelectedIds =
        validSelected.length > 0
          ? validSelected
          : nextPrimary
            ? [nextPrimary]
            : [];

      const nextEditingId =
        state.editingNodeId && doc.nodes[state.editingNodeId]
          ? state.editingNodeId
          : null;

      const nextLinkId =
        state.selectedLinkId &&
        doc.crossLinks.some((l) => l.id === state.selectedLinkId)
          ? state.selectedLinkId
          : null;

      const nextLinkingFromId =
        state.linkingFromId && doc.nodes[state.linkingFromId]
          ? state.linkingFromId
          : null;

      return {
        selectedNodeIds: nextSelectedIds,
        primarySelectedId: nextPrimary,
        editingNodeId: nextEditingId,
        editInitialDraft: nextEditingId ? state.editInitialDraft : null,
        selectedLinkId: nextLinkId,
        linkingFromId: nextLinkingFromId,
        dragState: null,
      };
    }),

  resetUI: () =>
    set({
      selectedNodeIds: ['n_root'],
      primarySelectedId: 'n_root',
      highlightedNodeIds: [],
      selectedLinkId: null,
      editingNodeId: null,
      editInitialDraft: null,
      linkingFromId: null,
      dragState: null,
      activePopover: null,
      viewport: DEFAULT_VIEWPORT,
      viewportInitialized: false,
      nodeSizes: {},
    }),
}));
