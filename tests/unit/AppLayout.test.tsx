import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppLayout } from '../../src/components/layout/AppLayout';

describe('Phase 1: Application Shell', () => {
  it('renders top toolbar, bottom context toolbar, and canvas controls', () => {
    render(<AppLayout />);

    expect(
      screen.getByRole('banner', { name: /application toolbar/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /maps/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /undo/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /redo/i })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: /layout & theme/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /export/i })).toBeInTheDocument();

    expect(
      screen.getByRole('navigation', { name: /node actions/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /child/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /sibling/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /suggest ideas/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^delete$/i })).toBeDisabled();

    expect(
      screen.getByRole('group', { name: /canvas zoom and view controls/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /zoom out/i })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /fit to screen/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /zoom in/i })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /enter fullscreen/i })
    ).toBeInTheDocument();
  });

  it('enables node actions when a non-root node is selected', () => {
    render(
      <AppLayout
        contextToolbarProps={{
          hasSelection: true,
          canAddSibling: true,
          canDelete: true,
        }}
      />
    );

    expect(screen.getByRole('button', { name: /child/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /sibling/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /edit/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /link/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /suggest ideas/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /^delete$/i })).toBeEnabled();
    expect(
      screen.getByRole('group', { name: /branch color/i })
    ).toBeInTheDocument();
  });

  it('keeps sibling disabled when root is selected', () => {
    render(
      <AppLayout
        contextToolbarProps={{
          hasSelection: true,
          canAddSibling: false,
        }}
      />
    );

    expect(screen.getByRole('button', { name: /child/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /sibling/i })).toBeDisabled();
  });
});

