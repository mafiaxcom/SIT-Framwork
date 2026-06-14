import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SessionReviewView } from '../components/SessionReviewView';
import type { SessionDTO, StepDTO, JournalDTO, ScoreDTO } from '../../application';
import { renderWithState } from './test-utils';

// ── Fixture Builders ─────────────────────────────────────

function makeStep(
  stepId: string,
  seq: number,
  status: string,
  overrides: Partial<StepDTO> = {},
): StepDTO {
  return {
    stepEntityId: `se_${stepId}`,
    sessionId: 's1',
    stepId,
    sequenceNumber: seq,
    status,
    inputs: status === 'COMPLETED' ? { instrument: 'EUR/USD', biasDirection: 'BULLISH' } : null,
    outputs: status === 'COMPLETED' ? { biasDirection: 'BULLISH' } : null,
    validationResults: [],
    startedAt: status !== 'LOCKED' ? '2025-01-01T10:00:00Z' : null,
    completedAt: status === 'COMPLETED' ? '2025-01-01T10:30:00Z' : null,
    invalidatedAt: status === 'INVALIDATED' ? '2025-01-01T11:00:00Z' : null,
    notes: null,
    title: stepId.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    ...overrides,
  };
}

function makeAllSteps(): StepDTO[] {
  return [
    makeStep('htf_bias', 1, 'COMPLETED'),
    makeStep('htf_poi', 2, 'COMPLETED'),
    makeStep('poi_contact', 3, 'COMPLETED'),
    makeStep('opposing_move', 4, 'COMPLETED'),
    makeStep('drop_to_m15_m30', 5, 'COMPLETED'),
    makeStep('floors_and_ceilings', 6, 'COMPLETED'),
    makeStep('structural_shift', 7, 'COMPLETED'),
    makeStep('break_confirmation', 8, 'COMPLETED'),
    makeStep('retest_confirmation', 9, 'COMPLETED'),
    makeStep('rejection_confirmation', 10, 'COMPLETED'),
    makeStep('trade_entry', 11, 'COMPLETED'),
    makeStep('scalp_vs_hold', 12, 'COMPLETED'),
    makeStep('journal_and_score', 13, 'COMPLETED'),
  ];
}

function makeSession(sessionOverrides: Partial<SessionDTO> = {}): SessionDTO {
  const steps = makeAllSteps();
  return {
    sessionId: 's1',
    instrument: 'EUR/USD',
    timeframe: 'H1',
    status: 'COMPLETED',
    startedAt: '2025-01-01T10:00:00Z',
    completedAt: '2025-01-01T12:00:00Z',
    abandonedAt: null,
    steps,
    currentStepNumber: 13,
    invalidationCount: 0,
    journalEntries: [],
    score: null,
    completedSteps: 13,
    totalSteps: 13,
    progressPercent: 100,
    ...sessionOverrides,
  };
}

// ── Tests ─────────────────────────────────────────────────

describe('SessionReviewView — Empty State', () => {
  it('shows empty state when no active session', () => {
    renderWithState(<SessionReviewView />, {
      appOverrides: { activeSession: null },
    });
    expect(screen.getByText('No Session Selected')).toBeTruthy();
  });
});

describe('SessionReviewView — Session Header', () => {
  it('renders instrument and timeframe', () => {
    const session = makeSession();
    renderWithState(<SessionReviewView />, {
      appOverrides: { activeSession: session },
    });
    expect(screen.getByText('EUR/USD — H1')).toBeTruthy();
  });

  it('shows Completed status badge', () => {
    const session = makeSession({ status: 'COMPLETED' });
    renderWithState(<SessionReviewView />, {
      appOverrides: { activeSession: session },
    });
    // "Completed" appears in both the status badge and the section header label
    expect(screen.getAllByText('Completed').length).toBeGreaterThanOrEqual(1);
  });

  it('shows Abandoned status badge', () => {
    const session = makeSession({
      status: 'ABANDONED',
      abandonedAt: '2025-01-01T11:00:00Z',
      completedAt: null,
    });
    renderWithState(<SessionReviewView />, {
      appOverrides: { activeSession: session },
    });
    // "Abandoned" appears in both the status badge and the section header label
    expect(screen.getAllByText('Abandoned').length).toBeGreaterThanOrEqual(1);
  });

  it('shows invalidation count', () => {
    const session = makeSession({ invalidationCount: 2 });
    renderWithState(<SessionReviewView />, {
      appOverrides: { activeSession: session },
    });
    expect(screen.getByText(/Invalidations: 2/)).toBeTruthy();
  });

  it('shows step progress', () => {
    const session = makeSession({ completedSteps: 13, totalSteps: 13 });
    renderWithState(<SessionReviewView />, {
      appOverrides: { activeSession: session },
    });
    expect(screen.getByText(/Steps: 13\/13/)).toBeTruthy();
  });
});

