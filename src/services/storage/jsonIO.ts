import { validateTreeIntegrity } from '@/engine/treeOps';
import type { MindMapDocument } from '@/types/mindmap';

export type JsonImportResult =
  | { ok: true; document: MindMapDocument }
  | { ok: false; error: string };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function serializeMindMapJson(doc: MindMapDocument): string {
  return JSON.stringify(doc, null, 2);
}

export function parseAndValidateMindMapJson(rawText: string): JsonImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax. Please select a valid .mindmap.json file.' };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, error: 'Mind map file must contain a JSON object.' };
  }

  if (parsed.schemaVersion !== 1) {
    return {
      ok: false,
      error: `Unsupported schema version: ${String(parsed.schemaVersion ?? 'missing')}.`,
    };
  }

  if (typeof parsed.id !== 'string' || !parsed.id.trim()) {
    return { ok: false, error: 'Missing or invalid mind map "id".' };
  }

  if (typeof parsed.title !== 'string') {
    return { ok: false, error: 'Missing or invalid mind map "title".' };
  }

  if (typeof parsed.rootId !== 'string' || !parsed.rootId.trim()) {
    return { ok: false, error: 'Missing or invalid "rootId".' };
  }

  if (!isPlainObject(parsed.nodes)) {
    return { ok: false, error: 'Missing or invalid "nodes" dictionary.' };
  }

  for (const [key, nodeVal] of Object.entries(parsed.nodes)) {
    if (!isPlainObject(nodeVal)) {
      return { ok: false, error: `Invalid node entry for "${key}".` };
    }
    if (
      typeof nodeVal.id !== 'string' ||
      nodeVal.id !== key ||
      typeof nodeVal.text !== 'string' ||
      !Array.isArray(nodeVal.childrenIds) ||
      (nodeVal.parentId !== null && typeof nodeVal.parentId !== 'string')
    ) {
      return {
        ok: false,
        error: `Node "${key}" is missing required fields (id, parentId, childrenIds, text).`,
      };
    }
  }

  if (!isPlainObject(parsed.layout) || !isPlainObject(parsed.theme)) {
    return { ok: false, error: 'Missing "layout" or "theme" configuration.' };
  }

  const now = new Date().toISOString();
  const normalized: MindMapDocument = {
    schemaVersion: 1,
    id: parsed.id,
    title: parsed.title,
    rootId: parsed.rootId,
    nodes: parsed.nodes as MindMapDocument['nodes'],
    crossLinks: Array.isArray(parsed.crossLinks)
      ? (parsed.crossLinks as MindMapDocument['crossLinks'])
      : [],
    layout: {
      type:
        parsed.layout.type === 'logic-right' ||
        parsed.layout.type === 'logic-left' ||
        parsed.layout.type === 'org-chart'
          ? parsed.layout.type
          : 'mindmap',
      connectorStyle:
        parsed.layout.connectorStyle === 'bezier'
          ? 'bezier'
          : 'rounded-elbow',
      horizontalGap:
        typeof parsed.layout.horizontalGap === 'number'
          ? parsed.layout.horizontalGap
          : 68,
      verticalGap:
        typeof parsed.layout.verticalGap === 'number'
          ? parsed.layout.verticalGap
          : 22,
    },
    theme: {
      mode: parsed.theme.mode === 'dark' ? 'dark' : 'light',
      paletteId:
        typeof parsed.theme.paletteId === 'string'
          ? parsed.theme.paletteId
          : 'studio-vibrant',
      showDotGrid:
        typeof parsed.theme.showDotGrid === 'boolean'
          ? parsed.theme.showDotGrid
          : true,
    },
    viewport: isPlainObject(parsed.viewport)
      ? {
          x: typeof parsed.viewport.x === 'number' ? parsed.viewport.x : 0,
          y: typeof parsed.viewport.y === 'number' ? parsed.viewport.y : 0,
          zoom:
            typeof parsed.viewport.zoom === 'number' ? parsed.viewport.zoom : 1,
        }
      : { x: 0, y: 0, zoom: 1 },
    createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : now,
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : now,
  };

  const integrity = validateTreeIntegrity(normalized);
  if (!integrity.valid) {
    return {
      ok: false,
      error: `Invalid tree structure: ${integrity.errors[0] ?? 'unknown error'}`,
    };
  }

  return { ok: true, document: normalized };
}

