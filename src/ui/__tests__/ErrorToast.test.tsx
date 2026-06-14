import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { ErrorToast } from '../components/errors/ErrorToast';
import type { ErrorLogEntry } from '../../state';

function makeError(overrides: Partial<ErrorLogEntry> = {}): ErrorLogEntry {
  return {
    id: 'err-1',
    code: 'TEST_ERROR',
    displayMessage: 'Test error message',
    severity: 'ERROR',
    recoverable: true,
    ...overrides,
  };
}

describe('ErrorToast', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the error message', () => {
    const error = makeError({ displayMessage: 'Something broke' });
    render(<ErrorToast error={error} onDismiss={() => {}} />);
    expect(screen.getByText('Something broke')).toBeTruthy();
  });

  it('shows a dismiss button', () => {
    const error = makeError();
    render(<ErrorToast error={error} onDismiss={() => {}} />);
    expect(screen.getByRole('button', { name: /dismiss/i })).toBeTruthy();
  });

  it('calls onDismiss when dismiss button is clicked', () => {
    const error = makeError();
    const onDismiss = vi.fn();
    render(<ErrorToast error={error} onDismiss={onDismiss} />);
    fireEvent.click(screen.getByRole('button', { name: /dismiss/i }));
    expect(onDismiss).toHaveBeenCalledWith('err-1');
  });

  it('sets aria-live="assertive" for ERROR severity', () => {
    const error = makeError({ severity: 'ERROR' });
    render(<ErrorToast error={error} onDismiss={() => {}} />);
    const toast = screen.getByRole('alert');
    expect(toast.getAttribute('aria-live')).toBe('assertive');
  });

  it('sets aria-live="assertive" for FATAL severity', () => {
    const error = makeError({ severity: 'FATAL' });
    render(<ErrorToast error={error} onDismiss={() => {}} />);
    const toast = screen.getByRole('alert');
    expect(toast.getAttribute('aria-live')).toBe('assertive');
  });

  it('sets aria-live="polite" for WARNING severity', () => {
    const error = makeError({ severity: 'WARNING' });
    render(<ErrorToast error={error} onDismiss={() => {}} />);
    const toast = screen.getByRole('alert');
    expect(toast.getAttribute('aria-live')).toBe('polite');
  });

  it('sets aria-live="polite" for INFO severity', () => {
    const error = makeError({ severity: 'INFO' });
    render(<ErrorToast error={error} onDismiss={() => {}} />);
    const toast = screen.getByRole('alert');
    expect(toast.getAttribute('aria-live')).toBe('polite');
  });

  it('has data-testid attributes on toast and dismiss', () => {
    const error = makeError({ id: 'err-test-42' });
    render(<ErrorToast error={error} onDismiss={() => {}} />);
    expect(screen.getByTestId('error-toast-err-test-42')).toBeTruthy();
    expect(screen.getByTestId('error-toast-dismiss-err-test-42')).toBeTruthy();
  });

  it('sets correct aria-label with severity and message', () => {
    const error = makeError({ severity: 'WARNING', displayMessage: 'Disk space low' });
    render(<ErrorToast error={error} onDismiss={() => {}} />);
    const toast = screen.getByRole('alert');
    expect(toast.getAttribute('aria-label')).toBe('warning: Disk space low');
  });
});

describe('ErrorToast — Auto-dismiss timers', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('auto-dismisses INFO after 3000ms', () => {
    const error = makeError({ severity: 'INFO', id: 'info-1' });
    const onDismiss = vi.fn();
    render(<ErrorToast error={error} onDismiss={onDismiss} />);

    act(() => { vi.advanceTimersByTime(2999); });
    expect(onDismiss).not.toHaveBeenCalled();

    act(() => { vi.advanceTimersByTime(1); });
    expect(onDismiss).toHaveBeenCalledWith('info-1');
  });

  it('auto-dismisses WARNING after 5000ms', () => {
    const error = makeError({ severity: 'WARNING', id: 'warn-1' });
    const onDismiss = vi.fn();
    render(<ErrorToast error={error} onDismiss={onDismiss} />);

    act(() => { vi.advanceTimersByTime(5000); });
    expect(onDismiss).toHaveBeenCalledWith('warn-1');
  });

  it('auto-dismisses ERROR after 8000ms', () => {
    const error = makeError({ severity: 'ERROR', id: 'err-1' });
    const onDismiss = vi.fn();
    render(<ErrorToast error={error} onDismiss={onDismiss} />);

    act(() => { vi.advanceTimersByTime(8000); });
    expect(onDismiss).toHaveBeenCalledWith('err-1');
  });

  it('FATAL never auto-dismisses', () => {
    const error = makeError({ severity: 'FATAL', id: 'fatal-1' });
    const onDismiss = vi.fn();
    render(<ErrorToast error={error} onDismiss={onDismiss} />);

    act(() => { vi.advanceTimersByTime(30000); });
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('manual dismiss clears the auto-dismiss timer', () => {
    const error = makeError({ severity: 'ERROR', id: 'err-1' });
    const onDismiss = vi.fn();
    render(<ErrorToast error={error} onDismiss={onDismiss} />);

    fireEvent.click(screen.getByRole('button', { name: /dismiss/i }));
    expect(onDismiss).toHaveBeenCalledTimes(1);

    // Advance past the auto-dismiss timer — should not fire again
    act(() => { vi.advanceTimersByTime(8000); });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
