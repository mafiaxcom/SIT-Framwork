// ============================================================
// src/ui/components/steps/BreakConfirmationForm.tsx
//
// Step 8 — Break Confirmation: Confirm the break of a
// structural level.
//
// Inputs: priorStepEntityId, breakConfirmed, breakEvidence,
//         breakQuality, candleCloseBeyondLevel, timeSinceBreak
// Outputs: breakConfirmed, breakQuality, candleCloseBeyondLevel
// ============================================================

import React from 'react';
import type { StepFormProps } from './StepFormBase';
import { FormTextField, FormSelectField, FormCheckbox, FormSection } from './StepFormBase';

const breakQualityOptions = [
  { value: 'CLEAN', label: 'Clean' },
  { value: 'MESSY', label: 'Messy' },
  { value: 'INDECISIVE', label: 'Indecisive' },
];

const closeStatusOptions = [
  { value: 'YES', label: 'Yes' },
  { value: 'NO', label: 'No' },
  { value: 'PARTIAL', label: 'Partial' },
];

const durationOptions = [
  { value: 'SHORT', label: 'Short' },
  { value: 'MODERATE', label: 'Moderate' },
  { value: 'EXTENDED', label: 'Extended' },
];

export function BreakConfirmationForm({ values, setValue, readOnly }: StepFormProps) {
  return (
    <div>
      <FormSection title="Break Confirmation" />
      <FormCheckbox
        label="Break Confirmed"
        checked={(values.breakConfirmed as boolean) ?? false}
        onChange={(v) => setValue('breakConfirmed', v)}
        readOnly={readOnly}
      />
      <FormTextField
        label="Break Evidence"
        value={(values.breakEvidence as string) ?? ''}
        onChange={(v) => setValue('breakEvidence', v)}
        readOnly={readOnly}
        placeholder="What evidence supports the break?"
        multiline
      />
      <FormSelectField
        label="Break Quality"
        value={(values.breakQuality as string) ?? ''}
        options={breakQualityOptions}
        onChange={(v) => setValue('breakQuality', v)}
        readOnly={readOnly}
        required
      />
      <FormSelectField
        label="Candle Close Beyond Level"
        value={(values.candleCloseBeyondLevel as string) ?? ''}
        options={closeStatusOptions}
        onChange={(v) => setValue('candleCloseBeyondLevel', v)}
        readOnly={readOnly}
        required
      />
      <FormSelectField
        label="Time Since Break"
        value={(values.timeSinceBreak as string) ?? ''}
        options={durationOptions}
        onChange={(v) => setValue('timeSinceBreak', v)}
        readOnly={readOnly}
        required
      />
    </div>
  );
}
