import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ExecutiveAnalyticsDashboard } from '../ExecutiveAnalyticsDashboard';

describe('ExecutiveAnalyticsDashboard', () => {
  const defaultProps = {
    sessionsCompleted: 42,
    averageAdherence: 78,
    mentorAlignmentScore: 72,
    improvementScore: 65,
    adherenceTrend: 'IMPROVING',
    waitingTrend: 'STABLE',
    validationTrend: 'DECLINING',
    totalInsights: 15,
    insightValidationRate: 87,
    evidenceRecords: 120,
  };

  it('renders summary metrics section', () => {
    render(<ExecutiveAnalyticsDashboard {...defaultProps} />);
    expect(screen.getByText('Summary Metrics')).toBeTruthy();
    expect(screen.getByText('Sessions Completed')).toBeTruthy();
    expect(screen.getByText('Average Adherence')).toBeTruthy();
    expect(screen.getByText('Mentor Alignment')).toBeTruthy();
    expect(screen.getByText('Improvement Score')).toBeTruthy();
  });

  it('renders summary values', () => {
    render(<ExecutiveAnalyticsDashboard {...defaultProps} />);
    expect(screen.getByText('42')).toBeTruthy();
    expect(screen.getByText('78%')).toBeTruthy();
    expect(screen.getByText('72%')).toBeTruthy();
    expect(screen.getByText('65%')).toBeTruthy();
  });

  it('renders trend metrics section', () => {
    render(<ExecutiveAnalyticsDashboard {...defaultProps} />);
    expect(screen.getByText('Trend Metrics')).toBeTruthy();
    expect(screen.getByText('Adherence Trend')).toBeTruthy();
    expect(screen.getByText('Waiting Trend')).toBeTruthy();
    expect(screen.getByText('Validation Trend')).toBeTruthy();
  });

  it('renders trend values with correct labels', () => {
    render(<ExecutiveAnalyticsDashboard {...defaultProps} />);
    expect(screen.getByText('Improving')).toBeTruthy();
    expect(screen.getByText('Stable')).toBeTruthy();
    expect(screen.getByText('Declining')).toBeTruthy();
  });

  it('renders evidence metrics section', () => {
    render(<ExecutiveAnalyticsDashboard {...defaultProps} />);
    expect(screen.getByText('Evidence Metrics')).toBeTruthy();
    expect(screen.getByText('Total Insights')).toBeTruthy();
    expect(screen.getByText('Insight Validation Rate')).toBeTruthy();
    expect(screen.getByText('Evidence Records')).toBeTruthy();
  });

  it('renders evidence values', () => {
    render(<ExecutiveAnalyticsDashboard {...defaultProps} />);
    expect(screen.getByText('15')).toBeTruthy();
    expect(screen.getByText('87%')).toBeTruthy();
    expect(screen.getByText('120')).toBeTruthy();
  });

  it('renders read-only banner', () => {
    render(<ExecutiveAnalyticsDashboard {...defaultProps} />);
    expect(screen.getByText('Executive Analytics — Read Only')).toBeTruthy();
  });

  it('has accessible region role', () => {
    render(<ExecutiveAnalyticsDashboard {...defaultProps} />);
    expect(screen.getByRole('region', { name: 'Executive Analytics Dashboard' })).toBeTruthy();
  });

  it('renders with zero values', () => {
    render(
      <ExecutiveAnalyticsDashboard
        sessionsCompleted={0}
        averageAdherence={0}
        mentorAlignmentScore={0}
        improvementScore={0}
        adherenceTrend="STABLE"
        waitingTrend="STABLE"
        validationTrend="STABLE"
        totalInsights={0}
        insightValidationRate={0}
        evidenceRecords={0}
      />,
    );
    expect(screen.getAllByText('0').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('0%').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Stable').length).toBeGreaterThanOrEqual(1);
  });

  it('renders all trend states correctly', () => {
    const { rerender } = render(
      <ExecutiveAnalyticsDashboard
        {...defaultProps}
        adherenceTrend="IMPROVING"
        waitingTrend="DECLINING"
        validationTrend="STABLE"
      />,
    );
    expect(screen.getByText('Improving')).toBeTruthy();
    expect(screen.getByText('Declining')).toBeTruthy();
    expect(screen.getByText('Stable')).toBeTruthy();

    rerender(
      <ExecutiveAnalyticsDashboard
        {...defaultProps}
        adherenceTrend="DECLINING"
        waitingTrend="IMPROVING"
        validationTrend="IMPROVING"
      />,
    );
    expect(screen.getAllByText('Improving').length).toBe(2);
    expect(screen.getByText('Declining')).toBeTruthy();
  });

  it('shows no recommendations or coaching text', () => {
    render(<ExecutiveAnalyticsDashboard {...defaultProps} />);
    expect(screen.queryByText(/recommend/i)).toBeNull();
    expect(screen.queryByText(/coaching/i)).toBeNull();
    expect(screen.queryByText(/trade/i)).toBeNull();
  });

  it('renders aria labels for all stat cards', () => {
    render(<ExecutiveAnalyticsDashboard {...defaultProps} />);
    const statLists = screen.getAllByRole('list');
    expect(statLists.length).toBeGreaterThanOrEqual(1);
  });
});
