// ============================================================
// src/ui/hooks/useForm.ts
//
// Form state management hook for step input forms.
//
// Manages local form state, handles field updates, and
// constructs StepInputs/StepOutputs on completion.
//
// Architectural compliance:
//   - Form state is local (per APPLICATION_STATE_SPEC.md Rule F1)
//   - No business logic — just data collection
//   - Does NOT validate (validation belongs to domain)
// ============================================================

import { useState, useCallback } from 'react';

export interface UseFormReturn {
  values: Record<string, unknown>;
  setValue: (key: string, value: unknown) => void;
  setValues: (values: Record<string, unknown>) => void;
  resetForm: () => void;
  getData: () => Record<string, unknown>;
}

export function useForm(initialValues: Record<string, unknown> = {}): UseFormReturn {
  const [values, setValuesState] = useState<Record<string, unknown>>(initialValues);

  const setValue = useCallback((key: string, value: unknown) => {
    setValuesState((prev) => ({ ...prev, [key]: value }));
  }, []);

  const setValues = useCallback((newValues: Record<string, unknown>) => {
    setValuesState((prev) => ({ ...prev, ...newValues }));
  }, []);

  const resetForm = useCallback(() => {
    setValuesState(initialValues);
  }, [initialValues]);

  const getData = useCallback((): Record<string, unknown> => {
    return { ...values };
  }, [values]);

  return { values, setValue, setValues, resetForm, getData };
}
