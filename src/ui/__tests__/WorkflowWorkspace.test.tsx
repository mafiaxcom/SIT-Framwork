import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { WorkflowWorkspace } from '../components/workflow/WorkflowWorkspace';
import type { StepDTO } from '../../application';
import { InstrumentType } from '../../instruments';

// Mock useApp from StateContext
const mockStartStep = vi.fn();
const mockCompleteStep = vi.fn(() => ({ success: true, data: {} }));
const mockEditStep = vi.fn();
const mockAbandonStep = vi.fn();
const mockClearError = vi.fn();

const defaultMockApp = {
  startStep: mockStartStep,
  completeStep: mockCompleteStep,
  editStep: mockEditStep,
  abandonStep: mockAbandonStep,
  isProcessing: false,
  hasError: false,
  errorMessage: null,
  clearError: mockClearError,
  validationResults: [],
};

vi.mock('../context/StateContext', () => ({
  useApp: () => defaultMockApp,
}));

function makeStep(overrides: Partial<StepDTO> & { status: string }): StepDTO {
  return {
    stepEntityId: 'se_test',
    sessionId: 's1',
    stepId: 'htf_bias',
    sequenceNumber: 1,
    status: overrides.status,
    inputs: null,
    outputs: null,
    validationResults: [],
    startedAt: null,
    completedAt: null,
    invalidatedAt: null,
    notes: null,
    title: 'HTF Bias',
    ...overrides,
  };
}

function makeAllSteps(currentStatus: string): StepDTO[] {
  return [
    makeStep({ stepId: 'htf_bias', sequenceNumber: 1, status: currentStatus, title: 'HTF Bias' }),
    makeStep({ stepId: 'htf_poi', sequenceNumber: 2, status: 'LOCKED', title: 'HTF POI' }),
  ];
}

