import { Moon, RotateCcw, Sun, X } from 'lucide-react';
import { useMindMapStore } from '@/store/useMindMapStore';
import type { ConnectorStyle, LayoutType } from '@/types/mindmap';
import { DEFAULT_BRANCH_PALETTES } from '@/types/theme';

export interface LayoutThemePopoverProps {
  onClose: () => void;
}

const LAYOUT_OPTIONS: { value: LayoutType; label: string }[] = [
  { value: 'mindmap', label: 'Mind Map' },
  { value: 'logic-right', label: 'Right Tree' },
  { value: 'logic-left', label: 'Left Tree' },
  { value: 'org-chart', label: 'Org Chart' },
];

const CONNECTOR_OPTIONS: { value: ConnectorStyle; label: string }[] = [
  { value: 'rounded-elbow', label: 'Rounded Elbow' },
  { value: 'bezier', label: 'Smooth Curve' },
];

export function LayoutThemePopover({ onClose }: LayoutThemePopoverProps) {
  const layout = useMindMapStore((s) => s.doc.layout);
  const theme = useMindMapStore((s) => s.doc.theme);
  const hasManualOffsets = useMindMapStore((s) =>
    Object.values(s.doc.nodes).some((n) => Boolean(n.manualOffset))
  );
  const setLayoutConfig = useMindMapStore((s) => s.setLayoutConfig);
  const setThemeConfig = useMindMapStore((s) => s.setThemeConfig);
  const resetManualOffsets = useMindMapStore((s) => s.resetManualOffsets);

  return (
    <section
      role="dialog"
      aria-label="Layout and theme settings"
      className="w-72 rounded-2xl border shadow-xl p-4 flex flex-col gap-4"
      style={{
        backgroundColor: 'var(--surface-bg)',
        borderColor: 'var(--surface-border)',
        color: 'var(--surface-fg)',
      }}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Layout &amp; theme</h2>
        <button
          type="button"
          aria-label="Close layout settings"
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Layout Topology */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium opacity-70">Layout</span>
        <div className="grid grid-cols-2 gap-1.5">
          {LAYOUT_OPTIONS.map((opt) => {
            const active = layout.type === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => setLayoutConfig({ type: opt.value })}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border text-left transition-colors cursor-pointer ${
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

      {/* Connector Style */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium opacity-70">Connectors</span>
        <div className="grid grid-cols-2 gap-1.5">
          {CONNECTOR_OPTIONS.map((opt) => {
            const active = layout.connectorStyle === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => setLayoutConfig({ connectorStyle: opt.value })}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border text-left transition-colors cursor-pointer ${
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

      {/* Appearance & Grid */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium opacity-70">Appearance</span>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            aria-pressed={theme.mode === 'light'}
            onClick={() => setThemeConfig({ mode: 'light' })}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
              theme.mode === 'light'
                ? 'border-violet-600 bg-violet-600/10 text-violet-700'
                : 'border-transparent bg-slate-100/80 dark:bg-white/5'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Light</span>
          </button>

          <button
            type="button"
            aria-pressed={theme.mode === 'dark'}
            onClick={() => setThemeConfig({ mode: 'dark' })}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
              theme.mode === 'dark'
                ? 'border-violet-600 bg-violet-600/10 text-violet-300'
                : 'border-transparent bg-slate-100/80 dark:bg-white/5'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Dark</span>
          </button>
        </div>

        <label className="flex items-center justify-between text-xs pt-1 cursor-pointer">
          <span>Show dot grid</span>
          <input
            type="checkbox"
            checked={theme.showDotGrid}
            onChange={(e) => setThemeConfig({ showDotGrid: e.target.checked })}
            className="accent-violet-600 cursor-pointer"
          />
        </label>
      </div>

      {/* Color Palettes */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium opacity-70">Branch palette</span>
        <div className="flex flex-col gap-1.5">
          {DEFAULT_BRANCH_PALETTES.map((palette) => {
            const active = theme.paletteId === palette.id;
            return (
              <button
                key={palette.id}
                type="button"
                aria-pressed={active}
                onClick={() => setThemeConfig({ paletteId: palette.id })}
                className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                  active
                    ? 'border-violet-600 bg-violet-600/10'
                    : 'border-transparent bg-slate-100/80 dark:bg-white/5 hover:bg-slate-200/70 dark:hover:bg-white/10'
                }`}
              >
                <span>{palette.name}</span>
                <span className="flex items-center gap-1">
                  {palette.colors.slice(0, 5).map((hex) => (
                    <span
                      key={hex}
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Reset Manual Offsets */}
      <button
        type="button"
        disabled={!hasManualOffsets}
        onClick={resetManualOffsets}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
        style={{ borderColor: 'var(--surface-border)' }}
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>Reset manual positions</span>
      </button>
    </section>
  );
}

