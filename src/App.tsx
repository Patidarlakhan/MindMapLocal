import { useCallback, useMemo, useRef, useState } from 'react';
import { MindMapCanvas } from './components/canvas/MindMapCanvas';
import { LayoutThemePopover } from './components/controls/LayoutThemePopover';
import { MapsDrawer } from './components/controls/MapsDrawer';
import { NodeStylePopover } from './components/controls/NodeStylePopover';
import { SearchPalette } from './components/controls/SearchPalette';
import { ExportDialog } from './components/dialogs/ExportDialog';
import { SuggestIdeasPopover } from './components/dialogs/SuggestIdeasPopover';
import { AppLayout } from './components/layout/AppLayout';
import { computeLayout } from './engine/layout/layoutEngine';
import { resolveBranchColor } from './engine/treeOps';
import { centerViewportAtWorldPoint } from './engine/viewportMath';
import { useAutosave } from './hooks/useAutosave';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useViewport } from './hooks/useViewport';
import { useMindMapStore } from './store/useMindMapStore';
import { useUIStore } from './store/useUIStore';
import type { Rect } from './types/layout';
import type { NodeId } from './types/mindmap';

export function App() {
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const [contentBounds, setContentBounds] = useState<Rect | undefined>(
    undefined
  );

  const { saveStatus, flushSave } = useAutosave();

  const doc = useMindMapStore((s) => s.doc);
  const themeMode = doc.theme.mode;
  const rootId = doc.rootId;
  const canUndo = useMindMapStore((s) => s.history.past.length > 0);
  const canRedo = useMindMapStore((s) => s.history.future.length > 0);
  const undo = useMindMapStore((s) => s.undo);
  const redo = useMindMapStore((s) => s.redo);
  const addChild = useMindMapStore((s) => s.addChild);
  const addSibling = useMindMapStore((s) => s.addSibling);
  const deleteNode = useMindMapStore((s) => s.deleteNode);
  const deleteNodes = useMindMapStore((s) => s.deleteNodes);
  const setNodeBranchColor = useMindMapStore((s) => s.setNodeBranchColor);
  const setNodesBranchColor = useMindMapStore((s) => s.setNodesBranchColor);
  const expandPathToNode = useMindMapStore((s) => s.expandPathToNode);

  const selectedNodeIds = useUIStore((s) => s.selectedNodeIds);
  const primarySelectedId = useUIStore((s) => s.primarySelectedId);
  const linkingFromId = useUIStore((s) => s.linkingFromId);
  const activePopover = useUIStore((s) => s.activePopover);
  const selectNode = useUIStore((s) => s.selectNode);
  const startEditing = useUIStore((s) => s.startEditing);
  const setLinkingFromId = useUIStore((s) => s.setLinkingFromId);
  const setActivePopover = useUIStore((s) => s.setActivePopover);
  const setViewport = useUIStore((s) => s.setViewport);

  const {
    viewport,
    isFullscreen,
    zoomIn,
    zoomOut,
    fitToScreen,
    toggleFullscreen,
  } = useViewport(canvasContainerRef, contentBounds);

  const shortcutHandlers = useMemo(
    () => ({
      onZoomIn: zoomIn,
      onZoomOut: zoomOut,
      onFitToScreen: fitToScreen,
      onUndo: undo,
      onRedo: redo,
    }),
    [zoomIn, zoomOut, fitToScreen, undo, redo]
  );

  useKeyboardShortcuts(shortcutHandlers);

  const hasSelection = primarySelectedId !== null;
  const canAddSibling = hasSelection && primarySelectedId !== rootId;
  const canDelete = selectedNodeIds.some((id) => id !== rootId);

  const selectedColor = primarySelectedId
    ? primarySelectedId === rootId
      ? doc.nodes[rootId]?.style?.borderColor ?? '#eab308'
      : resolveBranchColor(doc, primarySelectedId)
    : undefined;

  const handleAddChild = () => {
    if (!primarySelectedId) return;
    const createdId = addChild(primarySelectedId);
    if (createdId) {
      startEditing(createdId);
    }
  };

  const handleAddSibling = () => {
    if (!primarySelectedId || primarySelectedId === rootId) return;
    const createdId = addSibling(primarySelectedId);
    if (createdId) {
      startEditing(createdId);
    }
  };

  const handleEditSelected = () => {
    if (!primarySelectedId) return;
    startEditing(primarySelectedId);
  };

  const handleToggleLink = () => {
    if (!primarySelectedId) return;
    setLinkingFromId(
      linkingFromId === primarySelectedId ? null : primarySelectedId
    );
  };

  const handleSelectColor = (color: string) => {
    if (!primarySelectedId) return;
    if (selectedNodeIds.length > 1) {
      setNodesBranchColor(selectedNodeIds, color);
    } else {
      setNodeBranchColor(primarySelectedId, color);
    }
  };

  const handleDeleteSelected = () => {
    if (!canDelete) return;
    const nextId =
      selectedNodeIds.length > 1
        ? deleteNodes(selectedNodeIds)
        : primarySelectedId && primarySelectedId !== rootId
          ? deleteNode(primarySelectedId)
          : null;
    if (nextId) {
      selectNode(nextId);
    }
  };

  const handleSelectSearchResult = useCallback(
    (nodeId: NodeId) => {
      expandPathToNode(nodeId);
      selectNode(nodeId);

      const el = canvasContainerRef.current;
      if (!el) return;
      const doc = useMindMapStore.getState().doc;
      const nodeSizes = useUIStore.getState().nodeSizes;
      const layout = computeLayout(doc, nodeSizes);
      const targetRect = layout.rects[nodeId];
      if (!targetRect) return;

      const containerRect = el.getBoundingClientRect();
      if (containerRect.width > 0 && containerRect.height > 0) {
        setViewport((prev) =>
          centerViewportAtWorldPoint(
            {
              x: targetRect.x + targetRect.width / 2,
              y: targetRect.y + targetRect.height / 2,
            },
            { width: containerRect.width, height: containerRect.height },
            prev.zoom
          )
        );
      }
    },
    [expandPathToNode, selectNode, setViewport]
  );

  return (
    <AppLayout
      themeMode={themeMode}
      topToolbarProps={{
        canUndo,
        canRedo,
        saveStatus,
        onOpenMaps: () =>
          setActivePopover(activePopover === 'maps' ? null : 'maps'),
        onUndo: undo,
        onRedo: redo,
        onOpenSearch: () =>
          setActivePopover(activePopover === 'search' ? null : 'search'),
        onOpenLayoutTheme: () =>
          setActivePopover(activePopover === 'layout' ? null : 'layout'),
        onOpenExport: () =>
          setActivePopover(activePopover === 'export' ? null : 'export'),
      }}
      contextToolbarProps={{
        hasSelection,
        canAddSibling,
        canDelete,
        isLinking: linkingFromId !== null,
        isStyleOpen: activePopover === 'style',
        selectedColor,
        onAddChild: handleAddChild,
        onAddSibling: handleAddSibling,
        onEdit: handleEditSelected,
        onToggleLink: handleToggleLink,
        onToggleStyle: () => {
          if (!primarySelectedId) return;
          setActivePopover(activePopover === 'style' ? null : 'style');
        },
        onSelectColor: handleSelectColor,
        onSuggestIdeas: () => {
          if (!primarySelectedId) return;
          setActivePopover(activePopover === 'ai' ? null : 'ai');
        },
        onDelete: handleDeleteSelected,
      }}
      canvasControlsProps={{
        zoom: viewport.zoom,
        isFullscreen,
        onZoomIn: zoomIn,
        onZoomOut: zoomOut,
        onFitToScreen: fitToScreen,
        onToggleFullscreen: toggleFullscreen,
      }}
      topRightOverlay={
        activePopover === 'layout' ? (
          <LayoutThemePopover onClose={() => setActivePopover(null)} />
        ) : null
      }
      bottomLeftOverlay={
        activePopover === 'style' && primarySelectedId ? (
          <NodeStylePopover
            nodeId={primarySelectedId}
            onClose={() => setActivePopover(null)}
          />
        ) : activePopover === 'ai' && primarySelectedId ? (
          <SuggestIdeasPopover
            nodeId={primarySelectedId}
            onClose={() => setActivePopover(null)}
          />
        ) : null
      }
      modalOverlay={
        activePopover === 'export' ? (
          <ExportDialog onClose={() => setActivePopover(null)} />
        ) : activePopover === 'maps' ? (
          <MapsDrawer
            onClose={() => setActivePopover(null)}
            onBeforeSwitchMap={() => flushSave()}
          />
        ) : activePopover === 'search' ? (
          <SearchPalette
            onSelectResult={handleSelectSearchResult}
            onClose={() => setActivePopover(null)}
          />
        ) : null
      }
    >
      <MindMapCanvas
        containerRef={canvasContainerRef}
        onLayoutComputed={(layout) => setContentBounds(layout.bounds)}
      />
    </AppLayout>
  );
}

export default App;
