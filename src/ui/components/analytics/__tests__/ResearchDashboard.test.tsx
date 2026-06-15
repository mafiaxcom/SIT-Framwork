import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ResearchDashboard } from '../ResearchDashboard';
import type {
  AdherenceTrendData,
  CompletionTrendData,
  ValidatorTrendData,
  CohortComparisonData,
  LongitudinalFinding,
  DatasetStatusData,
} from '../ResearchDashboard';

describe('ResearchDashboard', () => {
  const defaultProps = {
    adherenceTrends: [
      { period: '2025-01', adherence: 70, sessionCount: 10 },
      { period: '2025-02', adherence: 75, sessionCount: 12 },
    ] as AdherenceTrendData[],
    completionTrends: [
      { period: '2025-01', completionRate: 60, totalSessions: 10 },
      { period: '2025-02', completionRate: 70, totalSessions: 12 },
    ] as CompletionTrendData[],
    validatorTrends: [
      { period: '2025-01', failureCount: 2, failuresPerSession: 0.2 },
    ] as ValidatorTrendData[],
    cohortComparisons: [
      { cohort: 'NEW', practitionerCount: 5, averageAdherence: 65, completionRate: 50, archetypeStability: 70 },
      { cohort: 'ADVANCED', practitionerCount: 3, averageAdherence: 85, completionRate: 90, archetypeStability: 90 },
    ] as CohortComparisonData[],
    growthRates: { NEW: 10, ADVANCED: 5 },
    cohortStability: { NEW: 70, ADVANCED: 90 },
    longitudinalFindings: [
      { label: '30-Day Adherence Change', change: 5, sufficientData: true },
      { label: '60-Day Adherence Change', change: -2, sufficientData: true },
    ] as LongitudinalFinding[],
    datasetStatus: {
      version: 'WR Research Dataset v2',
      generatedAt: '2025-06-15T00:00:00.000Z',
      sessionCount: 250,
      evidenceCount: 200,
      integrityHash: 'hash_abc123',
    } as DatasetStatusData,
  };

  it('renders read-only banner', () => {
    render(<ResearchDashboard {...defaultProps} />);
    expect(screen.getByText('Research Dashboard — Read Only')).toBeTruthy();
  });

  it('renders Population Trends section', () => {
    render(<ResearchDashboard {...defaultProps} />);
    expect(screen.getByText('Population Trends')).toBeTruthy();
    expect(screen.getByText(/Adherence Trend/)).toBeTruthy();
    expect(screen.getByText(/Completion Trend/)).toBeTruthy();
    expect(screen.getByText(/Validator Trend/)).toBeTruthy();
  });

  it('renders Cohort Comparisons section', () => {
    render(<ResearchDashboard {...defaultProps} />);
    expect(screen.getByText('Cohort Comparisons')).toBeTruthy();
    expect(screen.getByText('Growth Rates')).toBeTruthy();
    expect(screen.getByText('Stability')).toBeTruthy();
  });

  it('renders Longitudinal Findings section', () => {
    render(<ResearchDashboard {...defaultProps} />);
    expect(screen.getByText('Longitudinal Findings')).toBeTruthy();
    expect(screen.getByText('+5')).toBeTruthy();
    expect(screen.getByText('-2')).toBeTruthy();
  });

  it('renders Dataset Status section', () => {
    render(<ResearchDashboard {...defaultProps} />);
    expect(screen.getByText('Dataset Status')).toBeTruthy();
    expect(screen.getByText('WR Research Dataset v2')).toBeTruthy();
    expect(screen.getByText('Valid')).toBeTruthy();
  });

  it('has accessible region role', () => {
    render(<ResearchDashboard {...defaultProps} />);
    expect(screen.getByRole('region', { name: 'Research Dashboard' })).toBeTruthy();
  });

  it('shows empty states when no data provided', () => {
    render(<ResearchDashboard />);
    expect(screen.getByText('No adherence trend data available.')).toBeTruthy();
    expect(screen.getByText('No cohort comparison data available.')).toBeTruthy();
    expect(screen.getByText('No longitudinal findings available.')).toBeTruthy();
    expect(screen.getByText('No dataset status available.')).toBeTruthy();
  });

  it('renders cohort data correctly', () => {
    render(<ResearchDashboard {...defaultProps} />);
    expect(screen.getByText('65%')).toBeTruthy();
    expect(screen.getByText('85%')).toBeTruthy();
  });

  it('renders growth rate data', () => {
    render(<ResearchDashboard {...defaultProps} />);
    expect(screen.getByText('Growth Rates')).toBeTruthy();
  });

  it('renders insufficient data for longitudinal findings without data', () => {
    const props = {
      ...defaultProps,
      longitudinalFindings: [
        { label: '90-Day Change', change: 0, sufficientData: false },
      ] as LongitudinalFinding[],
    };
    render(<ResearchDashboard {...props} />);
    expect(screen.getByText('Insufficient Data')).toBeTruthy();
  });
});
