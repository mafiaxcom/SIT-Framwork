import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { WorkflowNavigator } from '../components/WorkflowNavigator';
import type { StepDTO } from '../../application';

// Mutable mock state — vi.hoisted runs before vi.mock so the factory
// captures a stable reference that tests can mutate per-scenario.
const { mockApp } = vi.hoisted(() => ({
  mockApp: {
    applicationState: { isProcessing: false } as { isProcessing: boolean },
    workflowProgress: { completedSteps: 0, totalSteps: 13, progressPercent: 0 },
    selectedStepId: null as string | null,
  },
}));

vi.mock('../context/StateContext', () => ({
  useApp: () => mockApp,
}));

const stepTitles: Record<string, string> = {
  htf_bias: 'HTF Bias',
  htf_poi: 'HTF POI',
  poi_contact: 'POI Contact',
  opposing_move: 'Opposing Move',
  drop_to_m15_m30: 'Drop To M15/M30',
  floors_and_ceilings: 'Floors & Ceilings',
  structural_shift: 'Structural Shift',
  break_confirmation: 'Break Confirmation',
  retest_confirmation: 'Retest Confirmation',
  rejection_confirmation: 'Rejection Confirmation',
  trade_entry: 'Trade Entry',
  scalp_vs_hold: 'Scalp vs Hold',
  journal_and_score: 'Journal & Score',
};

function createMockSteps(): StepDTO[] {
  const stepIds = [
    'htf_bias', 'htf_poi', 'poi_contact', 'opposing_move',
    'drop_to_m15_m30', 'floors_and_ceilings', 'structural_shift',
    'break_confirmation', 'retest_confirmation', 'rejection_confirmation',
    'trade_entry', 'scalp_vs_hold', 'journal_and_score',
  ];

  return stepIds.map((id, i) => ({
    stepEntityId: `se_${id}`,
    sessionId: 's1',
    stepId: id,
    sequenceNumber: i + 1,
    status: i === 0 ? 'AVAILABLE' : 'LOCKED',
    inputs: null,
    outputs: null,
    validationResults: [],
    startedAt: null,
    completedAt: null,
    invalidatedAt: null,
    notes: null,
    title: stepTitles[id] ?? id.replace(/_/g, ' '),
  }));
}

describe('WorkflowNavigator', () => {
  const onSelectStep = vi.fn();
  const onBackToSessions = vi.fn();

  beforeEach(() => {
    // Reset mock to defaults before each test
    mockApp.applicationState = { isProcessing: false };
    mockApp.workflowProgress = { completedSteps: 0, totalSteps: 13, progressPercent: 0 };
    mockApp.selectedStepId = null;
    // Clear call state on shared mocks so assertions aren't poisoned by previous tests
    onSelectStep.mockReset();
    onBackToSessions.mockReset();
  });

  it('renders all 13 steps', () => {
    render(
      <WorkflowNavigator
        steps={createMockSteps()}
        onSelectStep={onSelectStep}
        onBackToSessions={onBackToSessions}
      />,
    );
    // Step titles rendered with sequence prefix ("1. HTF Bias")
    expect(screen.getByText(/HTF Bias/)).toBeTruthy();
    expect(screen.getByText(/Trade Entry/)).toBeTruthy();
    expect(screen.getByText(/Journal & Score/)).toBeTruthy();
  });

  it('shows progress bar', () => {
    mockApp.workflowProgress = { completedSteps: 1, totalSteps: 13, progressPercent: 8 };
    const steps = createMockSteps();
    steps[0].status = 'COMPLETED';
    render(
      <WorkflowNavigator
        steps={steps}
        onSelectStep={onSelectStep}
        onBackToSessions={onBackToSessions}
      />,
    );
    expect(screen.getByText(/Progress/)).toBeTruthy();
    expect(screen.getByText(/1\/13/)).toBeTruthy();
  });

  it('calls onSelectStep when clicking an available step', () => {
    const steps = createMockSteps();
    steps[0].status = 'AVAILABLE';
    render(
      <WorkflowNavigator
        steps={steps}
        onSelectStep={onSelectStep}
        onBackToSessions={onBackToSessions}
      />,
    );
    fireEvent.click(screen.getByText(/HTF Bias/));
    expect(onSelectStep).toHaveBeenCalledWith('htf_bias');
  });

  it('does not call onSelectStep when clicking a locked step', () => {
    render(
      <WorkflowNavigator
        steps={createMockSteps()}
        onSelectStep={onSelectStep}
        onBackToSessions={onBackToSessions}
      />,
    );
    // HTF POI is locked (sequence 2) — renders as "2. HTF POI"
    fireEvent.click(screen.getByText(/HTF POI/));
    expect(onSelectStep).not.toHaveBeenCalled();
  });

  it('calls onBackToSessions when back button is clicked', () => {
    render(
      <WorkflowNavigator
        steps={createMockSteps()}
        onSelectStep={onSelectStep}
        onBackToSessions={onBackToSessions}
      />,
    );
    fireEvent.click(screen.getByText('← Sessions'));
    expect(onBackToSessions).toHaveBeenCalledOnce();
  });

  it('shows status labels for each step', () => {
    const steps = createMockSteps();
    steps[0].status = 'IN_PROGRESS';
    steps[1].status = 'AVAILABLE';
    render(
      <WorkflowNavigator
        steps={steps}
        onSelectStep={onSelectStep}
        onBackToSessions={onBackToSessions}
      />,
    );
    expect(screen.getByText('In Progress')).toBeTruthy();
    // "Locked" appears on every locked step badge; pick the first
    expect(screen.getAllByText('Locked')[0]).toBeTruthy();
  });

  it('highlights the current selected step', () => {
    mockApp.selectedStepId = 'htf_bias';
    const steps = createMockSteps();
    render(
      <WorkflowNavigator
        steps={steps}
        onSelectStep={onSelectStep}
        onBackToSessions={onBackToSessions}
      />,
    );
    // The selected step should have aria-current="step"
    const selected = screen.getByRole('button', { name: /Step 1: HTF Bias/ });
    expect(selected.getAttribute('aria-current')).toBe('step');
  });

  it('correct ordering matches sequence numbers', () => {
    const steps = createMockSteps();
    render(
      <WorkflowNavigator
        steps={steps}
        onSelectStep={onSelectStep}
        onBackToSessions={onBackToSessions}
      />,
    );
    // Check a few positions: step 1, step 11, step 13
    expect(screen.getByText(/1\. HTF Bias/)).toBeTruthy();
    expect(screen.getByText(/11\. Trade Entry/)).toBeTruthy();
    expect(screen.getByText(/13\. Journal & Score/)).toBeTruthy();
  });

  it('available step is clickable', () => {
    const steps = createMockSteps();
    // Step 2 is locked by default, make it available
    steps[1].status = 'AVAILABLE';
    render(
      <WorkflowNavigator
        steps={steps}
        onSelectStep={onSelectStep}
        onBackToSessions={onBackToSessions}
      />,
    );
    fireEvent.click(screen.getByText(/HTF POI/));
    expect(onSelectStep).toHaveBeenCalledWith('htf_poi');
  });
});
