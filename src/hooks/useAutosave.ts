import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getActiveMapId,
  isIndexedDbAvailable,
  listMaps,
  loadMap,
  saveMap,
} from '@/services/storage/indexedDb';
import { createStarterDocument } from '@/store/starterMap';
import { useMindMapStore } from '@/store/useMindMapStore';
import { useUIStore } from '@/store/useUIStore';
import type { MindMapDocument } from '@/types/mindmap';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

const AUTOSAVE_DEBOUNCE_MS = 500;

export function useAutosave() {
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [isHydrated, setIsHydrated] = useState(
    () => !isIndexedDbAvailable()
  );

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedStampRef = useRef<string | null>(null);
  const pendingDocRef = useRef<MindMapDocument | null>(null);

  const flushSave = useCallback(async (docToSave?: MindMapDocument) => {
    if (!isIndexedDbAvailable()) return;
    const targetDoc = docToSave ?? pendingDocRef.current;
    if (!targetDoc) return;

    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const stamp = `${targetDoc.id}:${targetDoc.updatedAt}`;
    if (stamp === lastSavedStampRef.current) {
      pendingDocRef.current = null;
      return;
    }

    setSaveStatus('saving');
    try {
      await saveMap(targetDoc, true);
      lastSavedStampRef.current = stamp;
      pendingDocRef.current = null;
      setSaveStatus('saved');
    } catch {
      setSaveStatus('error');
    }
  }, []);

  // Hydrate initial document from IndexedDB
  useEffect(() => {
    if (!isIndexedDbAvailable()) return;
    let cancelled = false;

    async function hydrate() {
      try {
        const activeId = await getActiveMapId();
        let loaded: MindMapDocument | null = null;

        if (activeId) {
          loaded = await loadMap(activeId);
        }

        if (!loaded) {
          const allMaps = await listMaps();
          if (allMaps.length > 0 && allMaps[0]) {
            loaded = await loadMap(allMaps[0].id);
          }
        }

        if (cancelled) return;

        if (loaded) {
          lastSavedStampRef.current = `${loaded.id}:${loaded.updatedAt}`;
          useMindMapStore.getState().setDocument(loaded);
          useUIStore.getState().reconcileWithDocument(loaded);
          setSaveStatus('saved');
        } else {
          const current = useMindMapStore.getState().doc;
          const isUntouchedDefault =
            current.id === 'map_default' &&
            Object.keys(current.nodes).length === 1 &&
            useMindMapStore.getState().history.past.length === 0;

          const initial = isUntouchedDefault
            ? createStarterDocument()
            : current;

          if (isUntouchedDefault) {
            useMindMapStore.getState().setDocument(initial);
            useUIStore.getState().reconcileWithDocument(initial);
          }
          await saveMap(initial, true);
          lastSavedStampRef.current = `${initial.id}:${initial.updatedAt}`;
          setSaveStatus('saved');
        }
      } catch {
        if (!cancelled) {
          setSaveStatus('error');
        }
      } finally {
        if (!cancelled) {
          setIsHydrated(true);
        }
      }
    }

    hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  // Subscribe to document updates for debounced autosave
  useEffect(() => {
    if (!isIndexedDbAvailable() || !isHydrated) return;

    const unsubscribe = useMindMapStore.subscribe((state, prevState) => {
      if (state.doc === prevState.doc) return;
      const stamp = `${state.doc.id}:${state.doc.updatedAt}`;
      if (stamp === lastSavedStampRef.current) return;

      pendingDocRef.current = state.doc;
      setSaveStatus('saving');

      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => {
        void flushSave(state.doc);
      }, AUTOSAVE_DEBOUNCE_MS);
    });

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        void flushSave();
      }
    };

    const handleBeforeUnload = () => {
      void flushSave();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      unsubscribe();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [isHydrated, flushSave]);

  return {
    saveStatus,
    isHydrated,
    flushSave,
  };
}

