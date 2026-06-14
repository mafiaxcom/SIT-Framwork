import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SessionActionsMenu } from '../components/sessions/SessionActionsMenu';
import type { SessionSummaryDTO } from '../../application';

function makeSession(id: string, overrides: Partial<SessionSummaryDTO> = {}): SessionSummaryDTO {
  return {
    sessionId: id,
    instrument: 'EUR/USD',
    timeframe: 'H1',
    status: 'IN_PROGRESS',
    startedAt: '2025-01-01T10:00:00Z',
    completedSteps: 0,
    totalSteps: 13,
    progressPercent: 0,
    currentStepId: null,
    totalScore: null,
    scoreBucketLabel: null,
    ...overrides,
  };
}

describe('Accessibility — Menus', () => {
  describe('Menu roles', () => {
    it('renders trigger button with aria-haspopup', () => {
      const session = makeSession('s1');
      render(<SessionActionsMenu session={session} onNavigate={vi.fn()} />);
      const trigger = screen.getByLabelText(`Actions for ${session.instrument}`);
      expect(trigger.getAttribute('aria-haspopup')).toBe('true');
    });

    it('shows expanded state on trigger button when open', () => {
      const session = makeSession('s1');
      render(<SessionActionsMenu session={session} onNavigate={vi.fn()} />);
      const trigger = screen.getByLabelText(`Actions for ${session.instrument}`);
      fireEvent.click(trigger);
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
    });

    it('menu container has role="menu"', () => {
      const session = makeSession('s1');
      render(<SessionActionsMenu session={session} onNavigate={vi.fn()} />);
      fireEvent.click(screen.getByLabelText(`Actions for ${session.instrument}`));
      const menu = screen.getByRole('menu');
      expect(menu).toBeTruthy();
    });

    it('menu items have role="menuitem"', () => {
      const session = makeSession('s1');
      render(<SessionActionsMenu session={session} onNavigate={vi.fn()} />);
      fireEvent.click(screen.getByLabelText(`Actions for ${session.instrument}`));
      const items = screen.getAllByRole('menuitem');
      expect(items.length).toBeGreaterThan(0);
    });

    it('menu items have tabIndex={-1}', () => {
      const session = makeSession('s1');
      render(<SessionActionsMenu session={session} onNavigate={vi.fn()} />);
      fireEvent.click(screen.getByLabelText(`Actions for ${session.instrument}`));
      const items = screen.getAllByRole('menuitem');
      items.forEach((item) => {
        expect(item.getAttribute('tabindex')).toBe('-1');
      });
    });
  });

  describe('Escape closes menu', () => {
    it('closes menu on Escape key', () => {
      const session = makeSession('s1');
      render(<SessionActionsMenu session={session} onNavigate={vi.fn()} />);
      fireEvent.click(screen.getByLabelText(`Actions for ${session.instrument}`));
      expect(screen.getByRole('menu')).toBeTruthy();
      const menu = screen.getByRole('menu');
      fireEvent.keyDown(menu, { key: 'Escape' });
      expect(screen.queryByRole('menu')).toBeNull();
    });
  });

  describe('Arrow key navigation', () => {
    it('ArrowDown moves focus to next item', () => {
      const session = makeSession('s1', { status: 'IN_PROGRESS' });
      render(<SessionActionsMenu session={session} onNavigate={vi.fn()} />);
      fireEvent.click(screen.getByLabelText(`Actions for ${session.instrument}`));
      const items = screen.getAllByRole('menuitem');
      const menu = screen.getByRole('menu');
      // First item should be focused when menu opens
      fireEvent.keyDown(menu, { key: 'ArrowDown' });
      expect(document.activeElement).toBe(items[1]);
    });

    it('ArrowUp moves focus to previous item', () => {
      const session = makeSession('s1', { status: 'IN_PROGRESS' });
      render(<SessionActionsMenu session={session} onNavigate={vi.fn()} />);
      fireEvent.click(screen.getByLabelText(`Actions for ${session.instrument}`));
      const items = screen.getAllByRole('menuitem');
      const menu = screen.getByRole('menu');
      // Move to last item
      fireEvent.keyDown(menu, { key: 'ArrowUp' });
      expect(document.activeElement).toBe(items[items.length - 1]);
    });
  });

  describe('Outside click', () => {
    it('closes menu on outside click', () => {
      const session = makeSession('s1');
      render(<SessionActionsMenu session={session} onNavigate={vi.fn()} />);
      fireEvent.click(screen.getByLabelText(`Actions for ${session.instrument}`));
      expect(screen.getByRole('menu')).toBeTruthy();
      fireEvent.mouseDown(document.body);
      expect(screen.queryByRole('menu')).toBeNull();
    });
  });
});
