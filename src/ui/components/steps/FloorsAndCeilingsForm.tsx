// ============================================================
// src/ui/components/steps/FloorsAndCeilingsForm.tsx
//
// Step 6 — Floors & Ceilings: Identify support/resistance
// levels on the lower timeframe.
//
// Inputs: priorStepEntityId, floors[], ceilings[],
//         currentPositionRelativeToLevels
// Outputs: floors[], ceilings[], currentPositionRelativeToLevels
// ============================================================

import React, { useCallback } from 'react';
import type { StepFormProps } from './StepFormBase';
import { FormTextField, FormSelectField, FormSection } from './StepFormBase';

const strengthOptions = [
  { value: 'STRONG', label: 'Strong' },
  { value: 'MODERATE', label: 'Moderate' },
  { value: 'WEAK', label: 'Weak' },
];

const typeOptions = [
  { value: 'SWING_LOW', label: 'Swing Low' },
  { value: 'SWING_HIGH', label: 'Swing High' },
  { value: 'ORDER_BLOCK', label: 'Order Block' },
  { value: 'LIQUIDITY_LEVEL', label: 'Liquidity Level' },
];

interface LevelEntry {
  price: number | null;
  strength: string;
  type: string;
  description: string;
}

function LevelListEditor({
  label, levels, readOnly, onUpdate, onAdd, onRemove,
}: {
  label: string;
  levels: LevelEntry[];
  readOnly?: boolean;
  onUpdate: (index: number, field: string, value: unknown) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
}) {
  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <strong style={{ fontSize: '0.85rem' }}>{label}</strong>
        {!readOnly && (
          <button onClick={onAdd} style={{
            padding: '4px 12px', background: '#2563eb', color: '#fff',
            border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem',
          }}>
            + Add {label}
          </button>
        )}
      </div>
      {levels.length === 0 && (
        <p style={{ fontSize: '0.8rem', color: '#9ca3af' }}>No {label.toLowerCase()} defined.</p>
      )}
      {levels.map((level, i) => (
        <div key={i} style={{
          border: '1px solid #e5e7eb', borderRadius: '6px', padding: '10px', marginBottom: 8,
          background: '#fafafa',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <strong style={{ fontSize: '0.8rem' }}>#{i + 1}</strong>
            {!readOnly && (
              <button onClick={() => onRemove(i)} style={{
                background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '0.8rem',
              }}>
                Remove
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <div style={{ flex: 1 }}>
              <FormTextField
                label="Price"
                value={level.price !== null ? String(level.price) : ''}
                onChange={(v) => onUpdate(i, 'price', v === '' ? null : Number(v))}
                readOnly={readOnly}
                placeholder="Price level"
              />
            </div>
            <div style={{ flex: 1 }}>
              <FormSelectField
                label="Strength"
                value={level.strength}
                options={strengthOptions}
                onChange={(v) => onUpdate(i, 'strength', v)}
                readOnly={readOnly}
              />
            </div>
          </div>
          <FormSelectField
            label="Type"
            value={level.type}
            options={typeOptions}
            onChange={(v) => onUpdate(i, 'type', v)}
            readOnly={readOnly}
          />
          <FormTextField
            label="Description"
            value={level.description}
            onChange={(v) => onUpdate(i, 'description', v)}
            readOnly={readOnly}
            placeholder="Describe this level"
          />
        </div>
      ))}
    </div>
  );
}

export function FloorsAndCeilingsForm({ values, setValue, readOnly }: StepFormProps) {
  const floors: LevelEntry[] = Array.isArray(values.floors) ? values.floors as LevelEntry[] : [];
  const ceilings: LevelEntry[] = Array.isArray(values.ceilings) ? values.ceilings as LevelEntry[] : [];

  const updateFloor = useCallback((index: number, field: string, fieldValue: unknown) => {
    const updated = [...floors];
    updated[index] = { ...updated[index], [field]: fieldValue };
    setValue('floors', updated);
  }, [floors, setValue]);

  const addFloor = useCallback(() => {
    setValue('floors', [...floors, { price: null, strength: 'MODERATE', type: '', description: '' }]);
  }, [floors, setValue]);

  const removeFloor = useCallback((index: number) => {
    setValue('floors', floors.filter((_, i) => i !== index));
  }, [floors, setValue]);

  const updateCeiling = useCallback((index: number, field: string, fieldValue: unknown) => {
    const updated = [...ceilings];
    updated[index] = { ...updated[index], [field]: fieldValue };
    setValue('ceilings', updated);
  }, [ceilings, setValue]);

  const addCeiling = useCallback(() => {
    setValue('ceilings', [...ceilings, { price: null, strength: 'MODERATE', type: '', description: '' }]);
  }, [ceilings, setValue]);

  const removeCeiling = useCallback((index: number) => {
    setValue('ceilings', ceilings.filter((_, i) => i !== index));
  }, [ceilings, setValue]);

  return (
    <div>
      <FormSection title="Floors & Ceilings" />
      <LevelListEditor
        label="Floors"
        levels={floors}
        readOnly={readOnly}
        onUpdate={updateFloor}
        onAdd={addFloor}
        onRemove={removeFloor}
      />
      <LevelListEditor
        label="Ceilings"
        levels={ceilings}
        readOnly={readOnly}
        onUpdate={updateCeiling}
        onAdd={addCeiling}
        onRemove={removeCeiling}
      />
      <FormTextField
        label="Current Position Relative to Levels"
        value={(values.currentPositionRelativeToLevels as string) ?? ''}
        onChange={(v) => setValue('currentPositionRelativeToLevels', v)}
        readOnly={readOnly}
        placeholder="Describe the current price position relative to identified levels"
        multiline
        required
      />
    </div>
  );
}
