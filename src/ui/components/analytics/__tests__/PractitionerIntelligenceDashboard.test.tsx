import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PractitionerIntelligenceDashboard } from '../PractitionerIntelligenceDashboard';
import type {
  PractitionerIntelligenceDashboardProps,
} from '../PractitionerIntelligenceDashboard';

describe('PractitionerIntelligenceDashboard', () => {
  const defaultProps: PractitionerIntelligenceDashboardProps = {
    archetypeCounts: [
      { archetypeId: 'DISCIPLINED_WAITER', label: 'Disciplined Waiter', count: 5, percentage: 25 },
      { archetypeId: 'PREMATURE_EXECUTOR', label: 'Premature Executor', count: 3, percentage: 15 },
      { archetypeId: 'VALIDATION_HEAVY_PRACTITIONER', label: 'Validation-Heavy Practitioner', count: 2, percentage: 10 },
    ],
    commonPaths: [
      { path: ['PLANNING', 'WAITING', 'EXECUTION'], count: 8, percentage: 40, exampleSessionIds: ['s1', 's2'] },
      { path: ['PLANNING', 'EXECUTION'], count: 5, percentage: 25, exampleSessionIds: ['s3'] },
    ],
    uniquePathCount: 4,
    progressionCurves: [
      { metric: 'Adherence', firstHalfAverage: 60, secondHalfAverage: 75, direction: 'improving', changeMagnitude: 15, snapshotCount: 10 },
      { metric: 'Validation', firstHalfAverage: 30, secondHalfAverage: 25, direction: 'declining', changeMagnitude: 5, snapshotCount: 10 },
    ],
    stageStability: [
      { phase: 'PLANNING', reachRate: 100, completionRate: 85, stabilityScore: 0.9 },
      { phase: 'WAITING', reachRate: 70, completionRate: 60, stabilityScore: 0.7 },
    ],
    strugglePoints: [
      { element: 'EXECUTION', description: 'Frequent round-trips from execution', affectedSessions: 4, percentage: 20 },
    ],
    overallVarianceScore: 0.72,
    evidence: [
      { archetypeId: 'DISCIPLINED_WAITER', fact: 'Session consistently waited for POI confirmation before planning', sessionId: 'session-001' },
      { archetypeId: 'PREMATURE_EXECUTOR', fact: 'Session transitioned to execution without waiting state', sessionId: 'session-002' },
    ],
  };

  it('renders archetypes section', () => {
    render(<PractitionerIntelligenceDashboard {...defaultProps} />);
    expect(screen.getByText('Active Practitioner Archetypes')).toBeTruthy();
    expect(screen.getByText('Disciplined Waiter')).toBeTruthy();
    expect(screen.getByText('5 (25%)')).toBeTruthy();
    expect(screen.getByText('Premature Executor')).toBeTruthy();
    expect(screen.getByText('3 (15%)')).toBeTruthy();
  });

  it('renders workflow paths section', () => {
    render(<PractitionerIntelligenceDashboard {...defaultProps} />);
    expect(screen.getByText('Workflow Paths')).toBeTruthy();
    expect(screen.getByText(/2 common paths observed/)).toBeTruthy();
    expect(screen.getByText('8 sessions (40%)')).toBeTruthy();
    expect(screen.getByText('5 sessions (25%)')).toBeTruthy();
  });

  it('renders progression section', () => {
    render(<PractitionerIntelligenceDashboard {...defaultProps} />);
    expect(screen.getByText('Progression')).toBeTruthy();
    expect(screen.getByText('Adherence')).toBeTruthy();
    expect(screen.getByText('Validation')).toBeTruthy();
    expect(screen.getAllByText('Improving').length).toBe(1);
    expect(screen.getAllByText('Declining').length).toBe(1);
  });

  it('renders stability section', () => {
    render(<PractitionerIntelligenceDashboard {...defaultProps} />);
    expect(screen.getByText('Mentor Framework Stability')).toBeTruthy();
    expect(screen.getByText('Overall Variance Score')).toBeTruthy();
    expect(screen.getByText('0.72')).toBeTruthy();
    expect(screen.getByText('100% reach · 85% complete · σ=0.9')).toBeTruthy();
    expect(screen.getByText('70% reach · 60% complete · σ=0.7')).toBeTruthy();
  });

  it('renders struggle points', () => {
    render(<PractitionerIntelligenceDashboard {...defaultProps} />);
    expect(screen.getByText('Struggle Points')).toBeTruthy();
    expect(screen.getByText('EXECUTION')).toBeTruthy();
    expect(screen.getByText('4 sessions (20%)')).toBeTruthy();
  });

  it('renders evidence section', () => {
    render(<PractitionerIntelligenceDashboard {...defaultProps} />);
    expect(screen.getByText('Supporting Evidence')).toBeTruthy();
    expect(screen.getByText(/Session consistently waited for POI confirmation before planning/)).toBeTruthy();
    expect(screen.getByText(/Session transitioned to execution without waiting state/)).toBeTruthy();
  });

  it('renders read-only banner', () => {
    render(<PractitionerIntelligenceDashboard {...defaultProps} />);
    expect(screen.getByText('Practitioner Intelligence — Read Only · No Recommendations')).toBeTruthy();
  });

  it('has accessible region role', () => {
    render(<PractitionerIntelligenceDashboard {...defaultProps} />);
    expect(screen.getByRole('region', { name: 'Practitioner Intelligence Dashboard' })).toBeTruthy();
  });

  it('shows empty states when no data provided', () => {
    const emptyProps: PractitionerIntelligenceDashboardProps = {
      archetypeCounts: [],
      commonPaths: [],
      uniquePathCount: 0,
      progressionCurves: [],
      stageStability: [],
      strugglePoints: [],
      overallVarianceScore: 0,
      evidence: [],
    };
    render(<PractitionerIntelligenceDashboard {...emptyProps} />);
    expect(screen.getByText('No archetype data available.')).toBeTruthy();
    expect(screen.getByText('No path data available.')).toBeTruthy();
    expect(screen.getByText('No progression data available.')).toBeTruthy();
    expect(screen.getByText('No stability data available.')).toBeTruthy();
    expect(screen.getByText('No evidence available.')).toBeTruthy();
  });

  it('shows no coaching or trading advice text', () => {
    render(<PractitionerIntelligenceDashboard {...defaultProps} />);
    expect(screen.queryByText(/coaching/i)).toBeNull();
    expect(screen.queryByText(/should |consider |try /i)).toBeNull();
  });
});
