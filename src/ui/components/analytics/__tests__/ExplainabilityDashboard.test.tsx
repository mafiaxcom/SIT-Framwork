import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ExplainabilityDashboard } from '../ExplainabilityDashboard';
import type { ExplainabilityDashboardProps } from '../ExplainabilityDashboard';

describe('ExplainabilityDashboard', () => {
  const defaultProps: ExplainabilityDashboardProps = {
    evidenceTrails: [
      {
        targetId: 'trail-1',
        targetDescription: 'Archetype DISCIPLINED_WAITER evidence for session s1',
        links: [
          { sessionId: 'session-001', description: 'Session has a waiting state', category: 'ARCHETYPE' },
          { sessionId: 'session-001', description: 'Waiting phase entered', category: 'WAITING' },
        ],
        uniqueSessionCount: 1,
      },
    ],
    provenanceRecords: [
      {
        insightId: 'INSIGHT-ADHERENCE-1',
        insightTitle: 'Overall Process Adherence',
        sourceEngine: 'ProcessAdherenceAnalytics',
        rulePath: 'ADHERENCE::aggregate',
        evidenceInputs: [
          'Phase adherence computed from 5 sessions',
          'Adherence scores from session reviews',
        ],
      },
    ],
    replayIntegrity: {
      status: 'INTACT',
      moduleResults: [
        { moduleName: 'ArchetypeEngine', isDeterministic: true, matchCount: 3, mismatchCount: 0 },
        { moduleName: 'AdherenceEngine', isDeterministic: true, matchCount: 5, mismatchCount: 0 },
      ],
      totalComparisons: 8,
      totalMismatches: 0,
    },
    populationObservatory: {
      populationSize: 20,
      sessionCompletionRate: 75,
      invalidationRate: 30,
      recoveryRate: 80,
      averageAdherenceScore: 72.5,
      phaseCompletion: [
        { phase: 'PLANNING', completionRate: 100, sessionsReached: 20, sessionsCompleted: 20 },
        { phase: 'EXECUTION', completionRate: 60, sessionsReached: 15, sessionsCompleted: 9 },
      ],
      archetypeDistribution: [
        { archetypeId: 'DISCIPLINED_WAITER', label: 'Disciplined Waiter', percentage: 40 },
      ],
    },
  };

  it('renders evidence trace section', () => {
    render(<ExplainabilityDashboard {...defaultProps} />);
    expect(screen.getByText('Evidence Trace')).toBeTruthy();
    expect(screen.getByText(/Session has a waiting state/)).toBeTruthy();
    expect(screen.getByText(/Waiting phase entered/)).toBeTruthy();
  });

  it('renders provenance section', () => {
    render(<ExplainabilityDashboard {...defaultProps} />);
    expect(screen.getByText('Provenance')).toBeTruthy();
    expect(screen.getByText('Overall Process Adherence')).toBeTruthy();
    expect(screen.getByText('ProcessAdherenceAnalytics')).toBeTruthy();
    expect(screen.getByText(/Rule: ADHERENCE::aggregate/)).toBeTruthy();
    expect(screen.getByText(/Phase adherence computed from 5 sessions/)).toBeTruthy();
  });

  it('renders replay integrity section', () => {
    render(<ExplainabilityDashboard {...defaultProps} />);
    expect(screen.getByText('Replay Integrity')).toBeTruthy();
    expect(screen.getByText('✓ Intact')).toBeTruthy();
    expect(screen.getByText('Total Comparisons')).toBeTruthy();
    expect(screen.getByText('8')).toBeTruthy();
    expect(screen.getByText('ArchetypeEngine')).toBeTruthy();
    expect(screen.getByText('AdherenceEngine')).toBeTruthy();
  });

  it('renders population observatory section', () => {
    render(<ExplainabilityDashboard {...defaultProps} />);
    expect(screen.getByText('Population Observatory')).toBeTruthy();
    expect(screen.getByText('20')).toBeTruthy(); // population size
    expect(screen.getByText('75%')).toBeTruthy(); // completion rate
    expect(screen.getByText('30%')).toBeTruthy(); // invalidation rate
    expect(screen.getByText('80%')).toBeTruthy(); // recovery rate
    expect(screen.getByText('72.5')).toBeTruthy(); // avg adherence
    expect(screen.getByText('Disciplined Waiter')).toBeTruthy();
    expect(screen.getByText('40%')).toBeTruthy();
  });

  it('renders read-only banner', () => {
    render(<ExplainabilityDashboard {...defaultProps} />);
    expect(screen.getByText('Explainability Dashboard — Read Only · No Recommendations')).toBeTruthy();
  });

  it('has accessible region role', () => {
    render(<ExplainabilityDashboard {...defaultProps} />);
    expect(screen.getByRole('region', { name: 'Explainability Dashboard' })).toBeTruthy();
  });

  it('shows empty states when no data provided', () => {
    const emptyProps: ExplainabilityDashboardProps = {
      evidenceTrails: [],
      provenanceRecords: [],
      replayIntegrity: null,
      populationObservatory: null,
    };
    render(<ExplainabilityDashboard {...emptyProps} />);
    expect(screen.getByText('No evidence trail data available.')).toBeTruthy();
    expect(screen.getByText('No provenance data available.')).toBeTruthy();
    expect(screen.getByText('No replay integrity data available.')).toBeTruthy();
    expect(screen.getByText('No population observatory data available.')).toBeTruthy();
  });

  it('shows drift status when replay has mismatches', () => {
    const driftProps: ExplainabilityDashboardProps = {
      ...defaultProps,
      replayIntegrity: {
        status: 'DRIFT_DETECTED',
        moduleResults: [
          { moduleName: 'Engine', isDeterministic: false, matchCount: 2, mismatchCount: 1 },
        ],
        totalComparisons: 3,
        totalMismatches: 1,
      },
    };
    render(<ExplainabilityDashboard {...driftProps} />);
    expect(screen.getByText('⚠ Drift Detected')).toBeTruthy();
  });

  it('shows no recommendations or coaching text', () => {
    render(<ExplainabilityDashboard {...defaultProps} />);
    expect(screen.queryByText(/coaching/i)).toBeNull();
    expect(screen.queryByText(/should |consider |try /i)).toBeNull();
  });
});
