// ============================================================
// src/ui/components/steps/StepFormBase.tsx
//
// Base types and helper components for all 13 step forms.
//
// Each step form is a controlled component that renders the
// appropriate input fields for that workflow step and returns
// StepInputs/StepOutputs on completion.
//
// Architectural compliance:
//   - Pure presentation — no business logic, no domain access
//   - Calls onComplete with StepInputs from form values
//   - priorStepEntityId is set automatically by StepWorkArea
//   - Date/timestamp fields default to new Date()
// ============================================================

import React from 'react';
import type { StepDTO } from '../../../application';

let _fieldIdCounter = 0;

function uid(prefix: string): string {
  return `${prefix}-${++_fieldIdCounter}`;
}

// ============================================================
// Props shared by all step forms
// ============================================================
export interface StepFormProps {
  step: StepDTO;
  values: Record<string, unknown>;
  setValue: (key: string, value: unknown) => void;
  setValues: (values: Record<string, unknown>) => void;
  onComplete: (inputs: Record<string, unknown>, outputs: Record<string, unknown>) => void;
  readOnly: boolean;
  priorStepEntityId: string | null;
}

// ============================================================
// Form field helpers — small reusable input components
// ============================================================

/** Text input field */
export function FormTextField({
  label, value, onChange, readOnly, placeholder, multiline = false, required = false, error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  readOnly?: boolean;
  placeholder?: string;
  multiline?: boolean;
  required?: boolean;
  error?: string | null;
}) {
  const inputId = uid('field');
  const errorId = `${inputId}-err`;
  const testId = label.toLowerCase().replace(/\s+/g, '-') + '-input';
  return (
    <div style={{ marginBottom: 12 }}>
      <label htmlFor={inputId} style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 3, color: '#374151' }}>
        {label}{required && <span style={{ color: '#dc2626' }}> *</span>}
      </label>
      {multiline ? (
        <textarea
          id={inputId}
          data-testid={testId}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          readOnly={readOnly}
          placeholder={placeholder}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : undefined}
          style={{
            width: '100%', padding: '7px 10px', border: error ? '1px solid #dc2626' : '1px solid #d1d5db',
            borderRadius: '4px', fontSize: '0.85rem', minHeight: 60, resize: 'vertical', boxSizing: 'border-box',
            background: readOnly ? '#f9fafb' : '#fff',
          }}
        />
      ) : (
        <input
          id={inputId}
          data-testid={testId}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          readOnly={readOnly}
          placeholder={placeholder}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : undefined}
          style={{
            width: '100%', padding: '7px 10px', border: error ? '1px solid #dc2626' : '1px solid #d1d5db',
            borderRadius: '4px', fontSize: '0.85rem', boxSizing: 'border-box',
            background: readOnly ? '#f9fafb' : '#fff',
          }}
        />
      )}
      {error && <p id={errorId} style={{ color: '#dc2626', fontSize: '0.75rem', margin: '2px 0 0 0' }} role="alert">{error}</p>}
    </div>
  );
}

/** Number input field */
export function FormNumberField({
  label, value, onChange, readOnly, required = false, step: stepAttr = 'any', error,
}: {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  readOnly?: boolean;
  required?: boolean;
  step?: string;
  error?: string | null;
}) {
  const inputId = uid('field');
  const errorId = `${inputId}-err`;
  const testId = label.toLowerCase().replace(/\s+/g, '-') + '-input';
  return (
    <div style={{ marginBottom: 12 }}>
      <label htmlFor={inputId} style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 3, color: '#374151' }}>
        {label}{required && <span style={{ color: '#dc2626' }}> *</span>}
      </label>
      <input
        id={inputId}
        data-testid={testId}
        type="number"
        value={value ?? ''}
        onChange={(e) => {
          const v = e.target.value;
          onChange(v === '' ? null : Number(v));
        }}
        readOnly={readOnly}
        step={stepAttr}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        style={{
          width: '100%', padding: '7px 10px', border: error ? '1px solid #dc2626' : '1px solid #d1d5db',
          borderRadius: '4px', fontSize: '0.85rem', boxSizing: 'border-box',
          background: readOnly ? '#f9fafb' : '#fff',
        }}
      />
      {error && <p id={errorId} style={{ color: '#dc2626', fontSize: '0.75rem', margin: '2px 0 0 0' }} role="alert">{error}</p>}
    </div>
  );
}

/** Select (dropdown) field */
export function FormSelectField({
  label, value, options, onChange, readOnly, required = false, error,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
  readOnly?: boolean;
  required?: boolean;
  error?: string | null;
}) {
  const inputId = uid('field');
  const errorId = `${inputId}-err`;
  const testId = label.toLowerCase().replace(/\s+/g, '-') + '-input';
  return (
    <div style={{ marginBottom: 12 }}>
      <label htmlFor={inputId} style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 3, color: '#374151' }}>
        {label}{required && <span style={{ color: '#dc2626' }}> *</span>}
      </label>
      <select
        id={inputId}
        data-testid={testId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={readOnly}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        aria-readonly={readOnly ? 'true' : undefined}
        style={{
          width: '100%', padding: '7px 10px', border: error ? '1px solid #dc2626' : '1px solid #d1d5db',
          borderRadius: '4px', fontSize: '0.85rem', boxSizing: 'border-box',
          background: readOnly ? '#f9fafb' : '#fff',
        }}
      >
        <option value="">-- Select --</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      {error && <p id={errorId} style={{ color: '#dc2626', fontSize: '0.75rem', margin: '2px 0 0 0' }} role="alert">{error}</p>}
    </div>
  );
}

/** Checkbox field */
export function FormCheckbox({
  label, checked, onChange, readOnly,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  readOnly?: boolean;
}) {
  const inputId = uid('field');
  return (
    <div style={{ marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
      <input
        id={inputId}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={readOnly}
        style={{ cursor: readOnly ? 'not-allowed' : 'pointer' }}
      />
      <label htmlFor={inputId} style={{ fontSize: '0.85rem', color: '#374151', cursor: readOnly ? 'not-allowed' : 'pointer' }}>
        {label}
      </label>
    </div>
  );
}

/** Section divider */
export function FormSection({ title }: { title: string }) {
  return (
    <div style={{
      fontSize: '0.85rem', fontWeight: 600, color: '#1e3a5f',
      margin: '16px 0 8px 0', paddingBottom: 4, borderBottom: '1px solid #e5e7eb',
    }}>
      {title}
    </div>
  );
}
