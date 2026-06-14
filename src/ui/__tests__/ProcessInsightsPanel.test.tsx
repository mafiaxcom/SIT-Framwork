import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ProcessInsightsPanel } from '../components/analytics/ProcessInsightsPanel';
import type { ScoreDTO, ValidationResultDTO } from '../../application';

describe('ProcessInsightsPanel', () => {
  const baseScore: ScoreDTO = {
    totalScore: 75,
    workflowComplianceScore: 80,
    stepCompletionQualityScore: 70,
    processAdherenceScore: 75,
    invalidationPenalty: 0,
    perStepScores: {},
    bucketLabel: 'Satisfactory',
    isFinal: true,
    scoredAt: '2025-06-13T10:00:00.000Z',
  };

  const emptyValidation: ValidationResultDTO[] = [];

  it('shows validation check counts', () => {
    const validations: ValidationResultDTO[] = [
      { validationId: 'v1', stepId: 'htf_bias', passed: true, message: 'OK', severity: 'error' },
      { validationId: 'v2', stepId: 'htf_bias', passed: false, message: 'Fail', severity: 'error' },
    ];
    render(
      <ProcessInsightsPanel
        score={baseScore}
        validationResults={validations}
        journalEntryCount={1}
        invalidationCount={0}
      />,
    );
    expect(screen.getByText(/1 passed, 1 failed/)).toBeTruthy();
  });

  it('shows zero validation checks when none exist', () => {
    render(
      <ProcessInsightsPanel
        score={baseScore}
        validationResults={emptyValidation}
        journalEntryCount={0}
        invalidationCount={0}
      />,
    );
    expect(screen.getByText(/0 passed, 0 failed/)).toBeTruthy();
  });

  it('shows invalidation count', () => {
    render(
      <ProcessInsightsPanel
        score={baseScore}
        validationResults={emptyValidation}
        journalEntryCount={0}
        invalidationCount={3}
      />,
    );
    expect(screen.getByText('3')).toBeTruthy();
  });

  it('shows invalidation penalty when present', () => {
    const withPenalty: ScoreDTO = { ...baseScore, invalidationPenalty: 20 };
    render(
      <ProcessInsightsPanel
        score={withPenalty}
        validationResults={emptyValidation}
        journalEntryCount={0}
        invalidationCount={2}
      />,
    );
    expect(screen.getByText(/Invalidation Penalty/)).toBeTruthy();
    expect(screen.getByText(/-20 points/)).toBeTruthy();
  });

  it('shows journal entry count', () => {
    render(
      <ProcessInsightsPanel
        score={baseScore}
        validationResults={emptyValidation}
        journalEntryCount={2}
        invalidationCount={0}
      />,
    );
    expect(screen.getByText('Journal Entries')).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
  });

  it('shows per-step quality scores with step labels', () => {
    const withStepScores: ScoreDTO = {
      ...baseScore,
      perStepScores: { htf_bias: 85, trade_entry: 70 },
    };
    render(
      <ProcessInsightsPanel
        score={withStepScores}
        validationResults={emptyValidation}
        journalEntryCount={0}
        invalidationCount={0}
      />,
    );
    expect(screen.getByText('HTF Bias')).toBeTruthy();
    expect(screen.getByText('Trade Entry')).toBeTruthy();
    expect(screen.getByText('85')).toBeTruthy();
    expect(screen.getByText('70')).toBeTruthy();
  });

  it('shows empty state when no per-step scores', () => {
    render(
      <ProcessInsightsPanel
        score={baseScore}
        validationResults={emptyValidation}
        journalEntryCount={0}
        invalidationCount={0}
      />,
    );
    expect(screen.getByText(/Per-step quality scores not available/i)).toBeTruthy();
  });
});
