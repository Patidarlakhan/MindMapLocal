import type { MindMapDocument, MindMapNode, NodeId } from '@/types/mindmap';

export interface SearchMatch {
  nodeId: NodeId;
  text: string;
  breadcrumb: string[];
  score: number;
}

function getBreadcrumb(doc: MindMapDocument, nodeId: NodeId): string[] {
  const path: string[] = [];
  let currId: NodeId | null = doc.nodes[nodeId]?.parentId ?? null;
  const seen = new Set<NodeId>();

  while (currId && !seen.has(currId)) {
    seen.add(currId);
    const parent: MindMapNode | undefined = doc.nodes[currId];
    if (!parent) break;
    path.unshift(parent.text);
    currId = parent.parentId;
  }

  return path;
}

export function searchMindMapNodes(
  doc: MindMapDocument,
  rawQuery: string,
  limit = 20
): SearchMatch[] {
  const query = rawQuery.trim().toLowerCase();
  const nodes = Object.values(doc.nodes);

  if (!query) {
    return nodes.slice(0, limit).map((node) => ({
      nodeId: node.id,
      text: node.text,
      breadcrumb: getBreadcrumb(doc, node.id),
      score: node.id === doc.rootId ? 10 : 1,
    }));
  }

  const matches: SearchMatch[] = [];
  for (const node of nodes) {
    const lower = node.text.toLowerCase();
    const idx = lower.indexOf(query);
    if (idx === -1) continue;

    let score = 10;
    if (lower === query) {
      score = 100;
    } else if (idx === 0) {
      score = 70;
    } else {
      score = Math.max(20, 50 - idx);
    }

    matches.push({
      nodeId: node.id,
      text: node.text,
      breadcrumb: getBreadcrumb(doc, node.id),
      score,
    });
  }

  matches.sort((a, b) => b.score - a.score || a.text.localeCompare(b.text));
  return matches.slice(0, limit);
}

