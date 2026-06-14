import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SessionGroupView } from '../../components/sessions/SessionGroupView';
import type { SessionSummaryDTO } from '../../../application';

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

describe('SessionGroupView', () => {
  it('renders nothing when sessions array is empty', () => {
    const { container } = render(
      <SessionGroupView sessions={[]} groupBy="status" renderSessionCard={(s) => <div key={s.sessionId}>{s.instrument}</div>} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('groups sessions by status', () => {
    const sessions = [
      makeSession('s1', { instrument: 'EUR/USD', status: 'IN_PROGRESS' }),
      makeSession('s2', { instrument: 'BTC/USD', status: 'COMPLETED' }),
      makeSession('s3', { instrument: 'AAPL', status: 'ABANDONED' }),
    ];
    render(
      <SessionGroupView sessions={sessions} groupBy="status" renderSessionCard={(s) => <div key={s.sessionId}>{s.instrument}</div>} />,
    );
    expect(screen.getByText(/Active/)).toBeTruthy();
    expect(screen.getByText(/Completed/)).toBeTruthy();
    expect(screen.getByText(/Abandoned/)).toBeTruthy();
  });

  it('groups sessions by instrument', () => {
    const sessions = [
      makeSession('s1', { instrument: 'EUR/USD' }),
      makeSession('s2', { instrument: 'EUR/USD' }),
      makeSession('s3', { instrument: 'BTC/USD' }),
    ];
    render(
      <SessionGroupView sessions={sessions} groupBy="instrument" renderSessionCard={(s) => <div key={s.sessionId}>{s.instrument}</div>} />,
    );
    const eurMatches = screen.getAllByText(/EUR\/USD/);
    expect(eurMatches.length).toBe(3);
    const btcMatches = screen.getAllByText(/BTC\/USD/);
    expect(btcMatches.length).toBe(2);
  });

  it('groups sessions by timeframe', () => {
    const sessions = [
      makeSession('s1', { timeframe: 'H1' }),
      makeSession('s2', { timeframe: 'H1' }),
      makeSession('s3', { timeframe: 'D1' }),
    ];
    render(
      <SessionGroupView sessions={sessions} groupBy="timeframe" renderSessionCard={(s) => <div key={s.sessionId}>{s.instrument}</div>} />,
    );
    expect(screen.getByText(/H1 Sessions/)).toBeTruthy();
    expect(screen.getByText(/D1 Sessions/)).toBeTruthy();
  });

  it('groups sessions by date', () => {
    const today = new Date();
    const sessions = [
      makeSession('s1', { startedAt: today.toISOString() }),
      makeSession('s2', { startedAt: today.toISOString() }),
    ];
    render(
      <SessionGroupView sessions={sessions} groupBy="date" renderSessionCard={(s) => <div key={s.sessionId}>{s.instrument}</div>} />,
    );
    expect(screen.getByText(/Today/)).toBeTruthy();
  });

  it('shows correct counts in group headers', () => {
    const sessions = [
      makeSession('s1', { instrument: 'EUR/USD', status: 'IN_PROGRESS' }),
      makeSession('s2', { instrument: 'BTC/USD', status: 'COMPLETED' }),
    ];
    render(
      <SessionGroupView sessions={sessions} groupBy="status" renderSessionCard={(s) => <div key={s.sessionId}>{s.instrument}</div>} />,
    );
    expect(screen.getByText(/Active \(1\)/)).toBeTruthy();
    expect(screen.getByText(/Completed \(1\)/)).toBeTruthy();
  });

  it('renders session cards via renderSessionCard', () => {
    const sessions = [
      makeSession('s1', { instrument: 'XTZ/USD', status: 'IN_PROGRESS' }),
    ];
    render(
      <SessionGroupView sessions={sessions} groupBy="status" renderSessionCard={(s) => <div key={s.sessionId}>{s.instrument}</div>} />,
    );
    expect(screen.getByText('XTZ/USD')).toBeTruthy();
  });
});
