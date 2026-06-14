// ============================================================
// src/ui/components/steps/HtfPoiForm.tsx
//
// Step 2 — HTF POI: Identify key Points of Interest on the
// higher timeframe chart.
//
// Inputs: priorStepEntityId, poiLevels[], timeframeOfPOIIdentification,
//         poiIdentificationNotes
// Outputs: poiLevels[], timeframeOfPOIIdentification
// ============================================================

import React, { useState, useCallback } from 'react';
import type { StepFormProps } from './StepFormBase';
import { FormTextField, FormSelectField, FormSection } from './StepFormBase';

const levelTypeOptions = [
  { value: 'ORDER_BLOCK', label: 'Order Block' },
  { value: 'SUPPLY_ZONE', label: 'Supply Zone' },
  { value: 'DEMAND_ZONE', label: 'Demand Zone' },
  { value: 'FAIR_VALUE_GAP', label: 'Fair Value Gap' },
  { value: 'SUPPORT', label: 'Support' },
  { value: 'RESISTANCE', label: 'Resistance' },
  { value: 'LIQUIDITY_LEVEL', label: 'Liquidity Level' },
];

const timeframeOptions = [
  { value: 'M1', label: '1 Minute' },
  { value: 'M5', label: '5 Minutes' },
  { value: 'M15', label: '15 Minutes' },
  { value: 'M30', label: '30 Minutes' },
  { value: 'H1', label: '1 Hour' },
  { value: 'H4', label: '4 Hours' },
  { value: 'D1', label: 'Daily' },
  { value: 'W1', label: 'Weekly' },
  { value: 'MN', label: 'Monthly' },
];

interface PoiLevelEntry {
  levelType: string;
  priceUpper: number | null;
  priceLower: number | null;
  description: string;
}

export function HtfPoiForm({ values, setValue, setValues, readOnly }: StepFormProps) {
  const poiLevels: PoiLevelEntry[] = Array.isArray(values.poiLevels) ? (values.poiLevels as PoiLevelEntry[]) : [];

  const updateLevel = useCallback((index: number, field: string, fieldValue: unknown) => {
    const updated = [...poiLevels];
    updated[index] = { ...updated[index], [field]: fieldValue };
    setValue('poiLevels', updated);
  }, [poiLevels, setValue]);

  const addLevel = useCallback(() => {
    const updated = [...poiLevels, { levelType: '', priceUpper: null, priceLower: null, description: '' }];
    setValue('poiLevels', updated);
  }, [poiLevels, setValue]);

  const removeLevel = useCallback((index: number) => {
    const updated = poiLevels.filter((_, i) => i !== index);
    setValue('poiLevels', updated);
  }, [poiLevels, setValue]);

  return (
    <div>
      <FormSection title="Higher Timeframe POI Identification" />
      <FormSelectField
        label="Timeframe of POI Identification"
        value={(values.timeframeOfPOIIdentification as string) ?? ''}
        options={timeframeOptions}
        onChange={(v) => setValue('timeframeOfPOIIdentification', v)}
        readOnly={readOnly}
        required
      />
      <FormTextField
        label="POI Identification Notes"
        value={(values.poiIdentificationNotes as string) ?? ''}
        onChange={(v) => setValue('poiIdentificationNotes', v)}
        readOnly={readOnly}
        placeholder="Notes on how these POI levels were identified"
        multiline
      />

      <div style={{ marginTop: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <strong style={{ fontSize: '0.85rem' }}>POI Levels</strong>
          {!readOnly && (
            <button onClick={addLevel} style={{
              padding: '4px 12px', background: '#2563eb', color: '#fff',
              border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem',
            }}>
              + Add Level
            </button>
          )}
        </div>
        {poiLevels.length === 0 && (
          <p style={{ fontSize: '0.8rem', color: '#9ca3af' }}>No POI levels defined yet.</p>
        )}
        {poiLevels.map((level, i) => (
          <div key={i} style={{
            border: '1px solid #e5e7eb', borderRadius: '6px', padding: '10px', marginBottom: 8,
            background: '#fafafa',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <strong style={{ fontSize: '0.8rem' }}>Level #{i + 1}</strong>
              {!readOnly && (
                <button onClick={() => removeLevel(i)} style={{
                  background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '0.8rem',
                }}>
                  Remove
                </button>
              )}
            </div>
            <FormSelectField
              label="Level Type"
              value={level.levelType}
              options={levelTypeOptions}
              onChange={(v) => updateLevel(i, 'levelType', v)}
              readOnly={readOnly}
              required
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <div style={{ flex: 1 }}>
                <FormTextField
                  label="Price Upper"
                  value={level.priceUpper !== null ? String(level.priceUpper) : ''}
                  onChange={(v) => updateLevel(i, 'priceUpper', v === '' ? null : Number(v))}
                  readOnly={readOnly}
                  placeholder="Upper price"
                />
              </div>
              <div style={{ flex: 1 }}>
                <FormTextField
                  label="Price Lower"
                  value={level.priceLower !== null ? String(level.priceLower) : ''}
                  onChange={(v) => updateLevel(i, 'priceLower', v === '' ? null : Number(v))}
                  readOnly={readOnly}
                  placeholder="Lower price"
                />
              </div>
            </div>
            <FormTextField
              label="Description"
              value={level.description}
              onChange={(v) => updateLevel(i, 'description', v)}
              readOnly={readOnly}
              placeholder="Describe this POI level"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
