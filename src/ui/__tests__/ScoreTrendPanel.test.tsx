import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ScoreTrendPanel } from '../components/analytics/ScoreTrendPanel';
import type { SessionSummaryDTO } from '../../application';

describe('ScoreTrendPanel', () => {
  const makeSession = (
    id: string,
    score: number,
    status: string,
    dateOffset: number,
    bucket?: string,
  ): SessionSummaryDTO => ({
    sessionId: id,
    instrument: 'EUR/USD',
    timeframe: 'H1',
    status,
    startedAt: new Date(2025, 5, 13 - dateOffset).toISOString(),
    completedSteps: 13,
    totalSteps: 13,
    progressPercent: 100,
    currentStepId: null,
    totalScore: score,
    scoreBucketLabel: bucket ?? null,
  });

  it('shows empty state when no sessions have scores', () => {
    render(<ScoreTrendPanel sessions={[]} />);
    expect(screen.getByText(/No completed sessions with scores/i)).toBeTruthy();
  });

  it('renders trend bars for scored sessions', () => {
    const sessions = [
      makeSession('s1', 85, 'COMPLETED', 0, 'Good'),
      makeSession('s2', 70, 'COMPLETED', 1, 'Satisfactory'),
    ];
    render(<ScoreTrendPanel sessions={sessions} />);
    expect(screen.getByText('85')).toBeTruthy();
    expect(screen.getByText('70')).toBeTruthy();
  });

  it('filters out sessions without scores', () => {
    const sessions = [
      makeSession('s1', 85, 'COMPLETED', 0, 'Good'),
      {
        sessionId: 's2',
        instrument: 'EUR/USD',
        timeframe: 'H1',
        status: 'COMPLETED',
        startedAt: new Date(2025, 5, 12).toISOString(),
        completedSteps: 13,
        totalSteps: 13,
        progressPercent: 100,
        currentStepId: null,
        totalScore: null,
        scoreBucketLabel: null,
      },
    ];
    render(<ScoreTrendPanel sessions={sessions} />);
    expect(screen.getByText('85')).toBeTruthy();
  });

  it('shows toggle buttons', () => {
    const sessions = Array.from({ length: 12 }, (_, i) =>
      makeSession(`s${i}`, 50 + i, 'COMPLETED', i, 'Satisfactory'),
    );
    render(<ScoreTrendPanel sessions={sessions} />);
    expect(screen.getByText('Last 5')).toBeTruthy();
    expect(screen.getByText('Last 10')).toBeTruthy();
    expect(screen.getByText('All')).toBeTruthy();
  });

  it('shows session summary with count', () => {
    const sessions = [
      makeSession('s1', 85, 'COMPLETED', 0, 'Good'),
      makeSession('s2', 70, 'COMPLETED', 1, 'Satisfactory'),
    ];
    render(<ScoreTrendPanel sessions={sessions} />);
    expect(screen.getByText(/2 completed sessions/)).toBeTruthy();
  });
});
