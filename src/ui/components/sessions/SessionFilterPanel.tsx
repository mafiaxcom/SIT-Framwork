// ============================================================
// src/ui/components/sessions/SessionFilterPanel.tsx
//
// Session Filter Panel — toggle individual status filters
// (IN_PROGRESS, COMPLETED, ABANDONED) with a "Clear all" button.
// Supports single and multi-filter selection.
// ============================================================

import React from 'react';

type SessionStatus = 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED';

interface SessionFilterPanelProps {
  activeFilters: SessionStatus[];
  onFilterChange: (filters: SessionStatus[]) => void;
}

const FILTER_OPTIONS: { value: SessionStatus; label: string; color: string }[] = [
  { value: 'IN_PROGRESS', label: 'Active', color: '#1e40af' },
  { value: 'COMPLETED', label: 'Completed', color: '#065f46' },
  { value: 'ABANDONED', label: 'Abandoned', color: '#6b7280' },
];

const filterContainerStyle: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 8,
  marginBottom: 12,
  alignItems: 'center',
};

const labelStyle: React.CSSProperties = {
  fontSize: '0.85rem',
  fontWeight: 600,
  color: '#374151',
  marginRight: 4,
};

export function SessionFilterPanel({ activeFilters, onFilterChange }: SessionFilterPanelProps) {
  const toggleFilter = (status: SessionStatus) => {
    if (activeFilters.includes(status)) {
      onFilterChange(activeFilters.filter((f) => f !== status));
    } else {
      onFilterChange([...activeFilters, status]);
    }
  };

  const clearAll = () => {
    onFilterChange([]);
  };

  const hasFilters = activeFilters.length > 0;

  return (
    <div style={filterContainerStyle}>
      <span style={labelStyle}>Filters:</span>
      {FILTER_OPTIONS.map((opt) => {
        const isActive = activeFilters.includes(opt.value);
        return (
          <button
            key={opt.value}
            onClick={() => toggleFilter(opt.value)}
            style={{
              padding: '4px 12px',
              borderRadius: '14px',
              border: isActive ? `2px solid ${opt.color}` : '1px solid #d1d5db',
              background: isActive ? `${opt.color}15` : '#fff',
              color: isActive ? opt.color : '#6b7280',
              fontSize: '0.8rem',
              fontWeight: isActive ? 600 : 400,
              cursor: 'pointer',
            }}
          >
            {opt.label}
          </button>
        );
      })}
      {hasFilters && (
        <button
          onClick={clearAll}
          style={{
            padding: '4px 10px',
            border: 'none',
            background: 'none',
            color: '#dc2626',
            fontSize: '0.8rem',
            cursor: 'pointer',
            textDecoration: 'underline',
          }}
        >
          Clear all
        </button>
      )}
    </div>
  );
}
