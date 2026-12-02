import { Bold, Italic, RotateCcw, Underline, X } from 'lucide-react';
import { useMindMapStore } from '@/store/useMindMapStore';
import { useUIStore } from '@/store/useUIStore';
import type { NodeId, NodeShape, NodeStyle } from '@/types/mindmap';

export interface NodeStylePopoverProps {
  nodeId: NodeId;
  onClose: () => void;
}

const SHAPE_OPTIONS: { value: NodeShape; label: string }[] = [
  { value: 'pill', label: 'Pill' },
  { value: 'rounded-rect', label: 'Rounded' },
  { value: 'rectangle', label: 'Box' },
  { value: 'underline', label: 'Line' },
];

const FONT_SIZE_OPTIONS = [
  { label: 'S', value: 13 },
  { label: 'M', value: 15 },
  { label: 'L', value: 18 },
  { label: 'XL', value: 22 },
];

const ACCENT_COLORS = [
  '#7c3aed',
  '#d97706',
  '#db2777',
  '#0d9488',
  '#2563eb',
  '#dc2626',
  '#16a34a',
  '#334155',
];

const FILL_SWATCHES = [
  { label: 'Default', value: undefined, preview: '#ffffff' },
  { label: 'Indigo', value: '#26145a', preview: '#26145a' },
  { label: 'Violet', value: '#ede9fe', preview: '#ede9fe' },
  { label: 'Amber', value: '#fef3c7', preview: '#fef3c7' },
  { label: 'Teal', value: '#ccfbf1', preview: '#ccfbf1' },
  { label: 'Rose', value: '#ffe4e6', preview: '#ffe4e6' },
];

export function NodeStylePopover({ nodeId, onClose }: NodeStylePopoverProps) {
  const node = useMindMapStore((s) => s.doc.nodes[nodeId]);
  const rootId = useMindMapStore((s) => s.doc.rootId);
  const isRoot = rootId === nodeId;
  const selectedNodeIds = useUIStore((s) => s.selectedNodeIds);
  const targetIds = selectedNodeIds.length > 1 ? selectedNodeIds : [nodeId];

  const setNodeStyle = useMindMapStore((s) => s.setNodeStyle);
  const setNodesStyle = useMindMapStore((s) => s.setNodesStyle);
  const setNodeBranchColor = useMindMapStore((s) => s.setNodeBranchColor);
  const setNodesBranchColor = useMindMapStore((s) => s.setNodesBranchColor);
  const resetNodeStyle = useMindMapStore((s) => s.resetNodeStyle);

  if (!node) return null;

  const applyStyle = (partial: Partial<NodeStyle>) => {
    if (targetIds.length > 1) {
      setNodesStyle(targetIds, partial);
    } else {
      setNodeStyle(nodeId, partial);
    }
  };

  const style = node.style ?? {};
  const shape = style.shape ?? 'pill';
  const fontSize = style.fontSize ?? (isRoot ? 18 : 15);
  const isBold = style.fontWeight === 'bold' || (isRoot && !style.fontWeight);
  const isItalic = style.fontStyle === 'italic';
  const isUnderlined = style.textDecoration === 'underline';

  return (
    <section
      role="dialog"
      aria-label="Node style settings"
      className="w-72 rounded-2xl border shadow-xl p-4 flex flex-col gap-3.5"
      style={{
        backgroundColor: 'var(--surface-bg)',
        borderColor: 'var(--surface-border)',
        color: 'var(--surface-fg)',
      }}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">
          {targetIds.length > 1
            ? `Node style (${targetIds.length} selected)`
            : 'Node style'}
        </h2>
        <button
          type="button"
          aria-label="Close node style settings"
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Shape */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium opacity-70">Shape</span>
        <div className="grid grid-cols-4 gap-1">
          {SHAPE_OPTIONS.map((opt) => {
            const active = shape === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => applyStyle({ shape: opt.value })}
                className={`px-2 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                  active
                    ? 'border-violet-600 bg-violet-600/10 text-violet-700 dark:text-violet-300'
                    : 'border-transparent bg-slate-100/80 dark:bg-white/5 hover:bg-slate-200/70 dark:hover:bg-white/10'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Typography */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {FONT_SIZE_OPTIONS.map((opt) => {
            const active = Math.round(fontSize) === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                aria-pressed={active}
                onClick={() => applyStyle({ fontSize: opt.value })}
                className={`w-7 h-7 rounded-lg text-xs font-semibold border cursor-pointer ${
                  active
                    ? 'border-violet-600 bg-violet-600/10 text-violet-700 dark:text-violet-300'
                    : 'border-transparent bg-slate-100/80 dark:bg-white/5'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Bold"
            aria-pressed={isBold}
            onClick={() =>
              applyStyle({
                fontWeight: isBold ? 'normal' : 'bold',
              })
            }
            className={`p-1.5 rounded-lg border cursor-pointer ${
              isBold
                ? 'border-violet-600 bg-violet-600/10 text-violet-700 dark:text-violet-300'
                : 'border-transparent bg-slate-100/80 dark:bg-white/5'
            }`}
          >
            <Bold className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            aria-label="Italic"
            aria-pressed={isItalic}
            onClick={() =>
              applyStyle({
                fontStyle: isItalic ? 'normal' : 'italic',
              })
            }
            className={`p-1.5 rounded-lg border cursor-pointer ${
              isItalic
                ? 'border-violet-600 bg-violet-600/10 text-violet-700 dark:text-violet-300'
                : 'border-transparent bg-slate-100/80 dark:bg-white/5'
            }`}
          >
            <Italic className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            aria-label="Underline"
            aria-pressed={isUnderlined}
            onClick={() =>
              applyStyle({
                textDecoration: isUnderlined ? 'none' : 'underline',
              })
            }
            className={`p-1.5 rounded-lg border cursor-pointer ${
              isUnderlined
                ? 'border-violet-600 bg-violet-600/10 text-violet-700 dark:text-violet-300'
                : 'border-transparent bg-slate-100/80 dark:bg-white/5'
            }`}
          >
            <Underline className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Border / Branch Color */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium opacity-70">
          Border &amp; branch color
        </span>
        <div className="flex items-center gap-1.5 flex-wrap">
          {ACCENT_COLORS.map((hex) => (
            <button
              key={hex}
              type="button"
              aria-label={`Color ${hex}`}
              onClick={() => {
                if (targetIds.length > 1) {
                  setNodesBranchColor(targetIds, hex);
                } else {
                  setNodeBranchColor(nodeId, hex);
                }
              }}
              className="w-6 h-6 rounded-full border-2 border-white shadow-xs cursor-pointer transition-transform hover:scale-110"
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </div>

      {/* Fill Color */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium opacity-70">Fill</span>
        <div className="flex items-center gap-1.5 flex-wrap">
          {FILL_SWATCHES.map((swatch) => (
            <button
              key={swatch.label}
              type="button"
              aria-label={`Fill ${swatch.label}`}
              onClick={() =>
                applyStyle({
                  backgroundColor: swatch.value,
                  textColor:
                    swatch.value === undefined
                      ? undefined
                      : swatch.value === '#26145a'
                        ? '#ffffff'
                        : '#0f172a',
                })
              }
              className="w-6 h-6 rounded-full border border-slate-300 cursor-pointer transition-transform hover:scale-110"
              style={{ backgroundColor: swatch.preview }}
              title={swatch.label}
            />
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => resetNodeStyle(nodeId)}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
        style={{ borderColor: 'var(--surface-border)' }}
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>Reset node style</span>
      </button>
    </section>
  );
}
