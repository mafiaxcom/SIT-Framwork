import React, { useState, useCallback, useMemo } from 'react';

export interface FilterDefinition {
  id: string;
  label: string;
  type: 'text' | 'select' | 'range' | 'date-range' | 'boolean';
  options?: { label: string; value: string }[];
  defaultValue?: unknown;
}

export interface FilterValue {
  filterId: string;
  value: unknown;
}

interface FilterPanelProps {
  filters: FilterDefinition[];
  values: FilterValue[];
  onChange: (values: FilterValue[]) => void;
  onClear: () => void;
  onApply?: () => void;
}

export function FilterPanel({
  filters,
  values,
  onChange,
  onClear,
  onApply,
}: FilterPanelProps) {
  const getValue = useCallback(
    (filterId: string) => {
      return values.find((v) => v.filterId === filterId)?.value ?? '';
    },
    [values],
  );

  const setValue = useCallback(
    (filterId: string, value: unknown) => {
      const existing = values.findIndex((v) => v.filterId === filterId);
      const next = [...values];
      if (existing >= 0) {
        next[existing] = { filterId, value };
      } else {
        next.push({ filterId, value });
      }
      onChange(next);
    },
    [values, onChange],
  );

  const activeCount = useMemo(
    () => values.filter((v) => v.value !== '' && v.value !== null && v.value !== undefined).length,
    [values],
  );

  return (
    <div
      role="region"
      aria-label="Filter panel"
      style={{
        padding: '12px 16px',
        background: '#f9fafb',
        borderRadius: '8px',
        border: '1px solid #e5e7eb',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#374151' }}>
          Filters
          {activeCount > 0 && (
            <span
              style={{
                marginLeft: 6,
                fontSize: '0.7rem',
                background: '#3b82f6',
                color: '#fff',
                borderRadius: '8px',
                padding: '1px 6px',
              }}
            >
              {activeCount}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {activeCount > 0 && (
            <button
              onClick={onClear}
              style={{
                background: 'none',
                border: 'none',
                color: '#6b7280',
                cursor: 'pointer',
                fontSize: '0.75rem',
                padding: '2px 6px',
              }}
              aria-label="Clear all filters"
            >
              Clear
            </button>
          )}
          {onApply && (
            <button
              onClick={onApply}
              style={{
                background: '#3b82f6',
                border: 'none',
                color: '#fff',
                cursor: 'pointer',
                fontSize: '0.75rem',
                padding: '2px 10px',
                borderRadius: '4px',
                fontWeight: 500,
              }}
              aria-label="Apply filters"
            >
              Apply
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {filters.map((filter) => (
          <div key={filter.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label
              htmlFor={`filter-${filter.id}`}
              style={{ fontSize: '0.75rem', fontWeight: 500, color: '#4b5563' }}
            >
              {filter.label}
            </label>
            {filter.type === 'text' && (
              <input
                id={`filter-${filter.id}`}
                type="text"
                value={String(getValue(filter.id) ?? '')}
                onChange={(e) => setValue(filter.id, e.target.value)}
                placeholder={`Filter by ${filter.label.toLowerCase()}…`}
                aria-label={filter.label}
                style={{
                  padding: '5px 8px',
                  border: '1px solid #d1d5db',
                  borderRadius: '4px',
                  fontSize: '0.8rem',
                  outline: 'none',
                }}
              />
            )}
            {filter.type === 'select' && filter.options && (
              <select
                id={`filter-${filter.id}`}
                value={String(getValue(filter.id) ?? '')}
                onChange={(e) => setValue(filter.id, e.target.value)}
                aria-label={filter.label}
                style={{
                  padding: '5px 8px',
                  border: '1px solid #d1d5db',
                  borderRadius: '4px',
                  fontSize: '0.8rem',
                  outline: 'none',
                  background: '#fff',
                }}
              >
                <option value="">All</option>
                {filter.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}
            {filter.type === 'range' && (
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input
                  id={`filter-${filter.id}-min`}
                  type="number"
                  value={String((getValue(filter.id) as { min?: number })?.min ?? '')}
                  onChange={(e) => {
                    const current = (getValue(filter.id) as { min?: number; max?: number }) || {};
                    setValue(filter.id, { ...current, min: e.target.value ? Number(e.target.value) : undefined });
                  }}
                  placeholder="Min"
                  aria-label={`${filter.label} minimum`}
                  style={{
                    width: '80px',
                    padding: '5px 8px',
                    border: '1px solid #d1d5db',
                    borderRadius: '4px',
                    fontSize: '0.8rem',
                    outline: 'none',
                  }}
                />
                <span style={{ color: '#9ca3af', fontSize: '0.8rem' }}>to</span>
                <input
                  type="number"
                  value={String((getValue(filter.id) as { min?: number; max?: number })?.max ?? '')}
                  onChange={(e) => {
                    const current = (getValue(filter.id) as { min?: number; max?: number }) || {};
                    setValue(filter.id, { ...current, max: e.target.value ? Number(e.target.value) : undefined });
                  }}
                  placeholder="Max"
                  aria-label={`${filter.label} maximum`}
                  style={{
                    width: '80px',
                    padding: '5px 8px',
                    border: '1px solid #d1d5db',
                    borderRadius: '4px',
                    fontSize: '0.8rem',
                    outline: 'none',
                  }}
                />
              </div>
            )}
            {filter.type === 'date-range' && (
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input
                  id={`filter-${filter.id}-from`}
                  type="date"
                  value={String((getValue(filter.id) as { from?: string })?.from ?? '')}
                  onChange={(e) => {
                    const current = (getValue(filter.id) as { from?: string; to?: string }) || {};
                    setValue(filter.id, { ...current, from: e.target.value || undefined });
                  }}
                  aria-label={`${filter.label} from date`}
                  style={{
                    flex: 1,
                    padding: '5px 8px',
                    border: '1px solid #d1d5db',
                    borderRadius: '4px',
                    fontSize: '0.8rem',
                    outline: 'none',
                  }}
                />
                <span style={{ color: '#9ca3af', fontSize: '0.8rem' }}>to</span>
                <input
                  type="date"
                  value={String((getValue(filter.id) as { from?: string; to?: string })?.to ?? '')}
                  onChange={(e) => {
                    const current = (getValue(filter.id) as { from?: string; to?: string }) || {};
                    setValue(filter.id, { ...current, to: e.target.value || undefined });
                  }}
                  aria-label={`${filter.label} to date`}
                  style={{
                    flex: 1,
                    padding: '5px 8px',
                    border: '1px solid #d1d5db',
                    borderRadius: '4px',
                    fontSize: '0.8rem',
                    outline: 'none',
                  }}
                />
              </div>
            )}
            {filter.type === 'boolean' && (
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', cursor: 'pointer' }}>
                <input
                  id={`filter-${filter.id}`}
                  type="checkbox"
                  checked={Boolean(getValue(filter.id))}
                  onChange={(e) => setValue(filter.id, e.target.checked)}
                  aria-label={filter.label}
                />
                {filter.label}
              </label>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
