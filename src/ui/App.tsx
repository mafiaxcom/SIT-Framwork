import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { StateProvider, useApp } from './context/StateContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { SessionSelector } from './components/SessionSelector';
import { WorkflowNavigator } from './components/WorkflowNavigator';
import { WorkflowWorkspace } from './components/workflow/WorkflowWorkspace';
import { ScorePanel } from './components/ScorePanel';
import { SessionReviewView } from './components/SessionReviewView';
import { ScoreAnalyticsView } from './components/analytics/ScoreAnalyticsView';
import { AdvancedAnalyticsDashboard } from './components/analytics/AdvancedAnalyticsDashboard';
import { ErrorToastContainer } from './components/errors/ErrorToastContainer';
import {
  AutoSaveIndicator,
  PersistenceRecoveryModal,
  ImportExportPanel,
} from './components/persistence';
import { usePersistenceRecovery } from './hooks/usePersistenceRecovery';
import { usePerformanceMetrics } from './hooks/usePerformanceMetrics';
import { useTelemetry, TelemetryProvider } from '../telemetry/TelemetryProvider';
import { FeatureFlagProvider, useFeatureFlag } from '../featureFlags';
import { DiagnosticsPanel } from './components/diagnostics';
import { RealityAppShell } from './reality/RealityAppShell';
import { ApplicationHealthService } from '../health';
import { AuditService } from '../audit';
import { ErrorAnalytics } from '../telemetry/ErrorAnalytics';
import { appConfig } from '../config';
import { app } from '../main';
import type { StepDTO } from '../application';
import { CURRENT_SCHEMA_VERSION } from '../persistence/types';
import { TelemetryEventType } from '../telemetry';

// Milestone 12 imports
import { SearchProvider, useSearch } from '../search/SearchProvider';
import { KeyboardShortcutProvider, useShortcuts } from '../search/KeyboardShortcutProvider';
import { CommandPalette } from './components/CommandPalette';
import { RecentActivityPanel } from './components/RecentActivityPanel';
import { NavigationHistoryService } from '../search/NavigationHistoryService';
import { getCommandRegistry } from '../search/CommandRegistry';
import { FavoritesService } from '../search/FavoritesService';
import { SavedSearchesService } from '../search/SavedSearchesService';
import type { NavigationEntry } from '../search/NavigationHistoryService';
import type { ActivityEntry } from './components/RecentActivityPanel';

const STORAGE_KEY = 'sit_persistence';
const AUTO_SAVE_DELAY = 750;
const AUDIT_SERVICE = new AuditService();
let healthService: ApplicationHealthService | null = null;
const navHistory = new NavigationHistoryService();
const favoritesService = FavoritesService.getInstance();
const savedSearchesService = SavedSearchesService.getInstance();

function buildActivityEntries(audit: AuditService): ActivityEntry[] {
  const entries = audit.getAll();
  return entries.map((e) => ({
    id: e.id,
    type: e.action,
    label: e.action.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    description: e.details ? JSON.stringify(e.details) : '',
    timestamp: e.timestamp,
    category: e.action,
  }));
}

