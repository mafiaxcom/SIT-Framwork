import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { HtfBiasForm } from '../components/steps/HtfBiasForm';
import type { StepDTO } from '../../application';
import { InstrumentType } from '../../instruments';

function createMockStep(overrides: Partial<StepDTO> = {}): StepDTO {
  return {
    stepEntityId: 'se1',
    sessionId: 's1',
    stepId: 'htf_bias',
    sequenceNumber: 1,
    status: 'IN_PROGRESS',
    inputs: null,
    outputs: null,
    validationResults: [],
    startedAt: new Date().toISOString(),
    completedAt: null,
    invalidatedAt: null,
    notes: null,
    title: 'HTF Bias',
    ...overrides,
  };
}

describe('HtfBiasForm', () => {
  const setValue = vi.fn();
  const setValues = vi.fn();
  const onComplete = vi.fn();

  it('renders all form fields', () => {
    render(
      <HtfBiasForm
        step={createMockStep()}
        values={{}}
        setValue={setValue}
        setValues={setValues}
        onComplete={onComplete}
        readOnly={false}
        priorStepEntityId={null}
      />,
    );
    expect(screen.getByText('Instrument')).toBeTruthy();
    expect(screen.getByText('Higher Timeframe')).toBeTruthy();
    expect(screen.getByText('Bias Direction')).toBeTruthy();
    expect(screen.getByText('Basis from Price Action')).toBeTruthy();
    expect(screen.getByText('Confidence Level')).toBeTruthy();
  });

  it('calls setValue when instrument is typed', () => {
    render(
      <HtfBiasForm
        step={createMockStep()}
        values={{}}
        setValue={setValue}
        setValues={setValues}
        onComplete={onComplete}
        readOnly={false}
        priorStepEntityId={null}
      />,
    );
    fireEvent.change(screen.getByTestId('instrument-input'), {
      target: { value: InstrumentType.VIX75 },
    });
    expect(setValue).toHaveBeenCalledWith('instrument', InstrumentType.VIX75);
  });

  it('renders in readOnly mode without interaction', () => {
    render(
      <HtfBiasForm
        step={createMockStep({ status: 'COMPLETED' })}
        values={{ instrument: 'EUR/USD', biasDirection: 'BULLISH' }}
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

  it('renders with pre-populated values', () => {
    render(
      <HtfBiasForm
        step={createMockStep()}
        values={{
          instrument: InstrumentType.VIX75,
          higherTimeframe: 'H4',
          biasDirection: 'BULLISH',
          basisFromPriceAction: 'Strong breakout',
          confidenceLevel: 'HIGH',
        }}
        setValue={setValue}
        setValues={setValues}
        onComplete={onComplete}
        readOnly={false}
        priorStepEntityId={null}
      />,
    );
    const instrumentInput = screen.getByTestId('instrument-input') as HTMLSelectElement;
    expect(instrumentInput.value).toBe(InstrumentType.VIX75);
  });
});
