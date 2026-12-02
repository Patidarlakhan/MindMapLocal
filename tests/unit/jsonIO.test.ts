import { describe, expect, it } from 'vitest';
import { validateTreeIntegrity } from '../../src/engine/treeOps';
import {
  parseAndValidateMindMapJson,
  serializeMindMapJson,
} from '../../src/services/storage/jsonIO';
import { createStarterDocument } from '../../src/store/starterMap';

describe('jsonIO & starterMap', () => {
  it('validates starter map integrity and roundtrips JSON cleanly', () => {
    const starter = createStarterDocument();
    expect(validateTreeIntegrity(starter).valid).toBe(true);
    expect(Object.keys(starter.nodes)).toHaveLength(12);

    const raw = serializeMindMapJson(starter);
    const parsed = parseAndValidateMindMapJson(raw);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.document.id).toBe(starter.id);
      expect(Object.keys(parsed.document.nodes)).toHaveLength(12);
    }
  });

  it('rejects malformed JSON, wrong schemaVersion, and cyclic trees', () => {
    expect(parseAndValidateMindMapJson('{bad json').ok).toBe(false);

    const starter = createStarterDocument();
    const badVersion = { ...starter, schemaVersion: 99 };
    const vRes = parseAndValidateMindMapJson(JSON.stringify(badVersion));
    expect(vRes.ok).toBe(false);

    // Introduce a cycle
    const cyclic = structuredClone(starter);
    cyclic.nodes.n_root!.parentId = 'n_export';
    const cRes = parseAndValidateMindMapJson(JSON.stringify(cyclic));
    expect(cRes.ok).toBe(false);
  });
});

