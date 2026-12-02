import { describe, expect, it } from 'vitest';
import { computeLayout } from '../../src/engine/layout/layoutEngine';
import {
  addChildNode,
  resetAllManualOffsets,
  setNodeManualOffset,
  updateLayoutConfig,
} from '../../src/engine/treeOps';
import { createInitialDocument } from '../../src/store/useMindMapStore';
import type { Rect } from '../../src/types/layout';
import type { LayoutType } from '../../src/types/mindmap';

function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function buildSampleTree() {
  let doc = createInitialDocument();
  const b1 = addChildNode(doc, doc.rootId, 'Branch 1');
  doc = b1.doc;
  const b2 = addChildNode(doc, doc.rootId, 'Branch 2');
  doc = b2.doc;
  const b3 = addChildNode(doc, doc.rootId, 'Branch 3');
  doc = b3.doc;

  const b1a = addChildNode(doc, b1.createdId!, 'B1-A');
  doc = b1a.doc;
  doc = addChildNode(doc, b1a.createdId!, 'B1-A-1').doc;
  doc = addChildNode(doc, b1.createdId!, 'B1-B').doc;
  doc = addChildNode(doc, b2.createdId!, 'B2-A').doc;
  doc = addChildNode(doc, b3.createdId!, 'B3-A').doc;

  return { doc, b1Id: b1.createdId!, b2Id: b2.createdId!, b3Id: b3.createdId! };
}

describe('layoutEngine (Phase 5)', () => {
  it.each<LayoutType>(['mindmap', 'logic-right', 'logic-left', 'org-chart'])(
    'produces zero overlapping nodes in %s layout',
    (layoutType) => {
      const { doc: baseDoc } = buildSampleTree();
      const doc = updateLayoutConfig(baseDoc, { type: layoutType });
      const result = computeLayout(doc);

      const entries = Object.entries(result.rects);
      expect(entries).toHaveLength(9);
      expect(result.edges).toHaveLength(8);

      for (let i = 0; i < entries.length; i++) {
        for (let j = i + 1; j < entries.length; j++) {
          const [idA, rectA] = entries[i]!;
          const [idB, rectB] = entries[j]!;
          expect(
            rectsOverlap(rectA, rectB),
            `${layoutType}: ${idA} overlaps ${idB}`
          ).toBe(false);
        }
      }
    }
  );

  it('places all branches rightward in logic-right and leftward in logic-left', () => {
    const { doc: baseDoc } = buildSampleTree();

    const rightLayout = computeLayout(
      updateLayoutConfig(baseDoc, { type: 'logic-right' })
    );
    const rootRight = rightLayout.rects[baseDoc.rootId]!;
    for (const [id, rect] of Object.entries(rightLayout.rects)) {
      if (id !== baseDoc.rootId) {
        expect(rect.x).toBeGreaterThan(rootRight.x + rootRight.width);
      }
    }

    const leftLayout = computeLayout(
      updateLayoutConfig(baseDoc, { type: 'logic-left' })
    );
    const rootLeft = leftLayout.rects[baseDoc.rootId]!;
    for (const [id, rect] of Object.entries(leftLayout.rects)) {
      if (id !== baseDoc.rootId) {
        expect(rect.x + rect.width).toBeLessThan(rootLeft.x);
      }
    }
  });

  it('places children vertically below parents with down edges in org-chart', () => {
    const { doc: baseDoc } = buildSampleTree();
    const orgDoc = updateLayoutConfig(baseDoc, { type: 'org-chart' });
    const result = computeLayout(orgDoc);

    const rootRect = result.rects[orgDoc.rootId]!;
    for (const [id, rect] of Object.entries(result.rects)) {
      if (id !== orgDoc.rootId) {
        expect(rect.y).toBeGreaterThan(rootRect.y + rootRect.height);
      }
    }
    expect(result.edges.every((e) => e.side === 'down')).toBe(true);
  });

  it('applies manualOffset to rects and edge endpoints and resets cleanly', () => {
    const { doc: baseDoc, b1Id } = buildSampleTree();
    const before = computeLayout(baseDoc);
    const shiftedDoc = setNodeManualOffset(baseDoc, b1Id, { dx: 35, dy: -20 });
    const after = computeLayout(shiftedDoc);

    expect(after.rects[b1Id]!.x).toBe(before.rects[b1Id]!.x + 35);
    expect(after.rects[b1Id]!.y).toBe(before.rects[b1Id]!.y - 20);

    const edgeToB1 = after.edges.find((e) => e.targetId === b1Id)!;
    expect(edgeToB1.targetPoint.y).toBe(
      after.rects[b1Id]!.y + after.rects[b1Id]!.height / 2
    );

    const resetDoc = resetAllManualOffsets(shiftedDoc);
    const resetLayout = computeLayout(resetDoc);
    expect(resetLayout.rects[b1Id]).toEqual(before.rects[b1Id]);
  });
});

