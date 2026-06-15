import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { InsightDashboard } from '../InsightDashboard';
import type { WorkflowInsight } from '../../../../analytics/WorkflowInsightEngine';
import type { DetectedPattern } from '../../../../analytics/PatternDetector';
import type { CoachingStatement } from '../../../../analytics/CoachingInsightGenerator';

function makeInsight(
  id: string,
  category: WorkflowInsight['category'],
  severity: WorkflowInsight['severity'],
  title: string,
): WorkflowInsight {
  return {
    id,
    category,
    severity,
    title,
    description: `Description for ${id}`,
  };
}

function makePattern(
  id: string,
  type: DetectedPattern['type'],
  category: DetectedPattern['category'],
  title: string,
): DetectedPattern {
  return {
    id,
    type,
    category,
    title,
    description: `Description for ${id}`,
    frequency: 3,
    percentage: 75,
    evidence: ['Evidence point 1', 'Evidence point 2'],
  };
}

function makeCoaching(
  id: string,
  category: CoachingStatement['category'],
  severity: CoachingStatement['severity'],
  title: string,
): CoachingStatement {
  return {
    id,
    category,
    severity,
    title,
    description: `Description for ${id}`,
    source: 'ProcessAdherenceAnalytics.overallAdherenceRate',
    evidence: ['Evidence item 1'],
  };
}

