// ============================================================
// src/ui/components/SessionReviewView.tsx
//
// Session Review View — the main content area for reviewing
// a completed or abandoned session.
//
// Per UI_WORKFLOW_SPEC.md §9:
//   1. Session Header (instrument, timeframe, status, dates)
//   2. Step-by-Step Review (all 13 steps, click for details)
//   3. Journal Section (read-only journal display)
//   4. "New Session" action
//
// Architectural compliance:
//   - Consumes StateContext for session data
//   - All data read-only (Rule R1, R4)
//   - No business logic
//   - No editing capabilities
// ============================================================

import React, { useState, useMemo } from 'react';
import { useApp } from '../context/StateContext';
import { JournalReviewPanel } from './JournalReviewPanel';
import { ErrorCenter } from './errors/ErrorCenter';
import type { StepDTO } from '../../application';

// ── Step title lookup (shared with WorkflowNavigator) ──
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

// ── Style constants ─────────────────────────────────────

const sectionStyle: React.CSSProperties = {
  maxWidth: '900px',
  margin: '0 auto',
};

const cardStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  padding: '20px 24px',
  marginBottom: 20,
};

const headingStyle: React.CSSProperties = {
  fontSize: '1rem',
  fontWeight: 600,
  color: '#374151',
  margin: '0 0 4px 0',
};

const badgeStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '2px 10px',
  borderRadius: '10px',
  fontSize: '0.75rem',
  fontWeight: 600,
  textTransform: 'uppercase',
};

// ── Helper: compute duration string ─────────────────────

function computeDuration(startedAt: string, completedAt: string | null): string {
  if (!completedAt) return '—';
  const start = new Date(startedAt).getTime();
  const end = new Date(completedAt).getTime();
  const diffMs = end - start;
  if (diffMs < 0) return '—';
  const minutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (hours > 0) {
    return `${hours}h ${remainingMinutes}m`;
  }
  return `${minutes}m`;
}

// ── Helper: format ISO date ─────────────────────────────

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString();
}

// ── Status badge styles ─────────────────────────────────

const statusBadges: Record<string, React.CSSProperties> = {
  COMPLETED: { ...badgeStyle, background: '#d1fae5', color: '#065f46' },
  ABANDONED: { ...badgeStyle, background: '#f3f4f6', color: '#6b7280' },
};

// ── Step card status indicator ──────────────────────────

const stepStatusIndicators: Record<string, { bg: string; color: string; label: string }> = {
  COMPLETED: { bg: '#d1fae5', color: '#065f46', label: 'Done' },
  IN_PROGRESS: { bg: '#dbeafe', color: '#1e40af', label: 'In Progress' },
  AVAILABLE: { bg: '#f3f4f6', color: '#6b7280', label: 'Available' },
  LOCKED: { bg: '#f3f4f6', color: '#d1d5db', label: 'Locked' },
  INVALIDATED: { bg: '#fef3c7', color: '#92400e', label: 'Invalidated' },
};

// ============================================================
// SessionReviewView
// ============================================================

