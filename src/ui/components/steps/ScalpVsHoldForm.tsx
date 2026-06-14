// ============================================================
// src/ui/components/steps/ScalpVsHoldForm.tsx
//
// Step 12 — Scalp vs Hold: Determine trade management
// decision — scalp or hold.
//
// Inputs: priorStepEntityId, managementDecision,
//         decisionRationale, scalpTarget, holdTargetRange,
//         primaryExitCriteria, adjustmentPlan
// Outputs: managementDecision, decisionRationale, scalpTarget,
//          holdTargetRange, primaryExitCriteria
// ============================================================

import React from 'react';
import type { StepFormProps } from './StepFormBase';
import { FormTextField, FormSelectField, FormSection } from './StepFormBase';

const decisionOptions = [
  { value: 'SCALP', label: 'Scalp (quick exit)' },
  { value: 'HOLD', label: 'Hold (let it ride)' },
];

export function ScalpVsHoldForm({ values, setValue, readOnly }: StepFormProps) {
  const decision = (values.managementDecision as string) ?? '';

  return (
    <div>
      <FormSection title="Trade Management Decision" />
      <FormSelectField
        label="Management Decision"
        value={decision}
        options={decisionOptions}
        onChange={(v) => setValue('managementDecision', v)}
        readOnly={readOnly}
        required
      />
      <FormTextField
        label="Decision Rationale"
        value={(values.decisionRationale as string) ?? ''}
        onChange={(v) => setValue('decisionRationale', v)}
        readOnly={readOnly}
        placeholder="Why scalp or hold?"
        multiline
        required
      />
      {decision === 'SCALP' && (
        <FormTextField
          label="Scalp Target"
          value={(values.scalpTarget !== null && values.scalpTarget !== undefined) ? String(values.scalpTarget) : ''}
          onChange={(v) => setValue('scalpTarget', v === '' ? null : Number(v))}
          readOnly={readOnly}
          placeholder="Scalp target price"
        />
      )}
      {decision === 'HOLD' && (
        <FormTextField
          label="Hold Target Range"
          value={(values.holdTargetRange as string) ?? ''}
          onChange={(v) => setValue('holdTargetRange', v)}
          readOnly={readOnly}
          placeholder="e.g. '1.1100 - 1.1200'"
        />
      )}
      <FormTextField
        label="Primary Exit Criteria"
        value={(values.primaryExitCriteria as string) ?? ''}
        onChange={(v) => setValue('primaryExitCriteria', v)}
        readOnly={readOnly}
        placeholder="What criteria will trigger an exit?"
        multiline
        required
      />
      <FormTextField
        label="Adjustment Plan (optional)"
        value={(values.adjustmentPlan as string) ?? ''}
        onChange={(v) => setValue('adjustmentPlan', v)}
        readOnly={readOnly}
        placeholder="Plan for adjusting the position if needed"
        multiline
      />
    </div>
  );
}
