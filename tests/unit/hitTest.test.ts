import { describe, expect, it } from 'vitest';
import { findDropTarget } from '../../src/engine/hitTest';
import { computeLayout } from '../../src/engine/layout/layoutEngine';
import { addChildNode } from '../../src/engine/treeOps';
import { createInitialDocument } from '../../src/store/useMindMapStore';

describe('hitTest (findDropTarget)', () => {
  it('detects valid reparent target and rejects self or descendants', () => {
    let doc = createInitialDocument();
    const b1 = addChildNode(doc, doc.rootId, 'B1');
    doc = b1.doc;
    const b2 = addChildNode(doc, doc.rootId, 'B2');
    doc = b2.doc;
    const b1Child = addChildNode(doc, b1.createdId!, 'B1-Child');
    doc = b1Child.doc;

    const { rects } = computeLayout(doc);
    const b2Rect = rects[b2.createdId!]!;
    const b1ChildRect = rects[b1Child.createdId!]!;
    const b1Rect = rects[b1.createdId!]!;

    // Dragging B1 onto B2 -> reparent onto B2
    const hitB2 = findDropTarget(doc, rects, b1.createdId!, {
      x: b2Rect.x + b2Rect.width / 2,
      y: b2Rect.y + b2Rect.height / 2,
    });
    expect(hitB2?.type).toBe('reparent');
    if (hitB2?.type === 'reparent') {
      expect(hitB2.targetId).toBe(b2.createdId);
    }

    // Dragging B1 onto its own child or self -> rejected (null)
    const hitDescendant = findDropTarget(doc, rects, b1.createdId!, {
      x: b1ChildRect.x + b1ChildRect.width / 2,
      y: b1ChildRect.y + b1ChildRect.height / 2,
    });
    expect(hitDescendant).toBeNull();

    const hitSelf = findDropTarget(doc, rects, b1.createdId!, {
      x: b1Rect.x + b1Rect.width / 2,
      y: b1Rect.y + b1Rect.height / 2,
    });
    expect(hitSelf).toBeNull();
  });

  it('detects sibling reorder band above/below a sibling', () => {
    let doc = createInitialDocument();
    const b1 = addChildNode(doc, doc.rootId, 'B1');
    doc = b1.doc;
    const b2 = addChildNode(doc, doc.rootId, 'B2');
    doc = b2.doc;
    const b3 = addChildNode(doc, doc.rootId, 'B3');
    doc = b3.doc;

    // B1 and B3 are both on the right side
    const { rects } = computeLayout(doc);
    const b1Rect = rects[b1.createdId!]!;

    const reorderBeforeB1 = findDropTarget(doc, rects, b3.createdId!, {
      x: b1Rect.x + b1Rect.width / 2,
      y: b1Rect.y - 10,
    });
    expect(reorderBeforeB1?.type).toBe('reorder');
    if (reorderBeforeB1?.type === 'reorder') {
      expect(reorderBeforeB1.insertIndex).toBe(0);
    }
  });
});

