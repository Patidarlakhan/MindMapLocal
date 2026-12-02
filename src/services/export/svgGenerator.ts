import { buildEdgePath } from '@/engine/edgeGeometry';
import { computeLayout } from '@/engine/layout/layoutEngine';
import {
  countSubtreeNodes,
  getNodeDepth,
  resolveBranchColor,
} from '@/engine/treeOps';
import type { Size } from '@/types/layout';
import type { MindMapDocument, NodeId } from '@/types/mindmap';

export interface SvgExportOptions {
  padding?: number;
  includeBackground?: boolean;
}

export interface GeneratedSvg {
  svg: string;
  width: number;
  height: number;
}

export function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function measureTextWidth(
  text: string,
  fontSize: number,
  fontWeight: string
): number {
  const isJsdom =
    typeof navigator !== 'undefined' &&
    navigator.userAgent.toLowerCase().includes('jsdom');

  if (typeof document !== 'undefined' && !isJsdom) {
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.font = `${fontWeight} ${fontSize}px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        return ctx.measureText(text).width;
      }
    } catch {
      // Fallback for environments without 2D canvas context
    }
  }
  return text.length * fontSize * 0.56;
}

export function wrapTextLines(
  text: string,
  maxWidth: number,
  fontSize: number,
  fontWeight: string
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (para.trim().length === 0) {
      lines.push('');
      continue;
    }

    const words = para.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (
        currentLine &&
        measureTextWidth(candidate, fontSize, fontWeight) > maxWidth
      ) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = candidate;
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }
  }

  return lines.length > 0 ? lines : [''];
}

export function generateMindMapSvg(
  doc: MindMapDocument,
  measuredSizes: Record<NodeId, Size> = {},
  options: SvgExportOptions = {}
): GeneratedSvg {
  const padding = options.padding ?? 48;
  const includeBackground = options.includeBackground ?? true;
  const isDark = doc.theme.mode === 'dark';

  const layout = computeLayout(doc, measuredSizes);
  const minX = layout.bounds.x - padding;
  const minY = layout.bounds.y - padding;
  const width = Math.max(240, Math.ceil(layout.bounds.width + padding * 2));
  const height = Math.max(140, Math.ceil(layout.bounds.height + padding * 2));

  const bgColor = isDark ? '#0f101a' : '#f8f9fc';
  const defaultSurfaceBg = isDark ? '#1a1b2e' : '#ffffff';
  const defaultSurfaceFg = isDark ? '#f1f5f9' : '#0f172a';
  const defaultRootBg = isDark ? '#3b1d8c' : '#26145a';
  const defaultRootFg = '#ffffff';

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${width} ${height}" width="${width}" height="${height}">`
  );
  parts.push(
    `<defs><marker id="export-crosslink-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 8 5 L 0 9 z" fill="#7c3aed" /></marker></defs>`
  );

  if (includeBackground) {
    parts.push(
      `<rect x="${minX}" y="${minY}" width="${width}" height="${height}" fill="${bgColor}" />`
    );
  }

  // 1. Hierarchical connector edges
  parts.push('<g data-layer="edges">');
  for (const edge of layout.edges) {
    const direction = edge.side === 'down' ? 'vertical' : 'horizontal';
    const d = buildEdgePath(
      edge.sourcePoint,
      edge.targetPoint,
      doc.layout.connectorStyle,
      direction
    );
    const strokeWidth = edge.depth === 1 ? 3.5 : 1.75;
    parts.push(
      `<path d="${d}" fill="none" stroke="${escapeXml(edge.color)}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" />`
    );
  }
  parts.push('</g>');

  // 2. Cross-links
  if (doc.crossLinks.length > 0) {
    parts.push('<g data-layer="crosslinks">');
    for (const link of doc.crossLinks) {
      const src = layout.rects[link.sourceId];
      const dst = layout.rects[link.targetId];
      if (!src || !dst) continue;

      const sx = src.x + src.width / 2;
      const sy = src.y + src.height / 2;
      const tx = dst.x + dst.width / 2;
      const ty = dst.y + dst.height / 2;
      const dx = tx - sx;
      const dy = ty - sy;
      const dist = Math.hypot(dx, dy) || 1;
      const arcOffset = Math.min(48, Math.max(20, dist * 0.16));
      const cx = (sx + tx) / 2 + (-dy / dist) * arcOffset;
      const cy = (sy + ty) / 2 + (dx / dist) * arcOffset;

      const dashAttr =
        link.dashed !== false ? ' stroke-dasharray="6 4"' : '';
      parts.push(
        `<path d="M ${sx} ${sy} Q ${cx} ${cy} ${tx} ${ty}" fill="none" stroke="${escapeXml(link.color ?? '#8b5cf6')}" stroke-width="1.75"${dashAttr} marker-end="url(#export-crosslink-arrow)" />`
      );
    }
    parts.push('</g>');
  }

  // 3. Nodes
  parts.push('<g data-layer="nodes">');
  for (const [nodeId, rect] of Object.entries(layout.rects)) {
    const node = doc.nodes[nodeId];
    if (!node) continue;

    const isRoot = nodeId === doc.rootId;
    const depth = getNodeDepth(doc, nodeId);
    const branchColor = resolveBranchColor(doc, nodeId);
    const style = node.style ?? {};
    const shape = style.shape ?? 'pill';

    const borderColor = style.borderColor ?? branchColor;
    const fillColor =
      shape === 'underline'
        ? 'none'
        : style.backgroundColor ?? (isRoot ? defaultRootBg : defaultSurfaceBg);
    const textColor =
      style.textColor ?? (isRoot ? defaultRootFg : defaultSurfaceFg);
    const borderWidth =
      style.borderWidth ?? (isRoot ? 3 : depth === 1 ? 2.5 : 1.75);
    const fontSize = style.fontSize ?? (isRoot ? 18 : depth === 1 ? 15 : 13.5);
    const fontWeight =
      style.fontWeight ?? (isRoot ? '700' : depth === 1 ? '600' : '500');
    const fontStyle = style.fontStyle ?? 'normal';
    const textDecoration = style.textDecoration ?? 'none';

    if (shape === 'underline') {
      const yLine = rect.y + rect.height - borderWidth / 2;
      parts.push(
        `<line x1="${rect.x}" y1="${yLine}" x2="${rect.x + rect.width}" y2="${yLine}" stroke="${escapeXml(borderColor)}" stroke-width="${borderWidth}" />`
      );
    } else {
      const rx =
        shape === 'rounded-rect'
          ? 12
          : shape === 'rectangle'
            ? 3
            : rect.height / 2;
      parts.push(
        `<rect x="${rect.x}" y="${rect.y}" width="${rect.width}" height="${rect.height}" rx="${rx}" ry="${rx}" fill="${escapeXml(fillColor)}" stroke="${escapeXml(borderColor)}" stroke-width="${borderWidth}" />`
      );
    }

    const padX = isRoot ? 24 : depth === 1 ? 20 : 16;
    const lines = wrapTextLines(
      node.text,
      Math.max(48, rect.width - padX * 2),
      fontSize,
      String(fontWeight)
    );
    const lineHeight = fontSize * 1.3;
    const cx = rect.x + rect.width / 2;
    const firstBaselineY =
      rect.y +
      rect.height / 2 -
      ((lines.length - 1) * lineHeight) / 2 +
      fontSize * 0.35;

    const textAttrs = [
      `x="${cx}"`,
      `text-anchor="middle"`,
      `font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"`,
      `font-size="${fontSize}"`,
      `font-weight="${escapeXml(String(fontWeight))}"`,
      fontStyle !== 'normal' ? `font-style="${escapeXml(fontStyle)}"` : '',
      textDecoration !== 'none'
        ? `text-decoration="${escapeXml(textDecoration)}"`
        : '',
      `fill="${escapeXml(textColor)}"`,
    ]
      .filter(Boolean)
      .join(' ');

    const tspans = lines
      .map((line, idx) => {
        const y = firstBaselineY + idx * lineHeight;
        return `<tspan x="${cx}" y="${y}">${escapeXml(line || ' ')}</tspan>`;
      })
      .join('');

    parts.push(`<text ${textAttrs}>${tspans}</text>`);

    if (!isRoot && node.collapsed && node.childrenIds.length > 0) {
      const hiddenCount = Math.max(0, countSubtreeNodes(doc, nodeId) - 1);
      const badgeX =
        rect.x < 0 ? rect.x - 10 : rect.x + rect.width + 10;
      const badgeY = rect.y + rect.height / 2;
      parts.push(
        `<circle cx="${badgeX}" cy="${badgeY}" r="10" fill="${escapeXml(borderColor)}" />` +
          `<text x="${badgeX}" y="${badgeY + 3.5}" text-anchor="middle" font-family="Inter, sans-serif" font-size="10" font-weight="700" fill="#ffffff">+${hiddenCount}</text>`
      );
    }
  }
  parts.push('</g>');
  parts.push('</svg>');

  return {
    svg: parts.join(''),
    width,
    height,
  };
}
