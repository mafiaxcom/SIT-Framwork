import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SessionSelector } from '../components/SessionSelector';
import { renderWithState } from './test-utils';
import type { SessionSummaryDTO } from '../../application';
import { ApplicationError, ErrorCategory, ErrorSeverity } from '../../application/errors';
import { InstrumentType } from '../../instruments';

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

describe('SessionSelector — Create Session', () => {
  it('renders the create session form', () => {
    renderWithState(<SessionSelector />);
    expect(screen.getByText('Create New Session')).toBeTruthy();
    expect(screen.getByLabelText('Instrument')).toBeTruthy();
    expect(screen.getByLabelText('Timeframe')).toBeTruthy();
    expect(screen.getByText('Create Session')).toBeTruthy();
  });

  it('disables create button when instrument is empty', () => {
    renderWithState(<SessionSelector />);
    const button = screen.getByText('Create Session') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });

  it('enables create button when instrument is filled', () => {
    renderWithState(<SessionSelector />);
    const input = screen.getByLabelText('Instrument');
    fireEvent.change(input, { target: { value: InstrumentType.VIX75 } });
    const button = screen.getByText('Create Session') as HTMLButtonElement;
    expect(button.disabled).toBe(false);
  });

  it('disables create button during processing', () => {
    renderWithState(<SessionSelector />, {
      appOverrides: { isProcessing: true },
    });
    const button = screen.getByText('Creating...') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });

  it('shows duplicate session error from createSession', () => {
    const duplicateError = new ApplicationError(
      'SESSION_ALREADY_ACTIVE',
      'Active session already exists',
      'An active session already exists for VIX 75 on H1. Complete or abandon it before starting a new one.',
      409,
      ErrorCategory.WORKFLOW_ERROR,
      ErrorSeverity.ERROR,
      false,
    );

    const mockDispatcher = vi.fn(() => ({ success: false, error: duplicateError }));

    renderWithState(<SessionSelector />, {
      commandDispatcher: mockDispatcher,
    });

    const input = screen.getByLabelText('Instrument');
    fireEvent.change(input, { target: { value: InstrumentType.VIX75 } });

    fireEvent.click(screen.getByText('Create Session'));

    expect(screen.getByText(/already exists for VIX 75 on H1/)).toBeTruthy();
  });
});

describe('SessionSelector — Session List', () => {
  it('shows empty state when no sessions exist', () => {
    renderWithState(<SessionSelector />, {
      appOverrides: { sessionList: [] },
    });
    expect(screen.getByText('No trading sessions yet.')).toBeTruthy();
    expect(screen.getByText(/Create your first trading session/)).toBeTruthy();
  });

  it('shows "All sessions completed" empty state when no active sessions remain', () => {
    const completed = makeSession('s1', { status: 'COMPLETED', totalScore: 75, scoreBucketLabel: 'GOOD' });
    renderWithState(<SessionSelector />, {
      appOverrides: { sessionList: [completed] },
    });
    expect(screen.getByText('All sessions completed.')).toBeTruthy();
  });

  it('groups active sessions separately', () => {
    const active = makeSession('s1', { status: 'IN_PROGRESS', completedSteps: 3, progressPercent: 23 });
    renderWithState(<SessionSelector />, {
      appOverrides: { sessionList: [active] },
    });
    expect(screen.getByText(/Active Sessions/)).toBeTruthy();
    expect(screen.getByText(/23%/)).toBeTruthy();
    expect(screen.getByText('Active')).toBeTruthy();
  });

  it('shows "In progress" score indicator for active sessions', () => {
    const active = makeSession('s1', { status: 'IN_PROGRESS', completedSteps: 0 });
    renderWithState(<SessionSelector />, {
      appOverrides: { sessionList: [active] },
    });
    expect(screen.getByText(/Score: In progress/)).toBeTruthy();
  });

  it('groups completed sessions separately', () => {
    const completed = makeSession('s1', { status: 'COMPLETED', totalScore: 85, scoreBucketLabel: 'GOOD' });
    renderWithState(<SessionSelector />, {
      appOverrides: { sessionList: [completed] },
    });
    expect(screen.getByText(/Completed Sessions/)).toBeTruthy();
    expect(screen.getByText('Score: 85')).toBeTruthy();
  });

  it('shows score for completed sessions', () => {
    const completed = makeSession('s1', { status: 'COMPLETED', totalScore: 92 });
    renderWithState(<SessionSelector />, {
      appOverrides: { sessionList: [completed] },
    });
    expect(screen.getByText('Score: 92')).toBeTruthy();
  });

  it('shows dash for completed sessions without score', () => {
    const completed = makeSession('s1', { status: 'COMPLETED', totalScore: null });
    renderWithState(<SessionSelector />, {
      appOverrides: { sessionList: [completed] },
    });
    expect(screen.getByText('—')).toBeTruthy();
  });
});

