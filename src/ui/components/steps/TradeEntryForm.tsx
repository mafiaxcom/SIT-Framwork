// ============================================================
// src/ui/components/steps/TradeEntryForm.tsx
//
// Step 11 — Trade Entry: Record the trade entry details.
//
// Inputs: priorStepEntityId, entryPrice, positionDirection,
//         positionSize, stopLossPrice, stopLossBasis,
//         takeProfitPrice, takeProfitBasis, entryTimestamp,
//         entryRationale
// Outputs: entryPrice, positionDirection, positionSize,
//          stopLossPrice, stopLossBasis, takeProfitPrice,
//          takeProfitBasis, entryTimestamp, entryRationale
// ============================================================

import React from 'react';
import type { StepFormProps } from './StepFormBase';
import { FormTextField, FormSelectField, FormSection } from './StepFormBase';

const directionOptions = [
  { value: 'LONG', label: 'Long' },
  { value: 'SHORT', label: 'Short' },
];

export function TradeEntryForm({ values, setValue, readOnly }: StepFormProps) {
  return (
    <div>
      <FormSection title="Trade Entry" />
      <FormTextField
        label="Entry Price"
        value={(values.entryPrice !== null && values.entryPrice !== undefined) ? String(values.entryPrice) : ''}
        onChange={(v) => setValue('entryPrice', v === '' ? null : Number(v))}
        readOnly={readOnly}
        placeholder="Entry price"
        required
      />
      <FormSelectField
        label="Position Direction"
        value={(values.positionDirection as string) ?? ''}
        options={directionOptions}
        onChange={(v) => setValue('positionDirection', v)}
        readOnly={readOnly}
        required
      />
      <FormTextField
        label="Position Size"
        value={(values.positionSize as string) ?? ''}
        onChange={(v) => setValue('positionSize', v)}
        readOnly={readOnly}
        placeholder="e.g. '0.5 lots', '100 units'"
        required
      />
      <FormTextField
        label="Stop Loss Price"
        value={(values.stopLossPrice !== null && values.stopLossPrice !== undefined) ? String(values.stopLossPrice) : ''}
        onChange={(v) => setValue('stopLossPrice', v === '' ? null : Number(v))}
        readOnly={readOnly}
        placeholder="Stop loss price"
        required
      />
      <FormTextField
        label="Stop Loss Basis"
        value={(values.stopLossBasis as string) ?? ''}
        onChange={(v) => setValue('stopLossBasis', v)}
        readOnly={readOnly}
        placeholder="Rationale for stop loss placement"
        multiline
        required
      />
      <FormTextField
        label="Take Profit Price (optional)"
        value={(values.takeProfitPrice !== null && values.takeProfitPrice !== undefined) ? String(values.takeProfitPrice) : ''}
        onChange={(v) => setValue('takeProfitPrice', v === '' ? null : Number(v))}
        readOnly={readOnly}
        placeholder="Take profit price (optional)"
      />
      <FormTextField
        label="Take Profit Basis (optional)"
        value={(values.takeProfitBasis as string) ?? ''}
        onChange={(v) => setValue('takeProfitBasis', v)}
        readOnly={readOnly}
        placeholder="Rationale for take profit placement (optional)"
        multiline
      />
      <FormTextField
        label="Entry Timestamp"
        value={(values.entryTimestamp as string) ?? ''}
        onChange={(v) => setValue('entryTimestamp', v)}
        readOnly={readOnly}
        placeholder="ISO 8601 or leave blank for current time"
      />
      <FormTextField
        label="Entry Rationale"
        value={(values.entryRationale as string) ?? ''}
        onChange={(v) => setValue('entryRationale', v)}
        readOnly={readOnly}
        placeholder="Why are you taking this trade?"
        multiline
        required
      />
    </div>
  );
}
