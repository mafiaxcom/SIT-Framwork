import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ScoreBreakdownPanel } from '../components/analytics/ScoreBreakdownPanel';
import type { ScoreDTO } from '../../application';

describe('ScoreBreakdownPanel', () => {
  const baseScore: ScoreDTO = {
    totalScore: 82,
    workflowComplianceScore: 85,
    stepCompletionQualityScore: 78,
    processAdherenceScore: 82,
    invalidationPenalty: 0,
    perStepScores: {},
    bucketLabel: 'Good',
    isFinal: true,
    scoredAt: '2025-06-13T10:00:00.000Z',
  };

  it('shows empty state when score is null', () => {
    render(<ScoreBreakdownPanel score={null} />);
    expect(screen.getByText('Score Breakdown')).toBeTruthy();
    expect(screen.getByText(/No score data available/i)).toBeTruthy();
  });

  it('renders total score prominently', () => {
    render(<ScoreBreakdownPanel score={baseScore} />);
    expect(screen.getAllByText(/82/).length).toBeGreaterThanOrEqual(1);
  });

  it('shows all three component score labels', () => {
    render(<ScoreBreakdownPanel score={baseScore} />);
    expect(screen.getByText('Workflow Compliance')).toBeTruthy();
    expect(screen.getByText('Step Quality')).toBeTruthy();
    expect(screen.getByText('Process Adherence')).toBeTruthy();
  });

  it('shows bucket label', () => {
    render(<ScoreBreakdownPanel score={baseScore} />);
    expect(screen.getByText(/Good/)).toBeTruthy();
  });

  it('shows invalidation penalty when present', () => {
    const withPenalty: ScoreDTO = {
      ...baseScore,
      invalidationPenalty: 15,
      totalScore: 65,
    };
    render(<ScoreBreakdownPanel score={withPenalty} />);
    expect(screen.getByText(/Invalidation Penalty: -15/)).toBeTruthy();
  });

  it('hides invalidation penalty when zero', () => {
    render(<ScoreBreakdownPanel score={baseScore} />);
    expect(screen.queryByText(/Invalidation Penalty/)).toBeNull();
  });

  it('shows Final Score label when isFinal is true', () => {
    render(<ScoreBreakdownPanel score={baseScore} />);
    expect(screen.getByText(/Final Score/)).toBeTruthy();
  });

  it('shows Provisional Score label when isFinal is false', () => {
    const provisional: ScoreDTO = { ...baseScore, isFinal: false };
    render(<ScoreBreakdownPanel score={provisional} />);
    expect(screen.getByText(/Provisional Score/)).toBeTruthy();
  });
});
