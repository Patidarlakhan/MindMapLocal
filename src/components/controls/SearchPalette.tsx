import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Search, X } from 'lucide-react';
import { searchMindMapNodes } from '@/engine/searchNodes';
import { useMindMapStore } from '@/store/useMindMapStore';
import { useUIStore } from '@/store/useUIStore';
import type { NodeId } from '@/types/mindmap';

export interface SearchPaletteProps {
  onSelectResult: (nodeId: NodeId) => void;
  onClose: () => void;
}

export function SearchPalette({ onSelectResult, onClose }: SearchPaletteProps) {
  const doc = useMindMapStore((s) => s.doc);
  const setHighlightedNodeIds = useUIStore((s) => s.setHighlightedNodeIds);

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const matches = useMemo(
    () => searchMindMapNodes(doc, query),
    [doc, query]
  );

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    setActiveIndex(0);
    if (query.trim().length > 0) {
      setHighlightedNodeIds(matches.map((m) => m.nodeId));
    } else {
      setHighlightedNodeIds([]);
    }
    return () => setHighlightedNodeIds([]);
  }, [query, matches, setHighlightedNodeIds]);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) =>
        matches.length === 0 ? 0 : (prev + 1) % matches.length
      );
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        matches.length === 0
          ? 0
          : (prev - 1 + matches.length) % matches.length
      );
      return;
    }
    if (e.key === 'Enter' && matches[activeIndex]) {
      e.preventDefault();
      onSelectResult(matches[activeIndex].nodeId);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 bg-black/35 p-4"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Search nodes"
        className="w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden flex flex-col"
        style={{
          backgroundColor: 'var(--surface-bg)',
          borderColor: 'var(--surface-border)',
          color: 'var(--surface-fg)',
        }}
      >
        <div
          className="flex items-center gap-2 px-3.5 py-2.5 border-b"
          style={{ borderColor: 'var(--surface-border)' }}
        >
          <Search className="w-4 h-4 opacity-60 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search nodes..."
            aria-label="Search nodes input"
            className="flex-1 bg-transparent text-sm outline-none"
          />
          <button
            type="button"
            aria-label="Close search"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-64 overflow-y-auto p-1.5 flex flex-col gap-0.5">
          {matches.length === 0 ? (
            <p className="text-xs opacity-60 text-center py-6">
              No matching nodes found
            </p>
          ) : (
            matches.map((match, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={match.nodeId}
                  type="button"
                  onClick={() => {
                    onSelectResult(match.nodeId);
                    onClose();
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl flex flex-col gap-0.5 cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-violet-600/12 text-violet-700 dark:text-violet-300'
                      : 'hover:bg-slate-100 dark:hover:bg-white/5'
                  }`}
                >
                  <span className="text-sm font-medium truncate">
                    {match.text}
                  </span>
                  {match.breadcrumb.length > 0 && (
                    <span className="text-[11px] opacity-60 truncate">
                      {match.breadcrumb.join(' › ')}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}

