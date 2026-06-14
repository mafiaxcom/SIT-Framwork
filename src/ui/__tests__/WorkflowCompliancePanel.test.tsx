import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WorkflowCompliancePanel } from '../components/analytics/WorkflowCompliancePanel';
import type { ScoreDTO } from '../../application';

describe('WorkflowCompliancePanel', () => {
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

  it('shows step coverage count', () => {
    render(
      <WorkflowCompliancePanel
        score={baseScore}
        completedSteps={10}
        totalSteps={13}
        sessionStatus="COMPLETED"
      />,
    );
    expect(screen.getByText(/10 \/ 13/)).toBeTruthy();
  });

  it('shows session status as Completed', () => {
    render(
      <WorkflowCompliancePanel
        score={baseScore}
        completedSteps={13}
        totalSteps={13}
        sessionStatus="COMPLETED"
      />,
    );
    expect(screen.getByText('Completed')).toBeTruthy();
  });

  it('shows session status as Abandoned', () => {
    render(
      <WorkflowCompliancePanel
        score={baseScore}
        completedSteps={5}
        totalSteps={13}
        sessionStatus="ABANDONED"
      />,
    );
    expect(screen.getByText('Abandoned')).toBeTruthy();
  });

  it('shows compliance score bar when score is provided', () => {
    render(
      <WorkflowCompliancePanel
        score={baseScore}
        completedSteps={10}
        totalSteps={13}
        sessionStatus="COMPLETED"
      />,
    );
    expect(screen.getByText('Compliance Score')).toBeTruthy();
    expect(screen.getByText('80')).toBeTruthy();
  });

  it('shows empty state when score is null', () => {
    render(
      <WorkflowCompliancePanel
        score={null}
        completedSteps={0}
        totalSteps={13}
        sessionStatus="IN_PROGRESS"
      />,
    );
    expect(screen.getByText(/Compliance score not available/i)).toBeTruthy();
  });
});
