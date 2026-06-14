// ============================================================
// src/ui/components/workflow/WorkflowStatusBadge.tsx
//
// Reusable status badge for workflow step statuses.
//
// Renders a compact coloured badge showing the current status
// of a workflow step. Used by WorkflowNavigator, WorkflowWorkspace,
// and future review screens.
//
// Supported statuses:
//   LOCKED, AVAILABLE, IN_PROGRESS, COMPLETED, INVALIDATED
// ============================================================

import React from 'react';

interface WorkflowStatusBadgeProps {
  /** Step status: LOCKED | AVAILABLE | IN_PROGRESS | COMPLETED | INVALIDATED */
  status: string;
}

const statusConfig: Record<string, { background: string; color: string; label: string }> = {
  LOCKED: {
    background: '#f3f4f6',
    color: '#6b7280',
    label: 'Locked',
  },
  AVAILABLE: {
    background: '#eff6ff',
    color: '#2563eb',
    label: 'Available',
  },
  IN_PROGRESS: {
    background: '#fef3c7',
    color: '#d97706',
    label: 'In Progress',
  },
  COMPLETED: {
    background: '#d1fae5',
    color: '#065f46',
    label: 'Completed',
  },
  INVALIDATED: {
    background: '#fef2f2',
    color: '#dc2626',
    label: 'Invalidated',
  },
};

const defaultConfig = { background: '#f3f4f6', color: '#6b7280', label: 'Unknown' };

const badgeStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '2px 8px',
  borderRadius: '10px',
  fontSize: '0.7rem',
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.03em',
  lineHeight: '1.4',
};

export function WorkflowStatusBadge({ status }: WorkflowStatusBadgeProps) {
  const config = statusConfig[status] ?? defaultConfig;

  return (
    <span
      style={{
        ...badgeStyle,
        background: config.background,
        color: config.color,
      }}
      data-status={status}
    >
      {config.label}
    </span>
  );
}
