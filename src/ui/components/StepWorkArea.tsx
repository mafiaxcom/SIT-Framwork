// ============================================================
// src/ui/components/StepWorkArea.tsx
//
// Step Work Area — the main content panel for interacting with
// the currently selected workflow step.
//
// Renders step-specific form fields, validation results,
// step status indicator, and action buttons (start, complete,
// edit, abandon).
//
// Architectural compliance:
//   - Consumes StateManager via useApp() for commands & queries
//   - Reads StepDTO for step data (display only)
//   - Uses useForm() for local form state (per Rule F1)
//   - Calls onComplete/startStep/abandonStep commands
//   - No business logic
// ============================================================

import React, { useState, useCallback, useEffect } from 'react';
import { useApp } from '../context/StateContext';
import { useForm, type UseFormReturn } from '../hooks/useForm';
import type { StepDTO } from '../../application';
import { getStepFormComponent, getStepOutputs } from './steps/StepFactory';
import { WORKFLOW_STEP_TITLES } from './WorkflowNavigator';
import { ValidationDisplay } from './ValidationDisplay';
import { ConfirmDialog } from './ConfirmDialog';

interface StepWorkAreaProps {
  step: StepDTO;
  allSteps: StepDTO[];
  onStepUpdated: () => void;
}

const stepStatusLabels: Record<string, string> = {
  LOCKED: 'This step is not yet available. Complete the previous step first.',
  AVAILABLE: 'Click "Start Step" to begin working on this step.',
  IN_PROGRESS: 'Fill in the form fields below and click "Complete Step" when done.',
  COMPLETED: 'This step has been completed. Click "Edit" to make changes.',
  INVALIDATED: 'This step has been invalidated due to changes in a previous step.',
};

const stepStatusColors: Record<string, string> = {
  LOCKED: '#6b7280',
  AVAILABLE: '#2563eb',
  IN_PROGRESS: '#d97706',
  COMPLETED: '#059669',
  INVALIDATED: '#dc2626',
};

