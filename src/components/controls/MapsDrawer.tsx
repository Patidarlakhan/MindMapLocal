import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import {
  Copy,
  Download,
  FilePlus2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  sanitizeFilename,
  triggerBlobDownload,
} from '@/services/export/download';
import {
  deleteMap,
  listMaps,
  loadMap,
  saveMap,
  setActiveMapId,
  type MapMetadata,
} from '@/services/storage/indexedDb';
import {
  parseAndValidateMindMapJson,
  serializeMindMapJson,
} from '@/services/storage/jsonIO';
import {
  createInitialDocument,
  useMindMapStore,
} from '@/store/useMindMapStore';
import { useUIStore } from '@/store/useUIStore';
import type { MindMapDocument } from '@/types/mindmap';

export interface MapsDrawerProps {
  onClose: () => void;
  onBeforeSwitchMap?: () => Promise<void>;
}

function generateMapId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return `map_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `map_${Math.random().toString(36).slice(2, 10)}`;
}

export function MapsDrawer({ onClose, onBeforeSwitchMap }: MapsDrawerProps) {
  const currentDoc = useMindMapStore((s) => s.doc);
  const setDocument = useMindMapStore((s) => s.setDocument);
  const reconcileWithDocument = useUIStore((s) => s.reconcileWithDocument);

  const [maps, setMaps] = useState<MapMetadata[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const refreshList = useCallback(async () => {
    const items = await listMaps();
    if (items.length === 0) {
      // Ensure the currently open in-memory map appears in list
      setMaps([
        {
          id: currentDoc.id,
          title: currentDoc.title,
          nodeCount: Object.keys(currentDoc.nodes).length,
          themeMode: currentDoc.theme.mode,
          createdAt: currentDoc.createdAt,
          updatedAt: currentDoc.updatedAt,
        },
      ]);
      return;
    }
    setMaps(items);
  }, [currentDoc]);

  useEffect(() => {
    void refreshList();
  }, [refreshList]);

  const activateDocument = async (doc: MindMapDocument) => {
    await saveMap(doc, true);
    await setActiveMapId(doc.id);
    setDocument(doc);
    reconcileWithDocument(doc);
    onClose();
  };

  const handleCreateNew = async () => {
    setErrorMsg(null);
    await onBeforeSwitchMap?.();
    const fresh = createInitialDocument();
    const now = new Date().toISOString();
    const newDoc: MindMapDocument = {
      ...fresh,
      id: generateMapId(),
      title: 'Untitled mind map',
      createdAt: now,
      updatedAt: now,
      nodes: {
        ...fresh.nodes,
        [fresh.rootId]: {
          ...fresh.nodes[fresh.rootId]!,
          text: 'Central idea',
        },
      },
    };
    await activateDocument(newDoc);
  };

  const handleSelectMap = async (id: string) => {
    if (id === currentDoc.id) {
      onClose();
      return;
    }
    setErrorMsg(null);
    await onBeforeSwitchMap?.();
    const loaded = await loadMap(id);
    if (!loaded) {
      setErrorMsg('Could not load selected mind map.');
      return;
    }
    await setActiveMapId(loaded.id);
    setDocument(loaded);
    reconcileWithDocument(loaded);
    onClose();
  };

  const handleDuplicate = async (id: string) => {
    setErrorMsg(null);
    const source = id === currentDoc.id ? currentDoc : await loadMap(id);
    if (!source) return;
    const now = new Date().toISOString();
    const copyDoc: MindMapDocument = {
      ...source,
      id: generateMapId(),
      title: `${source.title} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    await saveMap(copyDoc, false);
    await refreshList();
  };

  const handleExportJson = async (id: string) => {
    const source = id === currentDoc.id ? currentDoc : await loadMap(id);
    if (!source) return;
    const blob = new Blob([serializeMindMapJson(source)], {
      type: 'application/json;charset=utf-8',
    });
    triggerBlobDownload(
      blob,
      `${sanitizeFilename(source.title)}.mindmap.json`
    );
  };

  const handleDelete = async (id: string) => {
    setErrorMsg(null);
    await deleteMap(id);
    const remaining = await listMaps();

    if (id === currentDoc.id) {
      if (remaining.length > 0 && remaining[0]) {
        const nextDoc = await loadMap(remaining[0].id);
        if (nextDoc) {
          await setActiveMapId(nextDoc.id);
          setDocument(nextDoc);
          reconcileWithDocument(nextDoc);
        }
      } else {
        const fresh = createInitialDocument();
        fresh.id = generateMapId();
        await saveMap(fresh, true);
        setDocument(fresh);
        reconcileWithDocument(fresh);
      }
    }

    await refreshList();
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    const rawText = await file.text();
    const result = parseAndValidateMindMapJson(rawText);

    if (!result.ok) {
      setErrorMsg(result.error);
      return;
    }

    await onBeforeSwitchMap?.();
    const imported: MindMapDocument = {
      ...result.document,
      id: generateMapId(),
      updatedAt: new Date().toISOString(),
    };
    await activateDocument(imported);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex bg-black/40"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Saved mind maps"
        className="w-80 max-w-full h-full border-r shadow-2xl flex flex-col"
        style={{
          backgroundColor: 'var(--surface-bg)',
          borderColor: 'var(--surface-border)',
          color: 'var(--surface-fg)',
        }}
      >
        <div
          className="flex items-center justify-between px-4 py-3.5 border-b"
          style={{ borderColor: 'var(--surface-border)' }}
        >
          <h2 className="text-base font-semibold">Maps</h2>
          <button
            type="button"
            aria-label="Close maps drawer"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 grid grid-cols-2 gap-2 border-b" style={{ borderColor: 'var(--surface-border)' }}>
          <button
            type="button"
            onClick={handleCreateNew}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>New Map</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
            style={{ borderColor: 'var(--surface-border)' }}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON</span>
          </button>

          <input
            ref={fileInputRef}
            data-testid="import-json-input"
            type="file"
            accept=".json,.mindmap.json,application/json"
            className="hidden"
            onChange={handleImportFile}
          />
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mx-3 mt-3 px-3 py-2 rounded-lg text-xs bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900"
          >
            {errorMsg}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
          {maps.map((meta) => {
            const isActive = meta.id === currentDoc.id;
            return (
              <div
                key={meta.id}
                className={`group rounded-xl border p-3 transition-colors ${
                  isActive
                    ? 'border-violet-600 bg-violet-600/8'
                    : 'hover:bg-slate-50 dark:hover:bg-white/5'
                }`}
                style={
                  isActive ? undefined : { borderColor: 'var(--surface-border)' }
                }
              >
                <button
                  type="button"
                  onClick={() => handleSelectMap(meta.id)}
                  className="w-full text-left cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold truncate">
                      {meta.title}
                    </span>
                    {isActive && (
                      <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-violet-600 text-white">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] opacity-65 mt-1">
                    {meta.nodeCount} {meta.nodeCount === 1 ? 'node' : 'nodes'}
                  </div>
                </button>

                <div className="flex items-center justify-end gap-1 mt-2 pt-2 border-t border-slate-100 dark:border-white/5">
                  <button
                    type="button"
                    aria-label={`Duplicate ${meta.title}`}
                    title="Duplicate"
                    onClick={() => handleDuplicate(meta.id)}
                    className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Export JSON for ${meta.title}`}
                    title="Export JSON"
                    onClick={() => handleExportJson(meta.id)}
                    className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${meta.title}`}
                    title="Delete"
                    onClick={() => handleDelete(meta.id)}
                    className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}

