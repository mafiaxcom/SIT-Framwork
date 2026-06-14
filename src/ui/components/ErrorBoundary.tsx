import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
  onReturnToSessions?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

const fullScreenStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  height: '100vh',
  padding: 20,
  textAlign: 'center',
  background: '#fef2f2',
  color: '#991b1b',
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
};

const titleStyle: React.CSSProperties = {
  margin: '0 0 8px 0',
  fontSize: '1.5rem',
};

const messageStyle: React.CSSProperties = {
  margin: '0 0 8px 0',
  color: '#b91c1c',
  fontSize: '0.95rem',
  maxWidth: '480px',
  lineHeight: 1.5,
};

const actionsStyle: React.CSSProperties = {
  display: 'flex',
  gap: 12,
  marginTop: 16,
};

const retryBtnStyle: React.CSSProperties = {
  padding: '10px 24px',
  background: '#dc2626',
  color: '#fff',
  border: 'none',
  borderRadius: '4px',
  cursor: 'pointer',
  fontSize: '0.9rem',
  fontWeight: 500,
};

const sessionsBtnStyle: React.CSSProperties = {
  padding: '10px 24px',
  background: '#fff',
  color: '#374151',
  border: '1px solid #d1d5db',
  borderRadius: '4px',
  cursor: 'pointer',
  fontSize: '0.9rem',
  fontWeight: 500,
};

const disclaimerStyle: React.CSSProperties = {
  position: 'fixed',
  bottom: '12px',
  left: '0',
  right: '0',
  padding: '6px 20px',
  fontSize: '0.7rem',
  color: '#9ca3af',
  textAlign: 'center',
};

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  handleReturnToSessions = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReturnToSessions) {
      this.props.onReturnToSessions();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={fullScreenStyle}>
          <h2 style={titleStyle}>
            {this.props.fallbackTitle ?? 'Something went wrong'}
          </h2>
          <p style={messageStyle}>
            {this.props.fallbackMessage ??
              'An unexpected error occurred. You can try again or return to the session selector. Your session data is safe.'}
          </p>
          <p style={{ ...messageStyle, fontSize: '0.8rem', color: '#9ca3af' }}>
            This is a workflow enforcement tool. No trading data has been affected.
          </p>
          <div style={actionsStyle}>
            <button style={retryBtnStyle} onClick={this.handleRetry} aria-label="Retry">
              Retry
            </button>
            <button
              style={sessionsBtnStyle}
              onClick={this.handleReturnToSessions}
              aria-label="Return to session selector"
            >
              Return to Sessions
            </button>
          </div>
          <div style={disclaimerStyle}>
            Trading Process Application &mdash; Workflow enforcement tool. Not financial advice.
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