describe('WorkflowWorkspace', () => {
  it('shows select message when no step is provided', () => {
    render(<WorkflowWorkspace step={null} allSteps={[]} />);
    expect(screen.getByText('Select a Step')).toBeTruthy();
    expect(screen.getByText(/Choose a step from the navigator/)).toBeTruthy();
  });

  it('renders step number and title', () => {
    const step = makeStep({ status: 'AVAILABLE' });
    render(<WorkflowWorkspace step={step} allSteps={[]} />);
    expect(screen.getByText(/Step 1: HTF Bias/)).toBeTruthy();
  });

  it('renders status badge', () => {
    const step = makeStep({ status: 'AVAILABLE' });
    render(<WorkflowWorkspace step={step} allSteps={[]} />);
    expect(screen.getByText('Available')).toBeTruthy();
  });

  it('shows locked message', () => {
    const step = makeStep({ status: 'LOCKED' });
    render(<WorkflowWorkspace step={step} allSteps={makeAllSteps('LOCKED')} />);
    expect(screen.getByText(/Complete previous workflow steps first/)).toBeTruthy();
  });

  it('renders form fields for AVAILABLE step', () => {
    const step = makeStep({ status: 'AVAILABLE' });
    render(<WorkflowWorkspace step={step} allSteps={makeAllSteps('AVAILABLE')} />);
    // HtfBiasForm should render its field labels
    expect(screen.getByText('Instrument')).toBeTruthy();
    expect(screen.getByText('Bias Direction')).toBeTruthy();
    // Start Step action button visible
    expect(screen.getByText('Start Step')).toBeTruthy();
  });

  it('renders form fields and actions for IN_PROGRESS step', () => {
    const step = makeStep({ status: 'IN_PROGRESS', startedAt: '2025-01-01T10:00:00Z' });
    render(<WorkflowWorkspace step={step} allSteps={makeAllSteps('IN_PROGRESS')} />);
    // HtfBiasForm should render
    expect(screen.getByText('Basis from Price Action')).toBeTruthy();
    expect(screen.getByText('Confidence Level')).toBeTruthy();
    // Action buttons for IN_PROGRESS (appears in both action bar + inline form)
    expect(screen.getAllByText('Complete Step').length).toBe(2);
    expect(screen.getByText('Abandon')).toBeTruthy();
  });

  it('renders completed step form in read-only mode', () => {
    const step = makeStep({
      status: 'COMPLETED',
      completedAt: '2025-01-01T10:00:00Z',
      inputs: { instrument: 'EUR/USD', biasDirection: 'BULLISH' },
    });
    render(<WorkflowWorkspace step={step} allSteps={makeAllSteps('COMPLETED')} />);
    // Should show completion info
    expect(screen.getByText(/Completed:/)).toBeTruthy();
    // Read-only form should still have field labels
    expect(screen.getByText('Instrument')).toBeTruthy();
    // Edit button visible for COMPLETED
    expect(screen.getByText('Edit')).toBeTruthy();
  });

  it('shows invalidated warning and form fields', () => {
    const step = makeStep({ status: 'INVALIDATED', invalidatedAt: '2025-01-01T10:00:00Z' });
    render(<WorkflowWorkspace step={step} allSteps={makeAllSteps('INVALIDATED')} />);
    expect(screen.getByText(/This step has been invalidated/)).toBeTruthy();
    // Form fields still render (read-only)
    expect(screen.getByText('Higher Timeframe')).toBeTruthy();
  });

  it('shows dependencies', () => {
    const allSteps = [
      makeStep({ stepId: 'htf_bias', sequenceNumber: 1, status: 'COMPLETED', title: 'HTF Bias' }),
      makeStep({ stepId: 'htf_poi', sequenceNumber: 2, status: 'AVAILABLE', title: 'HTF POI' }),
    ];
    render(<WorkflowWorkspace step={allSteps[1]} allSteps={allSteps} />);
    expect(screen.getByText(/Depends on/)).toBeTruthy();
    expect(screen.getByText(/Step 1: HTF Bias/)).toBeTruthy();
  });

  it('shows mandatory disclaimer', () => {
    const step = makeStep({ status: 'AVAILABLE' });
    render(<WorkflowWorkspace step={step} allSteps={[]} />);
    expect(screen.getByTestId('workspace-disclaimer')).toBeTruthy();
    expect(
      screen.getByText(/does not generate trading signals/),
    ).toBeTruthy();
  });

  it('does not show action bar for LOCKED step', () => {
    const step = makeStep({ status: 'LOCKED' });
    render(<WorkflowWorkspace step={step} allSteps={makeAllSteps('LOCKED')} />);
    expect(screen.queryByTestId('step-action-bar')).toBeNull();
  });

  it('submits StepInputs { stepId, data } format when completing step', () => {
    mockCompleteStep.mockClear();
    const step = makeStep({ status: 'IN_PROGRESS', startedAt: '2025-01-01T10:00:00Z' });
    render(<WorkflowWorkspace step={step} allSteps={makeAllSteps('IN_PROGRESS')} />);

    fireEvent.change(screen.getByRole('combobox', { name: /Instrument/ }), {
      target: { value: InstrumentType.VIX75 },
    });
    fireEvent.change(screen.getByRole('combobox', { name: /Higher Timeframe/ }), {
      target: { value: 'H1' },
    });
    fireEvent.change(screen.getByRole('combobox', { name: /Bias Direction/ }), {
      target: { value: 'BULLISH' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /Basis from Price Action/ }), {
      target: { value: 'Strong bullish breakout on H1' },
    });
    fireEvent.change(screen.getByRole('combobox', { name: /Confidence Level/ }), {
      target: { value: 'HIGH' },
    });

    fireEvent.click(screen.getAllByText('Complete Step')[0]);

    expect(mockCompleteStep).toHaveBeenCalledTimes(1);
    const [, submittedInputs] = mockCompleteStep.mock.calls[0];

    expect(submittedInputs.stepId).toBe('htf_bias');
    expect(submittedInputs.data).toBeDefined();
    expect(submittedInputs.data.instrument).toBe(InstrumentType.VIX75);
    expect(submittedInputs.data.higherTimeframe).toBe('H1');
    expect(submittedInputs.data.biasDirection).toBe('BULLISH');
    expect(submittedInputs.data.basisFromPriceAction).toBe('Strong bullish breakout on H1');
    expect(submittedInputs.data.confidenceLevel).toBe('HIGH');
    expect(submittedInputs.data.timestamp).toBeDefined();
    expect(submittedInputs.data.priorStepEntityId).toBeNull();
  });

  it('submits StepOutputs { stepId, data } format when completing step', () => {
    mockCompleteStep.mockClear();
    const step = makeStep({ status: 'IN_PROGRESS', startedAt: '2025-01-01T10:00:00Z' });
    render(<WorkflowWorkspace step={step} allSteps={makeAllSteps('IN_PROGRESS')} />);

    fireEvent.change(screen.getByRole('combobox', { name: /Instrument/ }), {
      target: { value: InstrumentType.VIX75 },
    });
    fireEvent.change(screen.getByRole('combobox', { name: /Higher Timeframe/ }), {
      target: { value: 'H1' },
    });
    fireEvent.change(screen.getByRole('combobox', { name: /Bias Direction/ }), {
      target: { value: 'BULLISH' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /Basis from Price Action/ }), {
      target: { value: 'Clear bullish structure' },
    });
    fireEvent.change(screen.getByRole('combobox', { name: /Confidence Level/ }), {
      target: { value: 'HIGH' },
    });

    fireEvent.click(screen.getAllByText('Complete Step')[0]);

    expect(mockCompleteStep).toHaveBeenCalledTimes(1);
    const [, , submittedOutputs] = mockCompleteStep.mock.calls[0];

    expect(submittedOutputs.stepId).toBe('htf_bias');
    expect(submittedOutputs.data).toBeDefined();
    expect(submittedOutputs.data.biasDirection).toBe('BULLISH');
    expect(submittedOutputs.data.basisFromPriceAction).toBe('Clear bullish structure');
    expect(submittedOutputs.data.confidenceLevel).toBe('HIGH');
    expect(submittedOutputs.data.instrument).toBeUndefined();
  });

  it('restores flat form values from StepInputs discriminated union', () => {
    const inputs = {
      stepId: 'htf_bias',
      data: {
        instrument: 'VIX 75',
        higherTimeframe: 'H1',
        biasDirection: 'BULLISH',
        basisFromPriceAction: 'Existing analysis',
        confidenceLevel: 'HIGH',
        timestamp: '2025-01-01T10:00:00.000Z',
      },
    };
    const step = makeStep({
      status: 'COMPLETED',
      completedAt: '2025-01-01T10:05:00Z',
      inputs: inputs as any,
    });
    render(<WorkflowWorkspace step={step} allSteps={makeAllSteps('COMPLETED')} />);
    expect(screen.getByText('Instrument')).toBeTruthy();
    expect(screen.getByText('Bias Direction')).toBeTruthy();
  });
});
