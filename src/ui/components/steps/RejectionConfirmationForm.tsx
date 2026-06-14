// ============================================================
// src/ui/components/steps/RejectionConfirmationForm.tsx
//
// Step 10 — Rejection Confirmation: Confirm price rejection
// at the retested level.
//
// Inputs: priorStepEntityId, rejectionObserved,
//         rejectionEvidence, rejectionQuality,
//         rejectionDirection, rejectionConfirmation, readyForEntry
// Outputs: rejectionObserved, rejectionQuality,
//          rejectionDirection, rejectionConfirmation, readyForEntry
// ============================================================

import React from 'react';
import type { StepFormProps } from './StepFormBase';
import { FormTextField, FormSelectField, FormCheckbox, FormSection } from './StepFormBase';

const rejectionStatusOptions = [
  { value: 'YES', label: 'Yes' },
  { value: 'NO', label: 'No' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
];

const rejectionQualityOptions = [
  { value: 'CLEAR', label: 'Clear' },
  { value: 'MODERATE', label: 'Moderate' },
  { value: 'UNCLEAR', label: 'Unclear' },
];

const directionOptions = [
  { value: 'BULLISH', label: 'Bullish' },
  { value: 'BEARISH', label: 'Bearish' },
  { value: 'SIDEWAYS', label: 'Sideways' },
];

export function RejectionConfirmationForm({ values, setValue, readOnly }: StepFormProps) {
  return (
    <div>
      <FormSection title="Rejection Confirmation" />
      <FormSelectField
        label="Rejection Observed"
        value={(values.rejectionObserved as string) ?? ''}
        options={rejectionStatusOptions}
        onChange={(v) => setValue('rejectionObserved', v)}
        readOnly={readOnly}
        required
      />
      <FormTextField
        label="Rejection Evidence"
        value={(values.rejectionEvidence as string) ?? ''}
        onChange={(v) => setValue('rejectionEvidence', v)}
        readOnly={readOnly}
        placeholder="What evidence shows rejection?"
        multiline
      />
      {values.rejectionObserved === 'YES' && (
        <FormSelectField
          label="Rejection Quality"
          value={(values.rejectionQuality as string) ?? ''}
          options={rejectionQualityOptions}
          onChange={(v) => setValue('rejectionQuality', v)}
          readOnly={readOnly}
        />
      )}
      <FormSelectField
        label="Rejection Direction"
        value={(values.rejectionDirection as string) ?? ''}
        options={directionOptions}
        onChange={(v) => setValue('rejectionDirection', v)}
        readOnly={readOnly}
        required
      />
      <FormCheckbox
        label="Rejection Confirmed"
        checked={(values.rejectionConfirmation as boolean) ?? false}
        onChange={(v) => setValue('rejectionConfirmation', v)}
        readOnly={readOnly}
      />
      <FormCheckbox
        label="Ready for Entry"
        checked={(values.readyForEntry as boolean) ?? false}
        onChange={(v) => setValue('readyForEntry', v)}
        readOnly={readOnly}
      />
    </div>
  );
}
