// ============================================================
// src/ui/components/steps/StructuralShiftForm.tsx
//
// Step 7 — Structural Shift: Identify the market structure
// shift on the lower timeframe.
//
// Inputs: priorStepEntityId, marketStructurePriorToShift,
//         shiftIdentification, shiftType, levelBroken,
//         shiftDescription, directionOfShift
// Outputs: shiftType, levelBroken, shiftDescription, directionOfShift
// ============================================================

import React from 'react';
import type { StepFormProps } from './StepFormBase';
import { FormTextField, FormSelectField, FormSection } from './StepFormBase';

const shiftTypeOptions = [
  { value: 'BOS', label: 'BOS (Break of Structure)' },
  { value: 'CHOCH', label: 'CHoCH (Change of Character)' },
  { value: 'MSS', label: 'MSS (Market Structure Shift)' },
];

const directionOptions = [
  { value: 'BULLISH', label: 'Bullish' },
  { value: 'BEARISH', label: 'Bearish' },
];

export function StructuralShiftForm({ values, setValue, readOnly }: StepFormProps) {
  return (
    <div>
      <FormSection title="Structural Shift Identification" />
      <FormTextField
        label="Market Structure Prior to Shift"
        value={(values.marketStructurePriorToShift as string) ?? ''}
        onChange={(v) => setValue('marketStructurePriorToShift', v)}
        readOnly={readOnly}
        placeholder="Describe the market structure before the shift"
        multiline
        required
      />
      <FormTextField
        label="Shift Identification"
        value={(values.shiftIdentification as string) ?? ''}
        onChange={(v) => setValue('shiftIdentification', v)}
        readOnly={readOnly}
        placeholder="How was the shift identified?"
        multiline
        required
      />
      <FormSelectField
        label="Shift Type"
        value={(values.shiftType as string) ?? ''}
        options={shiftTypeOptions}
        onChange={(v) => setValue('shiftType', v)}
        readOnly={readOnly}
        required
      />
      <FormTextField
        label="Level Broken"
        value={(values.levelBroken as string) ?? ''}
        onChange={(v) => setValue('levelBroken', v)}
        readOnly={readOnly}
        placeholder="e.g. 'Swing high at 1.1050'"
        required
      />
      <FormTextField
        label="Shift Description"
        value={(values.shiftDescription as string) ?? ''}
        onChange={(v) => setValue('shiftDescription', v)}
        readOnly={readOnly}
        placeholder="Describe the shift in detail"
        multiline
        required
      />
      <FormSelectField
        label="Direction of Shift"
        value={(values.directionOfShift as string) ?? ''}
        options={directionOptions}
        onChange={(v) => setValue('directionOfShift', v)}
        readOnly={readOnly}
        required
      />
    </div>
  );
}
