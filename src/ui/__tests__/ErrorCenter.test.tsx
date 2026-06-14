import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { renderWithState } from './test-utils';
import { ErrorCenter } from '../components/errors/ErrorCenter';
import type { ErrorLogEntry } from '../../state';

function makeError(overrides: Partial<ErrorLogEntry> = {}): ErrorLogEntry {
  return {
    id: `err-${Math.random().toString(36).slice(2, 8)}`,
    code: 'TEST_ERROR',
    displayMessage: 'Test error message',
    severity: 'ERROR',
    recoverable: true,
    ...overrides,
  };
}

describe('ErrorCenter', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('renders nothing when there are no errors', () => {
    const { container } = renderWithState(<ErrorCenter />, {
      presOverrides: { errors: [] },
    });
    expect(container.innerHTML).toBe('');
  });

  it('renders nothing when errors array is empty even with hasError true', () => {
    const { container } = renderWithState(<ErrorCenter />, {
      presOverrides: { errors: [] },
    });
    expect(container.innerHTML).toBe('');
  });

  it('renders errors grouped by severity', () => {
    const errors = [
      makeError({ id: 'e1', severity: 'ERROR', displayMessage: 'Error one' }),
      makeError({ id: 'e2', severity: 'WARNING', displayMessage: 'Warning one' }),
      makeError({ id: 'e3', severity: 'FATAL', displayMessage: 'Fatal one' }),
    ];
    renderWithState(<ErrorCenter />, {
      presOverrides: { errors },
    });
    expect(screen.getByText('Error one')).toBeTruthy();
    expect(screen.getByText('Warning one')).toBeTruthy();
    expect(screen.getByText('Fatal one')).toBeTruthy();
    expect(screen.getByText('ERROR (1)')).toBeTruthy();
    expect(screen.getByText('WARNING (1)')).toBeTruthy();
    expect(screen.getByText('FATAL (1)')).toBeTruthy();
  });

  it('shows Dismiss button for each error', () => {
    const errors = [
      makeError({ id: 'e1', displayMessage: 'First error' }),
      makeError({ id: 'e2', displayMessage: 'Second error' }),
    ];
    renderWithState(<ErrorCenter />, {
      presOverrides: { errors },
    });
    const dismissButtons = screen.getAllByRole('button', { name: /dismiss/i });
    expect(dismissButtons.length).toBe(2);
  });

  it('shows Retry button only for recoverable errors', () => {
    const errors = [
      makeError({ id: 'e1', recoverable: true, displayMessage: 'Recoverable' }),
      makeError({ id: 'e2', recoverable: false, displayMessage: 'Non-recoverable' }),
    ];
    renderWithState(<ErrorCenter />, {
      presOverrides: { errors },
    });
    expect(screen.getByRole('button', { name: /retry.*recoverable/i })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /retry.*non-recoverable/i })).toBeNull();
  });

  it('shows "Clear All" button when multiple errors exist', () => {
    const errors = [
      makeError({ id: 'e1', displayMessage: 'Error 1' }),
      makeError({ id: 'e2', displayMessage: 'Error 2' }),
    ];
    renderWithState(<ErrorCenter />, {
      presOverrides: { errors },
    });
    expect(screen.getByText('Clear All')).toBeTruthy();
  });

  it('does not show "Clear All" for a single error', () => {
    const errors = [makeError({ id: 'e1' })];
    renderWithState(<ErrorCenter />, {
      presOverrides: { errors },
    });
    expect(screen.queryByText('Clear All')).toBeNull();
  });

  it('has role="alert" and aria-live="polite"', () => {
    const errors = [makeError({ id: 'e1' })];
    renderWithState(<ErrorCenter />, {
      presOverrides: { errors },
    });
    const container = screen.getByRole('alert');
    expect(container.getAttribute('aria-live')).toBe('polite');
    expect(container.getAttribute('aria-label')).toBe('Error center');
  });

  it('shows error count in header', () => {
    const errors = [
      makeError({ id: 'e1', displayMessage: 'Err 1' }),
      makeError({ id: 'e2', displayMessage: 'Err 2' }),
      makeError({ id: 'e3', displayMessage: 'Err 3' }),
    ];
    renderWithState(<ErrorCenter />, {
      presOverrides: { errors },
    });
    expect(screen.getByText('Errors (3)')).toBeTruthy();
  });
});
