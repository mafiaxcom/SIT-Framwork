import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PersistenceStatusBanner } from '../components/errors/PersistenceStatusBanner';

describe('PersistenceStatusBanner', () => {
  it('returns null for connected status', () => {
    const { container } = render(
      <PersistenceStatusBanner status="connected" />,
    );
    expect(container.innerHTML).toBe('');
  });

  it('shows reconnecting message for reconnecting status', () => {
    render(<PersistenceStatusBanner status="reconnecting" />);
    expect(screen.getByText('Storage reconnecting\u2026')).toBeTruthy();
  });

  it('shows error message for error status', () => {
    render(<PersistenceStatusBanner status="error" />);
    expect(screen.getByText('Storage connection error')).toBeTruthy();
  });

  it('shows retry button for error status when onRetry provided', () => {
    render(<PersistenceStatusBanner status="error" onRetry={() => {}} />);
    expect(screen.getByRole('button', { name: /retry storage connection/i })).toBeTruthy();
  });

  it('does not show retry button for error status when onRetry not provided', () => {
    render(<PersistenceStatusBanner status="error" />);
    expect(screen.queryByRole('button', { name: /retry/i })).toBeNull();
  });

  it('calls onRetry when retry button clicked', () => {
    const onRetry = vi.fn();
    render(<PersistenceStatusBanner status="error" onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: /retry storage connection/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('has role="status" and aria-live="polite"', () => {
    render(<PersistenceStatusBanner status="reconnecting" />);
    const banner = screen.getByRole('status');
    expect(banner.getAttribute('aria-live')).toBe('polite');
  });

  it('has data-testid="persistence-status-banner"', () => {
    render(<PersistenceStatusBanner status="error" />);
    expect(screen.getByTestId('persistence-status-banner')).toBeTruthy();
  });
});
