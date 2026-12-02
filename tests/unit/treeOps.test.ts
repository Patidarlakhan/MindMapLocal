import { describe, expect, it } from 'vitest';
import {
  addChildNode,
  addSiblingNode,
  deleteSubtree,
  resolveBranchColor,
  toggleCollapseNode,
  validateTreeIntegrity,
} from '../../src/engine/treeOps';
import { createInitialDocument } from '../../src/store/useMindMapStore';

describe('treeOps', () => {
  it('adds balanced L1 children with distinct branch colors and deep descendants', () => {
    let doc = createInitialDocument();

    const c1 = addChildNode(doc, doc.rootId, 'Branch 1');
    doc = c1.doc;
    const c2 = addChildNode(doc, doc.rootId, 'Branch 2');
    doc = c2.doc;
    const c3 = addChildNode(doc, doc.rootId, 'Branch 3');
    doc = c3.doc;

    expect(c1.createdId).toBeTruthy();
    expect(c2.createdId).toBeTruthy();
    expect(c3.createdId).toBeTruthy();

    const n1 = doc.nodes[c1.createdId!]!;
    const n2 = doc.nodes[c2.createdId!]!;
    expect(n1.side).toBe('right');
    expect(n2.side).toBe('left');
    expect(n1.branchColor).not.toBe(n2.branchColor);

    const grandChild = addChildNode(doc, c1.createdId!, 'Sub-idea');
    doc = grandChild.doc;
    expect(resolveBranchColor(doc, grandChild.createdId!)).toBe(
      n1.branchColor
    );

    const integrity = validateTreeIntegrity(doc);
    expect(integrity.valid).toBe(true);
  });

  it('inserts sibling immediately after target and blocks sibling on root', () => {
    let doc = createInitialDocument();
    const rootAttempt = addSiblingNode(doc, doc.rootId, 'Invalid');
    expect(rootAttempt.createdId).toBeNull();

    const c1 = addChildNode(doc, doc.rootId, 'First');
    doc = c1.doc;
    const c2 = addChildNode(doc, doc.rootId, 'Third');
    doc = c2.doc;

    const sib = addSiblingNode(doc, c1.createdId!, 'Second');
    doc = sib.doc;

    expect(doc.nodes[doc.rootId]!.childrenIds).toEqual([
      c1.createdId,
      sib.createdId,
      c2.createdId,
    ]);
    expect(validateTreeIntegrity(doc).valid).toBe(true);
  });

  it('deletes entire subtree, cleans crossLinks, and protects root', () => {
    let doc = createInitialDocument();
    const b1 = addChildNode(doc, doc.rootId, 'B1');
    doc = b1.doc;
    const b1Child = addChildNode(doc, b1.createdId!, 'B1-1');
    doc = b1Child.doc;
    const b2 = addChildNode(doc, doc.rootId, 'B2');
    doc = b2.doc;

    doc = {
      ...doc,
      crossLinks: [
        { id: 'l1', sourceId: b1Child.createdId!, targetId: b2.createdId! },
      ],
    };

    const rootDelete = deleteSubtree(doc, doc.rootId);
    expect(rootDelete.doc).toBe(doc);

    const res = deleteSubtree(doc, b1.createdId!);
    expect(res.doc.nodes[b1.createdId!]).toBeUndefined();
    expect(res.doc.nodes[b1Child.createdId!]).toBeUndefined();
    expect(res.doc.nodes[b2.createdId!]).toBeDefined();
    expect(res.doc.crossLinks).toHaveLength(0);
    expect(res.nextSelectedId).toBe(b2.createdId);
    expect(validateTreeIntegrity(res.doc).valid).toBe(true);
  });

  it('toggles collapse only on non-root nodes with children and auto-expands on addChild', () => {
    let doc = createInitialDocument();
    expect(toggleCollapseNode(doc, doc.rootId)).toBe(doc);

    const b1 = addChildNode(doc, doc.rootId, 'B1');
    doc = b1.doc;
    // Leaf node cannot collapse
    expect(toggleCollapseNode(doc, b1.createdId!)).toBe(doc);

    const leaf = addChildNode(doc, b1.createdId!, 'Leaf');
    doc = leaf.doc;

    doc = toggleCollapseNode(doc, b1.createdId!);
    expect(doc.nodes[b1.createdId!]!.collapsed).toBe(true);

    // Adding a child auto-expands
    const added = addChildNode(doc, b1.createdId!, 'Leaf 2');
    expect(added.doc.nodes[b1.createdId!]!.collapsed).toBe(false);
  });
});

