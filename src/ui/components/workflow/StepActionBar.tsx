import React from 'react';

interface StepActionBarProps {
  status: string;
  isProcessing: boolean;
  onStartStep?: () => void;
  onCompleteStep?: () => void;
  onAbandonStep?: () => void;
  onEditStep?: () => void;
}

const buttonBase: React.CSSProperties = {
  padding: '8px 20px',
  border: 'none',
  borderRadius: '4px',
  fontSize: '0.85rem',
  fontWeight: 500,
  cursor: 'pointer',
};

const primaryButton: React.CSSProperties = {
  ...buttonBase,
  background: '#2563eb',
  color: '#fff',
};

const successButton: React.CSSProperties = {
  ...buttonBase,
  background: '#059669',
  color: '#fff',
};

const dangerButton: React.CSSProperties = {
  ...buttonBase,
  background: '#fff',
  color: '#dc2626',
  border: '1px solid #dc2626',
};

const warningButton: React.CSSProperties = {
  ...buttonBase,
  background: '#f59e0b',
  color: '#fff',
};

export function StepActionBar({
  status,
  isProcessing,
  onStartStep,
  onCompleteStep,
  onAbandonStep,
  onEditStep,
}: StepActionBarProps) {
  if (status === 'LOCKED' || status === 'INVALIDATED') return null;
  if (!['AVAILABLE', 'IN_PROGRESS', 'COMPLETED'].includes(status)) return null;

  const disabled = isProcessing;

  return (
    <div
      data-testid="step-action-bar"
      style={{ display: 'flex', gap: 8, marginTop: 16 }}
    >
      {status === 'AVAILABLE' && onStartStep && (
        <button
          data-testid="action-start-step"
          onClick={onStartStep}
          disabled={disabled}
          style={{
            ...primaryButton,
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled ? 0.6 : 1,
          }}
        >
          {disabled ? 'Processing...' : 'Start Step'}
        </button>
      )}
      {status === 'IN_PROGRESS' && (
        <>
          {onCompleteStep && (
            <button
              data-testid="action-complete-step"
              onClick={onCompleteStep}
              disabled={disabled}
              style={{
                ...successButton,
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled ? 0.6 : 1,
              }}
            >
              {disabled ? 'Processing...' : 'Complete Step'}
            </button>
          )}
          {onAbandonStep && (
            <button
              data-testid="action-abandon-step"
              onClick={onAbandonStep}
              disabled={disabled}
              style={{
                ...dangerButton,
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled ? 0.6 : 1,
              }}
            >
              Abandon
            </button>
          )}
        </>
      )}
      {status === 'COMPLETED' && onEditStep && (
        <button
          data-testid="action-edit-step"
          onClick={onEditStep}
          disabled={disabled}
          style={{
            ...warningButton,
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled ? 0.6 : 1,
          }}
        >
          Edit
        </button>
      )}
    </div>
  );
}
