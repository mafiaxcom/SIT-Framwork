import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ScoreBucketSummary } from '../components/analytics/ScoreBucketSummary';
import type { SessionSummaryDTO } from '../../application';

describe('ScoreBucketSummary', () => {
  const makeScoredSession = (id: string, score: number): SessionSummaryDTO => ({
    sessionId: id,
    instrument: 'EUR/USD',
    timeframe: 'H1',
    status: 'COMPLETED',
    startedAt: new Date().toISOString(),
    completedSteps: 13,
    totalSteps: 13,
    progressPercent: 100,
    currentStepId: null,
    totalScore: score,
    scoreBucketLabel: null,
  });

  it('shows empty state when no sessions', () => {
    render(<ScoreBucketSummary sessions={[]} />);
    expect(screen.getByText(/No scored sessions available/i)).toBeTruthy();
  });

  it('displays all five bucket labels', () => {
    const sessions: SessionSummaryDTO[] = [
      makeScoredSession('s1', 95), // Excellent
      makeScoredSession('s2', 80), // Good
      makeScoredSession('s3', 60), // Satisfactory
      makeScoredSession('s4', 35), // Needs Work
      makeScoredSession('s5', 15), // Review Required
    ];
    render(<ScoreBucketSummary sessions={sessions} />);
    expect(screen.getByText('Excellent')).toBeTruthy();
    expect(screen.getByText('Good')).toBeTruthy();
    expect(screen.getByText('Satisfactory')).toBeTruthy();
    expect(screen.getByText('Needs Work')).toBeTruthy();
    expect(screen.getByText('Review Required')).toBeTruthy();
  });

  it('shows correct count per bucket', () => {
    const sessions = [
      makeScoredSession('s1', 95),
      makeScoredSession('s2', 92),
      makeScoredSession('s3', 80),
      makeScoredSession('s4', 60),
    ];
    render(<ScoreBucketSummary sessions={sessions} />);
    // "2 (50%)" appears next to Excellent — the text is spread across elements
    const countEl = screen.getByText((content) => content.includes('2') && content.includes('50'));
    expect(countEl).toBeTruthy();
  });

  it('shows total scored sessions count', () => {
    const sessions = [makeScoredSession('s1', 80), makeScoredSession('s2', 70)];
    render(<ScoreBucketSummary sessions={sessions} />);
    expect(screen.getByText(/Based on 2 scored sessions/)).toBeTruthy();
  });
});
