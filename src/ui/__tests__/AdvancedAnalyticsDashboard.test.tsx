import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithState } from './test-utils';
import { AdvancedAnalyticsDashboard } from '../components/analytics/AdvancedAnalyticsDashboard';
import type { SessionSummaryDTO, ScoreDTO } from '../../application';

// Mock telemetry
vi.mock('../../../telemetry/TelemetryProvider', () => ({
  useTelemetry: () => ({ track: vi.fn() }),
}));

function makeSession(overrides: Partial<SessionSummaryDTO> & { sessionId: string; startedAt: string; totalScore: number | null }): SessionSummaryDTO {
  return {
    instrument: 'EUR/USD',
    timeframe: 'H1',
    status: 'COMPLETED',
    completedSteps: 13,
    totalSteps: 13,
    progressPercent: 100,
    currentStepId: null,
    scoreBucketLabel: overrides.totalScore !== null ? 'Good' : null,
    ...overrides,
  };
}

describe('AdvancedAnalyticsDashboard', () => {
  const sessionList: SessionSummaryDTO[] = [
    makeSession({ sessionId: 's1', startedAt: '2025-06-10T00:00:00Z', totalScore: 80 }),
    makeSession({ sessionId: 's2', startedAt: '2025-06-11T00:00:00Z', totalScore: 90 }),
    makeSession({ sessionId: 's3', startedAt: '2025-06-12T00:00:00Z', totalScore: 70 }),
  ];

  it('renders overview section with summary stats', () => {
    renderWithState(<AdvancedAnalyticsDashboard />, {
      appOverrides: { sessionList },
      presOverrides: { navigation: { currentView: 'advanced-analytics', sidebarVisible: true } },
    });
    expect(screen.getByText('Overview')).toBeTruthy();
    expect(screen.getByLabelText('Summary statistics')).toBeTruthy();
  });

  it('displays correct total session count', () => {
    renderWithState(<AdvancedAnalyticsDashboard />, {
      appOverrides: { sessionList },
      presOverrides: { navigation: { currentView: 'advanced-analytics', sidebarVisible: true } },
    });
    expect(screen.getByText('3')).toBeTruthy();
  });

  it('renders trends section', () => {
    renderWithState(<AdvancedAnalyticsDashboard />, {
      appOverrides: { sessionList },
      presOverrides: { navigation: { currentView: 'advanced-analytics', sidebarVisible: true } },
    });
    expect(screen.getByLabelText('Score trends')).toBeTruthy();
  });

  it('renders benchmarks section', () => {
    renderWithState(<AdvancedAnalyticsDashboard />, {
      appOverrides: { sessionList },
      presOverrides: { navigation: { currentView: 'advanced-analytics', sidebarVisible: true } },
    });
    expect(screen.getByLabelText('Benchmarks')).toBeTruthy();
  });

  it('renders insights section', () => {
    renderWithState(<AdvancedAnalyticsDashboard />, {
      appOverrides: { sessionList },
      presOverrides: { navigation: { currentView: 'advanced-analytics', sidebarVisible: true } },
    });
    expect(screen.getByLabelText('Insights and recommendations')).toBeTruthy();
  });

  it('shows mandatory disclaimer', () => {
    renderWithState(<AdvancedAnalyticsDashboard />, {
      appOverrides: { sessionList },
      presOverrides: { navigation: { currentView: 'advanced-analytics', sidebarVisible: true } },
    });
    expect(screen.getByTestId('analytics-disclaimer')).toBeTruthy();
    expect(screen.getByText(/NOT based on profit or loss/)).toBeTruthy();
  });

  it('renders back to review button with aria-label', () => {
    renderWithState(<AdvancedAnalyticsDashboard />, {
      appOverrides: { sessionList },
      presOverrides: { navigation: { currentView: 'advanced-analytics', sidebarVisible: true } },
    });
    expect(screen.getByLabelText('Back to review')).toBeTruthy();
  });

  it('renders export report button with aria-label', () => {
    renderWithState(<AdvancedAnalyticsDashboard />, {
      appOverrides: { sessionList },
      presOverrides: { navigation: { currentView: 'advanced-analytics', sidebarVisible: true } },
    });
    expect(screen.getByLabelText('Export analytics report as JSON')).toBeTruthy();
  });

  it('shows trend placeholder text when no scored sessions', () => {
    renderWithState(<AdvancedAnalyticsDashboard />, {
      appOverrides: { sessionList: [] },
      presOverrides: { navigation: { currentView: 'advanced-analytics', sidebarVisible: true } },
    });
    expect(screen.getByText(/No completed sessions with scores/)).toBeTruthy();
  });

  it('shows benchmark placeholder when no current session selected', () => {
    renderWithState(<AdvancedAnalyticsDashboard />, {
      presOverrides: { navigation: { currentView: 'advanced-analytics', sidebarVisible: true } },
    });
    expect(screen.getByText(/Select a completed session/)).toBeTruthy();
  });

  it('shows insight placeholder when no data', () => {
    renderWithState(<AdvancedAnalyticsDashboard />, {
      appOverrides: { sessionList: [] },
      presOverrides: { navigation: { currentView: 'advanced-analytics', sidebarVisible: true } },
    });
    expect(screen.getByText(/No sessions completed yet/)).toBeTruthy();
  });
});
