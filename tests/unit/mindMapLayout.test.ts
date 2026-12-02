import { describe, expect, it } from 'vitest';
import { computeMindMapLayout } from '../../src/engine/layout/mindMapLayout';
import { addChildNode, toggleCollapseNode } from '../../src/engine/treeOps';
import { createInitialDocument } from '../../src/store/useMindMapStore';
import type { Rect } from '../../src/types/layout';

function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

describe('mindMapLayout', () => {
  it('lays out multi-level bidirectional branches with zero overlapping nodes', () => {
    let doc = createInitialDocument();
    const r1 = addChildNode(doc, doc.rootId, 'R1');
    doc = r1.doc;
    const l1 = addChildNode(doc, doc.rootId, 'L1');
    doc = l1.doc;
    const r2 = addChildNode(doc, doc.rootId, 'R2');
    doc = r2.doc;

    doc = addChildNode(doc, r1.createdId!, 'R1-A').doc;
    doc = addChildNode(doc, r1.createdId!, 'R1-B').doc;
    doc = addChildNode(doc, r2.createdId!, 'R2-A').doc;
    doc = addChildNode(doc, l1.createdId!, 'L1-A').doc;

    const result = computeMindMapLayout(doc);
    const entries = Object.entries(result.rects);
    expect(entries).toHaveLength(8);
    expect(result.edges).toHaveLength(7);

    for (let i = 0; i < entries.length; i++) {
      for (let j = i + 1; j < entries.length; j++) {
        const [idA, rectA] = entries[i]!;
        const [idB, rectB] = entries[j]!;
        expect(
          rectsOverlap(rectA, rectB),
          `${idA} and ${idB} should not overlap`
        ).toBe(false);
      }
    }

    expect(result.rects[l1.createdId!]!.x).toBeLessThan(
      result.rects[doc.rootId]!.x
    );
    expect(result.rects[r1.createdId!]!.x).toBeGreaterThan(
      result.rects[doc.rootId]!.x
    );
  });

  it('omits collapsed descendants from rects and edges', () => {
    let doc = createInitialDocument();
    const b1 = addChildNode(doc, doc.rootId, 'B1');
    doc = b1.doc;
    const child = addChildNode(doc, b1.createdId!, 'Hidden Child');
    doc = child.doc;

    expect(computeMindMapLayout(doc).edges).toHaveLength(2);

    doc = toggleCollapseNode(doc, b1.createdId!);
    const collapsedLayout = computeMindMapLayout(doc);
    expect(collapsedLayout.rects[child.createdId!]).toBeUndefined();
    expect(collapsedLayout.edges).toHaveLength(1);
  });
});

