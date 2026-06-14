// ============================================================
// src/ui/components/steps/RetestConfirmationForm.tsx
//
// Step 9 — Retest Confirmation: Evaluate whether the broken
// level was retested.
//
// Inputs: priorStepEntityId, retestOccurred, levelRetested,
//         retestPriceAction, retestQuality, levelRoleFlipped,
//         confirmation
// Outputs: retestOccurred, levelRetested, retestQuality,
//          levelRoleFlipped, confirmation
// ============================================================

import React from 'react';
import type { StepFormProps } from './StepFormBase';
import { FormTextField, FormSelectField, FormCheckbox, FormSection } from './StepFormBase';

const retestStatusOptions = [
  { value: 'YES', label: 'Yes' },
  { value: 'NO', label: 'No' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
];

const retestQualityOptions = [
  { value: 'CLEAN', label: 'Clean' },
  { value: 'MESSY', label: 'Messy' },
  { value: 'NO_CLEAR_RETEST', label: 'No Clear Retest' },
];

const roleFlipOptions = [
  { value: 'YES', label: 'Yes' },
  { value: 'NO', label: 'No' },
  { value: 'PARTIAL', label: 'Partial' },
];

export function RetestConfirmationForm({ values, setValue, readOnly }: StepFormProps) {
  return (
    <div>
      <FormSection title="Retest Confirmation" />
      <FormSelectField
        label="Retest Occurred"
        value={(values.retestOccurred as string) ?? ''}
        options={retestStatusOptions}
        onChange={(v) => setValue('retestOccurred', v)}
        readOnly={readOnly}
        required
      />
      <FormTextField
        label="Level Retested"
        value={(values.levelRetested as string) ?? ''}
        onChange={(v) => setValue('levelRetested', v)}
        readOnly={readOnly}
        placeholder="Which level was retested?"
      />
      <FormTextField
        label="Retest Price Action"
        value={(values.retestPriceAction as string) ?? ''}
        onChange={(v) => setValue('retestPriceAction', v)}
        readOnly={readOnly}
        placeholder="Describe the price action during retest"
        multiline
      />
      {values.retestOccurred === 'YES' && (
        <FormSelectField
          label="Retest Quality"
          value={(values.retestQuality as string) ?? ''}
          options={retestQualityOptions}
          onChange={(v) => setValue('retestQuality', v)}
          readOnly={readOnly}
        />
      )}
      <FormSelectField
        label="Level Role Flipped"
        value={(values.levelRoleFlipped as string) ?? ''}
        options={roleFlipOptions}
        onChange={(v) => setValue('levelRoleFlipped', v)}
        readOnly={readOnly}
        required
      />
      <FormCheckbox
        label="Confirmation Obtained"
        checked={(values.confirmation as boolean) ?? false}
        onChange={(v) => setValue('confirmation', v)}
        readOnly={readOnly}
      />
    </div>
  );
}
