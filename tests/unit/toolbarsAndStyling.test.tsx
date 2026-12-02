import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../src/App';
import { useMindMapStore } from '../../src/store/useMindMapStore';
import { useUIStore } from '../../src/store/useUIStore';

describe('Phase 8: Toolbars, Layout/Theme & Node Styling', () => {
  beforeEach(() => {
    useMindMapStore.getState().resetDocument();
    useUIStore.getState().resetUI();
  });

  it('switches layout topology, connector style, dark mode, and branch palette', () => {
    // Seed a child before render so palette color updates are observable
    useMindMapStore.getState().addChild('n_root', 'Topic 1');

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /layout & theme/i }));
    const dialog = screen.getByRole('dialog', {
      name: /layout and theme settings/i,
    });
    expect(dialog).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /org chart/i }));
    expect(useMindMapStore.getState().doc.layout.type).toBe('org-chart');

    fireEvent.click(screen.getByRole('button', { name: /smooth curve/i }));
    expect(useMindMapStore.getState().doc.layout.connectorStyle).toBe(
      'bezier'
    );

    fireEvent.click(screen.getByRole('button', { name: /^dark$/i }));
    expect(useMindMapStore.getState().doc.theme.mode).toBe('dark');

    fireEvent.click(screen.getByRole('button', { name: /ocean cool/i }));
    expect(useMindMapStore.getState().doc.theme.paletteId).toBe('ocean-cool');

    // Escape closes active popover
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(
      screen.queryByRole('dialog', { name: /layout and theme settings/i })
    ).not.toBeInTheDocument();
  });

  it('customizes node shape, font size, formatting, and resets style (undoable)', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /style/i }));
    expect(
      screen.getByRole('dialog', { name: /node style settings/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^rounded$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^XL$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^italic$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^underline$/i }));

    const rootEl = screen.getByRole('treeitem', { name: /my central idea/i });
    expect(rootEl.className).toContain('rounded-xl');
    expect(rootEl.style.fontSize).toBe('22px');
    expect(rootEl.style.fontStyle).toBe('italic');
    expect(rootEl.style.textDecoration).toBe('underline');

    // Reset node style restores pill defaults
    fireEvent.click(screen.getByRole('button', { name: /reset node style/i }));
    expect(rootEl.className).toContain('rounded-full');
    expect(rootEl.style.fontSize).toBe('18px');

    // Undo restores previous customized state
    fireEvent.click(screen.getByRole('button', { name: /^undo$/i }));
    expect(rootEl.className).toContain('rounded-xl');
  });

  it('changes branch & connector color via ContextToolbar swatches and deletes selected node via Delete button', () => {
    const child = useMindMapStore.getState().addChild('n_root', 'PNG')!;
    useUIStore.getState().selectNode(child);

    render(<App />);

    // Select a different branch color from the bottom toolbar swatches
    const pinkSwatch = screen.getByRole('button', {
      name: /set branch color #db2777/i,
    });
    fireEvent.click(pinkSwatch);
    expect(pinkSwatch).toHaveAttribute('aria-pressed', 'true');

    const pngNode = screen.getByRole('treeitem', { name: 'PNG' });
    expect(pngNode.style.borderColor).toBe('rgb(219, 39, 119)');

    const edgesLayer = screen.getByTestId('edges-layer');
    const edgePath = edgesLayer.querySelector('path');
    expect(edgePath?.getAttribute('stroke')).toBe('#db2777');

    // Delete button deletes the selected non-root node
    const deleteBtn = screen.getByRole('button', { name: /^delete$/i });
    expect(deleteBtn).toBeEnabled();
    fireEvent.click(deleteBtn);

    expect(
      screen.queryByRole('treeitem', { name: 'PNG' })
    ).not.toBeInTheDocument();
    // Root is now selected and Delete is disabled
    expect(screen.getByRole('button', { name: /^delete$/i })).toBeDisabled();

    // Undo restores the deleted node
    fireEvent.click(screen.getByRole('button', { name: /^undo$/i }));
    expect(screen.getByRole('treeitem', { name: 'PNG' })).toBeInTheDocument();
  });
});
