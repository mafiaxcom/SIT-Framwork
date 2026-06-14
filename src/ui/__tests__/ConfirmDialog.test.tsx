import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ConfirmDialog } from '../components/ConfirmDialog';

describe('ConfirmDialog', () => {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <ConfirmDialog
        isOpen={false}
        title="Test"
        message="Test message"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    expect(container.innerHTML).toBe('');
  });

  it('renders dialog when isOpen is true', () => {
    render(
      <ConfirmDialog
        isOpen
        title="Confirm Delete"
        message="Are you sure?"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    expect(screen.getByText('Confirm Delete')).toBeTruthy();
    expect(screen.getByText('Are you sure?')).toBeTruthy();
  });

  it('calls onConfirm when confirm button is clicked', () => {
    render(
      <ConfirmDialog
        isOpen
        title="Test"
        message="Test message"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    fireEvent.click(screen.getByText('Confirm'));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('calls onCancel when cancel button is clicked', () => {
    render(
      <ConfirmDialog
        isOpen
        title="Test"
        message="Test message"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    fireEvent.click(screen.getByText('Cancel'));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('calls onCancel when overlay is clicked', () => {
    render(
      <ConfirmDialog
        isOpen
        title="Test"
        message="Test message"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    // The overlay is the element with role="dialog" and onClick={onCancel}
    const overlay = screen.getByRole('dialog');
    fireEvent.click(overlay);
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('does not call onCancel when dialog body is clicked', () => {
    render(
      <ConfirmDialog
        isOpen
        title="Test"
        message="Test message"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    // The inner content div (first child of the overlay) has stopPropagation
    const innerBody = screen.getByRole('dialog').firstElementChild!;
    fireEvent.click(innerBody);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('uses custom button labels', () => {
    render(
      <ConfirmDialog
        isOpen
        title="Test"
        message="Test message"
        confirmLabel="Yes, do it"
        cancelLabel="No, go back"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    expect(screen.getByText('Yes, do it')).toBeTruthy();
    expect(screen.getByText('No, go back')).toBeTruthy();
  });
});
