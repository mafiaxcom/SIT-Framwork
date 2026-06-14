import React from 'react';
import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithState } from './test-utils';
import { ScoreAnalyticsView } from '../components/analytics/ScoreAnalyticsView';
import type { ApplicationState } from '../../state';
import type { SessionSummaryDTO, SessionDTO, StepDTO, ScoreDTO } from '../../application';

describe('ScoreAnalyticsView', () => {
  const baseScore: ScoreDTO = {
    totalScore: 82,
    workflowComplianceScore: 85,
    stepCompletionQualityScore: 78,
    processAdherenceScore: 82,
    invalidationPenalty: 0,
    perStepScores: { htf_bias: 85, trade_entry: 70 },
    bucketLabel: 'Good',
    isFinal: true,
    scoredAt: '2025-06-13T10:00:00.000Z',
  };

  const step1: StepDTO = {
    stepId: 'htf_bias',
    title: 'HTF Bias',
    sequenceNumber: 1,
    status: 'COMPLETED',
    workflowCategory: 'analysis',
    startedAt: '2025-06-13T09:00:00.000Z',
    completedAt: '2025-06-13T09:15:00.000Z',
    inputs: {},
    outputs: {},
    validationResults: [
      { validationId: 'v1', stepId: 'htf_bias', passed: true, message: 'OK', severity: 'error' },
    ],
    isOptional: false,
    order: 1,
  };

  const step2: StepDTO = {
    stepId: 'trade_entry',
    title: 'Trade Entry',
    sequenceNumber: 11,
    status: 'COMPLETED',
    workflowCategory: 'execution',
    startedAt: '2025-06-13T09:30:00.000Z',
    completedAt: '2025-06-13T09:45:00.000Z',
    inputs: {},
    outputs: {},
    validationResults: [],
    isOptional: false,
    order: 11,
  };

  const activeSession: SessionDTO = {
    sessionId: 'session-1',
    instrument: 'EUR/USD',
    timeframe: 'H1',
    status: 'COMPLETED',
    createdBy: 'test-user',
    createdAt: '2025-06-13T09:00:00.000Z',
    startedAt: '2025-06-13T09:00:00.000Z',
    completedAt: '2025-06-13T10:00:00.000Z',
    abandonedAt: null,
    completedSteps: 13,
    totalSteps: 13,
    progressPercent: 100,
    currentStepId: null,
    isStarted: true,
    stepCount: 13,
    invalidationCount: 0,
    score: baseScore,
    journalEntries: [
      {
        journalId: 'j1',
        sessionId: 'session-1',
        sessionOutcome: 'Good session',
        processReflection: 'Followed process',
        emotionalState: 'Calm',
        whatWentWell: 'Stuck to plan',
        whatToImprove: 'Exit timing',
        keyLesson: 'Patience pays',
        createdAt: '2025-06-13T10:00:00.000Z',
      },
    ],
    steps: [step1, step2],
    validationResults: [
      { validationId: 'v1', stepId: 'htf_bias', passed: true, message: 'OK', severity: 'error' },
    ],
  };

  const sessionSummary1: SessionSummaryDTO = {
    sessionId: 'session-1',
    instrument: 'EUR/USD',
    timeframe: 'H1',
    status: 'COMPLETED',
    startedAt: '2025-06-13T09:00:00.000Z',
    completedSteps: 13,
    totalSteps: 13,
    progressPercent: 100,
    currentStepId: null,
    totalScore: 82,
    scoreBucketLabel: 'Good',
  };

  const sessionSummary2: SessionSummaryDTO = {
    sessionId: 'session-2',
    instrument: 'GBP/USD',
    timeframe: 'H1',
    status: 'COMPLETED',
    startedAt: '2025-06-12T09:00:00.000Z',
    completedSteps: 13,
    totalSteps: 13,
    progressPercent: 100,
    currentStepId: null,
    totalScore: 70,
    scoreBucketLabel: 'Satisfactory',
  };

  it('renders all analytics panels', () => {
    renderWithState(<ScoreAnalyticsView />, {
      appOverrides: {
        activeSession,
        sessionList: [sessionSummary1, sessionSummary2],
        scoring: { isComputing: false, currentScore: baseScore },
      },
      presOverrides: {
        navigation: { currentView: 'analytics', sidebarVisible: true },
      },
    });

    // Should render all panel headings
    expect(screen.getByText('Score Breakdown')).toBeTruthy();
    // "Workflow Compliance" appears as both a score bar label and a panel heading
    const wcElements = screen.getAllByText('Workflow Compliance');
    expect(wcElements.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Process Insights')).toBeTruthy();
    expect(screen.getByText('Score Trend')).toBeTruthy();
    expect(screen.getByText('Score Distribution')).toBeTruthy();
  });

  it('shows mandatory disclaimer', () => {
    renderWithState(<ScoreAnalyticsView />, {
      appOverrides: {
        activeSession,
        sessionList: [sessionSummary1],
        scoring: { isComputing: false, currentScore: baseScore },
      },
      presOverrides: {
        navigation: { currentView: 'analytics', sidebarVisible: true },
      },
    });

    expect(screen.getByTestId('analytics-disclaimer')).toBeTruthy();
    expect(screen.getByText(/NOT based on profit or loss/)).toBeTruthy();
  });

  it('shows back to review button', () => {
    renderWithState(<ScoreAnalyticsView />, {
      appOverrides: {
        activeSession,
        sessionList: [sessionSummary1],
        scoring: { isComputing: false, currentScore: baseScore },
      },
      presOverrides: {
        navigation: { currentView: 'analytics', sidebarVisible: true },
      },
    });

    expect(screen.getByText(/Back to Review/)).toBeTruthy();
  });
});
