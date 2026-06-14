// ============================================================
// src/ui/components/Layout.tsx
//
// Application shell layout per UI_WORKFLOW_SPEC.md §1.1.
//
// Renders the app header, navigation, and content area based
// on the current view (session-selector, workflow, review).
//
// Architectural compliance:
//   - Consumes StateManager via useApp() hook
//   - Renders DTO data only
//   - No business logic
//
// Accessibility note:
//   This application supports keyboard navigation and assistive
//   technologies. Workflow requirements remain unchanged and
//   cannot be bypassed through accessibility features.
// ============================================================

import React, { useState, useCallback, useMemo } from 'react';
import { useApp } from '../context/StateContext';
import { ConfirmDialog } from './ConfirmDialog';

const headerStyle: React.CSSProperties = {
  background: '#1e3a5f',
  color: '#fff',
  padding: '12px 20px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  borderBottom: '2px solid #15294a',
};

const appTitleStyle: React.CSSProperties = {
  margin: 0,
  fontSize: '1.25rem',
  fontWeight: 700,
};

const subtitleStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  opacity: 0.7,
  marginLeft: 8,
};

const layoutStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  height: '100vh',
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
};

const bodyStyle: React.CSSProperties = {
  display: 'flex',
  flex: 1,
  overflow: 'hidden',
};

const contentStyle: React.CSSProperties = {
  flex: 1,
  overflow: 'auto',
  padding: '20px',
  background: '#f9fafb',
};

const sidebarStyle: React.CSSProperties = {
  width: '280px',
  minWidth: '280px',
  borderRight: '1px solid #e5e7eb',
  background: '#fff',
  overflow: 'auto',
};

const footerStyle: React.CSSProperties = {
  padding: '6px 20px',
  fontSize: '0.7rem',
  color: '#9ca3af',
  borderTop: '1px solid #e5e7eb',
  textAlign: 'center',
};

const backButtonStyle: React.CSSProperties = {
  background: 'none',
  border: '1px solid rgba(255,255,255,0.3)',
  color: '#fff',
  padding: '6px 12px',
  borderRadius: '4px',
  cursor: 'pointer',
  fontSize: '0.8rem',
};

const invalidationBannerStyle: React.CSSProperties = {
  background: '#fffbeb',
  borderBottom: '1px solid #fde68a',
  padding: '8px 20px',
  fontSize: '0.85rem',
  color: '#92400e',
  display: 'flex',
  alignItems: 'center',
  gap: 8,
};

interface LayoutProps {
  navigator?: React.ReactNode;
  children: React.ReactNode;
  sidebarContent?: React.ReactNode;
  onBackToSessions?: () => void;
  showBackButton?: boolean;
  /** Extra content rendered in the header right area (e.g. AutoSaveIndicator). */
  headerExtra?: React.ReactNode;
}

export function Layout({
  navigator,
  children,
  sidebarContent,
  onBackToSessions,
  showBackButton = false,
  headerExtra,
}: LayoutProps) {
  const { presentationState, hasPendingInvalidation, invalidatedStepIds } = useApp();
  const { currentView } = presentationState.navigation;
  const [showBackConfirm, setShowBackConfirm] = useState(false);
  const [pendingBackAction, setPendingBackAction] = useState<(() => void) | null>(null);

  const hasUnsavedChanges = useMemo(
    () => Object.values(presentationState.stepPanels).some((panel) => panel.isDirty),
    [presentationState.stepPanels],
  );

  const handleBackClick = useCallback(() => {
    if (hasUnsavedChanges) {
      setPendingBackAction(() => {
        if (onBackToSessions) {
          return onBackToSessions;
        }
        return null;
      });
      setShowBackConfirm(true);
    } else if (onBackToSessions) {
      onBackToSessions();
    }
  }, [hasUnsavedChanges, onBackToSessions]);

  const handleConfirmBack = useCallback(() => {
    setShowBackConfirm(false);
    if (pendingBackAction) {
      pendingBackAction();
    }
    setPendingBackAction(null);
  }, [pendingBackAction]);

  const handleCancelBack = useCallback(() => {
    setShowBackConfirm(false);
    setPendingBackAction(null);
  }, []);

  const showInvalidationBanner = hasPendingInvalidation || invalidatedStepIds.length > 0;

  return (
    <div style={layoutStyle}>
      {/* Header */}
      <header style={headerStyle} aria-label="Application header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <h1 id="app-title" style={appTitleStyle}>
            SIT
            <span style={subtitleStyle}>Trading Process Application</span>
          </h1>
          <span
            aria-label={currentView === 'session-selector' ? 'Sessions view' : currentView === 'workflow' ? 'Workflow view' : 'Session review view'}
            style={{
            fontSize: '0.7rem',
            background: currentView === 'workflow' ? '#059669' : currentView === 'session-review' ? '#7c3aed' : '#6b7280',
            padding: '2px 8px',
            borderRadius: '10px',
            color: '#fff',
            textTransform: 'uppercase',
          }}>
            {currentView === 'session-selector' ? 'Sessions' : currentView === 'workflow' ? 'Workflow' : currentView === 'session-review' ? 'Session Review' : ''}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {headerExtra}
          {showBackButton && onBackToSessions && (
            <button style={backButtonStyle} onClick={handleBackClick} aria-label="Back to session selector">
              ← Back to Sessions
            </button>
          )}
        </div>
      </header>

      {showInvalidationBanner && (
        <div style={invalidationBannerStyle} role="alert" aria-live="assertive">
          <span style={{ fontWeight: 700 }}>⚠</span>
          <span>
            Steps have been invalidated. Re-complete the affected steps in order.
            {invalidatedStepIds.length > 0 && (
              <span style={{ marginLeft: 4, fontWeight: 600 }}>
                ({invalidatedStepIds.length} step{invalidatedStepIds.length !== 1 ? 's' : ''} affected)
              </span>
            )}
          </span>
        </div>
      )}

      {/* Body */}
      <div style={bodyStyle}>
        {/* Left sidebar (navigator or session list) */}
        {navigator && (
          <aside style={sidebarStyle} aria-label="Navigation">
            {navigator}
          </aside>
        )}

        {/* Main content */}
        <main style={contentStyle} aria-label="Main content">
          {children}
        </main>

        {/* Right sidebar (score panel, etc.) */}
        {sidebarContent && (
          <aside aria-label="Sidebar" style={{ ...sidebarStyle, borderRight: 'none', borderLeft: '1px solid #e5e7eb', width: '320px', minWidth: '320px' }}>
            {sidebarContent}
          </aside>
        )}
      </div>

      {/* Footer */}
      <footer style={footerStyle} aria-label="Application footer">
        Trading Process Application — Workflow enforcement tool. Not financial advice.
      </footer>

      <ConfirmDialog
        isOpen={showBackConfirm}
        title="Unsaved Changes"
        message="You have unsaved changes in the current form. Going back to sessions will discard them. Continue?"
        confirmLabel="Discard Changes"
        cancelLabel="Stay"
        onConfirm={handleConfirmBack}
        onCancel={handleCancelBack}
        variant="warning"
      />
    </div>
  );
}
