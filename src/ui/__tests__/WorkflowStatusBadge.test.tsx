import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WorkflowStatusBadge } from '../components/workflow/WorkflowStatusBadge';

describe('WorkflowStatusBadge', () => {
  it('renders LOCKED status', () => {
    render(<WorkflowStatusBadge status="LOCKED" />);
    expect(screen.getByText('Locked')).toBeTruthy();
    const badge = screen.getByText('Locked');
    expect(badge.getAttribute('data-status')).toBe('LOCKED');
  });

  it('renders AVAILABLE status', () => {
    render(<WorkflowStatusBadge status="AVAILABLE" />);
    expect(screen.getByText('Available')).toBeTruthy();
    const badge = screen.getByText('Available');
    expect(badge.getAttribute('data-status')).toBe('AVAILABLE');
  });

  it('renders IN_PROGRESS status', () => {
    render(<WorkflowStatusBadge status="IN_PROGRESS" />);
    expect(screen.getByText('In Progress')).toBeTruthy();
    const badge = screen.getByText('In Progress');
    expect(badge.getAttribute('data-status')).toBe('IN_PROGRESS');
  });

  it('renders COMPLETED status', () => {
    render(<WorkflowStatusBadge status="COMPLETED" />);
    expect(screen.getByText('Completed')).toBeTruthy();
    const badge = screen.getByText('Completed');
    expect(badge.getAttribute('data-status')).toBe('COMPLETED');
  });

  it('renders INVALIDATED status', () => {
    render(<WorkflowStatusBadge status="INVALIDATED" />);
    expect(screen.getByText('Invalidated')).toBeTruthy();
    const badge = screen.getByText('Invalidated');
    expect(badge.getAttribute('data-status')).toBe('INVALIDATED');
  });

  it('renders fallback for unknown status', () => {
    render(<WorkflowStatusBadge status="UNKNOWN" />);
    expect(screen.getByText('Unknown')).toBeTruthy();
  });
});
