import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../src/App';
import { useMindMapStore } from '../../src/store/useMindMapStore';
import { useUIStore } from '../../src/store/useUIStore';

describe('Phase 4: Inline Editing & Mode-Aware Keyboard Shortcuts', () => {
  beforeEach(() => {
    useMindMapStore.getState().resetDocument();
    useUIStore.getState().resetUI();
  });

  it('supports double-click edit, Enter commit without double-creating sibling, and Escape cancel', () => {
    render(<App />);

    const rootNode = screen.getByRole('treeitem', { name: /my central idea/i });
    fireEvent.doubleClick(rootNode);

    const editor = screen.getByRole('textbox');
    expect(editor).toHaveValue('My central idea');

    // Backspace inside textarea must NOT trigger node deletion or errors
    fireEvent.keyDown(editor, { key: 'Backspace' });
    fireEvent.change(editor, { target: { value: 'Product Roadmap' } });
    fireEvent.keyDown(editor, { key: 'Enter' });

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(
      screen.getByRole('treeitem', { name: /product roadmap/i })
    ).toBeInTheDocument();
    // Root still has 0 children (Enter only committed edit)
    expect(screen.getAllByRole('treeitem')).toHaveLength(1);

    // Escape discards edits
    fireEvent.doubleClick(
      screen.getByRole('treeitem', { name: /product roadmap/i })
    );
    const editor2 = screen.getByRole('textbox');
    fireEvent.change(editor2, { target: { value: 'Discarded text' } });
    fireEvent.keyDown(editor2, { key: 'Escape' });

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(
      screen.getByRole('treeitem', { name: /product roadmap/i })
    ).toBeInTheDocument();
  });

  it('creates child with Tab, sibling with Enter, and deletes non-root subtree with Delete', () => {
    render(<App />);

    // Tab adds child and opens inline editor
    fireEvent.keyDown(window, { key: 'Tab' });
    const childEditor = screen.getByRole('textbox');
    fireEvent.change(childEditor, { target: { value: 'Branch A' } });
    fireEvent.keyDown(childEditor, { key: 'Enter' });

    expect(screen.getAllByRole('treeitem')).toHaveLength(2);
    expect(
      screen.getByRole('treeitem', { name: /branch a/i })
    ).toHaveAttribute('aria-selected', 'true');

    // Enter in canvas mode adds sibling and opens inline editor
    fireEvent.keyDown(window, { key: 'Enter' });
    const siblingEditor = screen.getByRole('textbox');
    fireEvent.change(siblingEditor, { target: { value: 'Branch B' } });
    fireEvent.keyDown(siblingEditor, { key: 'Enter' });

    expect(screen.getAllByRole('treeitem')).toHaveLength(3);

    // Backspace in canvas mode deletes selected non-root node (Branch B)
    fireEvent.keyDown(window, { key: 'Backspace' });
    expect(screen.getAllByRole('treeitem')).toHaveLength(2);
    expect(
      screen.queryByRole('treeitem', { name: /branch b/i })
    ).not.toBeInTheDocument();
  });

  it('supports F2, type-to-rename, arrow navigation, and IME guard', () => {
    render(<App />);

    // IME composing must be ignored
    fireEvent.keyDown(window, { key: 'Tab', isComposing: true });
    expect(screen.getAllByRole('treeitem')).toHaveLength(1);

    // Type-to-rename with printable character
    fireEvent.keyDown(window, { key: 'X' });
    const editor = screen.getByRole('textbox');
    expect(editor).toHaveValue('X');
    fireEvent.keyDown(editor, { key: 'Enter' });

    expect(screen.getByRole('treeitem', { name: 'X' })).toBeInTheDocument();

    // Add child and navigate back to root with ArrowLeft
    fireEvent.keyDown(window, { key: 'Tab' });
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
    expect(screen.getAllByRole('treeitem')).toHaveLength(2);

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByRole('treeitem', { name: 'X' })).toHaveAttribute(
      'aria-selected',
      'true'
    );

    // F2 edits selected node
    fireEvent.keyDown(window, { key: 'F2' });
    expect(screen.getByRole('textbox')).toHaveValue('X');
  });
});