describe('SessionReviewView — Step Review', () => {
  it('renders all 13 steps', () => {
    const session = makeSession();
    renderWithState(<SessionReviewView />, {
      appOverrides: { activeSession: session },
    });
    expect(screen.getByText('Step 1: HTF Bias')).toBeTruthy();
    expect(screen.getByText('Step 13: Journal & Score')).toBeTruthy();
  });

  it('shows Done status for completed steps', () => {
    const session = makeSession();
    renderWithState(<SessionReviewView />, {
      appOverrides: { activeSession: session },
    });
    const doneBadges = screen.getAllByText('Done');
    expect(doneBadges.length).toBe(13);
  });

  it('shows Locked status for uncompleted steps in abandoned session', () => {
    const steps = [
      makeStep('htf_bias', 1, 'COMPLETED'),
      makeStep('htf_poi', 2, 'COMPLETED'),
      makeStep('poi_contact', 3, 'LOCKED'),
    ];
    const session = makeSession({
      status: 'ABANDONED',
      abandonedAt: '2025-01-01T11:00:00Z',
      completedAt: null,
      steps,
      completedSteps: 2,
      totalSteps: 13,
      progressPercent: 15,
    });
    renderWithState(<SessionReviewView />, {
      appOverrides: { activeSession: session },
    });
    expect(screen.getByText('Locked')).toBeTruthy();
    expect(screen.getByText('Not reached.')).toBeTruthy();
  });

  it('expand step detail on click for COMPLETED step', () => {
    const session = makeSession();
    renderWithState(<SessionReviewView />, {
      appOverrides: { activeSession: session },
    });
    // Click on step 1 to expand
    fireEvent.click(screen.getByText('Step 1: HTF Bias'));
    // The detail panel should appear
    expect(screen.getByTestId('review-step-detail-htf_bias')).toBeTruthy();
    // Inputs should be visible (from the fixture)
    expect(screen.getByText('Instrument:')).toBeTruthy();
  });

  it('collapse step detail on second click', () => {
    const session = makeSession();
    renderWithState(<SessionReviewView />, {
      appOverrides: { activeSession: session },
    });
    // Click to expand
    fireEvent.click(screen.getByText('Step 1: HTF Bias'));
    expect(screen.getByTestId('review-step-detail-htf_bias')).toBeTruthy();
    // Click again to collapse
    fireEvent.click(screen.getByText('Step 1: HTF Bias'));
    expect(screen.queryByTestId('review-step-detail-htf_bias')).toBeNull();
  });

  it('shows invalidation note for INVALIDATED steps', () => {
    const steps = [
      makeStep('htf_bias', 1, 'COMPLETED'),
      makeStep('htf_poi', 2, 'INVALIDATED'),
    ];
    const session = makeSession({ steps, completedSteps: 1, progressPercent: 8 });
    renderWithState(<SessionReviewView />, {
      appOverrides: { activeSession: session },
    });
    expect(screen.getByText(/This step was invalidated during the session/)).toBeTruthy();
    expect(screen.getAllByText('Invalidated').length).toBeGreaterThanOrEqual(1);
  });

  it('does not expand LOCKED steps', () => {
    const steps = [
      makeStep('htf_bias', 1, 'COMPLETED'),
      makeStep('htf_poi', 2, 'LOCKED'),
    ];
    const session = makeSession({
      status: 'ABANDONED',
      abandonedAt: '2025-01-01T11:00:00Z',
      completedAt: null,
      steps,
      completedSteps: 1,
    });
    renderWithState(<SessionReviewView />, {
      appOverrides: { activeSession: session },
    });
    // Click on LOCKED step — should not expand
    fireEvent.click(screen.getByText('Step 2: HTF POI'));
    expect(screen.queryByTestId('review-step-detail-htf_poi')).toBeNull();
  });

  it('shows step detail inputs and outputs', () => {
    const session = makeSession();
    renderWithState(<SessionReviewView />, {
      appOverrides: { activeSession: session },
    });
    fireEvent.click(screen.getByText('Step 1: HTF Bias'));
    expect(screen.getByText('Inputs')).toBeTruthy();
    expect(screen.getByText('Outputs')).toBeTruthy();
    // Should show EUR/USD from inputs
    expect(screen.getByText('EUR/USD')).toBeTruthy();
  });
});

describe('SessionReviewView — Journal Section', () => {
  it('shows no journal message for abandoned sessions', () => {
    const session = makeSession({
      status: 'ABANDONED',
      completedAt: null,
      abandonedAt: '2025-01-01T11:00:00Z',
      journalEntries: [],
    });
    renderWithState(<SessionReviewView />, {
      appOverrides: { activeSession: session },
    });
    expect(screen.getByText(/No journal entry/)).toBeTruthy();
  });

  it('renders journal when available', () => {
    const journal: JournalDTO = {
      journalId: 'j1',
      sessionId: 's1',
      sessionOutcome: 'PROCESS_FOLLOWED_NO_TRADE_TAKEN',
      processReflection: 'Good process discipline',
      emotionalState: null,
      whatWentWell: 'Stayed disciplined',
      whatToImprove: 'Could enter earlier',
      keyLesson: 'Patience is key',
      createdAt: '2025-01-01T12:00:00Z',
    };
    const session = makeSession({ journalEntries: [journal] });
    renderWithState(<SessionReviewView />, {
      appOverrides: { activeSession: session },
    });
    expect(screen.getByText('Good process discipline')).toBeTruthy();
    expect(screen.getByText('Process Followed, No Trade Taken')).toBeTruthy();
  });
});

describe('SessionReviewView — Actions', () => {
  it('renders Back to Sessions button', () => {
    const session = makeSession();
    renderWithState(<SessionReviewView />, {
      appOverrides: { activeSession: session },
    });
    expect(screen.getByText('Back to Sessions')).toBeTruthy();
  });

  it('renders New Session button', () => {
    const session = makeSession();
    renderWithState(<SessionReviewView />, {
      appOverrides: { activeSession: session },
    });
    expect(screen.getByText('New Session')).toBeTruthy();
  });
});
