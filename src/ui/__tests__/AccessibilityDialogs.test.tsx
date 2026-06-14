import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ConfirmDialog } from '../components/ConfirmDialog';

describe('Accessibility — Dialogs', () => {
  describe('Focus on open', () => {
    it('focuses Cancel button when dialog opens', () => {
      render(
        <ConfirmDialog
          isOpen={true}
          title="Confirm"
          message="Are you sure?"
          onConfirm={vi.fn()}
          onCancel={vi.fn()}
        />,
      );
      const cancelBtn = screen.getByTestId('confirm-cancel');
      expect(document.activeElement).toBe(cancelBtn);
    });

    it('does not render when isOpen is false', () => {
      render(
        <ConfirmDialog
          isOpen={false}
          title="Confirm"
          message="Are you sure?"
          onConfirm={vi.fn()}
          onCancel={vi.fn()}
        />,
      );
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  describe('Escape close', () => {
    it('calls onCancel when Escape is pressed on overlay', () => {
      const handleCancel = vi.fn();
      render(
        <ConfirmDialog
          isOpen={true}
          title="Confirm"
          message="Are you sure?"
          onConfirm={vi.fn()}
          onCancel={handleCancel}
        />,
      );
      const overlay = screen.getByRole('dialog');
      fireEvent.keyDown(overlay, { key: 'Escape' });
      expect(handleCancel).toHaveBeenCalled();
    });
  });

  describe('ARIA attributes', () => {
    it('has role="dialog"', () => {
      render(
        <ConfirmDialog
          isOpen={true}
          title="Test Dialog"
          message="Test message"
          onConfirm={vi.fn()}
          onCancel={vi.fn()}
        />,
      );
      expect(screen.getByRole('dialog')).toBeTruthy();
    });

    it('has aria-modal="true"', () => {
      render(
        <ConfirmDialog
          isOpen={true}
          title="Test"
          message="Test"
          onConfirm={vi.fn()}
          onCancel={vi.fn()}
        />,
      );
      const dialog = screen.getByRole('dialog');
      expect(dialog.getAttribute('aria-modal')).toBe('true');
    });

    it('has aria-labelledby pointing to title', () => {
      render(
        <ConfirmDialog
          isOpen={true}
          title="My Dialog Title"
          message="My message"
          onConfirm={vi.fn()}
          onCancel={vi.fn()}
        />,
      );
      const dialog = screen.getByRole('dialog');
      const labelledby = dialog.getAttribute('aria-labelledby');
      expect(labelledby).toBeTruthy();
      const titleEl = document.getElementById(labelledby!);
      expect(titleEl?.textContent).toContain('My Dialog Title');
    });

    it('has aria-describedby pointing to message', () => {
      render(
        <ConfirmDialog
          isOpen={true}
          title="Test"
          message="This is the description."
          onConfirm={vi.fn()}
          onCancel={vi.fn()}
        />,
      );
      const dialog = screen.getByRole('dialog');
      const describedby = dialog.getAttribute('aria-describedby');
      expect(describedby).toBeTruthy();
      const descEl = document.getElementById(describedby!);
      expect(descEl?.textContent).toContain('This is the description.');
    });

    it('has data-testid on both buttons', () => {
      render(
        <ConfirmDialog
          isOpen={true}
          title="Test"
          message="Test"
          onConfirm={vi.fn()}
          onCancel={vi.fn()}
        />,
      );
      expect(screen.getByTestId('confirm-cancel')).toBeTruthy();
      expect(screen.getByTestId('confirm-ok')).toBeTruthy();
    });
  });

  describe('Button labels', () => {
    it('renders default button labels', () => {
      render(
        <ConfirmDialog
          isOpen={true}
          title="Test"
          message="Test"
          onConfirm={vi.fn()}
          onCancel={vi.fn()}
        />,
      );
      expect(screen.getByText('Cancel')).toBeTruthy();
      expect(screen.getByText('Confirm')).toBeTruthy();
    });

    it('renders custom button labels', () => {
      render(
        <ConfirmDialog
          isOpen={true}
          title="Test"
          message="Test"
          confirmLabel="Yes, Delete"
          cancelLabel="No, Keep"
          onConfirm={vi.fn()}
          onCancel={vi.fn()}
        />,
      );
      expect(screen.getByText('Yes, Delete')).toBeTruthy();
      expect(screen.getByText('No, Keep')).toBeTruthy();
    });
  });
});
