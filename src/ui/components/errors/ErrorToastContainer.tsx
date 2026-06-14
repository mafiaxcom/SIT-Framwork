import React, { useCallback } from 'react';
import { useApp } from '../../context/StateContext';
import { ErrorToast } from './ErrorToast';

const containerStyle: React.CSSProperties = {
  position: 'fixed',
  bottom: '20px',
  right: '20px',
  zIndex: 1000,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-end',
};

const liveRegionStyle: React.CSSProperties = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
};

export function ErrorToastContainer() {
  const { errors, dismissError, hasError } = useApp();

  const handleDismiss = useCallback(
    (id: string) => {
      dismissError(id);
    },
    [dismissError],
  );

  if (errors.length === 0 && !hasError) return null;

  return (
    <>
      <div
        aria-live="polite"
        aria-atomic="true"
        style={liveRegionStyle}
      >
        {errors.length > 0
          ? `${errors.length} notification${errors.length > 1 ? 's' : ''}`
          : ''}
      </div>
      <div style={containerStyle} aria-label="Error notifications">
        {errors.map((err) => (
          <ErrorToast key={err.id} error={err} onDismiss={handleDismiss} />
        ))}
      </div>
    </>
  );
}
