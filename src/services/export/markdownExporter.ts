import type { MindMapDocument, NodeId } from '@/types/mindmap';

export function exportToMarkdown(doc: MindMapDocument): string {
  const root = doc.nodes[doc.rootId];
  if (!root) return '';

  const lines: string[] = [`# ${root.text}`];
  const visited = new Set<NodeId>([root.id]);

  const walkChildren = (parentIds: NodeId[], depth: number) => {
    for (const id of parentIds) {
      if (visited.has(id)) continue;
      const node = doc.nodes[id];
      if (!node) continue;
      visited.add(id);

      const label = node.text.replace(/\s*\n\s*/g, ' ').trim();
      if (depth === 1) {
        lines.push('', `## ${label}`);
      } else {
        const indent = '  '.repeat(depth - 2);
        lines.push(`${indent}- ${label}`);
      }

      if (node.childrenIds.length > 0) {
        walkChildren(node.childrenIds, depth + 1);
      }
    }
  };

  walkChildren(root.childrenIds, 1);

  if (doc.crossLinks.length > 0) {
    lines.push('', '## Links');
    for (const link of doc.crossLinks) {
      const src = doc.nodes[link.sourceId]?.text ?? link.sourceId;
      const dst = doc.nodes[link.targetId]?.text ?? link.targetId;
      const labelPart = link.label ? ` (${link.label})` : '';
      lines.push(`- ${src} -> ${dst}${labelPart}`);
    }
  }

  return lines.join('\n').trimEnd() + '\n';
}

