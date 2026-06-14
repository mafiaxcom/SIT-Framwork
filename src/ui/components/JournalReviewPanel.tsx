// ============================================================
// src/ui/components/JournalReviewPanel.tsx
//
// Journal Review Panel — read-only display of a session journal
// entry. Shows all journal fields formatted for review.
//
// Architectural compliance:
//   - Reads JournalDTO only (display data)
//   - No business logic
//   - No editing capabilities
//
// UI_WORKFLOW_SPEC.md §9.2 — Journal Section:
//   - Read-only display of all journal fields
//   - If no journal exists: "No journal entry — session was
//     abandoned before step 13."
// ============================================================

import React from 'react';
import type { JournalDTO } from '../../application';

/**
 * Mapping from SessionOutcome enum values to human-readable labels.
 * Per UI_WORKFLOW_SPEC.md §8.2 and §12.2: Process-focused, NOT PnL.
 */
const OUTCOME_LABELS: Record<string, string> = {
  SETUP_PLAYED_OUT_AS_PLANNED: 'Setup Played Out As Planned',
  SETUP_DID_NOT_PLAY_OUT_AS_PLANNED: 'Setup Did Not Play Out As Planned',
  PROCESS_FOLLOWED_NO_TRADE_TAKEN: 'Process Followed, No Trade Taken',
  SESSION_ABANDONED: 'Session Abandoned',
  EARLY_EXIT: 'Early Exit',
};

interface JournalReviewPanelProps {
  journal: JournalDTO | null;
}

// ── Shared style constants ──────────────────────────────

const sectionStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  padding: '20px 24px',
};

const headingStyle: React.CSSProperties = {
  fontSize: '1rem',
  fontWeight: 600,
  color: '#374151',
  margin: '0 0 4px 0',
};

const fieldLabelStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  fontWeight: 600,
  color: '#6b7280',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  marginBottom: 4,
};

const fieldValueStyle: React.CSSProperties = {
  fontSize: '0.9rem',
  color: '#1f2937',
  lineHeight: 1.5,
  whiteSpace: 'pre-wrap',
};

// ── Component ───────────────────────────────────────────

export function JournalReviewPanel({ journal }: JournalReviewPanelProps) {
  if (!journal) {
    return (
      <div style={sectionStyle}>
        <div style={{ textAlign: 'center', padding: '24px', color: '#9ca3af' }}>
          <p style={{ fontSize: '0.9rem', marginBottom: 8 }}>
            No journal entry — session was abandoned before step 13.
          </p>
          <p style={{ fontSize: '0.8rem' }}>
            Journal entries are created at Step 13 (Journal & Score) during
            session completion.
          </p>
        </div>
      </div>
    );
  }

  const outcomeLabel = OUTCOME_LABELS[journal.sessionOutcome] ?? journal.sessionOutcome;

  return (
    <div style={sectionStyle}>
      <h3 style={headingStyle}>Session Journal</h3>

      {/* Mandatory context per §12.2 */}
      <p style={{
        fontSize: '0.75rem', color: '#9ca3af', margin: '0 0 16px 0', fontStyle: 'italic',
      }}>
        Session outcomes describe the process result, not the financial result.
      </p>

      {/* Session Outcome */}
      <div style={{ marginBottom: 16 }}>
        <div style={fieldLabelStyle}>Session Outcome</div>
        <div style={{ ...fieldValueStyle, fontWeight: 600 }}>{outcomeLabel}</div>
      </div>

      {/* Process Reflection */}
      <FieldBlock label="Process Reflection" value={journal.processReflection} />

      {/* Emotional State (optional) */}
      {journal.emotionalState && (
        <FieldBlock label="Emotional State" value={journal.emotionalState} />
      )}

      {/* What Went Well */}
      <FieldBlock label="What Went Well" value={journal.whatWentWell} />

      {/* What To Improve */}
      <FieldBlock label="What To Improve" value={journal.whatToImprove} />

      {/* Key Lesson */}
      <FieldBlock label="Key Lesson" value={journal.keyLesson} />

      {/* Timestamp */}
      <div style={{ marginTop: 16, fontSize: '0.75rem', color: '#9ca3af' }}>
        Created: {new Date(journal.createdAt).toLocaleString()}
      </div>
    </div>
  );
}

/**
 * Single journal field block: label + value.
 */
function FieldBlock({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={fieldLabelStyle}>{label}</div>
      <div style={fieldValueStyle}>{value}</div>
    </div>
  );
}
