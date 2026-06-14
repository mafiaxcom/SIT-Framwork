// ============================================================
// src/ui/components/steps/PoiContactForm.tsx
//
// Step 3 — POI Contact: Assess whether and how price has
// contacted the identified POI.
//
// Inputs: priorStepEntityId, contactStatus, contactPriceLevel,
//         priceActionAtContact, contactTimestamp, postContactObservation
// Outputs: contactStatus, contactPriceLevel, priceActionAtContact
// ============================================================

import React from 'react';
import type { StepFormProps } from './StepFormBase';
import { FormTextField, FormSelectField, FormSection } from './StepFormBase';

const contactStatusOptions = [
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'APPROACHING', label: 'Approaching' },
  { value: 'NOT_YET', label: 'Not Yet' },
  { value: 'INVALIDATION', label: 'Invalidation' },
];

export function PoiContactForm({ values, setValue, readOnly }: StepFormProps) {
  return (
    <div>
      <FormSection title="POI Contact Assessment" />
      <FormSelectField
        label="Contact Status"
        value={(values.contactStatus as string) ?? ''}
        options={contactStatusOptions}
        onChange={(v) => setValue('contactStatus', v)}
        readOnly={readOnly}
        required
      />
      <FormTextField
        label="Contact Price Level"
        value={(values.contactPriceLevel !== null && values.contactPriceLevel !== undefined) ? String(values.contactPriceLevel) : ''}
        onChange={(v) => setValue('contactPriceLevel', v === '' ? null : Number(v))}
        readOnly={readOnly}
        placeholder="Price at contact"
      />
      <FormTextField
        label="Price Action at Contact"
        value={(values.priceActionAtContact as string) ?? ''}
        onChange={(v) => setValue('priceActionAtContact', v)}
        readOnly={readOnly}
        placeholder="Describe the price action at the point of contact"
        multiline
      />
      <FormTextField
        label="Contact Timestamp"
        value={(values.contactTimestamp as string) ?? ''}
        onChange={(v) => setValue('contactTimestamp', v)}
        readOnly={readOnly}
        placeholder="ISO 8601 timestamp or leave blank for current time"
      />
      <FormTextField
        label="Post-Contact Observation"
        value={(values.postContactObservation as string) ?? ''}
        onChange={(v) => setValue('postContactObservation', v)}
        readOnly={readOnly}
        placeholder="Observations after contact"
        multiline
      />
    </div>
  );
}
