import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../src/App';
import { searchMindMapNodes } from '../../src/engine/searchNodes';
import { addChildNode, toggleCollapseNode } from '../../src/engine/treeOps';
import { createStarterDocument } from '../../src/store/starterMap';
import {
  createInitialDocument,
  useMindMapStore,
} from '../../src/store/useMindMapStore';
import { useUIStore } from '../../src/store/useUIStore';

describe('Phase 11: Search, Multi-Select & AI Idea Suggestions', () => {
  beforeEach(() => {
    useMindMapStore.getState().resetDocument();
    useUIStore.getState().resetUI();
  });

  it('ranks search matches and expands collapsed ancestors when navigating via SearchPalette', () => {
    let doc = createStarterDocument();
    doc = toggleCollapseNode(doc, 'n_export');
    useMindMapStore.getState().setDocument(doc);

    const matches = searchMindMapNodes(doc, 'pdf');
    expect(matches).toHaveLength(1);
    expect(matches[0]!.nodeId).toBe('n_pdf');
    expect(matches[0]!.breadcrumb).toEqual(['My central idea', 'Export']);

    render(<App />);

    // Collapsed child PDF is hidden initially
    expect(
      screen.queryByRole('treeitem', { name: 'PDF' })
    ).not.toBeInTheDocument();

    // Open search with Ctrl+F
    fireEvent.keyDown(window, { key: 'f', ctrlKey: true });
    const searchInput = screen.getByLabelText(/search nodes input/i);
    fireEvent.change(searchInput, { target: { value: 'PDF' } });
    fireEvent.keyDown(searchInput, { key: 'Enter' });

    // Ancestor expanded and PDF is rendered & selected
    const pdfNode = screen.getByRole('treeitem', { name: 'PDF' });
    expect(pdfNode).toHaveAttribute('aria-selected', 'true');
  });

  it('supports Shift+Click multi-selection for bulk styling and single-step undoable delete', () => {
    let doc = createInitialDocument();
    const a = addChildNode(doc, doc.rootId, 'Item A');
    doc = a.doc;
    const b = addChildNode(doc, doc.rootId, 'Item B');
    doc = b.doc;
    useMindMapStore.getState().setDocument(doc);

    render(<App />);

    const itemA = screen.getByRole('treeitem', { name: 'Item A' });
    const itemB = screen.getByRole('treeitem', { name: 'Item B' });

    fireEvent.pointerDown(itemA, { button: 0, pointerId: 1 });
    fireEvent.pointerDown(itemB, { button: 0, pointerId: 1, shiftKey: true });

    expect(useUIStore.getState().selectedNodeIds).toEqual([
      a.createdId,
      b.createdId,
    ]);

    // Bulk style via NodeStylePopover
    fireEvent.click(screen.getByRole('button', { name: /style/i }));
    expect(screen.getByText(/2 selected/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^box$/i }));
    expect(itemA.className).toContain('rounded-sm');
    expect(itemB.className).toContain('rounded-sm');

    // Close style popover, delete both in one step, and undo once to restore both
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.keyDown(window, { key: 'Delete' });
    expect(screen.getAllByRole('treeitem')).toHaveLength(1);

    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(screen.getAllByRole('treeitem')).toHaveLength(3);
  });

  it('suggests contextual ideas and inserts selected children in one undoable batch', async () => {
    let doc = createInitialDocument();
    const child = addChildNode(doc, doc.rootId, 'Product Launch');
    doc = child.doc;
    useMindMapStore.getState().setDocument(doc);

    render(<App />);

    const launchNode = screen.getByRole('treeitem', {
      name: 'Product Launch',
    });
    fireEvent.pointerDown(launchNode, { button: 0, pointerId: 1 });
    fireEvent.click(screen.getByRole('button', { name: /suggest ideas/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('dialog', { name: /suggest ideas/i })
      ).toBeInTheDocument();
      expect(screen.getAllByRole('checkbox').length).toBeGreaterThanOrEqual(4);
    });

    fireEvent.click(screen.getByRole('button', { name: /add selected/i }));
    expect(screen.getAllByRole('treeitem').length).toBeGreaterThanOrEqual(6);

    // Single undo removes the entire inserted batch
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(screen.getAllByRole('treeitem')).toHaveLength(2);
  });
});

