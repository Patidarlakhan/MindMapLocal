import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../src/App';
import {
  MAX_HISTORY_ENTRIES,
  useMindMapStore,
} from '../../src/store/useMindMapStore';
import { useUIStore } from '../../src/store/useUIStore';

describe('Phase 7: Undo / Redo History Architecture', () => {
  beforeEach(() => {
    useMindMapStore.getState().resetDocument();
    useUIStore.getState().resetUI();
  });

  it('undoes and redoes mixed mutations including subtree deletion and cross-links', () => {
    const store = useMindMapStore.getState();

    const c1 = store.addChild('n_root', 'Branch 1')!;
    const c2 = store.addChild('n_root', 'Branch 2')!;
    const c1a = store.addChild(c1, 'Sub 1')!;
    store.renameNode(c1a, 'Sub 1 Renamed');
    store.addCrossLink(c1a, c2);
    store.setLayoutConfig({ type: 'org-chart' });

    const beforeDeleteDoc = useMindMapStore.getState().doc;
    store.deleteNode(c1);

    expect(useMindMapStore.getState().doc.nodes[c1]).toBeUndefined();
    expect(useMindMapStore.getState().doc.nodes[c1a]).toBeUndefined();
    expect(useMindMapStore.getState().doc.crossLinks).toHaveLength(0);

    // Undo deletion restores entire subtree + cross-link
    expect(useMindMapStore.getState().undo()).toBe(true);
    expect(useMindMapStore.getState().doc).toEqual(beforeDeleteDoc);

    // Undo layout change
    expect(useMindMapStore.getState().undo()).toBe(true);
    expect(useMindMapStore.getState().doc.layout.type).toBe('mindmap');

    // Redo layout change and deletion
    expect(useMindMapStore.getState().redo()).toBe(true);
    expect(useMindMapStore.getState().doc.layout.type).toBe('org-chart');
    expect(useMindMapStore.getState().redo()).toBe(true);
    expect(useMindMapStore.getState().doc.nodes[c1]).toBeUndefined();

    // New mutation after undo clears future
    expect(useMindMapStore.getState().undo()).toBe(true);
    expect(useMindMapStore.getState().history.future).toHaveLength(1);
    useMindMapStore.getState().addSibling(c2, 'Branch 3');
    expect(useMindMapStore.getState().history.future).toHaveLength(0);
  });

  it('caps history stack at MAX_HISTORY_ENTRIES and reconciles selection on undo', () => {
    for (let i = 0; i < MAX_HISTORY_ENTRIES + 15; i++) {
      useMindMapStore.getState().renameNode('n_root', `Title ${i}`);
    }
    expect(useMindMapStore.getState().history.past).toHaveLength(
      MAX_HISTORY_ENTRIES
    );

    useMindMapStore.getState().resetDocument();
    useUIStore.getState().resetUI();

    const childId = useMindMapStore.getState().addChild('n_root', 'Temp Child')!;
    useUIStore.getState().selectNode(childId);
    expect(useUIStore.getState().primarySelectedId).toBe(childId);

    // Undoing creation removes childId and safely falls back selection to root
    useMindMapStore.getState().undo();
    expect(useUIStore.getState().primarySelectedId).toBe('n_root');
  });

  it('never pollutes history on pan/zoom/selection and wires toolbar + keyboard shortcuts', () => {
    render(<App />);

    const undoBtn = screen.getByRole('button', { name: /^undo$/i });
    const redoBtn = screen.getByRole('button', { name: /^redo$/i });
    expect(undoBtn).toBeDisabled();
    expect(redoBtn).toBeDisabled();

    // Pan, zoom, and clear selection must not create undo entries
    fireEvent.click(screen.getByRole('button', { name: /zoom in/i }));
    const canvas = screen.getByTestId('mindmap-canvas');
    fireEvent.pointerDown(canvas, { button: 0, clientX: 50, clientY: 50 });
    fireEvent.pointerMove(canvas, { clientX: 120, clientY: 90 });
    fireEvent.pointerUp(canvas, { button: 0, clientX: 120, clientY: 90 });

    expect(undoBtn).toBeDisabled();

    // Re-select root, add child via Tab, commit rename via Enter
    fireEvent.pointerDown(
      screen.getByRole('treeitem', { name: /my central idea/i }),
      { button: 0, pointerId: 1 }
    );
    fireEvent.keyDown(window, { key: 'Tab' });
    const editor = screen.getByRole('textbox');
    fireEvent.change(editor, { target: { value: 'Undoable Child' } });
    fireEvent.keyDown(editor, { key: 'Enter' });

    expect(screen.getAllByRole('treeitem')).toHaveLength(2);
    expect(undoBtn).toBeEnabled();
    expect(redoBtn).toBeDisabled();

    // Undo via Ctrl+Z reverts rename first, then second Ctrl+Z reverts addChild
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(screen.getByRole('treeitem', { name: /new idea/i })).toBeInTheDocument();

    fireEvent.click(undoBtn);
    expect(screen.getAllByRole('treeitem')).toHaveLength(1);
    expect(undoBtn).toBeDisabled();
    expect(redoBtn).toBeEnabled();

    // Redo via Ctrl+Shift+Z and toolbar Redo button
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true, shiftKey: true });
    expect(screen.getAllByRole('treeitem')).toHaveLength(2);

    fireEvent.click(redoBtn);
    expect(
      screen.getByRole('treeitem', { name: /undoable child/i })
    ).toBeInTheDocument();
  });
});

