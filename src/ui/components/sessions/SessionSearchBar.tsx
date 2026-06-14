// ============================================================
// src/ui/components/sessions/SessionSearchBar.tsx
//
// Session Search Bar — case-insensitive partial-match search
// across instrument, timeframe, and session ID.
// Updates as the user types (no submit button needed).
// ============================================================

import React from 'react';

interface SessionSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const searchContainerStyle: React.CSSProperties = {
  marginBottom: 12,
};

const searchInputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  border: '1px solid #d1d5db',
  borderRadius: '6px',
  fontSize: '0.9rem',
  boxSizing: 'border-box',
  outline: 'none',
};

export function SessionSearchBar({ value, onChange, placeholder }: SessionSearchBarProps) {
  return (
    <div style={searchContainerStyle}>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? 'Search by instrument, timeframe, or session ID\u2026'}
        aria-label="Search sessions"
        style={searchInputStyle}
      />
    </div>
  );
}
