import { Maximize2, Minimize2, Minus, Plus, Scan } from 'lucide-react';

export interface CanvasControlsProps {
  zoom?: number;
  isFullscreen?: boolean;
  onZoomOut?: () => void;
  onZoomIn?: () => void;
  onFitToScreen?: () => void;
  onToggleFullscreen?: () => void;
}

export function CanvasControls({
  zoom = 1,
  isFullscreen = false,
  onZoomOut,
  onZoomIn,
  onFitToScreen,
  onToggleFullscreen,
}: CanvasControlsProps) {
  return (
    <div
      role="group"
      aria-label="Canvas zoom and view controls"
      className="inline-flex items-center gap-0.5 p-1 rounded-xl border shadow-sm"
      style={{
        backgroundColor: 'var(--surface-bg)',
        borderColor: 'var(--surface-border)',
        color: 'var(--surface-fg)',
      }}
    >
      <button
        type="button"
        aria-label="Zoom out"
        title="Zoom out (Ctrl/Cmd+-)"
        onClick={onZoomOut}
        className="p-2 rounded-lg transition-colors hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
      >
        <Minus className="w-4 h-4" aria-hidden="true" />
      </button>

      <button
        type="button"
        aria-label="Fit to screen"
        title={`Fit to screen (${Math.round(zoom * 100)}%)`}
        onClick={onFitToScreen}
        className="p-2 rounded-lg transition-colors hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
      >
        <Scan className="w-4 h-4" aria-hidden="true" />
      </button>

      <button
        type="button"
        aria-label="Zoom in"
        title="Zoom in (Ctrl/Cmd+=)"
        onClick={onZoomIn}
        className="p-2 rounded-lg transition-colors hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
      >
        <Plus className="w-4 h-4" aria-hidden="true" />
      </button>

      <button
        type="button"
        aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
        onClick={onToggleFullscreen}
        className="p-2 rounded-lg transition-colors hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
      >
        {isFullscreen ? (
          <Minimize2 className="w-4 h-4" aria-hidden="true" />
        ) : (
          <Maximize2 className="w-4 h-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

