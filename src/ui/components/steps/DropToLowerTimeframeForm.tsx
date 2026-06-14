// ============================================================
// src/ui/components/steps/DropToLowerTimeframeForm.tsx
//
// Step 5 — Drop to M15/M30: Analyze the lower timeframe
// structure after the opposing move.
//
// Inputs: priorStepEntityId, lowerTimeframe,
//         lowerTimeframeStructure, alignmentCheck,
//         executableLevelIdentified
// Outputs: lowerTimeframe, lowerTimeframeStructure,
//          alignmentCheck, executableLevelIdentified
// ============================================================

import React from 'react';
import type { StepFormProps } from './StepFormBase';
import { FormTextField, FormSelectField, FormCheckbox, FormSection } from './StepFormBase';

const timeframeOptions = [
  { value: 'M15', label: '15 Minutes' },
  { value: 'M30', label: '30 Minutes' },
];

const alignmentOptions = [
  { value: 'YES', label: 'Yes' },
  { value: 'NO', label: 'No' },
  { value: 'PARTIAL', label: 'Partial' },
];

export function DropToLowerTimeframeForm({ values, setValue, readOnly }: StepFormProps) {
  return (
    <div>
      <FormSection title="Lower Timeframe Analysis" />
      <FormSelectField
        label="Lower Timeframe"
        value={(values.lowerTimeframe as string) ?? ''}
        options={timeframeOptions}
        onChange={(v) => setValue('lowerTimeframe', v)}
        readOnly={readOnly}
        required
      />
      <FormTextField
        label="Lower Timeframe Structure"
        value={(values.lowerTimeframeStructure as string) ?? ''}
        onChange={(v) => setValue('lowerTimeframeStructure', v)}
        readOnly={readOnly}
        placeholder="Describe the lower timeframe market structure"
        multiline
        required
      />
      <FormSelectField
        label="Alignment Check"
        value={(values.alignmentCheck as string) ?? ''}
        options={alignmentOptions}
        onChange={(v) => setValue('alignmentCheck', v)}
        readOnly={readOnly}
        required
      />
      <FormCheckbox
        label="Executable Level Identified"
        checked={(values.executableLevelIdentified as boolean) ?? false}
        onChange={(v) => setValue('executableLevelIdentified', v)}
        readOnly={readOnly}
      />
    </div>
  );
}
