import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WorkflowInsightsPanel } from '../WorkflowInsightsPanel';
import type { WorkflowInsight } from '../../../../analytics/WorkflowInsightEngine';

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

describe('WorkflowInsightsPanel', () => {
  it('renders empty state when no insights', () => {
    render(<WorkflowInsightsPanel insights={[]} />);
    expect(screen.getByText((text) => text.includes('No insights available.'))).toBeTruthy();
  });

  it('renders the insights heading', () => {
    const insights = [makeInsight('i1', 'ADHERENCE', 'INFO', 'Test Insight')];
    render(<WorkflowInsightsPanel insights={insights} />);
    expect(screen.getByText('Insights')).toBeTruthy();
  });

  it('renders insight title', () => {
    const insights = [makeInsight('i1', 'ADHERENCE', 'INFO', 'Adherence Test')];
    render(<WorkflowInsightsPanel insights={insights} />);
    expect(screen.getByText('Adherence Test')).toBeTruthy();
  });

  it('renders insight description', () => {
    const insights = [makeInsight('i1', 'ADHERENCE', 'INFO', 'Test')];
    render(<WorkflowInsightsPanel insights={insights} />);
    expect(screen.getByText('Description for i1')).toBeTruthy();
  });

  it('renders severity badges', () => {
    const insights = [
      makeInsight('i1', 'ADHERENCE', 'WARNING', 'Warning Test'),
      makeInsight('i2', 'VALIDATION', 'NOTICE', 'Notice Test'),
      makeInsight('i3', 'WAITING', 'INFO', 'Info Test'),
    ];
    render(<WorkflowInsightsPanel insights={insights} />);
    expect(screen.getByText('WARNING')).toBeTruthy();
    expect(screen.getByText('NOTICE')).toBeTruthy();
    expect(screen.getByText('INFO')).toBeTruthy();
  });

  it('renders section headings for each category with insights', () => {
    const insights = [
      makeInsight('i1', 'ADHERENCE', 'INFO', 'Adherence'),
      makeInsight('i2', 'VALIDATION', 'INFO', 'Validation'),
    ];
    render(<WorkflowInsightsPanel insights={insights} />);
    expect(screen.getByText('Adherence Insights')).toBeTruthy();
    expect(screen.getByText('Validation Insights')).toBeTruthy();
  });

  it('renders read-only banner', () => {
    const insights = [makeInsight('i1', 'ADHERENCE', 'INFO', 'Test')];
    render(<WorkflowInsightsPanel insights={insights} />);
    expect(screen.getByText('Evidence-Based Insights — No Workflow Recommendations')).toBeTruthy();
  });

  it('renders empty state with banner as well', () => {
    render(<WorkflowInsightsPanel insights={[]} />);
    expect(screen.getByText('Evidence-Based Insights — No Workflow Recommendations')).toBeTruthy();
  });

  it('renders all sections for mixed insights', () => {
    const insights = [
      makeInsight('i1', 'ADHERENCE', 'INFO', 'A'),
      makeInsight('i2', 'VALIDATION', 'WARNING', 'B'),
      makeInsight('i3', 'WAITING', 'NOTICE', 'C'),
      makeInsight('i4', 'ENTRY', 'INFO', 'D'),
      makeInsight('i5', 'OUTCOME', 'NOTICE', 'E'),
      makeInsight('i6', 'TREND', 'INFO', 'F'),
    ];
    render(<WorkflowInsightsPanel insights={insights} />);
    expect(screen.getByText('Adherence Insights')).toBeTruthy();
    expect(screen.getByText('Validation Insights')).toBeTruthy();
    expect(screen.getByText('Waiting Insights')).toBeTruthy();
    expect(screen.getByText('Entry Insights')).toBeTruthy();
    expect(screen.getByText('Outcome Insights')).toBeTruthy();
    expect(screen.getByText('Trend Insights')).toBeTruthy();
  });

  it('does not render sections with no insights', () => {
    const insights = [makeInsight('i1', 'ADHERENCE', 'INFO', 'A')];
    render(<WorkflowInsightsPanel insights={insights} />);
    expect(screen.getByText('Adherence Insights')).toBeTruthy();
    expect(screen.queryByText('Validation Insights')).toBeNull();
    expect(screen.queryByText('Waiting Insights')).toBeNull();
  });

  it('has accessible region role', () => {
    const insights = [makeInsight('i1', 'ADHERENCE', 'INFO', 'Test')];
    render(<WorkflowInsightsPanel insights={insights} />);
    expect(screen.getByRole('region', { name: 'Workflow Insights' })).toBeTruthy();
  });
});
