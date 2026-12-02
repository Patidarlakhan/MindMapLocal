import { useEffect } from 'react';
import {
  findNavigationTarget,
  type NavDirection,
} from '@/engine/navigation';
import { useMindMapStore } from '@/store/useMindMapStore';
import { useUIStore } from '@/store/useUIStore';

export interface KeyboardShortcutHandlers {
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onFitToScreen?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
}

function isInteractiveTextElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

export function useKeyboardShortcuts(handlers: KeyboardShortcutHandlers = {}) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Guard 1: IME composition (CJK / accented multi-keystroke input)
      if (e.isComposing || e.keyCode === 229) return;

      const uiState = useUIStore.getState();

      // Guard 2: Active modal / popover
      if (uiState.activePopover !== null) {
        if (e.key === 'Escape') {
          e.preventDefault();
          uiState.setActivePopover(null);
        }
        return;
      }

      // Guard 3: Inline node editing or other focused text input
      if (
        uiState.editingNodeId !== null ||
        isInteractiveTextElement(e.target)
      ) {
        return;
      }

      const mod = e.metaKey || e.ctrlKey;
      const docState = useMindMapStore.getState();
      const { doc } = docState;
      const selectedId = uiState.primarySelectedId;

      // Global Undo / Redo (wired in Phase 7)
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handlers.onRedo?.();
        } else {
          handlers.onUndo?.();
        }
        return;
      }

      if (mod && !e.shiftKey && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handlers.onRedo?.();
        return;
      }

      // Search Nodes (Cmd/Ctrl + F)
      if (mod && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        uiState.setActivePopover('search');
        return;
      }

      // Zoom shortcuts
      if (mod && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        handlers.onZoomIn?.();
        return;
      }
      if (mod && e.key === '-') {
        e.preventDefault();
        handlers.onZoomOut?.();
        return;
      }
      if (mod && e.key === '0') {
        e.preventDefault();
        handlers.onFitToScreen?.();
        return;
      }

      if (e.key === 'Escape') {
        if (uiState.linkingFromId !== null) {
          e.preventDefault();
          uiState.setLinkingFromId(null);
          return;
        }
        if (selectedId !== null || uiState.selectedLinkId !== null) {
          e.preventDefault();
          uiState.clearSelection();
        }
        return;
      }

      if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        !mod &&
        !e.altKey &&
        uiState.selectedLinkId !== null
      ) {
        e.preventDefault();
        docState.removeCrossLink(uiState.selectedLinkId);
        uiState.selectLink(null);
        return;
      }

      if (!selectedId) {
        // Pressing Enter/Tab/Arrow when nothing is selected focuses root cleanly
        if (
          e.key === 'Tab' ||
          e.key === 'Enter' ||
          e.key === 'ArrowUp' ||
          e.key === 'ArrowDown' ||
          e.key === 'ArrowLeft' ||
          e.key === 'ArrowRight'
        ) {
          e.preventDefault();
          uiState.selectNode(doc.rootId);
        }
        return;
      }

      // Add Child (Tab)
      if (e.key === 'Tab' && !mod && !e.altKey) {
        e.preventDefault();
        const createdId = docState.addChild(selectedId);
        if (createdId) {
          uiState.startEditing(createdId);
        }
        return;
      }

      // Add Sibling (Enter)
      if (e.key === 'Enter' && !mod && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        if (selectedId !== doc.rootId) {
          const createdId = docState.addSibling(selectedId);
          if (createdId) {
            uiState.startEditing(createdId);
          }
        }
        return;
      }

      // Edit selected node (F2 or Space)
      if ((e.key === 'F2' || e.key === ' ') && !mod && !e.altKey) {
        e.preventDefault();
        uiState.startEditing(selectedId);
        return;
      }

      // Delete selected node(s) subtree (Delete / Backspace)
      if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        !mod &&
        !e.altKey
      ) {
        e.preventDefault();
        if (uiState.selectedNodeIds.length > 1) {
          const nextId = docState.deleteNodes(uiState.selectedNodeIds);
          if (nextId) {
            uiState.selectNode(nextId);
          } else {
            uiState.clearSelection();
          }
          return;
        }
        if (selectedId !== doc.rootId) {
          const nextId = docState.deleteNode(selectedId);
          if (nextId) {
            uiState.selectNode(nextId);
          } else {
            uiState.clearSelection();
          }
        }
        return;
      }

      // Tree navigation (Arrow keys)
      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight'
      ) {
        e.preventDefault();
        const targetId = findNavigationTarget(
          doc,
          selectedId,
          e.key as NavDirection
        );
        if (targetId) {
          uiState.selectNode(targetId);
        }
        return;
      }

      // Type-to-rename: single printable non-space character without modifiers
      if (!mod && !e.altKey && e.key.length === 1 && e.key !== ' ') {
        e.preventDefault();
        uiState.startEditing(selectedId, e.key);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlers]);
}