describe('SessionSelector — Abandoned Sessions', () => {
  it('groups abandoned sessions separately', () => {
    const abandoned = makeSession('s1', { status: 'ABANDONED' });
    renderWithState(<SessionSelector />, {
      appOverrides: { sessionList: [abandoned] },
    });
    expect(screen.getByText(/Abandoned Sessions/)).toBeTruthy();
  });

  it('hides abandoned session cards when collapsed by default', () => {
    const abandoned = makeSession('s1', { status: 'ABANDONED' });
    renderWithState(<SessionSelector />, {
      appOverrides: { sessionList: [abandoned] },
    });
    // The card has the instrument text — should be hidden
    expect(screen.queryByText('EUR/USD')).toBeNull();
  });

  it('shows abandoned session cards when expanded', () => {
    const abandoned = makeSession('s1', { status: 'ABANDONED' });
    renderWithState(<SessionSelector />, {
      appOverrides: { sessionList: [abandoned] },
    });
    // Click to expand
    const heading = screen.getByText(/Abandoned Sessions/);
    fireEvent.click(heading);
    expect(screen.getByText(/EUR\/USD/)).toBeTruthy();
    expect(screen.getByText('Abandoned')).toBeTruthy();
  });

  it('toggles collapsed state when clicking abandoned header', () => {
    const abandoned = makeSession('s1', { status: 'ABANDONED' });
    renderWithState(<SessionSelector />, {
      appOverrides: { sessionList: [abandoned] },
    });
    const heading = screen.getByText(/Abandoned Sessions/);
    // Click to expand
    fireEvent.click(heading);
    expect(screen.getByText(/EUR\/USD/)).toBeTruthy();
    // Click to collapse again
    fireEvent.click(heading);
    expect(screen.queryByText('EUR/USD')).toBeNull();
  });
});

describe('SessionSelector — Session Ordering', () => {
  it('sorts sessions by startedAt descending within each group', () => {
    const older = makeSession('s1', {
      instrument: 'BTC/USD',
      startedAt: '2025-01-01T10:00:00Z',
      status: 'IN_PROGRESS',
    });
    const newer = makeSession('s2', {
      instrument: 'ETH/USD',
      startedAt: '2025-06-01T10:00:00Z',
      status: 'IN_PROGRESS',
    });
    renderWithState(<SessionSelector />, {
      appOverrides: { sessionList: [older, newer] },
    });
    // Both should be rendered; the newer one (ETH/USD) appears first in DOM
    const items = screen.getAllByText(/BTC\/USD|ETH\/USD/);
    expect(items[0].textContent).toContain('ETH/USD');
    expect(items[1].textContent).toContain('BTC/USD');
  });
});

describe('SessionSelector — Error Display', () => {
  it('shows existing error from state', () => {
    renderWithState(<SessionSelector />, {
      appOverrides: {
        lastOperation: {
          status: 'error',
          error: {
            code: 'SESSION_ALREADY_ACTIVE',
            message: 'test',
            displayMessage: 'An active session already exists for BTC/USD on H1.',
          },
        },
      },
    });
    // For session-selector view with no explicit appOverrides, the initial state
    // has lastOperation: null, so we need to check
    expect(screen.getByText(/BTC\/USD on H1/)).toBeTruthy();
  });

  it('dismisses error when dismiss button is clicked', () => {
    const { manager } = renderWithState(<SessionSelector />, {
      appOverrides: {
        lastOperation: {
          status: 'error',
          error: {
            code: 'SESSION_ALREADY_ACTIVE',
            message: 'test',
            displayMessage: 'An active session already exists.',
          },
        },
      },
    });
    const dismissButton = screen.getByText('Dismiss');
    fireEvent.click(dismissButton);
    // Check both manager state and DOM
    expect(manager.getApplicationState().lastOperation).toBeNull();
    expect(screen.queryByText(/An active session already exists/)).toBeNull();
  });
});
