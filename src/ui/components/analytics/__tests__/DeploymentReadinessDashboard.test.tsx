// ============================================================
// src/ui/components/analytics/__tests__/DeploymentReadinessDashboard.test.tsx
//
// WR-6.1 Workstream E: Deployment Readiness Dashboard — tests.
// ============================================================

import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DeploymentReadinessDashboard } from '../DeploymentReadinessDashboard';
import type { DeploymentReadinessDashboardProps } from '../DeploymentReadinessDashboard';

const baseProps: DeploymentReadinessDashboardProps = {
  inventory: {
    totalEngines: 48,
    activeEngines: 44,
    orphanedEngines: 4,
    dashboardCoverage: 90,
    utilizationScore: 82,
  },
  dependency: {
    healthScore: 88,
    isolatedComponents: 1,
    circularDependencies: 0,
    maxDepth: 5,
    healthy: true,
  },
  coverage: {
    totalDashboards: 8,
    totalUniqueMetrics: 30,
    totalDuplicateMetrics: 5,
    consolidationScore: 72,
    recommendations: ['Consolidate insight metrics'],
  },
  performance: {
    readinessTier: 'READY',
    performanceScore: 78,
    maxRecommendedSessions: 10000,
    memoryGrowthRateMbPer1000: 12.5,
    tiers: [
      { sessionCount: 10, withinLimits: true },
      { sessionCount: 100, withinLimits: true },
      { sessionCount: 1000, withinLimits: true },
      { sessionCount: 10000, withinLimits: true },
    ],
  },
  governance: {
    compliant: true,
    changeClass: 'CLASS_B',
    violationCount: 0,
  },
  deploymentStatus: {
    status: 'CERTIFIED_FOR_DEPLOYMENT',
    blockingFindings: [],
    dimensionStatuses: [
      { name: 'Governance', status: 'PASS' },
      { name: 'Integrity', status: 'PASS' },
      { name: 'Intelligence', status: 'PASS' },
      { name: 'Performance', status: 'PASS' },
      { name: 'Inventory', status: 'PASS' },
      { name: 'Dependencies', status: 'PASS' },
    ],
  },
};

describe('DeploymentReadinessDashboard', () => {
  it('renders read-only banner', () => {
    render(<DeploymentReadinessDashboard {...baseProps} />);
    expect(screen.getByText('Deployment Readiness Dashboard — Read Only')).toBeDefined();
  });

  it('renders Deployment Status section', () => {
    render(<DeploymentReadinessDashboard {...baseProps} />);
    expect(screen.getByText('Deployment Status')).toBeDefined();
    expect(screen.getByText('✓ Certified for Deployment')).toBeDefined();
  });

  it('renders Platform Inventory section', () => {
    render(<DeploymentReadinessDashboard {...baseProps} />);
    expect(screen.getByText('Platform Inventory')).toBeDefined();
    expect(screen.getByText('48')).toBeDefined(); // totalEngines
    expect(screen.getByText('44')).toBeDefined(); // activeEngines
  });

  it('renders Dependency Health section', () => {
    render(<DeploymentReadinessDashboard {...baseProps} />);
    expect(screen.getByText('Dependency Health')).toBeDefined();
    expect(screen.getByText('88%')).toBeDefined(); // healthScore
  });

  it('renders Dashboard Coverage section', () => {
    render(<DeploymentReadinessDashboard {...baseProps} />);
    expect(screen.getAllByText('Dashboard Coverage').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('72%')).toBeDefined(); // consolidationScore
  });

  it('renders Performance Readiness section', () => {
    render(<DeploymentReadinessDashboard {...baseProps} />);
    expect(screen.getByText('Performance Readiness')).toBeDefined();
    expect(screen.getByText('78%')).toBeDefined(); // performanceScore
  });

  it('renders Governance Compliance section', () => {
    render(<DeploymentReadinessDashboard {...baseProps} />);
    expect(screen.getByText('Governance Compliance')).toBeDefined();
    expect(screen.getByText('CLASS_B')).toBeDefined();
  });

  it('has accessible region role', () => {
    render(<DeploymentReadinessDashboard {...baseProps} />);
    expect(screen.getByRole('region', { name: 'Deployment Readiness Dashboard' })).toBeDefined();
  });

  it('shows empty states when no data provided', () => {
    render(<DeploymentReadinessDashboard />);
    expect(screen.getByText('Deployment Readiness Dashboard — Read Only')).toBeDefined();
    expect(screen.getByText('No deployment status data available.')).toBeDefined();
    expect(screen.getByText('No inventory data available.')).toBeDefined();
    expect(screen.getByText('No dependency health data available.')).toBeDefined();
    expect(screen.getByText('No dashboard coverage data available.')).toBeDefined();
    expect(screen.getByText('No performance readiness data available.')).toBeDefined();
    expect(screen.getByText('No governance compliance data available.')).toBeDefined();
  });

  it('renders NOT_CERTIFIED status correctly', () => {
    const failedProps: DeploymentReadinessDashboardProps = {
      deploymentStatus: {
        status: 'NOT_CERTIFIED',
        blockingFindings: ['Governance compliance failed'],
        dimensionStatuses: [
          { name: 'Governance', status: 'FAIL' },
        ],
      },
    };
    render(<DeploymentReadinessDashboard {...failedProps} />);
    expect(screen.getByText('✗ Not Certified')).toBeDefined();
    expect(screen.getByText('Governance compliance failed')).toBeDefined();
  });

  it('renders DEPLOYMENT_WITH_WARNINGS status correctly', () => {
    const warnProps: DeploymentReadinessDashboardProps = {
      deploymentStatus: {
        status: 'DEPLOYMENT_WITH_WARNINGS',
        blockingFindings: [],
        dimensionStatuses: [
          { name: 'Inventory', status: 'WARNING' },
        ],
      },
    };
    render(<DeploymentReadinessDashboard {...warnProps} />);
    expect(screen.getByText('▲ Deployment with Warnings')).toBeDefined();
  });

  it('renders dimension badges for all statuses', () => {
    render(<DeploymentReadinessDashboard {...baseProps} />);
    // 6 dimensions all PASS
    const passBadges = screen.getAllByText('PASS');
    expect(passBadges.length).toBe(6);
  });

  it('renders performance tier indicators', () => {
    render(<DeploymentReadinessDashboard {...baseProps} />);
    expect(screen.getByText('10 sessions: ✓')).toBeDefined();
    expect(screen.getByText('10,000 sessions: ✓')).toBeDefined();
  });
});
