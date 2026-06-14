import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SessionStatisticsPanel } from '../../components/sessions/SessionStatisticsPanel';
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

describe('SessionStatisticsPanel', () => {
  it('shows empty state when no sessions provided', () => {
    render(<SessionStatisticsPanel sessions={[]} />);
    expect(screen.getByText(/No session statistics available/)).toBeTruthy();
  });

  it('displays correct counts for mixed sessions', () => {
    const sessions = [
      makeSession('s1', { status: 'IN_PROGRESS' }),
      makeSession('s2', { status: 'IN_PROGRESS' }),
      makeSession('s3', { status: 'COMPLETED', totalScore: 85, scoreBucketLabel: 'GOOD' }),
      makeSession('s4', { status: 'ABANDONED' }),
    ];
    render(<SessionStatisticsPanel sessions={sessions} />);
    expect(screen.getByText('2')).toBeTruthy(); // In Progress count
    const ones = screen.getAllByText('1');
    expect(ones.length).toBe(2); // Completed count (1) and Dropped count (1)
    expect(screen.getByText('85')).toBeTruthy(); // Avg Score
  });

  it('shows N/A for avg score when no completed sessions have scores', () => {
    const sessions = [
      makeSession('s1', { status: 'IN_PROGRESS' }),
      makeSession('s2', { status: 'ABANDONED' }),
    ];
    render(<SessionStatisticsPanel sessions={sessions} />);
    expect(screen.getByText('N/A')).toBeTruthy();
  });

  it('shows correct avg score for multiple scored sessions', () => {
    const sessions = [
      makeSession('s1', { status: 'COMPLETED', totalScore: 80, scoreBucketLabel: 'GOOD' }),
      makeSession('s2', { status: 'COMPLETED', totalScore: 90, scoreBucketLabel: 'EXCELLENT' }),
    ];
    render(<SessionStatisticsPanel sessions={sessions} />);
    // (80 + 90) / 2 = 85
    expect(screen.getByText('85')).toBeTruthy();
  });

  it('shows correct labels for each stat', () => {
    const sessions = [makeSession('s1', { status: 'IN_PROGRESS' })];
    render(<SessionStatisticsPanel sessions={sessions} />);
    expect(screen.getByText('In Progress')).toBeTruthy();
    expect(screen.getByText('Completed')).toBeTruthy();
    expect(screen.getByText('Dropped')).toBeTruthy();
    expect(screen.getByText('Avg Score')).toBeTruthy();
  });
});
