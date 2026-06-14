// ============================================================
// src/ui/components/workflow/WorkflowProgressBar.tsx
//
// Workflow Progress Bar per UI_WORKFLOW_SPEC.md §B.
//
// Displays completed step count and a visual progress bar.
//
// Requirements:
//   - Derived from session state (completedSteps / totalSteps)
//   - No local tracking
//   - Updates immediately when step state changes
// ============================================================

import React from 'react';

interface WorkflowProgressBarProps {
  /** Number of steps completed. */
  completedSteps: number;
  /** Total number of steps in the workflow (always 13). */
  totalSteps: number;
}

export function WorkflowProgressBar({ completedSteps, totalSteps }: WorkflowProgressBarProps) {
  const progressPercent =
    totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '0.75rem',
          color: '#6b7280',
          marginBottom: 4,
        }}
      >
        <span>Progress</span>
        <span>
          {completedSteps}/{totalSteps} Complete
        </span>
      </div>
      <div
        style={{
          background: '#e5e7eb',
          borderRadius: '4px',
          height: '8px',
          overflow: 'hidden',
        }}
      >
        <div
          role="progressbar"
          aria-valuenow={completedSteps}
          aria-valuemin={0}
          aria-valuemax={totalSteps}
          aria-label="Workflow progress"
          style={{
            background: progressPercent === 100 ? '#059669' : '#2563eb',
            width: `${progressPercent}%`,
            height: '100%',
            borderRadius: '4px',
            transition: 'width 0.3s ease',
          }}
          data-testid="progress-bar-fill"
        />
      </div>
    </div>
  );
}
