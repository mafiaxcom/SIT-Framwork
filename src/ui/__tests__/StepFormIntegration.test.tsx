import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { getStepFormComponent } from '../components/steps/StepFactory';
import type { StepFormProps } from '../components/steps/StepFormBase';
import type { StepDTO } from '../../application';

// Mock useApp from StateContext (needed by WorkflowWorkspace tests if we use it,
// but here we test StepFactory components directly — no mock needed)

function makeStep(overrides: Partial<StepDTO> & { stepId: string; status: string }): StepDTO {
  return {
    stepEntityId: 'se_test',
    sessionId: 's1',
    stepId: overrides.stepId,
    sequenceNumber: 1,
    status: overrides.status,
    inputs: null,
    outputs: null,
    validationResults: [],
    startedAt: null,
    completedAt: null,
    invalidatedAt: null,
    notes: null,
    title: overrides.stepId,
    ...overrides,
  };
}

const defaultProps: StepFormProps = {
  step: makeStep({ stepId: 'htf_bias', status: 'AVAILABLE' }),
  values: {},
  setValue: vi.fn(),
  setValues: vi.fn(),
  onComplete: vi.fn(),
  readOnly: false,
  priorStepEntityId: null,
};

describe('StepFormFactory — all 13 forms render without error', () => {
  const stepIds = [
    'htf_bias',
    'htf_poi',
    'poi_contact',
    'opposing_move',
    'drop_to_m15_m30',
    'floors_and_ceilings',
    'structural_shift',
    'break_confirmation',
    'retest_confirmation',
    'rejection_confirmation',
    'trade_entry',
    'scalp_vs_hold',
    'journal_and_score',
  ];

  for (const stepId of stepIds) {
    it(`renders form component for ${stepId}`, () => {
      const Form = getStepFormComponent(stepId);
      expect(Form).not.toBeNull();
      const props: StepFormProps = {
        ...defaultProps,
        step: makeStep({ stepId, status: 'AVAILABLE' }),
      };
      const { container } = render(<Form {...props} />);
      expect(container.firstChild).not.toBeNull();
    });
  }

  it('returns null for unknown stepId', () => {
    expect(getStepFormComponent('nonexistent')).toBeNull();
  });

  it('htf_bias renders bias direction field', () => {
    const Form = getStepFormComponent('htf_bias')!;
    render(<Form {...defaultProps} step={makeStep({ stepId: 'htf_bias', status: 'AVAILABLE' })} />);
    expect(screen.getByText('Bias Direction')).toBeTruthy();
    expect(screen.getByText('Confidence Level')).toBeTruthy();
  });

  it('trade_entry renders position field labels', () => {
    const Form = getStepFormComponent('trade_entry')!;
    render(<Form {...defaultProps} step={makeStep({ stepId: 'trade_entry', status: 'AVAILABLE' })} />);
    expect(screen.getByText('Position Direction')).toBeTruthy();
    expect(screen.getByText('Stop Loss Price')).toBeTruthy();
    expect(screen.getByText('Entry Rationale')).toBeTruthy();
  });

  it('journal_and_score renders session outcome field', () => {
    const Form = getStepFormComponent('journal_and_score')!;
    render(<Form {...defaultProps} step={makeStep({ stepId: 'journal_and_score', status: 'AVAILABLE' })} />);
    expect(screen.getByText('Session Outcome')).toBeTruthy();
    expect(screen.getByText('Process Reflection')).toBeTruthy();
    expect(screen.getByText('What Went Well')).toBeTruthy();
  });

  it('renders read-only form when readOnly is true', () => {
    const Form = getStepFormComponent('htf_bias')!;
    render(
      <Form
        {...defaultProps}
        readOnly={true}
        values={{ instrument: 'EUR/USD', biasDirection: 'BULLISH' }}
        step={makeStep({ stepId: 'htf_bias', status: 'COMPLETED' })}
      />,
    );
    // Fields should still render labels
    expect(screen.getByText('Instrument')).toBeTruthy();
    expect(screen.getByText('Bias Direction')).toBeTruthy();
  });

  it('handles null values gracefully', () => {
    const Form = getStepFormComponent('htf_bias')!;
    const props: StepFormProps = {
      ...defaultProps,
      values: { instrument: 'EUR/USD', biasDirection: null },
    };
    const { container } = render(<Form {...props} />);
    expect(container.firstChild).not.toBeNull();
  });
});
