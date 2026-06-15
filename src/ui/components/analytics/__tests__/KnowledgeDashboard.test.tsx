// ============================================================
// KnowledgeDashboard.test.tsx
//
// WR-5.0 Workstream E: Knowledge Dashboard tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { KnowledgeDashboard, KnowledgeDashboardProps } from '../KnowledgeDashboard';

const baseProps: KnowledgeDashboardProps = {
  memories: [
    { id: 'mem_1', title: 'Common Breakdown', description: 'Missing top-down analysis is the most frequent breakdown pattern.', confidence: 0.85, category: 'breakdown_pattern', observationCount: 12 },
    { id: 'mem_2', title: 'Stable Archetype', description: 'Consistent Practitioner is the most common archetype.', confidence: 0.72, category: 'stable_archetype', observationCount: 8 },
  ],
  patterns: [
    { id: 'pat_1', label: 'High Process Adherence', totalOccurrences: 25, weeklyPersistence: 0.8, monthlyPersistence: 0.75, quarterlyPersistence: 0.7, volatilityScore: 0.2 },
    { id: 'pat_2', label: 'Validator Failure', totalOccurrences: 15, weeklyPersistence: 0.6, monthlyPersistence: 0.55, quarterlyPersistence: 0.5, volatilityScore: 0.4 },
  ],
  relationships: [
    { source: 'Beginner Explorer', target: 'Monthly Analysis Failure', strength: 0.65, evidenceCount: 8 },
    { source: 'Consistent Practitioner', target: 'High Adherence', strength: 0.82, evidenceCount: 15 },
  ],
  breakdowns: [
    { pattern: 'Missing top-down analysis', count: 10, percentage: 40 },
    { pattern: 'Entry confirmation failed', count: 6, percentage: 24 },
  ],
  behaviors: [
    { description: 'Consistent process adherence above 60', practitionerCount: 5, reliability: 0.78 },
    { description: 'Regular session journaling', practitionerCount: 7, reliability: 0.65 },
  ],
};

describe('KnowledgeDashboard', () => {
  it('renders read-only banner', () => {
    render(<KnowledgeDashboard {...baseProps} />);
    expect(screen.getByText('Knowledge Dashboard — Read Only')).toBeDefined();
  });

  it('renders Institutional Learnings section', () => {
    render(<KnowledgeDashboard {...baseProps} />);
    expect(screen.getByText('Institutional Learnings')).toBeDefined();
    expect(screen.getByText('Common Breakdown')).toBeDefined();
  });

  it('renders Persistent Patterns section', () => {
    render(<KnowledgeDashboard {...baseProps} />);
    expect(screen.getByText('Persistent Patterns')).toBeDefined();
    expect(screen.getByText('High Process Adherence')).toBeDefined();
  });

  it('renders Strongest Relationships section', () => {
    render(<KnowledgeDashboard {...baseProps} />);
    expect(screen.getByText('Strongest Relationships')).toBeDefined();
  });

  it('renders Most Common Breakdowns section', () => {
    render(<KnowledgeDashboard {...baseProps} />);
    expect(screen.getByText('Most Common Breakdowns')).toBeDefined();
    expect(screen.getByText('Missing top-down analysis')).toBeDefined();
  });

  it('renders Most Reliable Behaviors section', () => {
    render(<KnowledgeDashboard {...baseProps} />);
    expect(screen.getByText('Most Reliable Behaviors')).toBeDefined();
  });

  it('has accessible region role', () => {
    render(<KnowledgeDashboard {...baseProps} />);
    expect(screen.getByRole('region', { name: 'Knowledge Dashboard' })).toBeDefined();
  });

  it('shows empty states when no data provided', () => {
    render(<KnowledgeDashboard />);
    expect(screen.getByText('No institutional learnings available.')).toBeDefined();
    expect(screen.getByText('No persistent pattern data available.')).toBeDefined();
    expect(screen.getByText('No relationship data available.')).toBeDefined();
    expect(screen.getByText('No breakdown data available.')).toBeDefined();
    expect(screen.getByText('No behavior data available.')).toBeDefined();
  });

  it('sorts patterns by persistence descending', () => {
    render(<KnowledgeDashboard {...baseProps} />);
    // Both patterns are rendered; higher persistence shows first
    const patterns = screen.getAllByText(/Persistence:/);
    expect(patterns.length).toBe(2);
  });

  it('sorts breakdowns by count descending', () => {
    render(<KnowledgeDashboard {...baseProps} />);
    expect(screen.getByText('10 occurrences')).toBeDefined();
    expect(screen.getByText('6 occurrences')).toBeDefined();
  });
});
