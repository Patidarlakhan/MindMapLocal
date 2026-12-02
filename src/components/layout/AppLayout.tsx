import type { ReactNode } from 'react';
import { TopToolbar, type TopToolbarProps } from './TopToolbar';
import {
  ContextToolbar,
  type ContextToolbarProps,
} from '../controls/ContextToolbar';
import {
  CanvasControls,
  type CanvasControlsProps,
} from '../controls/CanvasControls';

export interface AppLayoutProps {
  themeMode?: 'light' | 'dark';
  topToolbarProps?: TopToolbarProps;
  contextToolbarProps?: ContextToolbarProps;
  canvasControlsProps?: CanvasControlsProps;
  topRightOverlay?: ReactNode;
  bottomLeftOverlay?: ReactNode;
  modalOverlay?: ReactNode;
  children?: ReactNode;
}

export function AppLayout({
  themeMode = 'light',
  topToolbarProps,
  contextToolbarProps,
  canvasControlsProps,
  topRightOverlay,
  bottomLeftOverlay,
  modalOverlay,
  children,
}: AppLayoutProps) {
  return (
    <div
      data-theme={themeMode}
      className="h-dvh w-screen flex flex-col overflow-hidden select-none"
    >
      <TopToolbar {...topToolbarProps} />

      <main
        className={`relative flex-1 overflow-hidden ${
          children ? '' : 'canvas-dot-grid'
        }`}
      >
        {children ?? (
          <div className="h-full w-full flex items-center justify-center pointer-events-none">
            <div
              className="px-6 py-3 rounded-full text-base font-bold border-2 shadow-sm"
              style={{
                backgroundColor: 'var(--root-bg)',
                color: 'var(--root-fg)',
                borderColor: 'var(--root-ring)',
              }}
            >
              MindMap Studio Shell Ready
            </div>
          </div>
        )}

        {topRightOverlay && (
          <div className="absolute top-3 right-4 z-30">{topRightOverlay}</div>
        )}

        {bottomLeftOverlay && (
          <div className="absolute bottom-16 left-4 z-30">
            {bottomLeftOverlay}
          </div>
        )}

        <div className="absolute bottom-4 left-4 z-20">
          <ContextToolbar {...contextToolbarProps} />
        </div>

        <div className="absolute bottom-4 right-4 z-20">
          <CanvasControls {...canvasControlsProps} />
        </div>

        {modalOverlay}
      </main>
    </div>
  );
}

