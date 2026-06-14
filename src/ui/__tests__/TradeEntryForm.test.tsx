import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TradeEntryForm } from '../components/steps/TradeEntryForm';
import type { StepDTO } from '../../application';

function createMockStep(overrides: Partial<StepDTO> = {}): StepDTO {
  return {
    stepEntityId: 'se11',
    sessionId: 's1',
    stepId: 'trade_entry',
    sequenceNumber: 11,
    status: 'IN_PROGRESS',
    inputs: null,
    outputs: null,
    validationResults: [],
    startedAt: new Date().toISOString(),
    completedAt: null,
    invalidatedAt: null,
    notes: null,
    title: 'Trade Entry',
    ...overrides,
  };
}

describe('TradeEntryForm', () => {
  const setValue = vi.fn();
  const setValues = vi.fn();
  const onComplete = vi.fn();

  it('renders all trade entry fields', () => {
    render(
      <TradeEntryForm
        step={createMockStep()}
        values={{}}
        setValue={setValue}
        setValues={setValues}
        onComplete={onComplete}
        readOnly={false}
        priorStepEntityId={null}
      />,
    );
    expect(screen.getByText('Entry Price')).toBeTruthy();
    expect(screen.getByText('Position Direction')).toBeTruthy();
    expect(screen.getByText('Position Size')).toBeTruthy();
    expect(screen.getByText('Stop Loss Price')).toBeTruthy();
    expect(screen.getByText('Entry Rationale')).toBeTruthy();
  });

  it('renders readOnly mode when status is COMPLETED', () => {
    render(
      <TradeEntryForm
        step={createMockStep({ status: 'COMPLETED' })}
        values={{ entryPrice: 1.1050, positionDirection: 'LONG' }}
        setValue={setValue}
        setValues={setValues}
        onComplete={onComplete}
        readOnly={true}
        priorStepEntityId={null}
      />,
    );
    const inputs = screen.getAllByRole('textbox');
    for (const input of inputs) {
      expect(input).toHaveProperty('readOnly', true);
    }
  });

  it('shows optional field labels', () => {
    render(
      <TradeEntryForm
        step={createMockStep()}
        values={{}}
        setValue={setValue}
        setValues={setValues}
        onComplete={onComplete}
        readOnly={false}
        priorStepEntityId={null}
      />,
    );
    expect(screen.getByText(/Take Profit Price \(optional\)/)).toBeTruthy();
    expect(screen.getByText(/Take Profit Basis \(optional\)/)).toBeTruthy();
  });
});
