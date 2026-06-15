import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { IntelligenceVerificationDashboard } from '../IntelligenceVerificationDashboard';
import type { IntelligenceVerificationDashboardProps } from '../IntelligenceVerificationDashboard';

describe('IntelligenceVerificationDashboard', () => {
  const defaultProps: IntelligenceVerificationDashboardProps = {
    insightAccuracy: {
      totalAudited: 50,
      accuracyRate: 72,
      misleadingRate: 8,
      usefulInsightRate: 88,
    },
    archetypeStability: {
      persistenceRate: 85,
      volatilityRate: 15,
      stableCount: 34,
      changedCount: 6,
    },
    progressionReliability: {
      reliableProgressCount: 3,
      questionableProgressCount: 1,
      falseProgressionCount: 0,
      overallReliable: true,
    },
    benchmarkCoverage: {
      tier: 250,
      totalSessions: 250,
      completedCount: 200,
      completionRate: 80,
      averageAdherenceScore: 72.5,
      integrityValid: true,
    },
  };

  it('renders insight accuracy section', () => {
    render(<IntelligenceVerificationDashboard {...defaultProps} />);
    expect(screen.getByText('Insight Accuracy')).toBeTruthy();
    expect(screen.getByText('72%')).toBeTruthy();
    expect(screen.getByText('8%')).toBeTruthy();
    expect(screen.getByText('88%')).toBeTruthy();
    expect(screen.getByText('Satisfactory')).toBeTruthy();
  });

  it('renders archetype stability section', () => {
    render(<IntelligenceVerificationDashboard {...defaultProps} />);
    expect(screen.getByText('Archetype Stability')).toBeTruthy();
    expect(screen.getByText('85%')).toBeTruthy();
    expect(screen.getByText('15%')).toBeTruthy();
    expect(screen.getByText('Stable')).toBeTruthy();
  });

  it('renders progression reliability section', () => {
    render(<IntelligenceVerificationDashboard {...defaultProps} />);
    expect(screen.getByText('Progression Reliability')).toBeTruthy();
    expect(screen.getByText('Reliable')).toBeTruthy();
  });

  it('renders benchmark coverage section', () => {
    render(<IntelligenceVerificationDashboard {...defaultProps} />);
    expect(screen.getByText('Benchmark Coverage')).toBeTruthy();
    expect(screen.getAllByText('250').length).toBe(2); // tier + total sessions
    expect(screen.getByText('200')).toBeTruthy();
    expect(screen.getByText('80%')).toBeTruthy();
    expect(screen.getByText('Valid')).toBeTruthy();
  });

  it('renders read-only banner', () => {
    render(<IntelligenceVerificationDashboard {...defaultProps} />);
    expect(screen.getByText('Intelligence Verification Dashboard — Read Only · No Recommendations')).toBeTruthy();
  });

  it('has accessible region role', () => {
    render(<IntelligenceVerificationDashboard {...defaultProps} />);
    expect(screen.getByRole('region', { name: 'Intelligence Verification Dashboard' })).toBeTruthy();
  });

  it('shows empty states when no data provided', () => {
    const emptyProps: IntelligenceVerificationDashboardProps = {
      insightAccuracy: null,
      archetypeStability: null,
      progressionReliability: null,
      benchmarkCoverage: null,
    };
    render(<IntelligenceVerificationDashboard {...emptyProps} />);
    expect(screen.getByText('No insight accuracy data available.')).toBeTruthy();
    expect(screen.getByText('No archetype stability data available.')).toBeTruthy();
    expect(screen.getByText('No progression reliability data available.')).toBeTruthy();
    expect(screen.getByText('No benchmark coverage data available.')).toBeTruthy();
  });

  it('shows different verdict based on accuracy rate', () => {
    const lowAccuracyProps: IntelligenceVerificationDashboardProps = {
      ...defaultProps,
      insightAccuracy: { totalAudited: 10, accuracyRate: 30, misleadingRate: 40, usefulInsightRate: 35 },
    };
    render(<IntelligenceVerificationDashboard {...lowAccuracyProps} />);
    expect(screen.getByText('Low Accuracy')).toBeTruthy();
  });

  it('shows unstable verdict when persistence is very low', () => {
    const unstableProps: IntelligenceVerificationDashboardProps = {
      ...defaultProps,
      archetypeStability: { persistenceRate: 20, volatilityRate: 80, stableCount: 2, changedCount: 8 },
    };
    render(<IntelligenceVerificationDashboard {...unstableProps} />);
    expect(screen.getByText('Unstable')).toBeTruthy();
  });

  it('shows no recommendations or coaching text', () => {
    render(<IntelligenceVerificationDashboard {...defaultProps} />);
    expect(screen.queryByText(/coaching/i)).toBeNull();
    expect(screen.queryByText(/should |consider |try /i)).toBeNull();
  });
});
