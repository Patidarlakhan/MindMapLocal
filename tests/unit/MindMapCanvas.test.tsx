import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../src/App';
import { useMindMapStore } from '../../src/store/useMindMapStore';
import { useUIStore } from '../../src/store/useUIStore';

describe('Phase 2: Canvas Viewport & Central Root Node', () => {
  beforeEach(() => {
    useMindMapStore.getState().resetDocument();
    useUIStore.getState().resetUI();
  });

  it('renders central root node selected by default with sibling disabled', () => {
    render(<App />);

    const rootNode = screen.getByRole('treeitem', { name: /my central idea/i });
    expect(rootNode).toBeInTheDocument();
    expect(rootNode).toHaveAttribute('aria-selected', 'true');

    expect(screen.getByRole('button', { name: /child/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /sibling/i })).toBeDisabled();
  });

  it('clears selection on empty canvas click and re-selects on node click', () => {
    render(<App />);

    const canvas = screen.getByTestId('mindmap-canvas');
    const rootNode = screen.getByRole('treeitem', { name: /my central idea/i });

    fireEvent.pointerDown(canvas, { button: 0, clientX: 10, clientY: 10 });
    fireEvent.pointerUp(canvas, { button: 0, clientX: 10, clientY: 10 });

    expect(rootNode).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByRole('button', { name: /child/i })).toBeDisabled();

    fireEvent.pointerDown(rootNode, { button: 0, clientX: 20, clientY: 20 });
    expect(rootNode).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('button', { name: /child/i })).toBeEnabled();
  });

  it('updates world transform on zoom in, zoom out, and wheel zoom', () => {
    render(<App />);

    const world = screen.getByTestId('canvas-world');
    expect(world.style.transform).toContain('scale(1)');

    fireEvent.click(screen.getByRole('button', { name: /zoom in/i }));
    expect(world.style.transform).toContain('scale(1.2)');

    fireEvent.click(screen.getByRole('button', { name: /zoom out/i }));
    expect(world.style.transform).toContain('scale(1)');

    const canvas = screen.getByTestId('mindmap-canvas');
    fireEvent.wheel(canvas, { deltaY: -100, ctrlKey: true, clientX: 100, clientY: 100 });
    expect(useUIStore.getState().viewport.zoom).toBeGreaterThan(1);
  });

  it('pans the viewport when dragging the empty canvas', () => {
    render(<App />);

    const canvas = screen.getByTestId('mindmap-canvas');
    const initial = useUIStore.getState().viewport;

    fireEvent.pointerDown(canvas, { button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(canvas, { clientX: 160, clientY: 145 });
    fireEvent.pointerUp(canvas, { button: 0, clientX: 160, clientY: 145 });

    const next = useUIStore.getState().viewport;
    expect(next.x).toBe(initial.x + 60);
    expect(next.y).toBe(initial.y + 45);
  });

  it('adds child and sibling nodes with SVG connectors and supports collapse/expand', () => {
    render(<App />);

    // Add child to root
    fireEvent.click(screen.getByRole('button', { name: /child/i }));

    const nodesAfterChild = screen.getAllByRole('treeitem');
    expect(nodesAfterChild).toHaveLength(2);
    expect(screen.getByRole('button', { name: /sibling/i })).toBeEnabled();

    const edgesLayer = screen.getByTestId('edges-layer');
    expect(edgesLayer.querySelectorAll('path')).toHaveLength(1);

    // Add sibling to the new child
    fireEvent.click(screen.getByRole('button', { name: /sibling/i }));
    expect(screen.getAllByRole('treeitem')).toHaveLength(3);
    expect(edgesLayer.querySelectorAll('path')).toHaveLength(2);

    // Add grandchild and collapse its parent
    fireEvent.click(screen.getByRole('button', { name: /child/i }));
    expect(screen.getAllByRole('treeitem')).toHaveLength(4);
    expect(edgesLayer.querySelectorAll('path')).toHaveLength(3);

    const collapseBtn = screen.getByRole('button', {
      name: /collapse branch/i,
    });
    fireEvent.click(collapseBtn);

    expect(screen.getAllByRole('treeitem')).toHaveLength(3);
    expect(edgesLayer.querySelectorAll('path')).toHaveLength(2);

    const expandBtn = screen.getByRole('button', {
      name: /expand branch \(1 hidden\)/i,
    });
    expect(expandBtn).toHaveTextContent('+1');
    fireEvent.click(expandBtn);

    expect(screen.getAllByRole('treeitem')).toHaveLength(4);
    expect(edgesLayer.querySelectorAll('path')).toHaveLength(3);
  });
});
