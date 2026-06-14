import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { renderWithState } from './test-utils';
import { useErrorRecovery } from '../hooks/useErrorRecovery';
import type { ErrorLogEntry } from '../../state';

// Test component that renders useErrorRecovery return values for inspection
function TestHarness() {
  const recovery = useErrorRecovery();
  return (
    <div>
      <span data-testid="has-active">{String(recovery.hasActiveErrors)}</span>
      <span data-testid="has-fatal">{String(recovery.hasFatalErrors)}</span>
      <span data-testid="has-recoverable">{String(recovery.hasRecoverableErrors)}</span>
      <span data-testid="error-count">{recovery.errors.length}</span>
      <ul data-testid="error-list">
        {recovery.errors.map((e) => (
          <li key={e.id} data-testid={`error-${e.id}`}>
            {e.severity}: {e.displayMessage}
          </li>
        ))}
      </ul>
      <ul data-testid="filtered-fatal">
        {recovery.getErrorsBySeverity('FATAL').map((e) => (
          <li key={e.id}>{e.displayMessage}</li>
        ))}
      </ul>
      <button data-testid="dismiss-btn" onClick={() => recovery.dismissError('err-1')}>
        Dismiss err-1
      </button>
      <button data-testid="clear-all-btn" onClick={() => recovery.clearAllErrors()}>
        Clear All
      </button>
      <button data-testid="retry-btn" onClick={() => recovery.retryLastAction()}>
        Retry
      </button>
      <button data-testid="reset-btn" onClick={() => recovery.resetViewState()}>
        Reset View
      </button>
    </div>
  );
}

function makeError(overrides: Partial<ErrorLogEntry> = {}): ErrorLogEntry {
  return {
    id: `err-${Math.random().toString(36).slice(2, 8)}`,
    code: 'TEST_ERROR',
    displayMessage: 'Test message',
    severity: 'ERROR',
    recoverable: true,
    ...overrides,
  };
}

describe('useErrorRecovery', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('returns errors from context', () => {
    const errors = [makeError({ id: 'err-1', displayMessage: 'Something failed' })];
    renderWithState(<TestHarness />, {
      presOverrides: { errors },
    });
    expect(screen.getByTestId('error-count')?.textContent).toBe('1');
    expect(screen.getByTestId('error-err-1')?.textContent).toContain('Something failed');
  });

  it('hasActiveErrors is true when errors exist', () => {
    const errors = [makeError({ id: 'e1' })];
    renderWithState(<TestHarness />, {
      presOverrides: { errors },
    });
    expect(screen.getByTestId('has-active')?.textContent).toBe('true');
  });

  it('hasActiveErrors is false when no errors', () => {
    renderWithState(<TestHarness />, {
      presOverrides: { errors: [] },
    });
    expect(screen.getByTestId('has-active')?.textContent).toBe('false');
  });

  it('hasFatalErrors is true when FATAL errors present', () => {
    const errors = [makeError({ id: 'e1', severity: 'FATAL' })];
    renderWithState(<TestHarness />, {
      presOverrides: { errors },
    });
    expect(screen.getByTestId('has-fatal')?.textContent).toBe('true');
  });

  it('hasFatalErrors is false when no FATAL errors', () => {
    const errors = [makeError({ id: 'e1', severity: 'WARNING' })];
    renderWithState(<TestHarness />, {
      presOverrides: { errors },
    });
    expect(screen.getByTestId('has-fatal')?.textContent).toBe('false');
  });

  it('hasRecoverableErrors is true when recoverable errors present', () => {
    const errors = [makeError({ id: 'e1', recoverable: true })];
    renderWithState(<TestHarness />, {
      presOverrides: { errors },
    });
    expect(screen.getByTestId('has-recoverable')?.textContent).toBe('true');
  });

  it('hasRecoverableErrors is false when no recoverable errors', () => {
    const errors = [makeError({ id: 'e1', recoverable: false })];
    renderWithState(<TestHarness />, {
      presOverrides: { errors },
    });
    expect(screen.getByTestId('has-recoverable')?.textContent).toBe('false');
  });

  it('getErrorsBySeverity filters correctly', () => {
    const errors = [
      makeError({ id: 'e1', severity: 'FATAL', displayMessage: 'Fatal error' }),
      makeError({ id: 'e2', severity: 'ERROR', displayMessage: 'Error' }),
      makeError({ id: 'e3', severity: 'FATAL', displayMessage: 'Another fatal' }),
    ];
    renderWithState(<TestHarness />, {
      presOverrides: { errors },
    });
    const filteredItems = screen.getByTestId('filtered-fatal')?.querySelectorAll('li');
    expect(filteredItems?.length).toBe(2);
  });

  it('dismissError calls dismissError on the context', () => {
    const errors = [makeError({ id: 'err-1' })];
    const { manager } = renderWithState(<TestHarness />, {
      presOverrides: { errors },
    });
    const dismissSpy = vi.spyOn(manager, 'dismissError');

    fireEvent.click(screen.getByTestId('dismiss-btn'));
    expect(dismissSpy).toHaveBeenCalledWith('err-1');
  });

  it('clearAllErrors calls both clearError and clearErrorLog', () => {
    const errors = [makeError({ id: 'e1' })];
    const { manager } = renderWithState(<TestHarness />, {
      presOverrides: { errors },
    });
    const clearErrorSpy = vi.spyOn(manager, 'clearError');
    const clearErrorLogSpy = vi.spyOn(manager, 'clearErrorLog');

    fireEvent.click(screen.getByTestId('clear-all-btn'));
    expect(clearErrorSpy).toHaveBeenCalled();
    expect(clearErrorLogSpy).toHaveBeenCalled();
  });

  it('retryLastAction calls clearError', () => {
    const errors = [makeError({ id: 'e1' })];
    const { manager } = renderWithState(<TestHarness />, {
      presOverrides: { errors },
    });
    const clearErrorSpy = vi.spyOn(manager, 'clearError');

    fireEvent.click(screen.getByTestId('retry-btn'));
    expect(clearErrorSpy).toHaveBeenCalled();
  });

  it('resetViewState calls clearAllErrors and setView', () => {
    const errors = [makeError({ id: 'e1' })];
    const { manager } = renderWithState(<TestHarness />, {
      presOverrides: { errors },
    });
    const clearErrorSpy = vi.spyOn(manager, 'clearError');
    const clearErrorLogSpy = vi.spyOn(manager, 'clearErrorLog');
    const setViewSpy = vi.spyOn(manager, 'setView');

    fireEvent.click(screen.getByTestId('reset-btn'));
    expect(clearErrorSpy).toHaveBeenCalled();
    expect(clearErrorLogSpy).toHaveBeenCalled();
    expect(setViewSpy).toHaveBeenCalledWith('session-selector');
  });
});
