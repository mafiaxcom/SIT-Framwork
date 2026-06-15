// ============================================================
// OrganizationalIntelligenceDashboard.test.tsx
//
// WR-6.0 Workstream E: Organizational Intelligence Dashboard tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { OrganizationalIntelligenceDashboard, OrganizationalIntelligenceDashboardProps } from '../OrganizationalIntelligenceDashboard';

const baseProps: OrganizationalIntelligenceDashboardProps = {
  velocity: {
    weeklyScore: 0.45,
    monthlyScore: 0.52,
    quarterlyScore: 0.48,
    overallScore: 0.48,
    patternRate: 0.35,
    knowledgeRate: 0.42,
    memoryGrowthRate: 0.28,
  },
  evolution: {
    stable: 12,
    evolving: 5,
    retired: 3,
    conflicting: 2,
  },
  intelligence: {
    dimensions: [
      { label: 'Evidence Quality', percentage: 60, detail: '3 of 5 sessions have review evidence' },
      { label: 'Insight Quality', percentage: 40, detail: '2 high-quality insights' },
      { label: 'Research Quality', percentage: 75, detail: '3 of 4 analyses have adequate confidence' },
    ],
    compositePercentage: 58,
    tier: 'Proficient',
  },
  conflicts: {
    items: [
      { title: 'Confidence vs Outcome', severity: 'high', description: 'Low-confidence analyses achieving good outcomes' },
      { title: 'Planning Value', severity: 'medium', description: 'High scores without analysis' },
    ],
    unresolved: 2,
  },
  integrity: {
    score: 0.82,
    unsupportedCount: 1,
    traceabilityGaps: 0,
    assessment: 'pass',
  },
};

describe('OrganizationalIntelligenceDashboard', () => {
  it('renders read-only banner', () => {
    render(<OrganizationalIntelligenceDashboard {...baseProps} />);
    expect(screen.getByText('Organizational Intelligence Dashboard — Read Only')).toBeDefined();
  });

  it('renders Learning Velocity section', () => {
    render(<OrganizationalIntelligenceDashboard {...baseProps} />);
    expect(screen.getByText('Learning Velocity')).toBeDefined();
    expect(screen.getAllByText('0.48').length).toBe(2);
  });

  it('renders Knowledge Evolution section', () => {
    render(<OrganizationalIntelligenceDashboard {...baseProps} />);
    expect(screen.getByText('Knowledge Evolution')).toBeDefined();
    expect(screen.getByText('12')).toBeDefined();
    expect(screen.getByText('5')).toBeDefined();
    expect(screen.getByText('3')).toBeDefined();
    expect(screen.getAllByText('2').length).toBe(2);
  });

  it('renders Organizational Intelligence section', () => {
    render(<OrganizationalIntelligenceDashboard {...baseProps} />);
    expect(screen.getByText('Organizational Intelligence')).toBeDefined();
    expect(screen.getByText('58%')).toBeDefined();
    expect(screen.getByText(/Tier: Proficient/)).toBeDefined();
    expect(screen.getByText('Evidence Quality')).toBeDefined();
  });

  it('renders Knowledge Conflicts section', () => {
    render(<OrganizationalIntelligenceDashboard {...baseProps} />);
    expect(screen.getByText('Knowledge Conflicts')).toBeDefined();
    expect(screen.getByText('Confidence vs Outcome')).toBeDefined();
    expect(screen.getByText('Planning Value')).toBeDefined();
  });

  it('renders Meta-Learning Integrity section', () => {
    render(<OrganizationalIntelligenceDashboard {...baseProps} />);
    expect(screen.getByText('Meta-Learning Integrity')).toBeDefined();
    expect(screen.getByText('82%')).toBeDefined();
    expect(screen.getByText('Pass')).toBeDefined();
  });

  it('has accessible region role', () => {
    render(<OrganizationalIntelligenceDashboard {...baseProps} />);
    expect(screen.getByRole('region', { name: 'Organizational Intelligence Dashboard' })).toBeDefined();
  });

  it('shows empty states when no data provided', () => {
    render(<OrganizationalIntelligenceDashboard />);
    expect(screen.getByText('No learning velocity data available.')).toBeDefined();
    expect(screen.getByText('No knowledge evolution data available.')).toBeDefined();
    expect(screen.getByText('No organizational intelligence data available.')).toBeDefined();
    expect(screen.getByText('No knowledge conflicts detected.')).toBeDefined();
    expect(screen.getByText('No meta-learning integrity data available.')).toBeDefined();
  });

  it('renders velocity with zero values gracefully', () => {
    const zeroProps: OrganizationalIntelligenceDashboardProps = {
      velocity: {
        weeklyScore: 0,
        monthlyScore: 0,
        quarterlyScore: 0,
        overallScore: 0,
        patternRate: 0,
        knowledgeRate: 0,
        memoryGrowthRate: 0,
      },
    };
    render(<OrganizationalIntelligenceDashboard {...zeroProps} />);
    expect(screen.getAllByText('0.00').length).toBe(7);
  });

  it('renders severity badges on conflicts', () => {
    render(<OrganizationalIntelligenceDashboard {...baseProps} />);
    // Both severity values should appear in some element
    expect(screen.getByText('high')).toBeDefined();
    expect(screen.getByText('medium')).toBeDefined();
  });

  it('handles partial props (only velocity provided)', () => {
    render(<OrganizationalIntelligenceDashboard velocity={baseProps.velocity} />);
    expect(screen.getByText('Learning Velocity')).toBeDefined();
    expect(screen.getByText('No knowledge evolution data available.')).toBeDefined();
  });

  it('handles conflicts with empty items array', () => {
    render(<OrganizationalIntelligenceDashboard conflicts={{ items: [], unresolved: 0 }} />);
    expect(screen.getByText('No knowledge conflicts detected.')).toBeDefined();
  });
});
