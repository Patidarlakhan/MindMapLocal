import { describe, expect, it } from 'vitest';
import { findNavigationTarget } from '../../src/engine/navigation';
import {
  addChildNode,
  toggleCollapseNode,
  updateLayoutConfig,
} from '../../src/engine/treeOps';
import { createInitialDocument } from '../../src/store/useMindMapStore';

describe('tree navigation', () => {
  it('navigates across left/right branches, children, parents, and siblings', () => {
    let doc = createInitialDocument();
    const r1 = addChildNode(doc, doc.rootId, 'Right 1').doc;
    const r1Id = r1.nodes[doc.rootId]!.childrenIds[0]!;
    doc = r1;

    const l1Res = addChildNode(doc, doc.rootId, 'Left 1');
    doc = l1Res.doc;
    const l1Id = l1Res.createdId!;

    const r2Res = addChildNode(doc, doc.rootId, 'Right 2');
    doc = r2Res.doc;
    const r2Id = r2Res.createdId!;

    const r1ChildRes = addChildNode(doc, r1Id, 'Right 1 Child');
    doc = r1ChildRes.doc;
    const r1ChildId = r1ChildRes.createdId!;

    const l1ChildRes = addChildNode(doc, l1Id, 'Left 1 Child');
    doc = l1ChildRes.doc;
    const l1ChildId = l1ChildRes.createdId!;

    // Root left/right
    expect(findNavigationTarget(doc, doc.rootId, 'ArrowRight')).toBe(r2Id);
    expect(findNavigationTarget(doc, doc.rootId, 'ArrowLeft')).toBe(l1Id);

    // Right branch outward/inward/siblings
    expect(findNavigationTarget(doc, r1Id, 'ArrowRight')).toBe(r1ChildId);
    expect(findNavigationTarget(doc, r1ChildId, 'ArrowLeft')).toBe(r1Id);
    expect(findNavigationTarget(doc, r1Id, 'ArrowDown')).toBe(r2Id);
    expect(findNavigationTarget(doc, r2Id, 'ArrowUp')).toBe(r1Id);

    // Left branch mirrored outward/inward
    expect(findNavigationTarget(doc, l1Id, 'ArrowLeft')).toBe(l1ChildId);
    expect(findNavigationTarget(doc, l1ChildId, 'ArrowRight')).toBe(l1Id);

    // Collapsed node blocks descending into children
    doc = toggleCollapseNode(doc, r1Id);
    expect(findNavigationTarget(doc, r1Id, 'ArrowRight')).toBeNull();
  });

  it('adapts arrow navigation for org-chart and logic-left layouts', () => {
    let doc = createInitialDocument();
    const c1 = addChildNode(doc, doc.rootId, 'Child 1');
    doc = c1.doc;
    const c2 = addChildNode(doc, doc.rootId, 'Child 2');
    doc = c2.doc;

    const orgDoc = updateLayoutConfig(doc, { type: 'org-chart' });
    expect(findNavigationTarget(orgDoc, c1.createdId!, 'ArrowUp')).toBe(
      orgDoc.rootId
    );
    expect(findNavigationTarget(orgDoc, c1.createdId!, 'ArrowRight')).toBe(
      c2.createdId
    );
    expect(findNavigationTarget(orgDoc, c2.createdId!, 'ArrowLeft')).toBe(
      c1.createdId
    );

    const leftDoc = updateLayoutConfig(doc, { type: 'logic-left' });
    expect(findNavigationTarget(leftDoc, c1.createdId!, 'ArrowRight')).toBe(
      leftDoc.rootId
    );
  });
});