describe('InsightDashboard', () => {
  it('renders overview section', () => {
    render(
      <InsightDashboard
        insights={[]}
        patterns={[]}
        coaching={[]}
        sessionCount={5}
      />,
    );
    expect(screen.getByText('Insight Overview')).toBeTruthy();
    expect(screen.getByText('5')).toBeTruthy();
    expect(screen.getByText('Sessions Analyzed')).toBeTruthy();
  });

  it('renders patterns section', () => {
    const patterns: DetectedPattern[] = [
      makePattern('p1', 'BREAKDOWN', 'PHASE_DROP_OFF', 'Planning Drop-Off'),
      makePattern('p2', 'STRENGTH', 'ENTRY_QUALITY', 'Strong Entry Confirmation'),
    ];
    render(
      <InsightDashboard
        insights={[]}
        patterns={patterns}
        coaching={[]}
        sessionCount={5}
      />,
    );
    expect(screen.getByText('Recurring Patterns')).toBeTruthy();
    expect(screen.getByText('Breakdown Patterns')).toBeTruthy();
    expect(screen.getByText('Recurring Strengths')).toBeTruthy();
    expect(screen.getByText('Planning Drop-Off')).toBeTruthy();
    expect(screen.getByText('Strong Entry Confirmation')).toBeTruthy();
  });

  it('renders breakdown and strength badges', () => {
    const patterns: DetectedPattern[] = [
      makePattern('p1', 'BREAKDOWN', 'PHASE_DROP_OFF', 'Drop-Off'),
      makePattern('p2', 'STRENGTH', 'ENTRY_QUALITY', 'Entry'),
    ];
    render(
      <InsightDashboard
        insights={[]}
        patterns={patterns}
        coaching={[]}
        sessionCount={5}
      />,
    );
    expect(screen.getByText('Breakdown')).toBeTruthy();
    expect(screen.getByText('Strength')).toBeTruthy();
  });

  it('renders coaching section', () => {
    const coaching: CoachingStatement[] = [
      makeCoaching('c1', 'ADHERENCE', 'NOTICE', 'Adherence Coaching'),
    ];
    render(
      <InsightDashboard
        insights={[]}
        patterns={[]}
        coaching={coaching}
        sessionCount={5}
      />,
    );
    expect(screen.getByText('Process Coaching')).toBeTruthy();
    expect(screen.getByText('Adherence Coaching')).toBeTruthy();
    expect(screen.getByText('NOTICE')).toBeTruthy();
  });

  it('renders coaching with severity badges', () => {
    const coaching: CoachingStatement[] = [
      makeCoaching('c1', 'VALIDATION', 'WARNING', 'Warning Coaching'),
      makeCoaching('c2', 'WAITING', 'INFO', 'Info Coaching'),
    ];
    render(
      <InsightDashboard
        insights={[]}
        patterns={[]}
        coaching={coaching}
        sessionCount={5}
      />,
    );
    expect(screen.getByText('WARNING')).toBeTruthy();
    expect(screen.getByText('INFO')).toBeTruthy();
  });

  it('renders empty state for no patterns', () => {
    render(
      <InsightDashboard
        insights={[]}
        patterns={[]}
        coaching={[]}
        sessionCount={2}
      />,
    );
    expect(screen.getByText(/Run at least 3 sessions/)).toBeTruthy();
  });

  it('renders empty state for no coaching', () => {
    render(
      <InsightDashboard
        insights={[]}
        patterns={[]}
        coaching={[]}
        sessionCount={2}
      />,
    );
    expect(screen.getByText(/Complete more sessions/)).toBeTruthy();
  });

  it('renders evidence items for patterns', () => {
    const patterns: DetectedPattern[] = [
      makePattern('p1', 'BREAKDOWN', 'VALIDATION_BOTTLENECK', 'Bottleneck'),
    ];
    render(
      <InsightDashboard
        insights={[]}
        patterns={patterns}
        coaching={[]}
        sessionCount={5}
      />,
    );
    expect(screen.getByText('Evidence point 1')).toBeTruthy();
    expect(screen.getByText('Evidence point 2')).toBeTruthy();
  });

  it('renders coaching source reference', () => {
    const coaching: CoachingStatement[] = [
      makeCoaching('c1', 'ADHERENCE', 'INFO', 'Source Test'),
    ];
    render(
      <InsightDashboard
        insights={[]}
        patterns={[]}
        coaching={coaching}
        sessionCount={5}
      />,
    );
    expect(screen.getByText(/Source:/)).toBeTruthy();
  });

  it('renders read-only notice', () => {
    render(
      <InsightDashboard
        insights={[]}
        patterns={[]}
        coaching={[]}
        sessionCount={0}
      />,
    );
    expect(screen.getByText('Evidence-Based Coaching — No Workflow Recommendations or Trade Advice')).toBeTruthy();
  });

  it('has accessible region role', () => {
    render(
      <InsightDashboard
        insights={[]}
        patterns={[]}
        coaching={[]}
        sessionCount={0}
      />,
    );
    expect(screen.getByRole('region', { name: 'Insight Dashboard' })).toBeTruthy();
  });

  it('shows insight count in overview', () => {
    const insights: WorkflowInsight[] = [
      makeInsight('i1', 'ADHERENCE', 'INFO', 'Test Insight'),
    ];
    render(
      <InsightDashboard
        insights={insights}
        patterns={[]}
        coaching={[]}
        sessionCount={5}
      />,
    );
    expect(screen.getByText('Insights Generated')).toBeTruthy();
    // The count is 1 for 1 insight
    const allOnes = screen.queryAllByText('1');
    expect(allOnes.length).toBeGreaterThan(0);
  });

  it('shows pattern count in overview', () => {
    const patterns: DetectedPattern[] = [
      makePattern('p1', 'BREAKDOWN', 'PHASE_DROP_OFF', 'Test'),
    ];
    render(
      <InsightDashboard
        insights={[]}
        patterns={patterns}
        coaching={[]}
        sessionCount={5}
      />,
    );
    expect(screen.getByText('Patterns Detected')).toBeTruthy();
  });

  it('shows coaching count in overview', () => {
    const coaching: CoachingStatement[] = [
      makeCoaching('c1', 'ADHERENCE', 'INFO', 'Test'),
    ];
    render(
      <InsightDashboard
        insights={[]}
        patterns={[]}
        coaching={coaching}
        sessionCount={5}
      />,
    );
    expect(screen.getByText('Coaching Statements')).toBeTruthy();
  });
});
