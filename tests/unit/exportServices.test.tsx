import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/App';
import {
  addChildNode,
  addCrossLink,
  toggleCollapseNode,
} from '../../src/engine/treeOps';
import { sanitizeFilename } from '../../src/services/export/download';
import { exportToMarkdown } from '../../src/services/export/markdownExporter';
import { generateMindMapSvg } from '../../src/services/export/svgGenerator';
import {
  createInitialDocument,
  useMindMapStore,
} from '../../src/store/useMindMapStore';
import { useUIStore } from '../../src/store/useUIStore';

function buildExportFixture() {
  let doc = createInitialDocument();
  const b1 = addChildNode(doc, doc.rootId, 'Export & <Formats>');
  doc = b1.doc;
  const b2 = addChildNode(doc, doc.rootId, 'Shortcuts');
  doc = b2.doc;
  const c1 = addChildNode(doc, b1.createdId!, 'PNG');
  doc = c1.doc;
  const c2 = addChildNode(doc, b1.createdId!, 'SVG');
  doc = c2.doc;
  const c3 = addChildNode(doc, c2.createdId!, 'Vector Detail');
  doc = c3.doc;
  doc = addCrossLink(doc, c1.createdId!, b2.createdId!, 'relates').doc;
  return { doc, b1Id: b1.createdId!, b2Id: b2.createdId!, c2Id: c2.createdId! };
}

describe('Phase 9: Multi-Format Export', () => {
  beforeEach(() => {
    useMindMapStore.getState().resetDocument();
    useUIStore.getState().resetUI();
  });

  it('generates valid, XML-escaped vector SVG including edges, cross-links, and collapse badges', () => {
    const { doc: baseDoc, c2Id } = buildExportFixture();
    const doc = toggleCollapseNode(baseDoc, c2Id);

    const { svg, width, height } = generateMindMapSvg(doc);
    expect(width).toBeGreaterThan(200);
    expect(height).toBeGreaterThan(100);
    expect(svg).toContain('Export &amp;');
    expect(svg).toContain('&lt;Formats&gt;');
    expect(svg).toContain('data-layer="edges"');
    expect(svg).toContain('data-layer="crosslinks"');
    expect(svg).toContain('+1');

    const parsed = new DOMParser().parseFromString(svg, 'image/svg+xml');
    expect(parsed.querySelector('parsererror')).toBeNull();
    expect(parsed.documentElement.tagName.toLowerCase()).toBe('svg');
    expect(parsed.documentElement.textContent).toContain('Export &<Formats>');

    const transparent = generateMindMapSvg(doc, {}, { includeBackground: false });
    expect(transparent.svg).not.toContain('fill="#f8f9fc"');
  });

  it('exports nested hierarchy and cross-links to clean Markdown', () => {
    const { doc } = buildExportFixture();
    const md = exportToMarkdown(doc);

    expect(md).toContain('# My central idea');
    expect(md).toContain('## Export & <Formats>');
    expect(md).toContain('- PNG');
    expect(md).toContain('- SVG');
    expect(md).toContain('  - Vector Detail');
    expect(md).toContain('## Links');
    expect(md).toContain('- PNG -> Shortcuts (relates)');
  });

  it('sanitizes filenames safely', () => {
    expect(sanitizeFilename('My Central Idea! 2026')).toBe(
      'my-central-idea-2026'
    );
    expect(sanitizeFilename('   ')).toBe('mindmap');
  });

  it('opens ExportDialog, switches tabs, copies Markdown, and closes on Escape', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, {
      clipboard: { writeText },
    });

    const { doc } = buildExportFixture();
    useMindMapStore.getState().setDocument(doc);

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /^export$/i }));
    expect(
      screen.getByRole('dialog', { name: /export mind map/i })
    ).toBeInTheDocument();

    expect(screen.getByTestId('svg-preview')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'SVG' }));
    expect(
      screen.getByRole('button', { name: /download svg/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'PDF' }));
    expect(
      screen.getByRole('button', { name: /download pdf/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Markdown' }));
    expect(screen.getByTestId('markdown-preview')).toHaveTextContent(
      '# My central idea'
    );

    fireEvent.click(screen.getByRole('button', { name: /copy markdown/i }));
    expect(writeText).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(
      screen.queryByRole('dialog', { name: /export mind map/i })
    ).not.toBeInTheDocument();
  });
});
