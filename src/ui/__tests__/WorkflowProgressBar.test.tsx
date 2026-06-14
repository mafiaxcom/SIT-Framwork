import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WorkflowProgressBar } from '../components/workflow/WorkflowProgressBar';

describe('WorkflowProgressBar', () => {
  it('shows 0/13 at start', () => {
    render(<WorkflowProgressBar completedSteps={0} totalSteps={13} />);
    expect(screen.getByText('0/13 Complete')).toBeTruthy();
    expect(screen.getByText('Progress')).toBeTruthy();
  });

  it('shows partial completion', () => {
    render(<WorkflowProgressBar completedSteps={7} totalSteps={13} />);
    expect(screen.getByText('7/13 Complete')).toBeTruthy();
  });

  it('shows 13/13 at full completion', () => {
    render(<WorkflowProgressBar completedSteps={13} totalSteps={13} />);
    expect(screen.getByText('13/13 Complete')).toBeTruthy();
  });

  it('renders progress bar fill with correct width', () => {
    render(<WorkflowProgressBar completedSteps={4} totalSteps={13} />);
    const fill = screen.getByTestId('progress-bar-fill');
    expect(fill).toBeTruthy();
    // 4/13 ≈ 31%
    expect(fill.style.width).toBe('31%');
  });

  it('renders 100% width at full completion', () => {
    render(<WorkflowProgressBar completedSteps={13} totalSteps={13} />);
    const fill = screen.getByTestId('progress-bar-fill');
    expect(fill.style.width).toBe('100%');
  });

  it('handles zero total steps gracefully', () => {
    render(<WorkflowProgressBar completedSteps={0} totalSteps={0} />);
    expect(screen.getByText('0/0 Complete')).toBeTruthy();
    const fill = screen.getByTestId('progress-bar-fill');
    expect(fill.style.width).toBe('0%');
  });
});
