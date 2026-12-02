import {
  CornerDownRight,
  Link2,
  Palette,
  Pencil,
  Plus,
  Sparkles,
} from 'lucide-react';

export interface ContextToolbarProps {
  hasSelection?: boolean;
  canAddSibling?: boolean;
  isLinking?: boolean;
  isStyleOpen?: boolean;
  onAddChild?: () => void;
  onAddSibling?: () => void;
  onEdit?: () => void;
  onToggleLink?: () => void;
  onToggleStyle?: () => void;
  onSuggestIdeas?: () => void;
}

export function ContextToolbar({
  hasSelection = false,
  canAddSibling = false,
  isLinking = false,
  isStyleOpen = false,
  onAddChild,
  onAddSibling,
  onEdit,
  onToggleLink,
  onToggleStyle,
  onSuggestIdeas,
}: ContextToolbarProps) {
  return (
    <nav
      aria-label="Node actions"
      className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl border shadow-sm"
      style={{
        backgroundColor: 'var(--surface-bg)',
        borderColor: 'var(--surface-border)',
        color: 'var(--surface-fg)',
      }}
    >
      <button
        type="button"
        disabled={!hasSelection}
        onClick={onAddChild}
        title="Add child (Tab)"
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
      >
        <CornerDownRight className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Child</span>
      </button>

      <button
        type="button"
        disabled={!hasSelection || !canAddSibling}
        onClick={onAddSibling}
        title="Add sibling (Enter)"
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Sibling</span>
      </button>

      <button
        type="button"
        disabled={!hasSelection}
        onClick={onEdit}
        title="Edit node (F2)"
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
      >
        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Edit</span>
      </button>

      <button
        type="button"
        disabled={!hasSelection}
        onClick={onToggleLink}
        aria-pressed={isLinking}
        title="Connect to another node"
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
        style={
          isLinking
            ? {
                backgroundColor: 'rgba(109, 40, 217, 0.12)',
                color: 'var(--accent-primary)',
              }
            : undefined
        }
      >
        <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Link</span>
      </button>

      <button
        type="button"
        disabled={!hasSelection}
        onClick={onToggleStyle}
        aria-pressed={isStyleOpen}
        title="Customize node style"
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
        style={
          isStyleOpen
            ? {
                backgroundColor: 'rgba(109, 40, 217, 0.12)',
                color: 'var(--accent-primary)',
              }
            : undefined
        }
      >
        <Palette className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Style</span>
      </button>

      <button
        type="button"
        disabled={!hasSelection}
        onClick={onSuggestIdeas}
        title="Suggest ideas for selected node"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-colors disabled:opacity-45 disabled:pointer-events-none cursor-pointer ml-1"
        style={{ backgroundColor: 'var(--accent-primary)' }}
      >
        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Suggest ideas</span>
      </button>
    </nav>
  );
}

