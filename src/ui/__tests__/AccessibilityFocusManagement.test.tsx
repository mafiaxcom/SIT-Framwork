import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SessionActionsMenu } from '../components/sessions/SessionActionsMenu';

describe('Accessibility — Focus Management', () => {
  describe('ConfirmDialog focus on open', () => {
    it('focuses Cancel button when dialog opens', () => {
      render(
        <ConfirmDialog
          isOpen={true}
          title="Confirm"
          message="Proceed?"
          onConfirm={vi.fn()}
          onCancel={vi.fn()}
        />,
      );
      const cancelBtn = screen.getByTestId('confirm-cancel');
      expect(document.activeElement).toBe(cancelBtn);
    });

    it('Cancel button receives focus on re-open', () => {
      const { rerender } = render(
        <ConfirmDialog
          isOpen={false}
          title="Confirm"
          message="Proceed?"
          onConfirm={vi.fn()}
          onCancel={vi.fn()}
        />,
      );
      rerender(
        <ConfirmDialog
          isOpen={true}
          title="Confirm"
          message="Proceed?"
          onConfirm={vi.fn()}
          onCancel={vi.fn()}
        />,
      );
      const cancelBtn = screen.getByTestId('confirm-cancel');
      expect(document.activeElement).toBe(cancelBtn);
    });
  });

  describe('SessionActionsMenu focus management', () => {
    it('focuses first menu item when menu opens', () => {
      const session = { sessionId: 's1', instrument: 'EUR/USD', timeframe: 'H1', status: 'IN_PROGRESS', startedAt: '2025-01-01T10:00:00Z', completedSteps: 0, totalSteps: 13, progressPercent: 0, currentStepId: null, totalScore: null, scoreBucketLabel: null };
      render(<SessionActionsMenu session={session as any} onNavigate={vi.fn()} />);
      fireEvent.click(screen.getByLabelText('Actions for EUR/USD'));
      const items = screen.getAllByRole('menuitem');
      expect(document.activeElement).toBe(items[0]);
    });

    it('returns focus to trigger when menu closes', async () => {
      const session = { sessionId: 's1', instrument: 'EUR/USD', timeframe: 'H1', status: 'IN_PROGRESS', startedAt: '2025-01-01T10:00:00Z', completedSteps: 0, totalSteps: 13, progressPercent: 0, currentStepId: null, totalScore: null, scoreBucketLabel: null };
      render(<SessionActionsMenu session={session as any} onNavigate={vi.fn()} />);
      const trigger = screen.getByLabelText('Actions for EUR/USD');
      fireEvent.click(trigger);
      // Close via Escape
      const menu = screen.getByRole('menu');
      fireEvent.keyDown(menu, { key: 'Escape' });
      await waitFor(() => {
        expect(document.activeElement).toBe(trigger);
      });
    });
  });

  describe('ConfirmDialog escape closes', () => {
    it('calls onCancel when Escape is pressed', () => {
      const handleCancel = vi.fn();
      render(
        <ConfirmDialog
          isOpen={true}
          title="Test"
          message="Test"
          onConfirm={vi.fn()}
          onCancel={handleCancel}
        />,
      );
      const overlay = screen.getByRole('dialog');
      fireEvent.keyDown(overlay, { key: 'Escape' });
      expect(handleCancel).toHaveBeenCalledTimes(1);
    });
  });

  describe('Visible focus behavior', () => {
    it('interactive elements have tabIndex set correctly', () => {
      const session = { sessionId: 's1', instrument: 'EUR/USD', timeframe: 'H1', status: 'IN_PROGRESS', startedAt: '2025-01-01T10:00:00Z', completedSteps: 0, totalSteps: 13, progressPercent: 0, currentStepId: null, totalScore: null, scoreBucketLabel: null };
      render(<SessionActionsMenu session={session as any} onNavigate={vi.fn()} />);
      const trigger = screen.getByLabelText('Actions for EUR/USD');
      // Focusable by default (no explicit tabIndex set)
      expect(trigger.tabIndex).toBe(0);
    });
  });

  describe('Focus restoration architecture', () => {
    it('ConfirmDialog overlay has tabIndex={-1} to prevent focus trap', () => {
      render(
        <ConfirmDialog
          isOpen={true}
          title="Test"
          message="Test"
          onConfirm={vi.fn()}
          onCancel={vi.fn()}
        />,
      );
      const overlay = screen.getByRole('dialog');
      expect(overlay.getAttribute('tabindex')).toBe('-1');
    });
  });
});
