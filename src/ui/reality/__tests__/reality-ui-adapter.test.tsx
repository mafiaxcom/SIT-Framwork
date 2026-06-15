import { describe, it, expect } from 'vitest';

import {
  SessionPhase,
  SessionStatus,
  EntrySequenceStatus,
  WaitingStatus,
  RealitySession,
  RealitySessionId,
  BiasDirection,
  ConfidenceLevel,
  CascadeAgreement,
} from '../../../domain/reality-types';

import { ComponentLifecycleStatus } from '../../../domain/reality-validation-types';

import {
  phaseLabel,
  phaseOrder,
  lifecycleColor,
  lifecycleLabel,
  buildPhaseSummaries,
  buildEntrySequenceDisplay,
  waitingStatusDisplay,
  getBiasConsistency,
  detectVixContext,
  vixSensitivityLabel,
  PhaseProgressSummary,
} from '../reality-ui-adapter';

function makeSession(overrides?: Partial<RealitySession>): RealitySession {
  return {
    id: 'test-session-id' as RealitySessionId,
    status: SessionStatus.IN_PLANNING,
    currentPhase: SessionPhase.PLANNING,
    topDownAnalysis: null,
    waitingState: null,
    poiContact: null,
    executionOpposingMove: null,
    executionTimeframe: null,
    derivedFloorsCeilings: null,
    entrySequence: null,
    tradeManagement: null,
    exitRecord: null,
    sessionReview: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    completedAt: null,
    phaseTransitions: [],
    ...overrides,
  };
}

