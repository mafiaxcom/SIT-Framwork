import React from 'react';

export type PersistenceStatus = 'connected' | 'reconnecting' | 'error';

interface PersistenceStatusBannerProps {
  status: PersistenceStatus;
  onRetry?: () => void;
}

const bannerStyles: Record<PersistenceStatus, React.CSSProperties> = {
  connected: {
    background: '#f0fdf4',
    borderBottom: '1px solid #bbf7d0',
    color: '#166534',
  },
  reconnecting: {
    background: '#fffbeb',
    borderBottom: '1px solid #fde68a',
    color: '#92400e',
  },
  error: {
    background: '#fef2f2',
    borderBottom: '1px solid #fecaca',
    color: '#b91c1c',
  },
};

const containerStyle: React.CSSProperties = {
  padding: '6px 20px',
  fontSize: '0.8rem',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
};

const retryButtonStyle: React.CSSProperties = {
  background: 'none',
  border: '1px solid currentColor',
  borderRadius: '4px',
  padding: '2px 10px',
  fontSize: '0.75rem',
  cursor: 'pointer',
  color: 'inherit',
};

const labels: Record<PersistenceStatus, string> = {
  connected: 'Storage connected',
  reconnecting: 'Storage reconnecting\u2026',
  error: 'Storage connection error',
};

export function PersistenceStatusBanner({ status, onRetry }: PersistenceStatusBannerProps) {
  if (status === 'connected') return null;

  return (
    <div
      style={{ ...containerStyle, ...bannerStyles[status] }}
      role="status"
      aria-live="polite"
      aria-label={labels[status]}
      data-testid="persistence-status-banner"
    >
      <span>{labels[status]}</span>
      {status === 'error' && onRetry && (
        <button style={retryButtonStyle} onClick={onRetry} aria-label="Retry storage connection">
          Retry
        </button>
      )}
    </div>
  );
}
