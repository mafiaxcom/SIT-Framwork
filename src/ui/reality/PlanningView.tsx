// ============================================================
// src/ui/reality/PlanningView.tsx
//
// Phase 4: Top-down analysis cascade wizard.
//
// Displays 5 analysis panels based on the actual domain model:
//   1. Instrument Selection
//   2. Monthly Analysis (primary bias, channel, evidence)
//   3. Weekly Analysis (bias confirmation, divergence, structure)
//   4. Daily Analysis (structure, past floors, observations)
//   5. KPOI Identification (zone type, price range, confidence)
//
// Each panel shows its component lifecycle status.
// ============================================================

import React from 'react';

import {
  SessionPhase,
  TopDownAnalysis,
  MonthlyAnalysis,
  WeeklyAnalysis,
  DailyAnalysis,
  KeyPointOfInterest,
  BiasDirection,
  ConfidenceLevel,
  CascadeAgreement,
  RealityComponentId,
} from '../../domain/reality-types';

import { phaseLabel } from './reality-ui-adapter';

// ============================================================
// Props
// ============================================================

export interface PlanningViewProps {
  /** Current top-down analysis state. */
  topDownAnalysis: TopDownAnalysis | null | undefined;
  /** Called to complete monthly analysis. */
  onCompleteMonthlyAnalysis: (analysis: MonthlyAnalysis) => void;
  /** Called to complete weekly analysis. */
  onCompleteWeeklyAnalysis: (analysis: WeeklyAnalysis) => void;
  /** Called to complete daily analysis. */
  onCompleteDailyAnalysis: (analysis: DailyAnalysis) => void;
  /** Called to complete KPOI. */
  onCompleteKpoi: (kpoi: KeyPointOfInterest) => void;
  /** Called to mark a component complete. */
  onCompleteComponent: (componentId: RealityComponentId) => void;
  /** Called when planning is complete to transition to WAITING. */
  onBeginWaiting: () => void;
  /** Map of component lifecycle statuses. */
  completedComponents: Set<RealityComponentId>;
}

// ============================================================
// Styles
// ============================================================

const styles = {
  container: {
    maxWidth: '900px',
    margin: '0 auto',
    padding: '24px',
  },
  header: {
    marginBottom: '24px',
  },
  title: {
    fontSize: '1.4rem',
    fontWeight: 700,
    color: '#1f2937',
    margin: 0,
  },
  subtitle: {
    fontSize: '0.9rem',
    color: '#6b7280',
    marginTop: '4px',
  },
  section: {
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    padding: '20px',
    marginBottom: '16px',
    background: '#ffffff',
  },
  sectionTitle: {
    fontSize: '1rem',
    fontWeight: 600,
    color: '#1f2937',
    margin: '0 0 12px',
    paddingBottom: '8px',
    borderBottom: '1px solid #f3f4f6',
  },
  fieldRow: {
    display: 'flex',
    gap: '16px',
    marginBottom: '12px',
    flexWrap: 'wrap' as const,
  },
  field: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '4px',
    flex: '1 1 200px',
  },
  label: {
    fontSize: '0.75rem',
    color: '#6b7280',
    fontWeight: 500,
  },
  value: {
    fontSize: '0.9rem',
    color: '#1f2937',
    fontWeight: 500,
    padding: '6px 0',
  },
  select: {
    padding: '6px 10px',
    borderRadius: '6px',
    border: '1px solid #d1d5db',
    fontSize: '0.85rem',
    background: '#ffffff',
    width: '100%',
    boxSizing: 'border-box' as const,
  },
  input: {
    padding: '6px 10px',
    borderRadius: '6px',
    border: '1px solid #d1d5db',
    fontSize: '0.85rem',
    width: '100%',
    boxSizing: 'border-box' as const,
  },
  textarea: {
    padding: '6px 10px',
    borderRadius: '6px',
    border: '1px solid #d1d5db',
    fontSize: '0.85rem',
    width: '100%',
    minHeight: '60px',
    boxSizing: 'border-box' as const,
    fontFamily: 'inherit',
    resize: 'vertical' as const,
  },
  completeBtn: (isComplete: boolean): React.CSSProperties => ({
    padding: '6px 14px',
    background: isComplete ? '#10b981' : '#e5e7eb',
    color: isComplete ? '#fff' : '#9ca3af',
    border: 'none',
    borderRadius: '6px',
    cursor: isComplete ? 'default' : 'pointer',
    fontWeight: 500,
    fontSize: '0.8rem',
    marginTop: '8px',
  }),
  actions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
    marginTop: '24px',
    paddingTop: '16px',
    borderTop: '1px solid #e5e7eb',
  },
  primaryBtn: {
    padding: '10px 20px',
    background: '#3b82f6',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: 500,
    fontSize: '0.85rem',
  },
  secondaryBtn: {
    padding: '10px 20px',
    background: '#ffffff',
    color: '#374151',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: 500,
    fontSize: '0.85rem',
  },
};

