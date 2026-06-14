// ============================================================
// src/ui/components/analytics/ScoreAnalyticsView.tsx
//
// Score Analytics View — composite container for all analytics
// panels. Reads data from StateContext and distributes to each
// panel.
//
// Navigation:
//   - "Back to Review" returns to session-review view
//
// Architectural compliance:
//   - Uses existing ScoreDTO, SessionSummaryDTO fields only
//   - No business logic, no score computation
//   - Mandatory disclaimer displayed (SC5)
// ============================================================

import React from 'react';
import { useApp } from '../../context/StateContext';
import { useFeatureFlag } from '../../../featureFlags';
import { ErrorCenter } from '../errors/ErrorCenter';
import { ScoreBreakdownPanel } from './ScoreBreakdownPanel';
import { WorkflowCompliancePanel } from './WorkflowCompliancePanel';
import { ProcessInsightsPanel } from './ProcessInsightsPanel';
import { ScoreTrendPanel } from './ScoreTrendPanel';
import { ScoreBucketSummary } from './ScoreBucketSummary';

const sectionStyle: React.CSSProperties = {
  maxWidth: '900px',
  margin: '0 auto',
};

const disclaimerStyle: React.CSSProperties = {
  marginBottom: 20,
  padding: '10px 16px',
  background: '#f0fdf4',
  borderRadius: '6px',
  fontSize: '0.8rem',
  color: '#166534',
  lineHeight: 1.4,
  border: '1px solid #bbf7d0',
};

const navBarStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  gap: 12,
  marginBottom: 24,
  marginTop: 8,
};

const buttonStyle: React.CSSProperties = {
  padding: '10px 24px',
  border: '1px solid #d1d5db',
  borderRadius: '6px',
  cursor: 'pointer',
  fontSize: '0.9rem',
  fontWeight: 500,
  background: '#fff',
  color: '#374151',
};

export function ScoreAnalyticsView() {
  const {
    activeSession,
    sessionList,
    currentSessionScore,
    sessionSteps,
    setView,
  } = useApp();
  const flags = useFeatureFlag();

  const completedSteps = activeSession?.completedSteps ?? 0;
  const totalSteps = activeSession?.totalSteps ?? 13;
  const sessionStatus = activeSession?.status ?? '—';
  const validationResults = activeSession?.validationResults ?? [];
  const journalEntryCount = activeSession?.journalEntries?.length ?? 0;
  const invalidationCount = activeSession?.invalidationCount ?? 0;

  // Only COMPLETED sessions have meaningful score data
  const scoredSessions = sessionList;

  const handleBackToReview = () => {
    setView('session-review');
  };

  const handleAdvancedAnalytics = () => {
    setView('advanced-analytics');
  };

  return (
    <div style={sectionStyle}>
      <ErrorCenter />
      {/* Navigation */}
      <div style={navBarStyle}>
        <button onClick={handleBackToReview} style={buttonStyle}>
          &larr; Back to Review
        </button>
        {flags.enableAdvancedAnalytics && (
          <button onClick={handleAdvancedAnalytics} style={buttonStyle}>
            Advanced Analytics &rarr;
          </button>
        )}
      </div>

      {/* Panels */}
      <ScoreBreakdownPanel score={currentSessionScore} />

      {activeSession && (
        <WorkflowCompliancePanel
          score={currentSessionScore}
          completedSteps={completedSteps}
          totalSteps={totalSteps}
          sessionStatus={sessionStatus}
        />
      )}

      {activeSession && (
        <ProcessInsightsPanel
          score={currentSessionScore}
          validationResults={validationResults}
          journalEntryCount={journalEntryCount}
          invalidationCount={invalidationCount}
        />
      )}

      <ScoreTrendPanel sessions={scoredSessions} />

      <ScoreBucketSummary sessions={scoredSessions} />

      {/* Mandatory Disclaimer — SC5 */}
      <div style={disclaimerStyle} data-testid="analytics-disclaimer">
        This score measures process adherence only. It is NOT based on profit or loss.
      </div>
    </div>
  );
}
