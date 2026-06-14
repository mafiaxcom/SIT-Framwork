// ============================================================
// src/ui/components/analytics/ProcessInsightsPanel.tsx
//
// Process Insights Panel — displays existing process signals:
// invalidation penalty, per-step quality scores, validation
// results, and journal completeness.
//
// Uses existing ScoreDTO and SessionDTO fields only.
// No new metrics. No derived analytics.
// ============================================================

import React from 'react';
import type { ScoreDTO, ValidationResultDTO } from '../../../application';

interface ProcessInsightsPanelProps {
  score: ScoreDTO | null;
  validationResults: ValidationResultDTO[];
  journalEntryCount: number;
  invalidationCount: number;
}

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
  margin: '0 0 16px 0',
};

const statRowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '8px 0',
  borderBottom: '1px solid #f3f4f6',
  fontSize: '0.85rem',
};

const statLabelStyle: React.CSSProperties = {
  color: '#6b7280',
};

const statValueStyle: React.CSSProperties = {
  fontWeight: 600,
  color: '#374151',
};

const sectionHeaderStyle: React.CSSProperties = {
  fontSize: '0.8rem',
  fontWeight: 600,
  color: '#6b7280',
  textTransform: 'uppercase',
  marginTop: 16,
  marginBottom: 8,
};

const stepScoreRowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '4px 0',
  fontSize: '0.8rem',
};

// Step title lookup (shared with WorkflowNavigator / SessionReviewView)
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

export function ProcessInsightsPanel({
  score,
  validationResults,
  journalEntryCount,
  invalidationCount,
}: ProcessInsightsPanelProps) {
  const passedValidations = validationResults.filter((vr) => vr.passed).length;
  const failedValidations = validationResults.length - passedValidations;
  const hasValidationData = validationResults.length > 0;

  return (
    <div style={cardStyle}>
      <h3 style={headingStyle}>Process Insights</h3>

      {/* Validation Results */}
      <div style={statRowStyle}>
        <span style={statLabelStyle}>Validation Checks</span>
        <span style={statValueStyle}>
          {hasValidationData
            ? `${passedValidations} passed, ${failedValidations} failed`
            : '0 passed, 0 failed'}
        </span>
      </div>

      {/* Invalidation Count */}
      <div style={statRowStyle}>
        <span style={statLabelStyle}>Invalidations</span>
        <span style={{
          ...statValueStyle,
          color: invalidationCount > 0 ? '#b91c1c' : '#374151',
        }}>
          {invalidationCount}
        </span>
      </div>

      {/* Invalidation Penalty */}
      {score && score.invalidationPenalty > 0 && (
        <div style={statRowStyle}>
          <span style={statLabelStyle}>Invalidation Penalty</span>
          <span style={{ fontWeight: 600, color: '#b91c1c' }}>
            -{score.invalidationPenalty} points
          </span>
        </div>
      )}

      {/* Journal Entries */}
      <div style={{ ...statRowStyle, borderBottom: 'none' }}>
        <span style={statLabelStyle}>Journal Entries</span>
        <span style={statValueStyle}>{journalEntryCount}</span>
      </div>

      {/* Per-Step Quality Scores (existing data, not derived) */}
      {score && Object.keys(score.perStepScores).length > 0 && (
        <div>
          <div style={sectionHeaderStyle}>Per-Step Quality</div>
          {Object.entries(score.perStepScores).map(([stepId, stepScore]) => (
            <div key={stepId} style={stepScoreRowStyle}>
              <span style={{ color: '#4b5563' }}>
                {WORKFLOW_STEP_TITLES[stepId] ?? stepId.replace(/_/g, ' ')}
              </span>
              <span style={{
                fontWeight: 500,
                color: (stepScore ?? 0) >= 80 ? '#059669' : (stepScore ?? 0) >= 60 ? '#d97706' : '#dc2626',
              }}>
                {stepScore}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Empty state when no per-step scores */}
      {(!score || Object.keys(score.perStepScores).length === 0) && (
        <div style={{ padding: '12px 0 0 0', fontSize: '0.8rem', color: '#9ca3af', fontStyle: 'italic' }}>
          Per-step quality scores not available.
        </div>
      )}
    </div>
  );
}
