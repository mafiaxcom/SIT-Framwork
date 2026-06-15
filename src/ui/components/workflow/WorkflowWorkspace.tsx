import React, { useState, useCallback, useEffect } from 'react';
import type { StepDTO, ValidationResultDTO } from '../../../application';
import { useApp } from '../../context/StateContext';
import { useForm } from '../../hooks/useForm';
import { getStepFormComponent, getStepOutputs } from '../steps/StepFactory';
import { WorkflowStatusBadge } from './WorkflowStatusBadge';
import { StepActionBar } from './StepActionBar';
import { ValidationDisplay } from '../ValidationDisplay';
import { ConfirmDialog } from '../ConfirmDialog';
import { getWorkflowStep } from '../../../domain';

interface WorkflowWorkspaceProps {
  step: StepDTO | null;
  allSteps: StepDTO[];
}

const statusColors: Record<string, string> = {
  LOCKED: '#6b7280',
  AVAILABLE: '#2563eb',
  IN_PROGRESS: '#d97706',
  COMPLETED: '#059669',
  INVALIDATED: '#dc2626',
};

const defaultColor = '#6b7280';

const workspaceCardStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  padding: '20px',
  marginBottom: 16,
};

export function WorkflowWorkspace({ step, allSteps }: WorkflowWorkspaceProps) {
  const {
    startStep,
    completeStep,
    editStep,
    abandonStep,
    isProcessing,
    hasError,
    errorMessage,
    clearError,
    validationResults,
    pushError,
  } = useApp();

  const form = useForm();
  const [confirmAction, setConfirmAction] = useState<string | null>(null);

  // Find prior step entity ID
  const prevStep = allSteps.find(
    (s) => s.sequenceNumber === (step?.sequenceNumber ?? 0) - 1,
  );
  const priorStepEntityId = prevStep?.stepEntityId ?? null;

  // Initialize form values when step changes
  useEffect(() => {
    if (!step) return;
    if (step.inputs) {
      const inputs = step.inputs as Record<string, unknown>;
      const formValues = inputs.data && typeof inputs.data === 'object' && inputs.stepId
        ? (inputs.data as Record<string, unknown>)
        : inputs;
      form.setValues(formValues);
    } else if (step.status === 'AVAILABLE') {
      form.resetForm();
    }
  }, [step?.stepEntityId]);

  // No step selected
  if (!step) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px', color: '#9ca3af' }}>
        <h3 style={{ margin: '0 0 8px 0', fontWeight: 500 }}>Select a Step</h3>
        <p style={{ fontSize: '0.9rem', margin: 0 }}>
          Choose a step from the navigator to begin working through the workflow.
        </p>
      </div>
    );
  }

  const color = statusColors[step.status] ?? defaultColor;
  const StepFormComponent = getStepFormComponent(step.stepId);
  const isViewOnly =
    step.status === 'COMPLETED' ||
    step.status === 'LOCKED' ||
    step.status === 'INVALIDATED';

  // Resolve dependency info from domain definition
  let domainStep: { dependencies: string[]; sequenceNumber: number; title: string } | null = null;
  try {
    domainStep = getWorkflowStep(step.stepId as any) as any;
  } catch {
    domainStep = null;
  }

  const dependencyTitles: string[] = [];
  if (domainStep && domainStep.dependencies.length > 0) {
    for (const depId of domainStep.dependencies) {
      const depStep = allSteps.find((s) => s.stepId === depId);
      if (depStep) {
        dependencyTitles.push(`Step ${depStep.sequenceNumber}: ${depStep.title}`);
      } else {
        try {
          const depDomain = getWorkflowStep(depId as any) as any;
          dependencyTitles.push(`Step ${depDomain.sequenceNumber}: ${depDomain.title}`);
        } catch {
          dependencyTitles.push(depId);
        }
      }
    }
  }

  // Handlers
  const handleStartStep = useCallback(() => {
    clearError();
    const result = startStep(step.stepId);
    if (!result.success) {
      pushError(result.error.code, result.error.displayMessage);
    }
  }, [startStep, step.stepId, clearError, pushError]);

  const handleCompleteStep = useCallback(() => {
    clearError();
    const values = form.getData();

    const data: Record<string, unknown> = {
      ...values,
      priorStepEntityId,
    };

    // Set default timestamps for steps that need them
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

    const result = completeStep(step.stepId, inputs, outputs);
    if (!result.success) {
      pushError(result.error.code, result.error.displayMessage);
    }
  }, [completeStep, step.stepId, form, priorStepEntityId, clearError, pushError]);

  const handleEditStep = useCallback(() => {
    clearError();
    setConfirmAction('edit');
  }, [clearError]);

  const handleAbandonStep = useCallback(() => {
    clearError();
    setConfirmAction('abandon');
  }, [clearError]);

  const confirmEdit = useCallback(() => {
    setConfirmAction(null);
    const result = editStep(step.stepId);
    if (!result.success) {
      pushError(result.error.code, result.error.displayMessage);
    }
  }, [editStep, step.stepId, pushError]);

  const confirmAbandon = useCallback(() => {
    setConfirmAction(null);
    const result = abandonStep(step.stepId);
    if (!result.success) {
      pushError(result.error.code, result.error.displayMessage);
    }
  }, [abandonStep, step.stepId, pushError]);

  const displayError = errorMessage;

  return (
    <div data-testid="workflow-workspace" style={{ maxWidth: '700px' }}>
      {/* Step Header + Actions */}
      <div style={workspaceCardStyle}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: 8,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: '1.3rem' }}>
              Step {step.sequenceNumber}: {step.title}
            </h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <WorkflowStatusBadge status={step.status} />
          </div>
        </div>

        {/* Dependencies */}
        {dependencyTitles.length > 0 && (
          <div style={{ fontSize: '0.8rem', color: '#6b7280', marginTop: 8 }}>
            <span style={{ fontWeight: 600 }}>Depends on: </span>
            {dependencyTitles.join(', ')}
          </div>
        )}

        {/* Timestamps */}
        {step.status === 'IN_PROGRESS' && step.startedAt && (
          <div style={{ fontSize: '0.8rem', color: '#9ca3af', marginTop: 4 }}>
            Started: {new Date(step.startedAt).toLocaleString()}
          </div>
        )}
        {step.status === 'COMPLETED' && step.completedAt && (
          <div style={{ fontSize: '0.8rem', color: '#9ca3af', marginTop: 4 }}>
            Completed: {new Date(step.completedAt).toLocaleString()}
          </div>
        )}

        {/* Action bar in header for AVAILABLE/IN_PROGRESS/COMPLETED */}
        <StepActionBar
          status={step.status}
          isProcessing={isProcessing}
          onStartStep={handleStartStep}
          onCompleteStep={handleCompleteStep}
          onAbandonStep={handleAbandonStep}
          onEditStep={handleEditStep}
        />
      </div>

      {/* Error display */}
      {hasError && displayError && (
        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            padding: '10px 14px',
            borderRadius: '6px',
            marginBottom: 16,
            fontSize: '0.875rem',
          }}
        >
          {displayError}
          <button
            style={{
              marginLeft: 12,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#b91c1c',
              textDecoration: 'underline',
              fontSize: '0.8rem',
            }}
            onClick={clearError}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* LOCKED status */}
      {step.status === 'LOCKED' && (
        <div
          style={{
            ...workspaceCardStyle,
            borderLeft: `3px solid ${color}`,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              color: '#6b7280',
              fontSize: '0.95rem',
            }}
          >
            <span style={{ fontSize: '1.2rem' }}>🔒</span>
            <span>Complete previous workflow steps first.</span>
          </div>
        </div>
      )}

      {/* INVALIDATED warning */}
      {step.status === 'INVALIDATED' && (
        <div
          style={{
            ...workspaceCardStyle,
            borderLeft: `3px solid ${color}`,
          }}
        >
          <div
            style={{
              background: '#fffbeb',
              border: '1px solid #fde68a',
              borderRadius: '6px',
              padding: '10px 14px',
              marginBottom: 16,
              fontSize: '0.85rem',
              color: '#92400e',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <span style={{ fontWeight: 700, fontSize: '1rem' }}>⚠</span>
            <span>
              This step has been invalidated due to changes in a previous
              step. Re-complete the affected steps in order.
            </span>
          </div>
        </div>
      )}

      {/* Form rendering for AVAILABLE / IN_PROGRESS / COMPLETED / INVALIDATED */}
      {(step.status === 'AVAILABLE' ||
        step.status === 'IN_PROGRESS' ||
        step.status === 'COMPLETED' ||
        step.status === 'INVALIDATED') && (
        <div
          style={{
            ...workspaceCardStyle,
            borderLeft: `3px solid ${color}`,
          }}
        >
          {/* Step description / prompt */}
          {step.status === 'AVAILABLE' && (
            <p
              style={{
                fontSize: '0.85rem',
                color: '#6b7280',
                margin: '0 0 16px 0',
              }}
            >
              Click &quot;Start Step&quot; to begin working on this step.
            </p>
          )}
          {step.status === 'IN_PROGRESS' && (
            <p
              style={{
                fontSize: '0.85rem',
                color: '#6b7280',
                margin: '0 0 16px 0',
              }}
            >
              Fill in the fields below and click &quot;Complete Step&quot;
              when done.
            </p>
          )}
          {step.status === 'COMPLETED' && (
            <p
              style={{
                fontSize: '0.85rem',
                color: '#6b7280',
                margin: '0 0 16px 0',
              }}
            >
              This step has been completed. Click &quot;Edit&quot; to make
              changes.
            </p>
          )}

          {/* Render the form component if available */}
          {StepFormComponent ? (
            <StepFormComponent
              step={step}
              values={form.values}
              setValue={form.setValue}
              setValues={form.setValues}
              onComplete={handleCompleteStep}
              readOnly={isViewOnly}
              priorStepEntityId={priorStepEntityId}
            />
          ) : (
            <div
              style={{
                padding: '20px',
                textAlign: 'center',
                color: '#9ca3af',
                fontStyle: 'italic',
              }}
            >
              Form not available for step: {step.stepId}
            </div>
          )}

          {/* Inline Complete button for IN_PROGRESS */}
          {step.status === 'IN_PROGRESS' && (
            <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
              <button
                data-testid="form-complete-step"
                onClick={handleCompleteStep}
                disabled={isProcessing}
                style={{
                  padding: '8px 20px',
                  background: '#059669',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: isProcessing ? 'not-allowed' : 'pointer',
                  fontSize: '0.85rem',
                  fontWeight: 500,
                }}
              >
                {isProcessing ? 'Submitting...' : 'Complete Step'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Validation results */}
      {validationResults.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <ValidationDisplay
            results={validationResults}
            showAll={step.status === 'IN_PROGRESS'}
            summary={
              step.status === 'COMPLETED' &&
              validationResults.some(
                (r: ValidationResultDTO) => !r.passed && r.severity === 'ERROR',
              )
                ? 'This step completed with unresolved errors.'
                : null
            }
          />
        </div>
      )}

      {/* Disclaimer */}
      <div
        data-testid="workspace-disclaimer"
        style={{
          padding: '10px 14px',
          marginTop: 16,
          marginBottom: 16,
          background: '#f9fafb',
          border: '1px solid #e5e7eb',
          borderRadius: '6px',
          fontSize: '0.75rem',
          color: '#9ca3af',
          textAlign: 'center',
          lineHeight: 1.4,
        }}
      >
        This application records and validates workflow execution. It does not
        generate trading signals, predictions, recommendations, or trade
        advice.
      </div>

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
