import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { renderWithState } from './test-utils';
import { ErrorToastContainer } from '../components/errors/ErrorToastContainer';
import type { ErrorLogEntry } from '../../state';

function makeError(overrides: Partial<ErrorLogEntry> = {}): ErrorLogEntry {
  return {
    id: `err-${Math.random().toString(36).slice(2, 8)}`,
    code: 'TEST_ERROR',
    displayMessage: 'Toast message',
    severity: 'ERROR',
    recoverable: true,
    ...overrides,
  };
}

describe('ErrorToastContainer', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('renders nothing when there are no errors', () => {
    const { container } = renderWithState(<ErrorToastContainer />, {
      presOverrides: { errors: [] },
    });
    expect(container.innerHTML).toBe('');
  });

  it('renders a toast for each error', () => {
    const errors = [
      makeError({ id: 't1', displayMessage: 'First toast' }),
      makeError({ id: 't2', displayMessage: 'Second toast' }),
    ];
    renderWithState(<ErrorToastContainer />, {
      presOverrides: { errors },
    });
    expect(screen.getByText('First toast')).toBeTruthy();
    expect(screen.getByText('Second toast')).toBeTruthy();
  });

  it('renders toasts with data-testid', () => {
    const errors = [makeError({ id: 'custom-id' })];
    renderWithState(<ErrorToastContainer />, {
      presOverrides: { errors },
    });
    expect(screen.getByTestId('error-toast-custom-id')).toBeTruthy();
    expect(screen.getByTestId('error-toast-dismiss-custom-id')).toBeTruthy();
  });

  it('dismisses a toast when dismiss button is clicked', () => {
    const errors = [makeError({ id: 'dismiss-me' })];
    const { manager } = renderWithState(<ErrorToastContainer />, {
      presOverrides: { errors },
    });
    const dismissSpy = vi.spyOn(manager, 'dismissError');

    fireEvent.click(screen.getByTestId('error-toast-dismiss-dismiss-me'));
    expect(dismissSpy).toHaveBeenCalledWith('dismiss-me');
  });

  it('renders multiple toasts', () => {
    const errors = [
      makeError({ id: 'a', displayMessage: 'Toast A' }),
      makeError({ id: 'b', displayMessage: 'Toast B' }),
      makeError({ id: 'c', displayMessage: 'Toast C' }),
    ];
    renderWithState(<ErrorToastContainer />, {
      presOverrides: { errors },
    });
    expect(screen.getByText('Toast A')).toBeTruthy();
    expect(screen.getByText('Toast B')).toBeTruthy();
    expect(screen.getByText('Toast C')).toBeTruthy();
  });

  it('has off-screen aria-live region for screen reader count', () => {
    const errors = [
      makeError({ id: 'a', displayMessage: 'Err' }),
      makeError({ id: 'b', displayMessage: 'Err' }),
    ];
    renderWithState(<ErrorToastContainer />, {
      presOverrides: { errors },
    });
    // The off-screen region should announce the count
    expect(screen.getByText('2 notifications')).toBeTruthy();
  });

  it('announces singular notification for one error', () => {
    const errors = [makeError({ id: 'a' })];
    renderWithState(<ErrorToastContainer />, {
      presOverrides: { errors },
    });
    expect(screen.getByText('1 notification')).toBeTruthy();
  });
});
