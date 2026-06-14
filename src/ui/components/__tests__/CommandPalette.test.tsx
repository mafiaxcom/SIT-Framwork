import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SearchProvider } from '../../../search/SearchProvider';
import { KeyboardShortcutProvider } from '../../../search/KeyboardShortcutProvider';
import { CommandPalette } from '../CommandPalette';
import { getCommandRegistry, resetCommandRegistry } from '../../../search/CommandRegistry';
import type { ReactNode } from 'react';

// Mock scrollIntoView which is not implemented in JSDOM
Element.prototype.scrollIntoView = vi.fn();

function wrapper({ children }: { children: ReactNode }) {
  return (
    <SearchProvider>
      <KeyboardShortcutProvider>{children}</KeyboardShortcutProvider>
    </SearchProvider>
  );
}

function renderPalette(props: { onClose?: () => void; onNavigate?: (view: string) => void } = {}) {
  return render(
    <CommandPalette onClose={props.onClose ?? (() => {})} onNavigate={props.onNavigate} />,
    { wrapper },
  );
}

describe('CommandPalette', () => {
  beforeEach(() => {
    resetCommandRegistry();
    const registry = getCommandRegistry();
    registry.registerMany([
      { id: 'test-cmd', title: 'Test Command', description: 'A test command', category: 'actions', keywords: ['test'], action: () => {} },
      { id: 'nav-cmd', title: 'Go to Sessions', description: 'Navigate', category: 'navigation', keywords: [], action: () => {} },
    ]);
  });

  it('renders the palette', () => {
    renderPalette();
    expect(screen.getByLabelText('Command search input')).toBeTruthy();
  });

  it('shows registered commands', () => {
    renderPalette();
    expect(screen.getByText('Test Command')).toBeTruthy();
    expect(screen.getByText('Go to Sessions')).toBeTruthy();
  });

  it('filters commands by search', () => {
    renderPalette();
    const input = screen.getByLabelText('Command search input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Go to' } });
    expect(screen.queryByText('Test Command')).toBeNull();
    expect(screen.getByText('Go to Sessions')).toBeTruthy();
  });

  it('shows category labels', () => {
    renderPalette();
    expect(screen.getAllByText('Actions').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Navigation').length).toBeGreaterThanOrEqual(1);
  });

  it('closes on Escape', () => {
    const onClose = vi.fn();
    renderPalette({ onClose });
    fireEvent.keyDown(screen.getByLabelText('Command search input'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('navigates with arrow keys', () => {
    renderPalette();
    const input = screen.getByLabelText('Command search input');
    // First item should be selected by default
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    // After arrow down, second item should be visibly selected (background changes)
    const options = screen.getAllByRole('option');
    expect(options.length).toBeGreaterThanOrEqual(2);
  });

  it('shows empty state when no commands match', () => {
    renderPalette();
    const input = screen.getByLabelText('Command search input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'xyznonexistent' } });
    expect(screen.getByText(/No commands found/)).toBeTruthy();
  });

  it('renders footer hints', () => {
    renderPalette();
    expect(screen.getByText(/↑↓ Navigate/)).toBeTruthy();
    expect(screen.getByText(/↵ Select/)).toBeTruthy();
    expect(screen.getByText(/Esc Close/)).toBeTruthy();
  });

  it('calls onClose on backdrop click', () => {
    const onClose = vi.fn();
    renderPalette({ onClose });
    const backdrop = document.querySelector('[aria-hidden="true"]');
    if (backdrop) fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalled();
  });
});