export function StepWorkArea({ step, allSteps, onStepUpdated }: StepWorkAreaProps) {
  const {
    startStep,
    completeStep,
    editStep,
    abandonStep,
    isProcessing,
    hasError,
    errorMessage,
    clearError,
  } = useApp();

  const stepForm = useForm();
  const [confirmAction, setConfirmAction] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const isEditable = step.status === 'IN_PROGRESS';
  const isViewOnly = step.status === 'COMPLETED' || step.status === 'INVALIDATED' || step.status === 'LOCKED';

  // Initialize form values from step inputs when step changes
  useEffect(() => {
    if (step.inputs) {
      const inputs = step.inputs as Record<string, unknown>;
      const formValues = inputs.data && typeof inputs.data === 'object' && inputs.stepId
        ? (inputs.data as Record<string, unknown>)
        : inputs;
      stepForm.setValues(formValues);
    } else if (step.status === 'AVAILABLE') {
      stepForm.resetForm();
    }
  }, [step.stepEntityId]); // Only re-init when step entity changes

  const StepFormComponent = getStepFormComponent(step.stepId);

  // Find the previous step entity ID for priorStepEntityId
  const prevStep = allSteps.find((s) => s.sequenceNumber === step.sequenceNumber - 1);

  const priorStepEntityId = prevStep?.stepEntityId ?? null;

  const handleStartStep = useCallback(() => {
    clearError();
    setLocalError(null);
    startStep(step.stepId);
    onStepUpdated();
  }, [startStep, step.stepId, onStepUpdated, clearError]);

  const handleCompleteStep = useCallback(() => {
    clearError();
    setLocalError(null);

    const values = stepForm.getData();

    const data: Record<string, unknown> = {
      ...values,
      priorStepEntityId,
    };

    // Set default timestamps
    if (step.stepId === 'htf_bias' && !data.timestamp) {
      data.timestamp = new Date().toISOString();
    }
    if (step.stepId === 'poi_contact' && !data.contactTimestamp) {
      data.contactTimestamp = new Date().toISOString();
    }
    if (step.stepId === 'trade_entry' && !data.entryTimestamp) {
      data.entryTimestamp = new Date().toISOString();
    }

    const inputs: Record<string, unknown> = { stepId: step.stepId, data };
    const outputData = getStepOutputs(step.stepId, values);
    const outputs: Record<string, unknown> = { stepId: step.stepId, data: outputData };

    completeStep(step.stepId, inputs, outputs);
    onStepUpdated();
  }, [completeStep, step.stepId, stepForm, priorStepEntityId, onStepUpdated, clearError]);

  const handleEditStep = useCallback(() => {
    clearError();
    setLocalError(null);
    setConfirmAction('edit');
  }, [clearError]);

  const confirmEdit = useCallback(() => {
    setConfirmAction(null);
    editStep(step.stepId);
    onStepUpdated();
  }, [editStep, step.stepId, onStepUpdated]);

  const handleAbandonStep = useCallback(() => {
    clearError();
    setLocalError(null);
    setConfirmAction('abandon');
  }, [clearError]);

  const confirmAbandon = useCallback(() => {
    setConfirmAction(null);
    abandonStep(step.stepId);
    onStepUpdated();
  }, [abandonStep, step.stepId, onStepUpdated]);

  const displayError = localError || errorMessage;

  return (
    <div style={{ maxWidth: '700px' }}>
      {/* Step Header */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
        marginBottom: 16,
      }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.3rem' }}>
            Step {step.sequenceNumber}: {WORKFLOW_STEP_TITLES[step.stepId] ?? step.stepId}
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: '#6b7280' }}>
            <span style={{
              display: 'inline-block', padding: '2px 8px', borderRadius: '10px',
              background: `${stepStatusColors[step.status] ?? '#6b7280'}20`,
              color: stepStatusColors[step.status] ?? '#6b7280',
              fontWeight: 600, fontSize: '0.75rem',
            }}>
              {step.status}
            </span>
            {' '}
            {step.status === 'IN_PROGRESS' && step.startedAt && (
              <span>Started: {new Date(step.startedAt).toLocaleString()}</span>
            )}
            {step.status === 'COMPLETED' && step.completedAt && (
              <span>Completed: {new Date(step.completedAt).toLocaleString()}</span>
            )}
            {step.status === 'INVALIDATED' && step.invalidatedAt && (
              <span>Invalidated: {new Date(step.invalidatedAt).toLocaleString()}</span>
            )}
          </p>
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: 6 }}>
          {step.status === 'AVAILABLE' && (
            <button
              onClick={handleStartStep}
              disabled={isProcessing}
              style={{
                padding: '8px 20px', background: '#2563eb', color: '#fff',
                border: 'none', borderRadius: '4px', cursor: isProcessing ? 'not-allowed' : 'pointer',
                fontSize: '0.85rem', fontWeight: 500,
              }}
            >
              {isProcessing ? 'Processing...' : 'Start Step'}
            </button>
          )}
          {step.status === 'IN_PROGRESS' && (
            <>
              <button
                onClick={handleCompleteStep}
                disabled={isProcessing}
                style={{
                  padding: '8px 20px', background: '#059669', color: '#fff',
                  border: 'none', borderRadius: '4px', cursor: isProcessing ? 'not-allowed' : 'pointer',
                  fontSize: '0.85rem', fontWeight: 500,
                }}
              >
                {isProcessing ? 'Processing...' : 'Complete Step'}
              </button>
              <button
                onClick={handleAbandonStep}
                disabled={isProcessing}
                style={{
                  padding: '8px 12px', background: '#fff', color: '#dc2626',
                  border: '1px solid #dc2626', borderRadius: '4px', cursor: isProcessing ? 'not-allowed' : 'pointer',
                  fontSize: '0.8rem',
                }}
              >
                Abandon
              </button>
            </>
          )}
          {step.status === 'COMPLETED' && (
            <button
              onClick={handleEditStep}
              disabled={isProcessing}
              style={{
                padding: '8px 16px', background: '#f59e0b', color: '#fff',
                border: 'none', borderRadius: '4px', cursor: isProcessing ? 'not-allowed' : 'pointer',
                fontSize: '0.85rem',
              }}
            >
              Edit
            </button>
          )}
        </div>
      </div>

      {/* Status message */}
      <div style={{
        padding: '10px 14px', marginBottom: 16,
        background: `${(stepStatusColors[step.status] ?? '#6b7280')}10`,
        borderLeft: `3px solid ${stepStatusColors[step.status] ?? '#6b7280'}`,
        borderRadius: '4px', fontSize: '0.85rem', color: '#4b5563',
      }}>
        {stepStatusLabels[step.status] ?? ''}
      </div>

      {/* Error */}
      {displayError && (
        <div style={{
          background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c',
          padding: '10px 14px', borderRadius: '6px', marginBottom: 16, fontSize: '0.875rem',
        }}>
          {displayError}
          <button
            style={{ marginLeft: 12, background: 'none', border: 'none', cursor: 'pointer', color: '#b91c1c', textDecoration: 'underline', fontSize: '0.8rem' }}
            onClick={clearError}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Validation results */}
      {step.validationResults.length > 0 && (
        <ValidationDisplay
          results={step.validationResults}
          showAll={step.status === 'IN_PROGRESS'}
          summary={
            step.status === 'COMPLETED' && step.validationResults.some((r) => !r.passed && r.severity === 'ERROR')
              ? 'This step completed with unresolved errors.'
              : null
          }
        />
      )}

      {/* Step Form */}
      {StepFormComponent ? (
        <div style={{
          background: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px',
          padding: '20px', marginBottom: 16,
        }}>
          <StepFormComponent
            step={step}
            values={stepForm.values}
            setValue={stepForm.setValue}
            setValues={stepForm.setValues}
            onComplete={handleCompleteStep}
            readOnly={isViewOnly}
            priorStepEntityId={priorStepEntityId}
          />

          {/* Inline Complete button for IN_PROGRESS */}
          {step.status === 'IN_PROGRESS' && (
            <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
              <button
                onClick={handleCompleteStep}
                disabled={isProcessing}
                style={{
                  padding: '8px 20px', background: '#059669', color: '#fff',
                  border: 'none', borderRadius: '4px', cursor: isProcessing ? 'not-allowed' : 'pointer',
                  fontSize: '0.85rem', fontWeight: 500,
                }}
              >
                {isProcessing ? 'Submitting...' : 'Complete Step'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div style={{ padding: '20px', textAlign: 'center', color: '#9ca3af', fontStyle: 'italic' }}>
          Form not available for step: {step.stepId}
        </div>
      )}

      {/* Confirm Dialogs */}
      <ConfirmDialog
        isOpen={confirmAction === 'edit'}
        title="Edit Completed Step"
        message="Editing this step will invalidate all subsequent steps. This action cannot be undone. Do you want to proceed?"
        confirmLabel="Edit (Invalidate Downstream)"
        cancelLabel="Cancel"
        onConfirm={confirmEdit}
        onCancel={() => setConfirmAction(null)}
        variant="warning"
      />
      <ConfirmDialog
        isOpen={confirmAction === 'abandon'}
        title="Abandon Step"
        message="Are you sure you want to abandon this step? Any work in progress will be lost."
        confirmLabel="Abandon Step"
        cancelLabel="Cancel"
        onConfirm={confirmAbandon}
        onCancel={() => setConfirmAction(null)}
        variant="danger"
      />
    </div>
  );
}
