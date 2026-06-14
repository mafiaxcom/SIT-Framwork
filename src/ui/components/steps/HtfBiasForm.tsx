// ============================================================
// src/ui/components/steps/HtfBiasForm.tsx
//
// Step 1 — HTF Bias: Determine the higher-timeframe directional
// bias before analysis.
//
// Inputs: instrument, higherTimeframe, biasDirection,
//         basisFromPriceAction, confidenceLevel, timestamp
// Outputs: biasDirection, basisFromPriceAction, confidenceLevel
// ============================================================

import React from 'react';
import type { StepFormProps } from './StepFormBase';
import { FormTextField, FormSelectField, FormSection } from './StepFormBase';

const biasOptions = [
  { value: 'BULLISH', label: 'Bullish' },
  { value: 'BEARISH', label: 'Bearish' },
  { value: 'NEUTRAL', label: 'Neutral' },
];

const confidenceOptions = [
  { value: 'HIGH', label: 'High' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'LOW', label: 'Low' },
];

const timeframeOptions = [
  { value: 'M1', label: '1 Minute' },
  { value: 'M5', label: '5 Minutes' },
  { value: 'M15', label: '15 Minutes' },
  { value: 'M30', label: '30 Minutes' },
  { value: 'H1', label: '1 Hour' },
  { value: 'H4', label: '4 Hours' },
  { value: 'D1', label: 'Daily' },
  { value: 'W1', label: 'Weekly' },
  { value: 'MN', label: 'Monthly' },
];

export function HtfBiasForm({ values, setValue, readOnly }: StepFormProps) {
  return (
    <div>
      <FormSection title="Higher Timeframe Bias Assessment" />
      <FormTextField
        label="Instrument"
        value={(values.instrument as string) ?? ''}
        onChange={(v) => setValue('instrument', v)}
        readOnly={readOnly}
        placeholder="e.g. EUR/USD"
        required
      />
      <FormSelectField
        label="Higher Timeframe"
        value={(values.higherTimeframe as string) ?? ''}
        options={timeframeOptions}
        onChange={(v) => setValue('higherTimeframe', v)}
        readOnly={readOnly}
        required
      />
      <FormSelectField
        label="Bias Direction"
        value={(values.biasDirection as string) ?? ''}
        options={biasOptions}
        onChange={(v) => setValue('biasDirection', v)}
        readOnly={readOnly}
        required
      />
      <FormTextField
        label="Basis from Price Action"
        value={(values.basisFromPriceAction as string) ?? ''}
        onChange={(v) => setValue('basisFromPriceAction', v)}
        readOnly={readOnly}
        placeholder="Explain the price action basis for this bias"
        multiline
        required
      />
      <FormSelectField
        label="Confidence Level"
        value={(values.confidenceLevel as string) ?? ''}
        options={confidenceOptions}
        onChange={(v) => setValue('confidenceLevel', v)}
        readOnly={readOnly}
        required
      />
    </div>
  );
}
