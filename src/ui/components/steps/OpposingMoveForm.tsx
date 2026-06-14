// ============================================================
// src/ui/components/steps/OpposingMoveForm.tsx
//
// Step 4 — Opposing Move: Evaluate the counter-trend move
// after POI contact.
//
// Inputs: priorStepEntityId, opposingMoveDirection,
//         opposingMoveMagnitude, opposingMovePriceAction,
//         opposingMoveConfirmed, movingToLowerTimeframe
// Outputs: opposingMoveDirection, opposingMoveMagnitude,
//          opposingMoveConfirmed, movingToLowerTimeframe
// ============================================================

import React from 'react';
import type { StepFormProps } from './StepFormBase';
import { FormTextField, FormSelectField, FormCheckbox, FormSection } from './StepFormBase';

const directionOptions = [
  { value: 'UP', label: 'Up' },
  { value: 'DOWN', label: 'Down' },
  { value: 'SIDEWAYS', label: 'Sideways' },
];

export function OpposingMoveForm({ values, setValue, readOnly }: StepFormProps) {
  return (
    <div>
      <FormSection title="Opposing Move Assessment" />
      <FormSelectField
        label="Opposing Move Direction"
        value={(values.opposingMoveDirection as string) ?? ''}
        options={directionOptions}
        onChange={(v) => setValue('opposingMoveDirection', v)}
        readOnly={readOnly}
        required
      />
      <FormTextField
        label="Opposing Move Magnitude"
        value={(values.opposingMoveMagnitude as string) ?? ''}
        onChange={(v) => setValue('opposingMoveMagnitude', v)}
        readOnly={readOnly}
        placeholder="Describe the magnitude (e.g. '25 pips', '0.5%')"
        required
      />
      <FormTextField
        label="Opposing Move Price Action"
        value={(values.opposingMovePriceAction as string) ?? ''}
        onChange={(v) => setValue('opposingMovePriceAction', v)}
        readOnly={readOnly}
        placeholder="Describe price action during the opposing move"
        multiline
        required
      />
      <FormCheckbox
        label="Opposing Move Confirmed"
        checked={(values.opposingMoveConfirmed as boolean) ?? false}
        onChange={(v) => setValue('opposingMoveConfirmed', v)}
        readOnly={readOnly}
      />
      <FormCheckbox
        label="Moving to Lower Timeframe"
        checked={(values.movingToLowerTimeframe as boolean) ?? false}
        onChange={(v) => setValue('movingToLowerTimeframe', v)}
        readOnly={readOnly}
      />
    </div>
  );
}
