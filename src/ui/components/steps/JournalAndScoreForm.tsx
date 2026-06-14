// ============================================================
// src/ui/components/steps/JournalAndScoreForm.tsx
//
// Step 13 — Journal & Score: Record the trading journal entry
// and session outcome.
//
// Inputs: priorStepEntityId, sessionOutcome, processReflection,
//         emotionalState, whatWentWell, whatToImprove, keyLesson
// Outputs: sessionOutcome, processReflection, emotionalState,
//          whatWentWell, whatToImprove, keyLesson
// ============================================================

import React from 'react';
import type { StepFormProps } from './StepFormBase';
import { FormTextField, FormSelectField, FormSection } from './StepFormBase';

const outcomeOptions = [
  { value: 'SETUP_PLAYED_OUT_AS_PLANNED', label: 'Setup Played Out As Planned' },
  { value: 'SETUP_DID_NOT_PLAY_OUT_AS_PLANNED', label: 'Setup Did Not Play Out As Planned' },
  { value: 'PROCESS_FOLLOWED_NO_TRADE_TAKEN', label: 'Process Followed, No Trade Taken' },
  { value: 'SESSION_ABANDONED', label: 'Session Abandoned' },
  { value: 'EARLY_EXIT', label: 'Early Exit' },
];

export function JournalAndScoreForm({ values, setValue, readOnly }: StepFormProps) {
  return (
    <div>
      <FormSection title="Journal & Score" />
      <p style={{ fontSize: '0.85rem', color: '#6b7280', marginBottom: 12 }}>
        This is the final step. Reflect on the trading process and record your observations.
        No PnL data should be recorded — this is a process-focused journal.
      </p>
      <FormSelectField
        label="Session Outcome"
        value={(values.sessionOutcome as string) ?? ''}
        options={outcomeOptions}
        onChange={(v) => setValue('sessionOutcome', v)}
        readOnly={readOnly}
        required
      />
      <FormTextField
        label="Process Reflection"
        value={(values.processReflection as string) ?? ''}
        onChange={(v) => setValue('processReflection', v)}
        readOnly={readOnly}
        placeholder="Reflect on the overall process"
        multiline
        required
      />
      <FormTextField
        label="Emotional State (optional)"
        value={(values.emotionalState as string) ?? ''}
        onChange={(v) => setValue('emotionalState', v)}
        readOnly={readOnly}
        placeholder="How did you feel during this session?"
        multiline
      />
      <FormTextField
        label="What Went Well"
        value={(values.whatWentWell as string) ?? ''}
        onChange={(v) => setValue('whatWentWell', v)}
        readOnly={readOnly}
        placeholder="What aspects of the process went well?"
        multiline
        required
      />
      <FormTextField
        label="What to Improve"
        value={(values.whatToImprove as string) ?? ''}
        onChange={(v) => setValue('whatToImprove', v)}
        readOnly={readOnly}
        placeholder="What could be improved next time?"
        multiline
        required
      />
      <FormTextField
        label="Key Lesson"
        value={(values.keyLesson as string) ?? ''}
        onChange={(v) => setValue('keyLesson', v)}
        readOnly={readOnly}
        placeholder="The most important lesson from this session"
        multiline
        required
      />
    </div>
  );
}