const BIAS_OPTIONS: BiasDirection[] = [
  BiasDirection.BULLISH,
  BiasDirection.BEARISH,
  BiasDirection.SIDEWAYS,
];

// ============================================================
// Component
// ============================================================

export function PlanningView({
  topDownAnalysis,
  onCompleteMonthlyAnalysis,
  onCompleteWeeklyAnalysis,
  onCompleteDailyAnalysis,
  onCompleteKpoi,
  onCompleteComponent,
  onBeginWaiting,
  completedComponents,
}: PlanningViewProps) {
  const monthly = topDownAnalysis?.monthlyAnalysis;
  const weekly = topDownAnalysis?.weeklyAnalysis;
  const daily = topDownAnalysis?.dailyAnalysis;
  const allComplete =
    completedComponents.has(RealityComponentId.INSTRUMENT_SELECTION) &&
    completedComponents.has(RealityComponentId.MONTHLY_ANALYSIS) &&
    completedComponents.has(RealityComponentId.WEEKLY_ANALYSIS) &&
    completedComponents.has(RealityComponentId.DAILY_ANALYSIS) &&
    completedComponents.has(RealityComponentId.KPOI_IDENTIFICATION);

  // ── Monthly Analysis State ──
  const [monthlyBias, setMonthlyBias] = React.useState<BiasDirection | ''>(
    monthly?.bias ?? '',
  );
  const [monthlyEvidence, setMonthlyEvidence] = React.useState(
    monthly?.evidence ?? '',
  );

  const handleCompleteMonthly = () => {
    if (!monthlyBias || !monthlyEvidence) return;
    onCompleteMonthlyAnalysis({
      instrument: topDownAnalysis?.instrumentSelection?.instrument ?? '',
      bias: monthlyBias as BiasDirection,
      channel: { upper: 0, lower: 0 },
      channelPosition: 'middle',
      evidence: monthlyEvidence,
      completedAt: new Date(),
    });
    onCompleteComponent(RealityComponentId.MONTHLY_ANALYSIS);
  };

  // ── Weekly Analysis State ──
  const [weeklyBias, setWeeklyBias] = React.useState<BiasDirection | ''>(
    weekly?.biasConfirmation ?? '',
  );
  const [weeklyEvidence, setWeeklyEvidence] = React.useState(
    weekly?.evidence ?? '',
  );

  const handleCompleteWeekly = () => {
    if (!weeklyBias || !weeklyEvidence) return;
    onCompleteWeeklyAnalysis({
      biasConfirmation: weeklyBias as BiasDirection,
      divergence: 'NONE' as any,
      structure: 'RANGING' as any,
      channel: null,
      macroOpposingMove: {
        direction: 'BULLISH' as any,
        boundaries: { upper: 0, lower: 0 },
        rationale: '',
      },
      pastFloors: [],
      evidence: weeklyEvidence,
      completedAt: new Date(),
    });
    onCompleteComponent(RealityComponentId.WEEKLY_ANALYSIS);
  };

  // ── Daily Analysis State ──
  const [dailyStructure, setDailyStructure] = React.useState(
    daily?.structure ?? '',
  );
  const [dailyObservations, setDailyObservations] = React.useState(
    daily?.observations ?? '',
  );

  const handleCompleteDaily = () => {
    if (!dailyStructure) return;
    onCompleteDailyAnalysis({
      structure: dailyStructure,
      pastFloorsWithinOpposingMove: [],
      observations: dailyObservations,
      completedAt: new Date(),
    });
    onCompleteComponent(RealityComponentId.DAILY_ANALYSIS);
  };

  // ── KPOI State ──
  const [kpoiRationale, setKpoiRationale] = React.useState(
    topDownAnalysis?.keyPointOfInterest?.rationale ?? '',
  );
  const [kpoiConfidence, setKpoiConfidence] = React.useState<ConfidenceLevel | ''>(
    topDownAnalysis?.keyPointOfInterest?.confidence ?? '',
  );

  const handleCompleteKpoi = () => {
    if (!kpoiRationale || !kpoiConfidence) return;
    onCompleteKpoi({
      zoneType: 'DEMAND' as any,
      zonePriceRange: { upper: 0, lower: 0 },
      identificationTimeframe: 'H4' as any,
      orderBlock: null,
      responsibleForBreakingPastFloor: '',
      zoneRole: 'CONTINUATION' as any,
      rationale: kpoiRationale,
      confidence: kpoiConfidence as ConfidenceLevel,
      completedAt: new Date(),
    });
    onCompleteComponent(RealityComponentId.KPOI_IDENTIFICATION);
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>Top-Down Analysis</h2>
        <p style={styles.subtitle}>
          Complete all 5 analysis components to transition to {phaseLabel(SessionPhase.WAITING)}.
        </p>
      </div>

      {/* 1. Instrument Selection */}
      <div style={{
        ...styles.section,
        borderColor: completedComponents.has(RealityComponentId.INSTRUMENT_SELECTION) ? '#10b981' : '#e5e7eb',
      }}>
        <div style={styles.sectionTitle}>
          Instrument Selection
          {completedComponents.has(RealityComponentId.INSTRUMENT_SELECTION) && ' ✓'}
        </div>
        <div style={styles.value}>
          {topDownAnalysis?.instrumentSelection?.instrument ?? 'Not selected'}
        </div>
      </div>

      {/* 2. Monthly Analysis */}
      <div style={{
        ...styles.section,
        borderColor: completedComponents.has(RealityComponentId.MONTHLY_ANALYSIS) ? '#10b981' : '#e5e7eb',
      }}>
        <div style={styles.sectionTitle}>
          Monthly Analysis — Primary Bias
          {completedComponents.has(RealityComponentId.MONTHLY_ANALYSIS) && ' ✓'}
        </div>
        <div style={styles.fieldRow}>
          <div style={styles.field}>
            <label style={styles.label}>Bias</label>
            <select
              style={styles.select}
              value={monthlyBias}
              disabled={completedComponents.has(RealityComponentId.MONTHLY_ANALYSIS)}
              onChange={(e) => setMonthlyBias(e.target.value as BiasDirection)}
            >
              <option value="">Select bias...</option>
              {BIAS_OPTIONS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
          <div style={{ ...styles.field, flex: '2 1 300px' }}>
            <label style={styles.label}>Evidence</label>
            <textarea
              style={styles.textarea}
              value={monthlyEvidence}
              disabled={completedComponents.has(RealityComponentId.MONTHLY_ANALYSIS)}
              onChange={(e) => setMonthlyEvidence(e.target.value)}
            />
          </div>
        </div>
        {!completedComponents.has(RealityComponentId.MONTHLY_ANALYSIS) && (
          <button
            style={styles.completeBtn(false)}
            onClick={handleCompleteMonthly}
            disabled={!monthlyBias || !monthlyEvidence}
          >
            Mark Complete
          </button>
        )}
      </div>

      {/* 3. Weekly Analysis */}
      <div style={{
        ...styles.section,
        borderColor: completedComponents.has(RealityComponentId.WEEKLY_ANALYSIS) ? '#10b981' : '#e5e7eb',
      }}>
        <div style={styles.sectionTitle}>
          Weekly Analysis — Bias Confirmation
          {completedComponents.has(RealityComponentId.WEEKLY_ANALYSIS) && ' ✓'}
        </div>
        <div style={styles.fieldRow}>
          <div style={styles.field}>
            <label style={styles.label}>Bias Confirmation</label>
            <select
              style={styles.select}
              value={weeklyBias}
              disabled={completedComponents.has(RealityComponentId.WEEKLY_ANALYSIS)}
              onChange={(e) => setWeeklyBias(e.target.value as BiasDirection)}
            >
              <option value="">Select bias...</option>
              {BIAS_OPTIONS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
          <div style={{ ...styles.field, flex: '2 1 300px' }}>
            <label style={styles.label}>Evidence</label>
            <textarea
              style={styles.textarea}
              value={weeklyEvidence}
              disabled={completedComponents.has(RealityComponentId.WEEKLY_ANALYSIS)}
              onChange={(e) => setWeeklyEvidence(e.target.value)}
            />
          </div>
        </div>
        {!completedComponents.has(RealityComponentId.WEEKLY_ANALYSIS) && (
          <button
            style={styles.completeBtn(false)}
            onClick={handleCompleteWeekly}
            disabled={!weeklyBias || !weeklyEvidence}
          >
            Mark Complete
          </button>
        )}
      </div>

      {/* 4. Daily Analysis */}
      <div style={{
        ...styles.section,
        borderColor: completedComponents.has(RealityComponentId.DAILY_ANALYSIS) ? '#10b981' : '#e5e7eb',
      }}>
        <div style={styles.sectionTitle}>
          Daily Analysis — Structure & Past Floors
          {completedComponents.has(RealityComponentId.DAILY_ANALYSIS) && ' ✓'}
        </div>
        <div style={styles.fieldRow}>
          <div style={styles.field}>
            <label style={styles.label}>Structure</label>
            <input
              style={styles.input}
              type="text"
              value={dailyStructure}
              disabled={completedComponents.has(RealityComponentId.DAILY_ANALYSIS)}
              onChange={(e) => setDailyStructure(e.target.value)}
            />
          </div>
          <div style={{ ...styles.field, flex: '2 1 300px' }}>
            <label style={styles.label}>Observations</label>
            <textarea
              style={styles.textarea}
              value={dailyObservations}
              disabled={completedComponents.has(RealityComponentId.DAILY_ANALYSIS)}
              onChange={(e) => setDailyObservations(e.target.value)}
            />
          </div>
        </div>
        {!completedComponents.has(RealityComponentId.DAILY_ANALYSIS) && (
          <button
            style={styles.completeBtn(false)}
            onClick={handleCompleteDaily}
            disabled={!dailyStructure}
          >
            Mark Complete
          </button>
        )}
      </div>

      {/* 5. KPOI Identification */}
      <div style={{
        ...styles.section,
        borderColor: completedComponents.has(RealityComponentId.KPOI_IDENTIFICATION) ? '#10b981' : '#e5e7eb',
      }}>
        <div style={styles.sectionTitle}>
          KPOI Identification
          {completedComponents.has(RealityComponentId.KPOI_IDENTIFICATION) && ' ✓'}
        </div>
        <div style={styles.fieldRow}>
          <div style={styles.field}>
            <label style={styles.label}>Confidence</label>
            <select
              style={styles.select}
              value={kpoiConfidence}
              disabled={completedComponents.has(RealityComponentId.KPOI_IDENTIFICATION)}
              onChange={(e) => setKpoiConfidence(e.target.value as ConfidenceLevel)}
            >
              <option value="">Select confidence...</option>
              {[ConfidenceLevel.HIGH, ConfidenceLevel.MEDIUM, ConfidenceLevel.LOW].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div style={{ ...styles.field, flex: '2 1 300px' }}>
            <label style={styles.label}>Rationale</label>
            <textarea
              style={styles.textarea}
              value={kpoiRationale}
              disabled={completedComponents.has(RealityComponentId.KPOI_IDENTIFICATION)}
              onChange={(e) => setKpoiRationale(e.target.value)}
            />
          </div>
        </div>
        {!completedComponents.has(RealityComponentId.KPOI_IDENTIFICATION) && (
          <button
            style={styles.completeBtn(false)}
            onClick={handleCompleteKpoi}
            disabled={!kpoiRationale || !kpoiConfidence}
          >
            Mark Complete
          </button>
        )}
      </div>

      {/* Final Bias Summary */}
      {topDownAnalysis?.finalBias && (
        <div style={{
          padding: '12px',
          borderRadius: '8px',
          background: '#f0f9ff',
          border: '1px solid #bae6fd',
          textAlign: 'center',
          marginBottom: '16px',
        }}>
          <span style={{ fontSize: '1rem', fontWeight: 600, color: '#0369a1' }}>
            Final Bias: {topDownAnalysis.finalBias}
          </span>
        </div>
      )}

      {/* Actions */}
      <div style={styles.actions}>
        <button
          style={allComplete ? styles.primaryBtn : styles.secondaryBtn}
          disabled={!allComplete}
          onClick={onBeginWaiting}
        >
          {allComplete
            ? `Proceed to ${phaseLabel(SessionPhase.WAITING)}`
            : 'Complete all analysis components to proceed'}
        </button>
      </div>
    </div>
  );
}
