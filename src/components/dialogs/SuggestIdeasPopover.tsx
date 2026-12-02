import { useCallback, useEffect, useState } from 'react';
import { Check, RefreshCw, Sparkles, X } from 'lucide-react';
import {
  buildSuggestionContext,
  LocalSmartSuggester,
  OpenAICompatibleSuggester,
} from '@/services/ai/ideaSuggester';
import { useMindMapStore } from '@/store/useMindMapStore';
import { useUIStore } from '@/store/useUIStore';
import type { NodeId } from '@/types/mindmap';

export interface SuggestIdeasPopoverProps {
  nodeId: NodeId;
  onClose: () => void;
}

const SESSION_KEY_STORAGE = 'mindmap_openai_api_key';

export function SuggestIdeasPopover({
  nodeId,
  onClose,
}: SuggestIdeasPopoverProps) {
  const doc = useMindMapStore((s) => s.doc);
  const addChildrenBatch = useMindMapStore((s) => s.addChildrenBatch);
  const selectNode = useUIStore((s) => s.selectNode);

  const node = doc.nodes[nodeId];

  const [useByok, setUseByok] = useState(false);
  const [apiKey, setApiKey] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY_STORAGE) ?? '';
    } catch {
      return '';
    }
  });
  const [ideas, setIdeas] = useState<string[]>([]);
  const [selectedIdeas, setSelectedIdeas] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadSuggestions = useCallback(async () => {
    const ctx = buildSuggestionContext(doc, nodeId);
    if (!ctx) return;

    setLoading(true);
    setErrorMsg(null);
    try {
      const provider =
        useByok && apiKey.trim()
          ? new OpenAICompatibleSuggester(apiKey)
          : new LocalSmartSuggester();
      const results = await provider.suggest(ctx);
      setIdeas(results);
      setSelectedIdeas(new Set(results));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to generate suggestions.'
      );
    } finally {
      setLoading(false);
    }
  }, [doc, nodeId, useByok, apiKey]);

  useEffect(() => {
    void loadSuggestions();
  }, [loadSuggestions]);

  if (!node) return null;

  const toggleIdea = (idea: string) => {
    setSelectedIdeas((prev) => {
      const next = new Set(prev);
      if (next.has(idea)) {
        next.delete(idea);
      } else {
        next.add(idea);
      }
      return next;
    });
  };

  const handleInsertSelected = () => {
    const toAdd = ideas.filter((i) => selectedIdeas.has(i));
    if (toAdd.length === 0) return;
    const createdIds = addChildrenBatch(nodeId, toAdd);
    if (createdIds[0]) {
      selectNode(createdIds[0]);
    }
    onClose();
  };

  return (
    <section
      role="dialog"
      aria-label="Suggest ideas"
      className="w-80 rounded-2xl border shadow-xl p-4 flex flex-col gap-3"
      style={{
        backgroundColor: 'var(--surface-bg)',
        borderColor: 'var(--surface-border)',
        color: 'var(--surface-fg)',
      }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-violet-600" />
          <h2 className="text-sm font-semibold">
            Ideas for &ldquo;{node.text}&rdquo;
          </h2>
        </div>
        <button
          type="button"
          aria-label="Close idea suggestions"
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Optional BYOK toggle */}
      <div className="flex flex-col gap-1.5">
        <label className="inline-flex items-center justify-between text-xs cursor-pointer">
          <span className="opacity-75">Use OpenAI API key (BYOK)</span>
          <input
            type="checkbox"
            checked={useByok}
            onChange={(e) => setUseByok(e.target.checked)}
            className="accent-violet-600 cursor-pointer"
          />
        </label>
        {useByok && (
          <input
            type="password"
            value={apiKey}
            onChange={(e) => {
              const val = e.target.value;
              setApiKey(val);
              try {
                sessionStorage.setItem(SESSION_KEY_STORAGE, val);
              } catch {
                // Ignore restricted storage
              }
            }}
            placeholder="sk-... (stored in session only)"
            aria-label="OpenAI API key"
            className="w-full px-2.5 py-1.5 rounded-lg border text-xs bg-transparent outline-none focus:border-violet-600"
            style={{ borderColor: 'var(--surface-border)' }}
          />
        )}
      </div>

      {errorMsg && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {errorMsg}
        </p>
      )}

      <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto">
        {loading ? (
          <p className="text-xs opacity-60 py-4 text-center">
            Generating ideas...
          </p>
        ) : (
          ideas.map((idea) => {
            const checked = selectedIdeas.has(idea);
            return (
              <button
                key={idea}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => toggleIdea(idea)}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-medium text-left cursor-pointer transition-colors ${
                  checked
                    ? 'border-violet-600 bg-violet-600/10'
                    : 'border-transparent bg-slate-100/80 dark:bg-white/5 opacity-75'
                }`}
              >
                <span className="truncate">{idea}</span>
                {checked && <Check className="w-3.5 h-3.5 text-violet-600 shrink-0" />}
              </button>
            );
          })
        )}
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => void loadSuggestions()}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          style={{ borderColor: 'var(--surface-border)' }}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>

        <button
          type="button"
          disabled={selectedIdeas.size === 0 || loading}
          onClick={handleInsertSelected}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-45"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          <span>Add selected ({selectedIdeas.size})</span>
        </button>
      </div>
    </section>
  );
}

