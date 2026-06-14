import React from 'react';

interface FilterChipProps {
  label: string;
  onRemove: () => void;
  color?: string;
}

export function FilterChip({ label, onRemove, color = '#3b82f6' }: FilterChipProps) {
  return (
    <span
      role="status"
      aria-live="polite"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: '2px 8px',
        borderRadius: '12px',
        background: color + '18',
        border: `1px solid ${color}40`,
        fontSize: '0.75rem',
        color,
        fontWeight: 500,
        maxWidth: 200,
      }}
    >
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {label}
      </span>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        aria-label={`Remove filter: ${label}`}
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          padding: 0,
          margin: 0,
          color,
          fontSize: '0.85rem',
          lineHeight: 1,
          display: 'flex',
          alignItems: 'center',
          flexShrink: 0,
        }}
      >
        ✕
      </button>
    </span>
  );
}