function AppShell() {
  const {
    activeSession,
    sessionSteps,
    selectedStepId,
    currentSessionScore,
    presentationState,
    setView,
    navigateToStep,
    clearError,
    clearErrorLog,
    autoSave,
    setAutoSaveState,
    markSaved,
    setSaveError,
    pushError,
  } = useApp();

  const currentView = presentationState.navigation.currentView;
  const [showImportExport, setShowImportExport] = useState(false);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showRecentActivity, setShowRecentActivity] = useState(false);
  const presRef = useRef(presentationState);
  presRef.current = presentationState;

  // M12 hooks
  const searchCtx = useSearch();
  const shortcutsCtx = useShortcuts();

  // Telemetry, feature flags, performance, health, audit
  const telemetry = useTelemetry();
  const flags = useFeatureFlag();
  const perf = usePerformanceMetrics();
  const errorAnalytics = useRef(new ErrorAnalytics(telemetry)).current;

  // Lazy-init health service
  if (!healthService) {
    healthService = new ApplicationHealthService({
      checkLocalStorage: () => {
        try { localStorage.setItem('__health__', '1'); localStorage.removeItem('__health__'); return true; }
        catch { return false; }
      },
      getPersistenceStatus: () => ({ available: true, error: null }),
      getMigrationStatus: () => ({ applied: 1, failed: 0 }),
      getErrorQueueStatus: () => ({ count: 0, hasFatal: false }),
      getAutoSaveStatus: () => ({ healthy: !autoSave.saveError, lastError: autoSave.saveError }),
    });
  }

  useEffect(() => {
    AUDIT_SERVICE.record('session_created');
    telemetry.track(TelemetryEventType.APP_STARTED, { view: currentView });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persistence recovery — check for drafts on mount.
  const recovery = usePersistenceRecovery(pushError);

  // ── Auto-save effect ──────────────────────────────────
  useEffect(() => {
    if (!autoSave.unsavedChanges || autoSave.isSaving) return;

    const timer = setTimeout(() => {
      const endMeasure = perf.startMeasure('autoSave');
      setAutoSaveState({ isSaving: true });

      try {
        const envelope = {
          version: CURRENT_SCHEMA_VERSION,
          drafts: {
            current: {
              sessionId: 'current',
              savedAt: new Date().toISOString(),
              values: presRef.current as unknown as Record<string, unknown>,
            },
          },
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
        markSaved();
        endMeasure();
        telemetry.track(TelemetryEventType.DATA_SAVED, { method: 'auto-save' });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown save error';
        setSaveError(msg);
        pushError('PERSISTENCE_ERROR', `Auto-save failed: ${msg}`);
        errorAnalytics.trackError('PERSISTENCE_ERROR', 'ERROR', true);
      }
    }, AUTO_SAVE_DELAY);

    return () => clearTimeout(timer);
  }, [autoSave.unsavedChanges, autoSave.isSaving, setAutoSaveState, markSaved, setSaveError, pushError, telemetry, perf, errorAnalytics]);

  // ── Register commands on mount ────────────────────────
  useEffect(() => {
    const registry = getCommandRegistry();
    registry.registerMany([
      {
        id: 'nav-sessions',
        title: 'Go to Sessions',
        description: 'Navigate to the session selector',
        category: 'navigation',
        keywords: ['sessions', 'home', 'back'],
        hotkey: 'Ctrl+1',
        action: () => {
          setView('session-selector');
          telemetry.track(TelemetryEventType.VIEW_CHANGED, { view: 'session-selector', source: 'command-palette' });
        },
      },
      {
        id: 'nav-workflow',
        title: 'Go to Workflow',
        description: 'Navigate to the current workflow step',
        category: 'navigation',
        keywords: ['workflow', 'steps', 'current'],
        hotkey: 'Ctrl+2',
        action: () => {
          if (activeSession) setView('workflow');
        },
        isEnabled: () => !!activeSession,
      },
      {
        id: 'nav-review',
        title: 'Go to Session Review',
        description: 'Review the current session',
        category: 'navigation',
        keywords: ['review', 'summary'],
        hotkey: 'Ctrl+3',
        action: () => {
          if (activeSession) setView('session-review');
        },
        isEnabled: () => !!activeSession,
      },
      {
        id: 'nav-analytics',
        title: 'Go to Analytics',
        description: 'View score analytics',
        category: 'navigation',
        keywords: ['analytics', 'scores', 'stats'],
        hotkey: 'Ctrl+4',
        action: () => {
          if (activeSession) setView('analytics');
        },
        isEnabled: () => !!activeSession,
      },
      {
        id: 'nav-advanced-analytics',
        title: 'Go to Advanced Analytics',
        description: 'View advanced analytics dashboard',
        category: 'navigation',
        keywords: ['advanced', 'analytics', 'insights'],
        hotkey: 'Ctrl+5',
        action: () => setView('advanced-analytics'),
      },
      {
        id: 'nav-reality',
        title: 'Go to Reality UI',
        description: 'Phase-driven reality trading interface',
        category: 'navigation',
        keywords: ['reality', 'phase', 'trading'],
        hotkey: 'Ctrl+6',
        action: () => setView('reality'),
        isEnabled: () => flags.enableRealityUI,
      },
      {
        id: 'open-command-palette',
        title: 'Open Command Palette',
        description: 'Search and run commands',
        category: 'tools',
        keywords: ['commands', 'palette', 'search'],
        hotkey: 'Ctrl+K',
        action: () => {
          setShowCommandPalette(true);
          telemetry.track(TelemetryEventType.COMMAND_PALETTE_OPENED);
        },
      },
      {
        id: 'open-search',
        title: 'Search Everything',
        description: 'Search across all entities',
        category: 'search',
        keywords: ['search', 'find', 'locate'],
        hotkey: 'Ctrl+Shift+F',
        action: () => {
          setShowCommandPalette(true);
          telemetry.track(TelemetryEventType.COMMAND_PALETTE_OPENED);
        },
      },
      {
        id: 'toggle-activity',
        title: 'Toggle Recent Activity',
        description: 'Show or hide the recent activity panel',
        category: 'views',
        keywords: ['activity', 'recent', 'history'],
        hotkey: 'Ctrl+Shift+A',
        action: () => setShowRecentActivity((v) => !v),
      },
    ]);
  }, [activeSession, setView, telemetry]);

  // ── Navigation History Tracking ────────────────────────
  useEffect(() => {
    if (!flags.enableNavigationHistory) return;
    const entry: NavigationEntry = {
      view: currentView,
      sessionId: activeSession?.sessionId,
      stepId: selectedStepId ?? undefined,
      timestamp: new Date().toISOString(),
      label: currentView,
    };
    navHistory.push(entry);
  }, [currentView, activeSession, selectedStepId, flags.enableNavigationHistory]);

  // ── Export / Import helpers ───────────────────────────

  const handleExportData = useCallback((): string => {
    AUDIT_SERVICE.record('data_exported');
    telemetry.track(TelemetryEventType.DATA_EXPORTED);
    const envelope = {
      version: CURRENT_SCHEMA_VERSION,
      drafts: {
        current: {
          sessionId: 'current',
          savedAt: new Date().toISOString(),
          values: presRef.current as unknown as Record<string, unknown>,
        },
      },
    };
    return JSON.stringify(envelope, null, 2);
  }, [telemetry]);

  const handleImportData = useCallback((raw: string): boolean => {
    try {
      localStorage.setItem(STORAGE_KEY, raw);
      AUDIT_SERVICE.record('data_imported');
      telemetry.track(TelemetryEventType.DATA_IMPORTED);
      return true;
    } catch {
      return false;
    }
  }, [telemetry]);

  const handleSelectStep = useCallback((stepId: string) => {
    navigateToStep(stepId);
    telemetry.track(TelemetryEventType.STEP_NAVIGATED, { stepId });
  }, [navigateToStep, telemetry]);

  const handleReviewSelectStep = useCallback((_stepId: string) => {
  }, []);

  const handleBackToSessions = useCallback(() => {
    setView('session-selector');
    telemetry.track(TelemetryEventType.VIEW_CHANGED, { view: 'session-selector' });
  }, [setView, telemetry]);

  const handleErrorReturnToSessions = useCallback(() => {
    clearError();
    clearErrorLog();
    setView('session-selector');
    AUDIT_SERVICE.record('draft_discarded', { reason: 'error_recovery' });
    telemetry.track(TelemetryEventType.VIEW_CHANGED, { view: 'session-selector', reason: 'error_recovery' });
  }, [clearError, clearErrorLog, setView, telemetry]);

  let currentStep: StepDTO | null = null;

  if (selectedStepId) {
    currentStep = sessionSteps.find((s: StepDTO) => s.stepId === selectedStepId) ?? null;
  }

  if (!currentStep && sessionSteps.length > 0) {
    const inProgress = sessionSteps.find((s: StepDTO) => s.status === 'IN_PROGRESS');
    if (inProgress) {
      currentStep = inProgress;
    } else {
      const available = sessionSteps.find((s: StepDTO) => s.status === 'AVAILABLE');
      if (available) {
        currentStep = available;
      } else {
        currentStep = sessionSteps[sessionSteps.length - 1];
      }
    }
  }

  const hasScore = currentSessionScore !== null;

  const renderNavigator = (currentView === 'workflow' || currentView === 'session-review') && activeSession ? (
    <WorkflowNavigator
      steps={sessionSteps}
      onSelectStep={currentView === 'session-review' ? handleReviewSelectStep : handleSelectStep}
      onBackToSessions={handleBackToSessions}
    />
  ) : undefined;

  const renderMainContent = () => {
    switch (currentView) {
      case 'session-selector':
        return <SessionSelector />;

      case 'workflow':
        if (!activeSession) {
          return (
            <div style={{ textAlign: 'center', padding: '40px', color: '#9ca3af' }}>
              <h3>No Session Selected</h3>
              <p>Select a session to begin working through the workflow steps.</p>
              <button
                onClick={handleBackToSessions}
                aria-label="Go to session selector"
                style={{
                  padding: '8px 20px', background: '#2563eb', color: '#fff',
                  border: 'none', borderRadius: '4px', cursor: 'pointer', marginTop: 12,
                }}
              >
                Go to Sessions
              </button>
            </div>
          );
        }

        if (!currentStep) {
          return (
            <div style={{ textAlign: 'center', padding: '40px', color: '#9ca3af' }}>
              <h3>No Steps Available</h3>
              <p>This session has no steps defined. This may indicate a data issue.</p>
            </div>
          );
        }

        return (
          <WorkflowWorkspace
            step={currentStep}
            allSteps={sessionSteps}
          />

        );

      case 'session-review':
        if (!activeSession) {
          return (
            <div style={{ textAlign: 'center', padding: '40px', color: '#9ca3af' }}>
              <h3>No Session Selected</h3>
              <p>Select a session to review.</p>
              <button
                onClick={handleBackToSessions}
                aria-label="Go to session selector"
                style={{
                  padding: '8px 20px', background: '#2563eb', color: '#fff',
                  border: 'none', borderRadius: '4px', cursor: 'pointer', marginTop: 12,
                }}
              >
                Go to Sessions
              </button>
            </div>
          );
        }

        return <SessionReviewView />;

      case 'analytics':
        if (!activeSession) {
          return (
            <div style={{ textAlign: 'center', padding: '40px', color: '#9ca3af' }}>
              <h3>No Session Selected</h3>
              <p>Select a session to view analytics.</p>
              <button
                onClick={handleBackToSessions}
                aria-label="Go to session selector"
                style={{
                  padding: '8px 20px', background: '#2563eb', color: '#fff',
                  border: 'none', borderRadius: '4px', cursor: 'pointer', marginTop: 12,
                }}
              >
                Go to Sessions
              </button>
            </div>
          );
        }

        return <ScoreAnalyticsView />;

      case 'advanced-analytics':
        return <AdvancedAnalyticsDashboard />;

      case 'reality':
        return <RealityAppShell vixLabel={flags.enableRealityUI ? 'VIX 75' : undefined} />;

      default:
        return <SessionSelector />;
    }
  };

  const healthReport = useMemo(() => healthService?.check() ?? null, [autoSave]);

  // Periodic health re-check
  useEffect(() => {
    const interval = setInterval(() => {
      healthService?.check();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const activityEntries = useMemo(() => buildActivityEntries(AUDIT_SERVICE), []);

  return (
    <>
      <Layout
        navigator={renderNavigator}
        headerExtra={
          <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
            <AutoSaveIndicator
              lastSavedAt={autoSave.lastSavedAt}
              isSaving={autoSave.isSaving}
              saveError={autoSave.saveError}
              unsavedChanges={autoSave.unsavedChanges}
            />
            {/* Command Palette button */}
            {flags.enableCommandPalette && (
              <button
                onClick={() => {
                  setShowCommandPalette(true);
                  telemetry.track(TelemetryEventType.COMMAND_PALETTE_OPENED);
                }}
                style={{
                  background: 'none',
                  border: '1px solid rgba(255,255,255,0.3)',
                  color: '#fff',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                }}
                aria-label="Open command palette (Ctrl+K)"
                title="Ctrl+K"
              >
                ⌘
              </button>
            )}
            {/* Recent Activity button */}
            {flags.enableRecentActivity && (
              <button
                onClick={() => setShowRecentActivity((v) => !v)}
                style={{
                  background: showRecentActivity ? '#3b82f6' : 'none',
                  border: '1px solid rgba(255,255,255,0.3)',
                  color: '#fff',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                }}
                aria-label={showRecentActivity ? 'Close recent activity' : 'Open recent activity'}
              >
                {showRecentActivity ? '✕' : '⏱'}
              </button>
            )}
            <button
              onClick={() => setShowImportExport((v) => !v)}
              style={{
                background: showImportExport ? '#3b82f6' : 'none',
                border: '1px solid rgba(255,255,255,0.3)',
                color: '#fff',
                padding: '4px 8px',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '0.75rem',
              }}
              aria-label={showImportExport ? 'Close import/export panel' : 'Open import/export panel'}
            >
              {showImportExport ? '✕' : '⇆'}
            </button>
            {flags.enableDiagnosticsPanel && (
              <button
                onClick={() => setShowDiagnostics((v) => !v)}
                style={{
                  background: showDiagnostics ? '#3b82f6' : 'none',
                  border: '1px solid rgba(255,255,255,0.3)',
                  color: '#fff',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                }}
                aria-label={showDiagnostics ? 'Close diagnostics panel' : 'Open diagnostics panel'}
              >
                {showDiagnostics ? '✕' : '🔍'}
              </button>
            )}
          </div>
        }
        sidebarContent={
          hasScore && currentSessionScore ? (
            <ScorePanel
              score={currentSessionScore}
              showFinalLabel={currentView === 'session-review'}
            />
          ) : undefined
        }
        showBackButton={currentView !== 'session-selector'}
        onBackToSessions={handleBackToSessions}
      >
        <ErrorBoundary
          fallbackTitle="Something went wrong"
          fallbackMessage="An unexpected error occurred in this view. Your session data is safe. Try again or return to the session selector."
          onReturnToSessions={handleErrorReturnToSessions}
        >
          {renderMainContent()}
        </ErrorBoundary>
      </Layout>

      {/* Command Palette Modal */}
      {showCommandPalette && flags.enableCommandPalette && (
        <CommandPalette
          onClose={() => setShowCommandPalette(false)}
          onNavigate={(view) => {
            setView(view as typeof currentView);
          }}
        />
      )}

      {/* Recent Activity Panel */}
      {showRecentActivity && flags.enableRecentActivity && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            right: 0,
            bottom: 0,
            width: '380px',
            maxWidth: '100vw',
            background: '#fff',
            boxShadow: '-4px 0 24px rgba(0,0,0,0.15)',
            zIndex: 999,
            overflow: 'auto',
            padding: '0',
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Recent activity panel"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #e5e7eb' }}>
            <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>Recent Activity</h2>
            <button
              onClick={() => setShowRecentActivity(false)}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '1.2rem',
                cursor: 'pointer',
                padding: '4px 8px',
              }}
              aria-label="Close recent activity panel"
            >
              ✕
            </button>
          </div>
          <RecentActivityPanel
            entries={activityEntries}
            onDismiss={(id) => {}}
            onClear={() => AUDIT_SERVICE.clear()}
          />
        </div>
      )}

      {/* Persistence Recovery Modal */}
      {recovery.hasRecoveredDrafts && (
        <PersistenceRecoveryModal
          drafts={recovery.recoveredDrafts}
          onRestore={(sessionId: string) => {
            recovery.restoreDraft(sessionId);
            recovery.discardDraft(sessionId);
          }}
          onDiscard={recovery.discardDraft}
          onDiscardAll={recovery.discardAllDrafts}
          onClose={recovery.clearRecovery}
          lastError={recovery.lastError}
        />
      )}

      {/* Import/Export Panel */}
      {showImportExport && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            right: 0,
            bottom: 0,
            width: '420px',
            maxWidth: '100vw',
            background: '#fff',
            boxShadow: '-4px 0 24px rgba(0,0,0,0.15)',
            zIndex: 999,
            overflow: 'auto',
            padding: '20px',
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Import / Export panel"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>Import / Export</h2>
            <button
              onClick={() => setShowImportExport(false)}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '1.2rem',
                cursor: 'pointer',
                padding: '4px 8px',
              }}
              aria-label="Close import/export panel"
            >
              ✕
            </button>
          </div>
          <ImportExportPanel
            onExportData={handleExportData}
            onImportData={handleImportData}
            onError={pushError}
          />
        </div>
      )}

      {/* Diagnostics Panel Overlay */}
      {showDiagnostics && flags.enableDiagnosticsPanel && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            right: 0,
            bottom: 0,
            width: '420px',
            maxWidth: '100vw',
            background: '#fff',
            boxShadow: '-4px 0 24px rgba(0,0,0,0.15)',
            zIndex: 999,
            overflow: 'auto',
            padding: '0',
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Diagnostics panel"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #e5e7eb' }}>
            <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>Diagnostics</h2>
            <button
              onClick={() => setShowDiagnostics(false)}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '1.2rem',
                cursor: 'pointer',
                padding: '4px 8px',
              }}
              aria-label="Close diagnostics panel"
            >
              ✕
            </button>
          </div>
          <div style={{ padding: '16px 20px' }}>
            <DiagnosticsPanel
              autoSave={autoSave}
              health={healthReport}
              metrics={perf.getMetrics()}
              featureFlags={flags}
              errorCount={0}
              recoveryCount={recovery.recoveredDrafts.length}
              auditCount={AUDIT_SERVICE.count}
              schemaVersion={CURRENT_SCHEMA_VERSION}
            />
          </div>
        </div>
      )}
    </>
  );
}

export function InnerApp() {
  return (
    <ErrorBoundary
      fallbackTitle="Application Error"
      fallbackMessage="An unexpected error occurred. You can try again or return to the session selector. Your session data is safe."
    >
      <AppShell />
    </ErrorBoundary>
  );
}

export function App() {
  return (
    <FeatureFlagProvider overrides={appConfig.featureFlags}>
      <TelemetryProvider adapterName={appConfig.telemetry.activeAdapter} batchIntervalMs={appConfig.telemetry.batchIntervalMs}>
        <SearchProvider>
          <KeyboardShortcutProvider>
            <StateProvider manager={app.getStateManager()}>
              <InnerApp />
              <ErrorToastContainer />
            </StateProvider>
          </KeyboardShortcutProvider>
        </SearchProvider>
      </TelemetryProvider>
    </FeatureFlagProvider>
  );
}