describe('reality-ui-adapter', () => {
  describe('phaseLabel', () => {
    it('returns correct label for each phase', () => {
      expect(phaseLabel(SessionPhase.PLANNING)).toBe('Planning');
      expect(phaseLabel(SessionPhase.WAITING)).toBe('Waiting');
      expect(phaseLabel(SessionPhase.EXECUTION)).toBe('Execution');
      expect(phaseLabel(SessionPhase.MANAGEMENT)).toBe('Management');
      expect(phaseLabel(SessionPhase.REVIEW)).toBe('Review');
    });
  });

  describe('phaseOrder', () => {
    it('returns correct 0-based order', () => {
      expect(phaseOrder(SessionPhase.PLANNING)).toBe(0);
      expect(phaseOrder(SessionPhase.WAITING)).toBe(1);
      expect(phaseOrder(SessionPhase.EXECUTION)).toBe(2);
      expect(phaseOrder(SessionPhase.MANAGEMENT)).toBe(3);
      expect(phaseOrder(SessionPhase.REVIEW)).toBe(4);
    });
  });

  describe('lifecycleColor', () => {
    it('returns correct color for each lifecycle status', () => {
      expect(lifecycleColor(ComponentLifecycleStatus.NOT_STARTED)).toBe('#6b7280');
      expect(lifecycleColor(ComponentLifecycleStatus.ACTIVE)).toBe('#3b82f6');
      expect(lifecycleColor(ComponentLifecycleStatus.WAITING)).toBe('#f59e0b');
      expect(lifecycleColor(ComponentLifecycleStatus.COMPLETE)).toBe('#22c55e');
      expect(lifecycleColor(ComponentLifecycleStatus.INVALIDATED)).toBe('#ef4444');
    });
  });

  describe('lifecycleLabel', () => {
    it('returns correct label for each status', () => {
      expect(lifecycleLabel(ComponentLifecycleStatus.NOT_STARTED)).toBe('Not Started');
      expect(lifecycleLabel(ComponentLifecycleStatus.ACTIVE)).toBe('Active');
      expect(lifecycleLabel(ComponentLifecycleStatus.WAITING)).toBe('Waiting');
      expect(lifecycleLabel(ComponentLifecycleStatus.COMPLETE)).toBe('Complete');
      expect(lifecycleLabel(ComponentLifecycleStatus.INVALIDATED)).toBe('Invalidated');
    });
  });

  describe('buildPhaseSummaries', () => {
    it('returns 5 phase summaries in order', () => {
      const session = makeSession();
      const summaries = buildPhaseSummaries(session);

      expect(summaries).toHaveLength(5);
      expect(summaries[0].phase).toBe(SessionPhase.PLANNING);
      expect(summaries[1].phase).toBe(SessionPhase.WAITING);
      expect(summaries[2].phase).toBe(SessionPhase.EXECUTION);
      expect(summaries[3].phase).toBe(SessionPhase.MANAGEMENT);
      expect(summaries[4].phase).toBe(SessionPhase.REVIEW);
    });

    it('marks current phase correctly', () => {
      const session = makeSession({ currentPhase: SessionPhase.WAITING });
      const summaries = buildPhaseSummaries(session);

      expect(summaries.find((s) => s.isCurrent)?.phase).toBe(SessionPhase.WAITING);
    });

    it('marks PLANNING as accessible even when current phase is PLANNING', () => {
      const session = makeSession({ currentPhase: SessionPhase.PLANNING });
      const summaries = buildPhaseSummaries(session);

      expect(summaries[0].isAccessible).toBe(true);
    });
  });

  describe('buildEntrySequenceDisplay', () => {
    it('returns null for null/undefined status', () => {
      expect(buildEntrySequenceDisplay(null)).toBeNull();
      expect(buildEntrySequenceDisplay(undefined)).toBeNull();
    });

    it('returns correct steps for AWAITING_BREAK', () => {
      const display = buildEntrySequenceDisplay(EntrySequenceStatus.AWAITING_BREAK);
      expect(display).not.toBeNull();
      expect(display!.currentStatus).toBe(EntrySequenceStatus.AWAITING_BREAK);
      expect(display!.steps[0].isActive).toBe(true);
      expect(display!.steps[0].isComplete).toBe(false);
    });

    it('marks earlier steps as complete for later status', () => {
      const display = buildEntrySequenceDisplay(EntrySequenceStatus.BREAK_CONFIRMED);
      expect(display!.steps[0].isComplete).toBe(true);
      expect(display!.steps[1].isActive).toBe(true);
    });

    it('handles ENTERED as terminal', () => {
      const display = buildEntrySequenceDisplay(EntrySequenceStatus.ENTERED);
      expect(display!.steps[display!.steps.length - 1].isActive).toBe(true);
    });
  });

  describe('waitingStatusDisplay', () => {
    it('returns default for null/undefined', () => {
      const info = waitingStatusDisplay(null);
      expect(info.label).toBe('Not Started');
      expect(info.color).toBe('#6b7280');
    });

    it('returns correct info for WAITING_FOR_PRICE', () => {
      const info = waitingStatusDisplay(WaitingStatus.WAITING_FOR_PRICE);
      expect(info.label).toBe('Waiting for Price');
      expect(info.color).toBe('#f59e0b');
    });

    it('returns correct info for REACTION_STARTED', () => {
      const info = waitingStatusDisplay(WaitingStatus.REACTION_STARTED);
      expect(info.label).toBe('Reaction Detected');
      expect(info.color).toBe('#22c55e');
    });
  });

  describe('getBiasConsistency', () => {
    it('returns unknown when no topDownAnalysis', () => {
      const session = makeSession();
      const info = getBiasConsistency(session);
      expect(info.status).toBe('unknown');
      expect(info.isAligned).toBe(false);
    });

    it('returns aligned when biases match', () => {
      const session = makeSession({
        topDownAnalysis: {
          instrumentSelection: { instrument: 'VIX75', selectedAt: new Date() },
          monthlyAnalysis: {
            instrument: 'VIX75',
            bias: BiasDirection.BULLISH,
            channel: { upper: 100, lower: 0 },
            channelPosition: 'top',
            evidence: 'test',
            completedAt: new Date(),
          },
          weeklyAnalysis: {
            biasConfirmation: BiasDirection.BULLISH,
            divergence: 'NONE' as any,
            structure: 'UPTREND' as any,
            channel: null,
            macroOpposingMove: {
              direction: 'BULLISH' as any,
              boundaries: { upper: 100, lower: 0 },
              rationale: 'test',
            },
            pastFloors: [],
            evidence: 'test',
            completedAt: new Date(),
          },
          dailyAnalysis: {
            structure: 'test',
            pastFloorsWithinOpposingMove: [],
            observations: 'test',
            completedAt: new Date(),
          },
          keyPointOfInterest: {
            zoneType: 'DEMAND' as any,
            zonePriceRange: { upper: 100, lower: 0 },
            identificationTimeframe: 'H4' as any,
            orderBlock: null,
            responsibleForBreakingPastFloor: 'test',
            zoneRole: 'CONTINUATION' as any,
            rationale: 'test',
            confidence: ConfidenceLevel.HIGH,
            completedAt: new Date(),
          },
          finalBias: BiasDirection.BULLISH,
          cascadeAgreement: CascadeAgreement.FULL,
          overallConfidence: ConfidenceLevel.HIGH,
          completedAt: new Date(),
        },
      });
      const info = getBiasConsistency(session);
      expect(info.status).toBe('aligned');
      expect(info.isAligned).toBe(true);
    });
  });

  describe('detectVixContext', () => {
    it('returns unknown when no instrument', () => {
      expect(detectVixContext(makeSession())).toBe('unknown');
    });

    it('detects VIX75', () => {
      const session = makeSession({
        topDownAnalysis: {
          instrumentSelection: { instrument: 'VIX 75', selectedAt: new Date() },
          monthlyAnalysis: {
            instrument: 'VIX75',
            bias: BiasDirection.BULLISH,
            channel: { upper: 100, lower: 0 },
            channelPosition: 'top',
            evidence: 'test',
            completedAt: new Date(),
          },
          weeklyAnalysis: {
            biasConfirmation: BiasDirection.BULLISH,
            divergence: 'NONE' as any,
            structure: 'RANGING' as any,
            channel: null,
            macroOpposingMove: {
              direction: 'BULLISH' as any,
              boundaries: { upper: 100, lower: 0 },
              rationale: 'test',
            },
            pastFloors: [],
            evidence: 'test',
            completedAt: new Date(),
          },
          dailyAnalysis: {
            structure: 'test',
            pastFloorsWithinOpposingMove: [],
            observations: 'test',
            completedAt: new Date(),
          },
          keyPointOfInterest: {
            zoneType: 'DEMAND' as any,
            zonePriceRange: { upper: 100, lower: 0 },
            identificationTimeframe: 'H4' as any,
            orderBlock: null,
            responsibleForBreakingPastFloor: 'test',
            zoneRole: 'CONTINUATION' as any,
            rationale: 'test',
            confidence: ConfidenceLevel.HIGH,
            completedAt: new Date(),
          },
          finalBias: BiasDirection.BULLISH,
          cascadeAgreement: CascadeAgreement.FULL,
          overallConfidence: ConfidenceLevel.HIGH,
          completedAt: new Date(),
          instrumentSelection: { instrument: 'VIX 75', selectedAt: new Date() },
        } as any,
      });
      expect(detectVixContext(session)).toBe('VIX75');
    });

    it('detects VIX25', () => {
      const session = makeSession({
        topDownAnalysis: {
          instrumentSelection: { instrument: 'VIX25', selectedAt: new Date() },
        } as any,
      });
      expect(detectVixContext(session)).toBe('VIX25');
    });
  });

  describe('vixSensitivityLabel', () => {
    it('returns correct label for VIX75', () => {
      const label = vixSensitivityLabel('VIX75');
      expect(label).toContain('Fast Volatility');
    });

    it('returns correct label for VIX25', () => {
      const label = vixSensitivityLabel('VIX25');
      expect(label).toContain('Slower Structure');
    });

    it('returns empty for unknown', () => {
      expect(vixSensitivityLabel('unknown')).toBe('');
    });
  });
});