export function SessionReviewView() {
  const {
    activeSession,
    sessionSteps,
    currentSessionScore,
    setView,
  } = useApp();

  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);

  // Sort steps by sequence number
  const sortedSteps = useMemo(
    () => [...sessionSteps].sort((a, b) => a.sequenceNumber - b.sequenceNumber),
    [sessionSteps],
  );

  const selectedStep = useMemo(
    () => sortedSteps.find((s) => s.stepId === selectedStepId) ?? null,
    [sortedSteps, selectedStepId],
  );

  // Safety check — if no active session, show empty state
  if (!activeSession) {
    return (
      <div style={{ textAlign: 'center', padding: '40px', color: '#9ca3af' }}>
        <h3>No Session Selected</h3>
        <p>Select a session from the list to review its details.</p>
      </div>
    );
  }

  const session = activeSession;
  const isAbandoned = session.status === 'ABANDONED';
  const statusBadge = isAbandoned
    ? { label: 'Abandoned', style: statusBadges.ABANDONED }
    : { label: 'Completed', style: statusBadges.COMPLETED };
  const endDate = isAbandoned ? session.abandonedAt : session.completedAt;
  const journal = session.journalEntries.length > 0 ? session.journalEntries[0] : null;

  const handleBackToSessions = () => {
    setView('session-selector');
  };

  const handleNewSession = () => {
    setView('session-selector');
  };

  const handleViewAnalytics = () => {
    setView('analytics');
  };

  // ── Session Summary Header ────────────────────────────
  const renderSessionHeader = () => (
    <div style={cardStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.35rem', color: '#1e3a5f' }}>
            {session.instrument} — {session.timeframe}
          </h2>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6 }}>
            <span style={statusBadge.style}>{statusBadge.label}</span>
          </div>
        </div>
        <div style={{ textAlign: 'right', fontSize: '0.8rem', color: '#6b7280' }}>
          <div>Invalidations: {session.invalidationCount}</div>
          <div>Steps: {session.completedSteps}/{session.totalSteps}</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap', fontSize: '0.85rem', color: '#4b5563' }}>
        <div>
          <div style={{ fontWeight: 600, color: '#6b7280', fontSize: '0.75rem', textTransform: 'uppercase' }}>Started</div>
          <div>{formatDate(session.startedAt)}</div>
        </div>
        {endDate && (
          <div>
            <div style={{ fontWeight: 600, color: '#6b7280', fontSize: '0.75rem', textTransform: 'uppercase' }}>{isAbandoned ? 'Abandoned' : 'Completed'}</div>
            <div>{formatDate(endDate)}</div>
          </div>
        )}
        <div>
          <div style={{ fontWeight: 600, color: '#6b7280', fontSize: '0.75rem', textTransform: 'uppercase' }}>Duration</div>
          <div>{computeDuration(session.startedAt, endDate)}</div>
        </div>
      </div>
    </div>
  );

  // ── Step Review Section ──────────────────────────────
  const renderStepReview = () => (
    <div style={cardStyle}>
      <h3 style={headingStyle}>Step-by-Step Review</h3>
      <p style={{ fontSize: '0.8rem', color: '#9ca3af', margin: '0 0 16px 0' }}>
        Click a step to view its inputs, outputs, and validation results.
      </p>

      {sortedSteps.map((step) => {
        const indicator = stepStatusIndicators[step.status] ?? { bg: '#f3f4f6', color: '#d1d5db', label: step.status };
        const isSelected = step.stepId === selectedStepId;
        const hasData = step.inputs || step.outputs || step.validationResults.length > 0;
        const isReachable = step.status === 'COMPLETED' || step.status === 'IN_PROGRESS';
        const stepTitle = WORKFLOW_STEP_TITLES[step.stepId] ?? step.title ?? step.stepId;

        return (
          <div key={step.stepId}>
            <div
              data-testid={`review-step-${step.stepId}`}
              onClick={() => {
                if (isReachable || hasData) {
                  setSelectedStepId(selectedStepId === step.stepId ? null : step.stepId);
                }
              }}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && (isReachable || hasData)) {
                  e.preventDefault();
                  setSelectedStepId(selectedStepId === step.stepId ? null : step.stepId);
                }
              }}
              role="button"
              tabIndex={isReachable || hasData ? 0 : -1}
              aria-expanded={isSelected}
              style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '10px 12px', cursor: isReachable || hasData ? 'pointer' : 'default',
                background: isSelected ? '#f0f5ff' : 'transparent',
                borderRadius: '6px', transition: 'background 0.15s',
                border: isSelected ? '1px solid #bfdbfe' : '1px solid transparent',
                marginBottom: 4,
                opacity: step.status === 'LOCKED' ? 0.6 : 1,
              }}
            >
              <span style={{
                width: '24px', height: '24px', borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '0.7rem', fontWeight: 700, color: '#fff',
                background: step.status === 'COMPLETED' ? '#059669'
                  : step.status === 'IN_PROGRESS' ? '#2563eb'
                  : step.status === 'INVALIDATED' ? '#d97706'
                  : '#d1d5db',
                flexShrink: 0,
              }}>
                {step.sequenceNumber}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 500, color: '#1f2937' }}>
                  Step {step.sequenceNumber}: {stepTitle}
                </div>
                {step.status === 'INVALIDATED' && (
                  <div style={{ fontSize: '0.75rem', color: '#92400e', marginTop: 2 }}>
                    This step was invalidated during the session.
                  </div>
                )}
                {step.status === 'LOCKED' && (
                  <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: 2 }}>
                    Not reached.
                  </div>
                )}
              </div>
              <span style={{
                ...badgeStyle,
                background: indicator.bg,
                color: indicator.color,
                fontSize: '0.7rem',
                flexShrink: 0,
              }}>
                {indicator.label}
              </span>
              {isReachable && hasData && (
                <span style={{ fontSize: '0.7rem', color: '#9ca3af' }}>{isSelected ? '▲' : '▼'}</span>
              )}
            </div>

            {/* Expanded step detail */}
            {isSelected && renderStepDetail(step)}
          </div>
        );
      })}
    </div>
  );

  // ── Step Detail (read-only inputs/outputs) ──────────
  const renderStepDetail = (step: StepDTO) => {
    const hasInputs = step.inputs && Object.keys(step.inputs).length > 0;
    const hasOutputs = step.outputs && Object.keys(step.outputs).length > 0;
    const hasValidation = step.validationResults.length > 0;

    return (
      <div
        data-testid={`review-step-detail-${step.stepId}`}
        style={{
          marginLeft: 36, marginBottom: 8, padding: '12px 16px',
          background: '#f9fafb', borderRadius: '6px',
          border: '1px solid #e5e7eb', fontSize: '0.85rem',
        }}
      >
        {/* Timestamps */}
        <div style={{ display: 'flex', gap: 16, marginBottom: 12, fontSize: '0.75rem', color: '#9ca3af' }}>
          {step.startedAt && <span>Started: {formatDate(step.startedAt)}</span>}
          {step.completedAt && <span>Completed: {formatDate(step.completedAt)}</span>}
        </div>

        {/* Inputs */}
        {hasInputs && (
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontWeight: 600, fontSize: '0.75rem', color: '#6b7280', textTransform: 'uppercase', marginBottom: 6 }}>Inputs</div>
            {Object.entries(step.inputs!).map(([key, value]) => (
              <div key={key} style={{ display: 'flex', gap: 8, marginBottom: 2 }}>
                <span style={{ fontWeight: 500, color: '#374151', minWidth: 140 }}>{key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())}:</span>
                <span style={{ color: '#4b5563' }}>{renderFieldValue(value)}</span>
              </div>
            ))}
          </div>
        )}

        {/* Outputs */}
        {hasOutputs && (
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontWeight: 600, fontSize: '0.75rem', color: '#6b7280', textTransform: 'uppercase', marginBottom: 6 }}>Outputs</div>
            {Object.entries(step.outputs!).map(([key, value]) => (
              <div key={key} style={{ display: 'flex', gap: 8, marginBottom: 2 }}>
                <span style={{ fontWeight: 500, color: '#374151', minWidth: 140 }}>{key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())}:</span>
                <span style={{ color: '#4b5563' }}>{renderFieldValue(value)}</span>
              </div>
            ))}
          </div>
        )}

        {/* Validation Results */}
        {hasValidation && (
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.75rem', color: '#6b7280', textTransform: 'uppercase', marginBottom: 6 }}>Validation</div>
            {step.validationResults.map((vr) => (
              <div key={vr.validationId} style={{
                display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2,
                fontSize: '0.8rem', color: vr.passed ? '#065f46' : '#b91c1c',
              }}>
                <span>{vr.passed ? '✓' : '✗'}</span>
                <span>{vr.message}</span>
              </div>
            ))}
          </div>
        )}

        {/* Empty state for steps with no data */}
        {!hasInputs && !hasOutputs && !hasValidation && (
          <div style={{ color: '#9ca3af', fontStyle: 'italic', fontSize: '0.8rem' }}>
            {step.status === 'LOCKED' ? 'Step was not reached.' : 'No data recorded for this step.'}
          </div>
        )}
      </div>
    );
  };

  // ── New Session Action ──────────────────────────────
  const renderActions = () => (
    <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 16, marginBottom: 32 }}>
      <button
        onClick={handleBackToSessions}
        style={{
          padding: '10px 24px', background: '#f3f4f6', border: '1px solid #d1d5db',
          borderRadius: '6px', cursor: 'pointer', fontSize: '0.9rem', color: '#374151',
        }}
      >
        Back to Sessions
      </button>
      <button
        onClick={handleViewAnalytics}
        style={{
          padding: '10px 24px', background: '#f0fdf4', border: '1px solid #bbf7d0',
          borderRadius: '6px', cursor: 'pointer', fontSize: '0.9rem', color: '#166534',
          fontWeight: 500,
        }}
      >
        View Score Analytics
      </button>
      <button
        onClick={handleNewSession}
        style={{
          padding: '10px 24px', background: '#2563eb', color: '#fff',
          border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 500,
        }}
      >
        New Session
      </button>
    </div>
  );

  // ── Render ──────────────────────────────────────────
  return (
    <div style={sectionStyle}>
      <ErrorCenter />
      {renderSessionHeader()}
      {renderStepReview()}
      <JournalReviewPanel journal={journal} />
      {renderActions()}
    </div>
  );
}

/**
 * Render a field value for read-only display, handling arrays and objects.
 */
function renderFieldValue(value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) {
    if (value.length === 0) return '(empty)';
    return value.map((item) => {
      if (typeof item === 'object') return JSON.stringify(item);
      return String(item);
    }).join(', ');
  }
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}
