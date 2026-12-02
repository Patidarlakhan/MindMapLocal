import {
  CornerDownRight,
  Link2,
  Palette,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';

export const QUICK_BRANCH_COLORS = [
  '#7c3aed', // Purple
  '#db2777', // Pink
  '#0d9488', // Teal
  '#d97706', // Amber / Orange
  '#2563eb', // Blue
  '#65a30d', // Green
  '#9a3412', // Rust / Brown
  '#6b21a8', // Deep Violet
];

export interface ContextToolbarProps {
  hasSelection?: boolean;
  canAddSibling?: boolean;
  canDelete?: boolean;
  isLinking?: boolean;
  isStyleOpen?: boolean;
  selectedColor?: string;
  onAddChild?: () => void;
  onAddSibling?: () => void;
  onEdit?: () => void;
  onToggleLink?: () => void;
  onToggleStyle?: () => void;
  onSelectColor?: (color: string) => void;
  onSuggestIdeas?: () => void;
  onDelete?: () => void;
}

export function ContextToolbar({
  hasSelection = false,
  canAddSibling = false,
  canDelete = false,
  isLinking = false,
  isStyleOpen = false,
  selectedColor,
  onAddChild,
  onAddSibling,
  onEdit,
  onToggleLink,
  onToggleStyle,
  onSelectColor,
  onSuggestIdeas,
  onDelete,
}: ContextToolbarProps) {
  return (
    <nav
      aria-label="Node actions"
      className="inline-flex flex-wrap items-center gap-1 px-2 py-1.5 rounded-xl border shadow-sm max-w-[calc(100vw-180px)]"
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

      {hasSelection && (
        <>
          <div
            aria-hidden="true"
            className="h-4 w-px bg-slate-200 dark:bg-white/10 mx-1"
          />
          <div
            role="group"
            aria-label="Branch color"
            className="inline-flex items-center gap-1.5 px-1"
          >
            {QUICK_BRANCH_COLORS.map((hex) => {
              const isCurrent =
                selectedColor?.toLowerCase() === hex.toLowerCase();
              return (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Set branch color ${hex}`}
                  aria-pressed={isCurrent}
                  onClick={() => onSelectColor?.(hex)}
                  className={`w-4.5 h-4.5 rounded-full transition-transform hover:scale-115 cursor-pointer ${
                    isCurrent
                      ? 'ring-2 ring-offset-2 ring-slate-800 dark:ring-white'
                      : ''
                  }`}
                  style={{ backgroundColor: hex }}
                />
              );
            })}
          </div>
          <div
            aria-hidden="true"
            className="h-4 w-px bg-slate-200 dark:bg-white/10 mx-1"
          />
        </>
      )}

      <button
        type="button"
        disabled={!hasSelection}
        onClick={onSuggestIdeas}
        title="Suggest ideas for selected node"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-colors disabled:opacity-45 disabled:pointer-events-none cursor-pointer ml-0.5"
        style={{ backgroundColor: 'var(--accent-primary)' }}
      >
        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Suggest ideas</span>
      </button>

      <button
        type="button"
        disabled={!hasSelection || !canDelete}
        onClick={onDelete}
        title="Delete selected node (Delete/Backspace)"
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 transition-colors hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-35 disabled:text-current disabled:pointer-events-none cursor-pointer"
      >
        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Delete</span>
      </button>
    </nav>
  );
}
