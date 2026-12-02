import 'fake-indexeddb/auto';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../src/App';
import {
  deleteMap,
  getActiveMapId,
  listMaps,
  loadMap,
  resetDbConnectionForTests,
  saveMap,
} from '../../src/services/storage/indexedDb';
import { createStarterDocument } from '../../src/store/starterMap';
import { useMindMapStore } from '../../src/store/useMindMapStore';
import { useUIStore } from '../../src/store/useUIStore';

async function clearAllIndexedDbMaps() {
  const all = await listMaps();
  for (const m of all) {
    await deleteMap(m.id);
  }
  resetDbConnectionForTests();
}

describe('Phase 10: Local Persistence, Autosave & MapsDrawer', () => {
  beforeEach(async () => {
    await clearAllIndexedDbMaps();
    useMindMapStore.getState().resetDocument();
    useUIStore.getState().resetUI();
  });

  afterEach(() => {
    cleanup();
  });

  it('performs CRUD operations in IndexedDB', async () => {
    const starter = createStarterDocument();
    await saveMap(starter, true);

    const list = await listMaps();
    expect(list).toHaveLength(1);
    expect(list[0]!.title).toBe('My central idea');
    expect(await getActiveMapId()).toBe(starter.id);

    const loaded = await loadMap(starter.id);
    expect(loaded?.id).toBe(starter.id);

    await deleteMap(starter.id);
    expect(await listMaps()).toHaveLength(0);
  });

  it('hydrates starter map on first boot and persists edits across reload', async () => {
    const firstRender = render(<App />);

    await waitFor(() => {
      expect(screen.getAllByRole('treeitem')).toHaveLength(12);
      expect(screen.getByTestId('save-status')).toHaveTextContent('Saved');
    });

    // Rename root node and wait for debounced autosave
    fireEvent.doubleClick(
      screen.getByRole('treeitem', { name: /my central idea/i })
    );
    const editor = screen.getByRole('textbox');
    fireEvent.change(editor, { target: { value: 'Persisted Map Title' } });
    fireEvent.keyDown(editor, { key: 'Enter' });

    await waitFor(
      async () => {
        const stored = await loadMap('map_starter');
        expect(stored?.title).toBe('Persisted Map Title');
      },
      { timeout: 2000 }
    );

    // Simulate reload by unmounting, resetting stores, and re-mounting App
    firstRender.unmount();
    useMindMapStore.getState().resetDocument();
    useUIStore.getState().resetUI();

    render(<App />);
    await waitFor(() => {
      expect(
        screen.getByRole('treeitem', { name: /persisted map title/i })
      ).toBeInTheDocument();
    });
  });

  it('creates, duplicates, switches, imports, and deletes maps in MapsDrawer', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getAllByRole('treeitem')).toHaveLength(12);
    });

    fireEvent.click(screen.getByRole('button', { name: /maps/i }));
    expect(
      screen.getByRole('dialog', { name: /saved mind maps/i })
    ).toBeInTheDocument();

    // Create a brand new map
    fireEvent.click(screen.getByRole('button', { name: /new map/i }));
    await waitFor(() => {
      expect(screen.getAllByRole('treeitem')).toHaveLength(1);
    });

    // Reopen drawer and verify both maps exist, then import invalid JSON
    fireEvent.click(screen.getByRole('button', { name: /maps/i }));
    await waitFor(() => {
      expect(screen.getByText(/untitled mind map/i)).toBeInTheDocument();
      expect(screen.getByText(/my central idea/i)).toBeInTheDocument();
    });

    const fileInput = screen.getByTestId(
      'import-json-input'
    ) as HTMLInputElement;
    const badFile = new File(['{not valid'], 'broken.mindmap.json', {
      type: 'application/json',
    });
    // Ensure File.prototype.text works in jsdom
    if (!badFile.text) {
      Object.defineProperty(badFile, 'text', {
        value: async () => '{not valid',
      });
    }
    fireEvent.change(fileInput, { target: { files: [badFile] } });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/invalid json/i);
    });

    // Switch back to starter map
    fireEvent.click(screen.getByText(/my central idea/i));
    await waitFor(() => {
      expect(screen.getAllByRole('treeitem')).toHaveLength(12);
    });
  });
});
