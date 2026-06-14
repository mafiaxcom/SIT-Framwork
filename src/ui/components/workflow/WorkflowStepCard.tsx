// ============================================================
// src/ui/components/workflow/WorkflowStepCard.tsx
//
// Individual step card used by the WorkflowNavigator.
//
// Renders a single workflow step with:
//   - Sequence number
//   - Step title
//   - Status badge
//   - Visual state (current/highlighted, locked, etc.)
//
// Click behaviour:
//   - LOCKED → no onClick
//   - All other statuses → fires onClick
// ============================================================

import React from 'react';
import type { StepDTO } from '../../../application';
import { WorkflowStatusBadge } from './WorkflowStatusBadge';

interface WorkflowStepCardProps {
  /** The step DTO to render. */
  step: StepDTO;
  /** Whether this step is the currently selected/highlighted step. */
  isSelected: boolean;
  /** Click handler. Not called for LOCKED steps. */
  onClick: () => void;
}

const containerBase: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '8px 10px',
  borderRadius: '4px',
  marginBottom: 2,
  fontSize: '0.85rem',
  transition: 'background 0.1s',
  border: '1px solid transparent',
};

const statusContainerStyles: Record<string, React.CSSProperties> = {
  LOCKED: { opacity: 0.4, cursor: 'not-allowed', background: '#f9fafb' },
  AVAILABLE: { cursor: 'pointer', background: '#fff' },
  IN_PROGRESS: { cursor: 'pointer', background: '#eff6ff', borderLeft: '3px solid #2563eb' },
  COMPLETED: { cursor: 'pointer', background: '#f0fdf4' },
  INVALIDATED: { cursor: 'pointer', background: '#fffbeb', borderLeft: '3px solid #f59e0b' },
};

const selectedStyle: React.CSSProperties = {
  background: '#dbeafe',
  border: '1px solid #93c5fd',
  borderLeft: '3px solid #2563eb',
  fontWeight: 600,
};

const titleStyle: React.CSSProperties = {
  fontWeight: 500,
  fontSize: '0.85rem',
};

const selectedTitleStyle: React.CSSProperties = {
  fontWeight: 700,
  fontSize: '0.85rem',
};

const subtitleStyle: React.CSSProperties = {
  fontSize: '0.7rem',
  color: '#9ca3af',
};

export function WorkflowStepCard({ step, isSelected, onClick }: WorkflowStepCardProps) {
  const isClickable = step.status !== 'LOCKED';
  const baseStyle = statusContainerStyles[step.status] ?? statusContainerStyles.LOCKED;

  const containerStyle: React.CSSProperties = {
    ...containerBase,
    ...baseStyle,
    ...(isSelected ? selectedStyle : {}),
  };

  const handleClick = () => {
    if (isClickable) {
      onClick();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <div
      role="button"
      tabIndex={isClickable ? 0 : -1}
      aria-current={isSelected ? 'step' : undefined}
      aria-disabled={!isClickable || undefined}
      aria-label={`Step ${step.sequenceNumber}: ${step.title} — ${step.status}`}
      data-status={step.status.toLowerCase()}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      style={containerStyle}
    >
      {/* Sequence number + title */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={isSelected ? selectedTitleStyle : titleStyle}>
          {step.sequenceNumber}. {step.title}
        </div>
        <div style={subtitleStyle}>
          {step.status}
        </div>
      </div>

      {/* Status badge */}
      <WorkflowStatusBadge status={step.status} />
    </div>
  );
}
