// ============================================================
// src/ui/components/WorkflowNavigator.tsx
//
// Workflow Navigator per UI_WORKFLOW_SPEC.md §3.
//
// Displays all 13 workflow steps with their current status,
// allows navigation between available steps, and shows a
// progress bar.
//
// Architectural compliance:
//   - Reads step status from DTOs (StepDTO.status)
//   - Does NOT define workflow order (uses StepDTO.sequenceNumber)
//   - Does NOT define step availability rules (reads StepDTO.status)
//   - No business logic
// ============================================================

import React from 'react';
import { useApp } from '../context/StateContext';
import type { StepDTO } from '../../application';
import { WorkflowStepCard } from './workflow/WorkflowStepCard';
import { WorkflowProgressBar } from './workflow/WorkflowProgressBar';

interface WorkflowNavigatorProps {
  steps: StepDTO[];
  onSelectStep: (stepId: string) => void;
  onBackToSessions: () => void;
}

export function WorkflowNavigator({ steps, onSelectStep, onBackToSessions }: WorkflowNavigatorProps) {
  const { workflowProgress, selectedStepId, applicationState } = useApp();

  const isProcessing = applicationState.isProcessing;
  const progress = workflowProgress ?? { completedSteps: 0, totalSteps: 13, progressPercent: 0 };

  return (
    <div style={{ padding: '12px' }}>
      {/* Back button */}
      <button
        onClick={onBackToSessions}
        disabled={isProcessing}
        aria-label="Back to session selector"
        style={{
          width: '100%', padding: '8px 12px', marginBottom: 12,
          background: '#f3f4f6', border: '1px solid #e5e7eb',
          borderRadius: '4px', cursor: isProcessing ? 'not-allowed' : 'pointer',
          fontSize: '0.8rem', color: '#4b5563',
        }}
      >
        ← Sessions
      </button>

      {/* Progress bar extracted component */}
      <div style={{ marginBottom: 12 }}>
        <WorkflowProgressBar
          completedSteps={progress.completedSteps}
          totalSteps={progress.totalSteps}
        />
      </div>

      {/* Step list title */}
      <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
        Workflow Steps
      </div>

      {/* Step cards */}
      {steps.map((step) => (
        <WorkflowStepCard
          key={step.stepId}
          step={step}
          isSelected={step.stepId === selectedStepId}
          onClick={() => {
            if (isProcessing) return;
            onSelectStep(step.stepId);
          }}
        />
      ))}
    </div>
  );
}

// ── Step title lookup (shared with StepWorkArea) ──────────
const WORKFLOW_STEP_TITLES: Record<string, string> = {
  htf_bias: 'HTF Bias',
  htf_poi: 'HTF POI',
  poi_contact: 'POI Contact',
  opposing_move: 'Opposing Move',
  drop_to_m15_m30: 'Drop To M15/M30',
  floors_and_ceilings: 'Floors & Ceilings',
  structural_shift: 'Structural Shift',
  break_confirmation: 'Break Confirmation',
  retest_confirmation: 'Retest Confirmation',
  rejection_confirmation: 'Rejection Confirmation',
  trade_entry: 'Trade Entry',
  scalp_vs_hold: 'Scalp vs Hold',
  journal_and_score: 'Journal & Score',
};

// Re-export titles for use by StepWorkArea (backward compatibility)
export { WORKFLOW_STEP_TITLES };
