import { Download, GitFork, Menu, Redo2, Search, Undo2 } from 'lucide-react';
import type { SaveStatus } from '@/hooks/useAutosave';

export interface TopToolbarProps {
  canUndo?: boolean;
  canRedo?: boolean;
  saveStatus?: SaveStatus;
  onOpenMaps?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onOpenSearch?: () => void;
  onOpenLayoutTheme?: () => void;
  onOpenExport?: () => void;
}

export function TopToolbar({
  canUndo = false,
  canRedo = false,
  saveStatus = 'idle',
  onOpenMaps,
  onUndo,
  onRedo,
  onOpenSearch,
  onOpenLayoutTheme,
  onOpenExport,
}: TopToolbarProps) {
  return (
    <header
      aria-label="Application toolbar"
      className="h-12 shrink-0 flex items-center justify-between px-3 border-b"
      style={{
        backgroundColor: 'var(--toolbar-bg)',
        color: 'var(--toolbar-fg)',
        borderColor: 'var(--toolbar-border)',
      }}
    >
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenMaps}
          className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60 cursor-pointer"
        >
          <Menu className="w-4 h-4" aria-hidden="true" />
          <span>Maps</span>
        </button>

        <div className="h-4 w-px bg-white/10 mx-1" aria-hidden="true" />

        <button
          type="button"
          aria-label="Undo"
          title="Undo (Ctrl/Cmd+Z)"
          disabled={!canUndo}
          onClick={onUndo}
          className="p-1.5 rounded-lg transition-colors hover:bg-white/10 disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
        >
          <Undo2 className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          aria-label="Redo"
          title="Redo (Ctrl/Cmd+Shift+Z)"
          disabled={!canRedo}
          onClick={onRedo}
          className="p-1.5 rounded-lg transition-colors hover:bg-white/10 disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
        >
          <Redo2 className="w-4 h-4" aria-hidden="true" />
        </button>

        {saveStatus !== 'idle' && (
          <span
            data-testid="save-status"
            className="ml-2 text-[11px] font-medium opacity-70"
          >
            {saveStatus === 'saving'
              ? 'Saving...'
              : saveStatus === 'saved'
                ? 'Saved'
                : 'Save failed'}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Search nodes"
          title="Search nodes (Ctrl/Cmd+F)"
          onClick={onOpenSearch}
          className="p-1.5 rounded-lg transition-colors hover:bg-white/10 cursor-pointer"
        >
          <Search className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onOpenLayoutTheme}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors hover:bg-white/10 cursor-pointer"
        >
          <GitFork className="w-4 h-4" aria-hidden="true" />
          <span>Layout &amp; theme</span>
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--accent-export)',
            color: 'var(--accent-export-fg)',
          }}
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
}

