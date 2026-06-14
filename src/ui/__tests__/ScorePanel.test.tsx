import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ScorePanel } from '../components/ScorePanel';
import type { ScoreDTO } from '../../application';

describe('ScorePanel', () => {
  it('shows placeholder when score is null', () => {
    render(<ScorePanel score={null} />);
    expect(screen.getByText(/Score will be available/i)).toBeTruthy();
  });

  it('renders total score prominently', () => {
    const score: ScoreDTO = {
      sessionId: 's1',
      totalScore: 85,
      workflowComplianceScore: 90,
      stepCompletionQualityScore: 80,
      processAdherenceScore: 85,
      invalidationPenalty: 0,
      perStepScores: {},
      scoredAt: new Date().toISOString(),
      bucketLabel: 'GOOD',
      isFinal: true,
    };

    render(<ScorePanel score={score} />);
    // getByText('85') matches both the total score and the "Process Adherence" bar
    expect(screen.getAllByText('85')[0]).toBeTruthy();
    // Component calls getScoreBucketLabel(85) → 'Good' (case-sensitive)
    expect(screen.getByText('Good')).toBeTruthy();
  });

  it('shows invalidation penalty when present', () => {
    const score: ScoreDTO = {
      sessionId: 's1',
      totalScore: 65,
      workflowComplianceScore: 70,
      stepCompletionQualityScore: 80,
      processAdherenceScore: 60,
      invalidationPenalty: 15,
      perStepScores: {},
      scoredAt: new Date().toISOString(),
      bucketLabel: 'FAIR',
      isFinal: true,
    };

    render(<ScorePanel score={score} />);
    expect(screen.getByText(/Invalidation Penalty: -15/)).toBeTruthy();
  });

  it('renders component score bars', () => {
    const score: ScoreDTO = {
      sessionId: 's1',
      totalScore: 75,
      workflowComplianceScore: 80,
      stepCompletionQualityScore: 70,
      processAdherenceScore: 75,
      invalidationPenalty: 0,
      perStepScores: {},
      scoredAt: new Date().toISOString(),
      bucketLabel: 'GOOD',
      isFinal: true,
    };

    render(<ScorePanel score={score} />);
    expect(screen.getByText('Workflow Compliance')).toBeTruthy();
    expect(screen.getByText('Step Quality')).toBeTruthy();
    expect(screen.getByText('Process Adherence')).toBeTruthy();
  });

  it('renders per-step scores when available', () => {
    const score: ScoreDTO = {
      sessionId: 's1',
      totalScore: 80,
      workflowComplianceScore: 80,
      stepCompletionQualityScore: 80,
      processAdherenceScore: 80,
      invalidationPenalty: 0,
      perStepScores: {
        htf_bias: 85,
        trade_entry: 75,
      },
      scoredAt: new Date().toISOString(),
      bucketLabel: 'GOOD',
      isFinal: true,
    };

    render(<ScorePanel score={score} />);
    expect(screen.getByText('htf bias')).toBeTruthy();
    expect(screen.getByText('trade entry')).toBeTruthy();
  });

  it('shows mandatory disclaimer text', () => {
    const score: ScoreDTO = {
      sessionId: 's1',
      totalScore: 80,
      workflowComplianceScore: 80,
      stepCompletionQualityScore: 80,
      processAdherenceScore: 80,
      invalidationPenalty: 0,
      perStepScores: {},
      scoredAt: new Date().toISOString(),
      bucketLabel: 'GOOD',
      isFinal: true,
    };

    render(<ScorePanel score={score} />);
    expect(screen.getByTestId('score-disclaimer')).toBeTruthy();
    expect(screen.getByText(/NOT based on profit or loss/)).toBeTruthy();
  });

  it('hides final label by default', () => {
    const score: ScoreDTO = {
      sessionId: 's1',
      totalScore: 80,
      workflowComplianceScore: 80,
      stepCompletionQualityScore: 80,
      processAdherenceScore: 80,
      invalidationPenalty: 0,
      perStepScores: {},
      scoredAt: new Date().toISOString(),
      bucketLabel: 'GOOD',
      isFinal: true,
    };

    render(<ScorePanel score={score} />);
    expect(screen.queryByText(/Final Score/)).toBeNull();
    expect(screen.queryByText(/Provisional Score/)).toBeNull();
  });

  it('shows Final Score label when showFinalLabel is true and isFinal is true', () => {
    const score: ScoreDTO = {
      sessionId: 's1',
      totalScore: 80,
      workflowComplianceScore: 80,
      stepCompletionQualityScore: 80,
      processAdherenceScore: 80,
      invalidationPenalty: 0,
      perStepScores: {},
      scoredAt: new Date().toISOString(),
      bucketLabel: 'GOOD',
      isFinal: true,
    };

    render(<ScorePanel score={score} showFinalLabel />);
    expect(screen.getByText('Final Score')).toBeTruthy();
  });

  it('shows Provisional Score label when showFinalLabel is true and isFinal is false', () => {
    const score: ScoreDTO = {
      sessionId: 's1',
      totalScore: 65,
      workflowComplianceScore: 70,
      stepCompletionQualityScore: 60,
      processAdherenceScore: 65,
      invalidationPenalty: 0,
      perStepScores: {},
      scoredAt: new Date().toISOString(),
      bucketLabel: 'FAIR',
      isFinal: false,
    };

    render(<ScorePanel score={score} showFinalLabel />);
    expect(screen.getByText('Provisional Score')).toBeTruthy();
  });
});
