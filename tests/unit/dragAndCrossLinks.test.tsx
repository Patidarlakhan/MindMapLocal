import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../src/App';
import {
  addChildNode,
  addCrossLink,
  isDescendantOrSelf,
  removeCrossLink,
  reorderSibling,
  reparentNode,
  validateTreeIntegrity,
} from '../../src/engine/treeOps';
import {
  createInitialDocument,
  useMindMapStore,
} from '../../src/store/useMindMapStore';
import { useUIStore } from '../../src/store/useUIStore';

describe('Phase 6: Drag-and-Drop Reparenting, Reordering & Cross-Links', () => {
  beforeEach(() => {
    useMindMapStore.getState().resetDocument();
    useUIStore.getState().resetUI();
  });

  it('reparents subtrees safely, prevents cycles, reorders siblings, and manages cross-links', () => {
    let doc = createInitialDocument();
    const a = addChildNode(doc, doc.rootId, 'A');
    doc = a.doc;
    const b = addChildNode(doc, doc.rootId, 'B');
    doc = b.doc;
    const c = addChildNode(doc, doc.rootId, 'C');
    doc = c.doc;
    const a1 = addChildNode(doc, a.createdId!, 'A1');
    doc = a1.doc;

    expect(isDescendantOrSelf(doc, a1.createdId!, a.createdId!)).toBe(true);
    expect(isDescendantOrSelf(doc, b.createdId!, a.createdId!)).toBe(false);

    // Cycle attempt must no-op
    expect(reparentNode(doc, a.createdId!, a1.createdId!)).toBe(doc);

    // Reorder C before A
    doc = reorderSibling(doc, c.createdId!, 0);
    expect(doc.nodes[doc.rootId]!.childrenIds).toEqual([
      c.createdId,
      a.createdId,
      b.createdId,
    ]);

    // Reparent A (with A1) under B
    doc = reparentNode(doc, a.createdId!, b.createdId!);
    expect(doc.nodes[a.createdId!]!.parentId).toBe(b.createdId);
    expect(doc.nodes[b.createdId!]!.childrenIds).toContain(a.createdId);
    expect(doc.nodes[a.createdId!]!.branchColor).toBeUndefined();
    expect(validateTreeIntegrity(doc).valid).toBe(true);

    // Cross-links
    const linkRes = addCrossLink(doc, a1.createdId!, c.createdId!);
    doc = linkRes.doc;
    expect(doc.crossLinks).toHaveLength(1);
    // Duplicate rejected
    expect(addCrossLink(doc, c.createdId!, a1.createdId!).createdId).toBeNull();

    doc = removeCrossLink(doc, linkRes.createdId!);
    expect(doc.crossLinks).toHaveLength(0);
  });

  it('reparents a node by dragging it onto another node in the canvas', () => {
    let doc = createInitialDocument();
    const a = addChildNode(doc, doc.rootId, 'Alpha');
    doc = a.doc;
    const b = addChildNode(doc, doc.rootId, 'Beta');
    doc = b.doc;
    useMindMapStore.getState().setDocument(doc);

    render(<App />);

    const alphaEl = screen.getByRole('treeitem', { name: 'Alpha' });
    const betaEl = screen.getByRole('treeitem', { name: 'Beta' });

    // Compute world -> screen coordinates for Alpha's center in current viewport
    const vp = useUIStore.getState().viewport;
    // Alpha is first right child (~x=163, y=-21), Beta is first left child (~x=-307, y=-21)
    const startX = vp.x + -235 * vp.zoom;
    const startY = vp.y + 0 * vp.zoom;
    const dropX = vp.x + 235 * vp.zoom;
    const dropY = vp.y + 0 * vp.zoom;

    fireEvent.pointerDown(betaEl, {
      button: 0,
      pointerId: 1,
      clientX: startX,
      clientY: startY,
    });
    fireEvent.pointerMove(window, {
      pointerId: 1,
      clientX: dropX,
      clientY: dropY,
    });

    expect(useUIStore.getState().dragState?.dropTarget?.type).toBe('reparent');
    expect(alphaEl).toBeInTheDocument();

    fireEvent.pointerUp(window, {
      pointerId: 1,
      clientX: dropX,
      clientY: dropY,
    });

    const updatedDoc = useMindMapStore.getState().doc;
    expect(updatedDoc.nodes[b.createdId!]!.parentId).toBe(a.createdId);
    expect(useUIStore.getState().dragState).toBeNull();
  });

  it('creates and removes a cross-link via the Link toolbar action', () => {
    let doc = createInitialDocument();
    const a = addChildNode(doc, doc.rootId, 'Source Node');
    doc = a.doc;
    const b = addChildNode(doc, doc.rootId, 'Target Node');
    doc = b.doc;
    useMindMapStore.getState().setDocument(doc);

    render(<App />);

    const sourceEl = screen.getByRole('treeitem', { name: 'Source Node' });
    const targetEl = screen.getByRole('treeitem', { name: 'Target Node' });

    fireEvent.pointerDown(sourceEl, { button: 0, pointerId: 1 });
    fireEvent.click(screen.getByRole('button', { name: /link/i }));

    expect(screen.getByRole('status')).toHaveTextContent(
      /click another node to create a link/i
    );

    fireEvent.pointerDown(targetEl, { button: 0, pointerId: 1 });

    expect(useMindMapStore.getState().doc.crossLinks).toHaveLength(1);
    const layer = screen.getByTestId('crosslinks-layer');
    expect(layer).toBeInTheDocument();

    // Select link & delete via button
    const linkHitPath = layer.querySelector('path.pointer-events-auto')!;
    fireEvent.click(linkHitPath);
    fireEvent.click(screen.getByRole('button', { name: /remove link/i }));

    expect(useMindMapStore.getState().doc.crossLinks).toHaveLength(0);
  });
});

