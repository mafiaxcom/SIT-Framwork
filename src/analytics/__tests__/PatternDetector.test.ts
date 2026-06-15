// ============================================================
// test: PatternDetector.test.ts
//
// WR-1.3 Deliverable 2: PatternDetector unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { PatternDetector } from '../PatternDetector';
import { RealitySession, SessionPhase, SessionStatus } from '../../domain/reality-types';

function minimalSession(overrides?: Partial<RealitySession>): RealitySession {
  return {
    id: `sess-${Math.random().toString(36).slice(2)}` as any,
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
    createdAt: new Date('2026-01-01T10:00:00Z'),
    updatedAt: new Date('2026-01-01T10:00:00Z'),
    completedAt: null,
    phaseTransitions: [],
    ...overrides,
  };
}

function completeSession(overrides?: Partial<RealitySession>): RealitySession {
  return minimalSession({
    status: SessionStatus.COMPLETED,
    currentPhase: SessionPhase.REVIEW,
    topDownAnalysis: {
      instrumentSelection: { instrument: 'EURUSD', selectedAt: new Date() },
      monthlyAnalysis: {
        instrument: 'EURUSD',
        bias: 'BULLISH' as any,
        channel: { upper: 1.15, lower: 1.10 },
        channelPosition: 'bottom',
        evidence: 'Uptrend',
        completedAt: new Date(),
      },
      weeklyAnalysis: {
        biasConfirmation: 'BULLISH' as any,
        divergence: 'NONE' as any,
        structure: 'UPTREND' as any,
        channel: null,
        macroOpposingMove: { direction: 'BULLISH' as any, boundaries: { upper: 1.14, lower: 1.11 }, rationale: 'test' },
        pastFloors: [],
        evidence: 'test',
        completedAt: new Date(),
      },
      dailyAnalysis: {
        structure: 'Range structure',
        pastFloorsWithinOpposingMove: [],
        observations: 'Price approaching KPOI',
        completedAt: new Date(),
      },
      keyPointOfInterest: {
        zoneType: 'DEMAND' as any,
        zonePriceRange: { upper: 1.1050, lower: 1.1000 },
        identificationTimeframe: 'H4' as any,
        orderBlock: null,
        responsibleForBreakingPastFloor: 'N/A',
        zoneRole: 'REVERSAL' as any,
        rationale: 'Key demand zone',
        confidence: 'HIGH' as any,
        completedAt: new Date(),
      },
      finalBias: 'BULLISH' as any,
      cascadeAgreement: 'FULL' as any,
      overallConfidence: 'HIGH' as any,
      completedAt: new Date(),
    },
    sessionReview: {
      outcome: 'SETUP_PLAYED_OUT_AS_PLANNED' as any,
      processReflection: 'Followed process well.',
      emotionalState: 'Calm',
      whatWentWell: 'Discipline',
      whatToImprove: 'Timing',
      keyLesson: 'Patience pays off',
      processAdherenceScore: 85,
      completedAt: new Date(),
    },
    completedAt: new Date('2026-06-14T15:00:00Z'),
    phaseTransitions: [
      { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date('2026-01-01T11:00:00Z'), reason: 'Analysis complete' },
      { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.EXECUTION, transitionedAt: new Date('2026-01-01T12:00:00Z'), reason: 'Price arrived at KPOI' },
    ],
    ...overrides,
  });
}

function partialSession(overrides?: Partial<RealitySession>): RealitySession {
  return minimalSession({
    currentPhase: SessionPhase.PLANNING,
    topDownAnalysis: null,
    phaseTransitions: [],
    ...overrides,
  });
}

describe('PatternDetector', () => {
  it('constructor works', () => {
    const detector = new PatternDetector();
    expect(detector).toBeInstanceOf(PatternDetector);
  });

  it('returns empty array for few sessions', () => {
    const detector = new PatternDetector();
    const sessions = [completeSession()];
    expect(detector.detect(sessions)).toHaveLength(0);
  });

  it('returns empty array for empty input', () => {
    const detector = new PatternDetector();
    expect(detector.detect([])).toHaveLength(0);
  });

  it('returns patterns for sufficient completions', () => {
    const detector = new PatternDetector();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];
    const patterns = detector.detect(sessions);
    expect(patterns.length).toBeGreaterThan(0);
  });

  it('detects phase drop-off pattern', () => {
    const detector = new PatternDetector();
    // 3 sessions that all dropped off in PLANNING
    const sessions = [
      minimalSession({ currentPhase: SessionPhase.PLANNING }),
      minimalSession({ currentPhase: SessionPhase.PLANNING }),
      minimalSession({ currentPhase: SessionPhase.PLANNING }),
    ];
    const patterns = detector.detect(sessions);
    const dropOffPattern = patterns.find(
      (p) => p.category === 'PHASE_DROP_OFF' && p.title.includes('PLANNING'),
    );
    expect(dropOffPattern).toBeDefined();
    expect(dropOffPattern!.type).toBe('BREAKDOWN');
    expect(dropOffPattern!.frequency).toBeGreaterThanOrEqual(2);
  });

  it('detects strong adherence pattern', () => {
    const detector = new PatternDetector();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];
    const patterns = detector.detect(sessions);
    const strengthPattern = patterns.find(
      (p) => p.type === 'STRENGTH' && p.category === 'ADHERENCE_CONSISTENCY',
    );
    expect(strengthPattern).toBeDefined();
    expect(strengthPattern!.percentage).toBeGreaterThanOrEqual(80);
  });

  it('detects weak adherence pattern', () => {
    const detector = new PatternDetector();
    const sessions = [
      partialSession({ currentPhase: SessionPhase.PLANNING, createdAt: new Date('2026-01-01T10:00:00Z') }),
      partialSession({ currentPhase: SessionPhase.PLANNING, createdAt: new Date('2026-02-01T10:00:00Z') }),
      partialSession({ currentPhase: SessionPhase.PLANNING, createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];
    const patterns = detector.detect(sessions);
    const weakPattern = patterns.find(
      (p) => p.type === 'BREAKDOWN' && p.category === 'ADHERENCE_CONSISTENCY',
    );
    // Partial sessions have low phase completion, so at least some phases should show weak adherence
    expect(weakPattern).toBeDefined();
    // All sessions are in PLANNING, so REVIEW would show less than 50% adherence
    expect(weakPattern!.category).toBe('ADHERENCE_CONSISTENCY');
  });

  it('detects strong entry confirmation pattern', () => {
    const detector = new PatternDetector();
    const sessions = [
      completeSession({
        createdAt: new Date('2026-01-01T10:00:00Z'),
        entrySequence: {
          direction: 'LONG' as any,
          breakObservedAt: new Date('2026-01-01T11:00:00Z'),
          retestObservedAt: new Date('2026-01-01T11:30:00Z'),
          rejectionQuality: 'CLEAN_REJECTION' as any,
          status: 'ENTERED' as any,
          entryConfirmed: true,
          enteredAt: new Date('2026-01-01T11:45:00Z'),
        } as any,
      }),
      completeSession({
        createdAt: new Date('2026-02-01T10:00:00Z'),
        entrySequence: {
          direction: 'SHORT' as any,
          breakObservedAt: new Date('2026-02-01T11:00:00Z'),
          retestObservedAt: new Date('2026-02-01T11:30:00Z'),
          rejectionQuality: 'CLEAN_REJECTION' as any,
          status: 'ENTERED' as any,
          entryConfirmed: true,
          enteredAt: new Date('2026-02-01T11:45:00Z'),
        } as any,
      }),
      completeSession({
        createdAt: new Date('2026-03-01T10:00:00Z'),
        entrySequence: {
          direction: 'LONG' as any,
          breakObservedAt: new Date('2026-03-01T11:00:00Z'),
          retestObservedAt: new Date('2026-03-01T11:30:00Z'),
          rejectionQuality: 'CLEAN_REJECTION' as any,
          status: 'ENTERED' as any,
          entryConfirmed: true,
          enteredAt: new Date('2026-03-01T11:45:00Z'),
        } as any,
      }),
    ];
    const patterns = detector.detect(sessions);
    const entryStrength = patterns.find(
      (p) => p.type === 'STRENGTH' && p.category === 'ENTRY_QUALITY',
    );
    expect(entryStrength).toBeDefined();
    expect(entryStrength!.percentage).toBeGreaterThanOrEqual(75);
  });

  it('detects strong session completion pattern', () => {
    const detector = new PatternDetector();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];
    const patterns = detector.detect(sessions);
    const completionStrength = patterns.find(
      (p) => p.type === 'STRENGTH' && p.category === 'OUTCOME_PATTERN',
    );
    expect(completionStrength).toBeDefined();
    expect(completionStrength!.title).toContain('Completion');
  });

  it('patterns have required fields', () => {
    const detector = new PatternDetector();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];
    const patterns = detector.detect(sessions);

    for (const pattern of patterns) {
      expect(pattern.id).toBeTruthy();
      expect(['BREAKDOWN', 'STRENGTH']).toContain(pattern.type);
      expect(pattern.category).toMatch(
        /^(PHASE_DROP_OFF|VALIDATION_BOTTLENECK|WAITING_DISCIPLINE|ENTRY_QUALITY|ADHERENCE_CONSISTENCY|OUTCOME_PATTERN)$/,
      );
      expect(pattern.title).toBeTruthy();
      expect(pattern.description).toBeTruthy();
      expect(pattern.frequency).toBeGreaterThan(0);
      expect(pattern.percentage).toBeGreaterThanOrEqual(0);
      expect(pattern.evidence.length).toBeGreaterThan(0);
    }
  });

  it('is deterministic — same input produces same patterns', () => {
    const detector = new PatternDetector();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];

    const patterns1 = detector.detect(sessions);
    const patterns2 = detector.detect(sessions);

    expect(patterns1.length).toBe(patterns2.length);
    for (let i = 0; i < patterns1.length; i++) {
      expect(patterns1[i].id).toBe(patterns2[i].id);
      expect(patterns1[i].type).toBe(patterns2[i].type);
      expect(patterns1[i].category).toBe(patterns2[i].category);
      expect(patterns1[i].title).toBe(patterns2[i].title);
    }
  });

  it('is read-only — no mutation', () => {
    const detector = new PatternDetector();
    const session = completeSession();
    const createdAtBefore = session.createdAt.getTime();
    detector.detect([session, completeSession(), completeSession()]);
    expect(session.createdAt.getTime()).toBe(createdAtBefore);
  });

  it('sorts breakdowns before strengths', () => {
    const detector = new PatternDetector();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];
    const patterns = detector.detect(sessions);

    let foundBreakdown = false;
    let foundStrength = false;
    for (const pattern of patterns) {
      if (pattern.type === 'STRENGTH') foundStrength = true;
      if (pattern.type === 'BREAKDOWN') foundBreakdown = true;
      // Once we see a STRENGTH, we should not see a BREAKDOWN after
      if (foundStrength) {
        expect(pattern.type).toBe('STRENGTH');
      }
    }
    // Should have at least some of each
    expect(foundBreakdown || foundStrength).toBe(true);
  });

  it('no patterns contain trade terminology', () => {
    const detector = new PatternDetector();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];
    const patterns = detector.detect(sessions);
    const forbidden = ['buy', 'sell', 'profit', 'pnl', 'signal', 'recommend'];

    for (const pattern of patterns) {
      const lower = pattern.description.toLowerCase();
      for (const word of forbidden) {
        expect(lower).not.toContain(word);
      }
    }
  });

  it('detects validation bottleneck pattern', () => {
    const detector = new PatternDetector();
    // Sessions with invalidations to trigger bottleneck detection
    const sessions = [
      completeSession({
        createdAt: new Date('2026-01-01T10:00:00Z'),
        phaseTransitions: [
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date('2026-01-01T11:00:00Z'), reason: 'Analysis complete' },
          { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.EXECUTION, transitionedAt: new Date('2026-01-01T12:00:00Z'), reason: 'Price arrived at KPOI' },
          { fromPhase: SessionPhase.EXECUTION, toPhase: SessionPhase.PLANNING, transitionedAt: new Date('2026-01-01T13:00:00Z'), reason: 'Invalidation triggered revert' },
        ],
      }),
      completeSession({
        createdAt: new Date('2026-02-01T10:00:00Z'),
        phaseTransitions: [
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date('2026-02-01T11:00:00Z'), reason: 'Analysis complete' },
          { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.EXECUTION, transitionedAt: new Date('2026-02-01T12:00:00Z'), reason: 'Price arrived at KPOI' },
          { fromPhase: SessionPhase.EXECUTION, toPhase: SessionPhase.PLANNING, transitionedAt: new Date('2026-02-01T13:00:00Z'), reason: 'Invalidation triggered revert' },
        ],
      }),
      completeSession({
        createdAt: new Date('2026-03-01T10:00:00Z'),
        phaseTransitions: [
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date('2026-03-01T11:00:00Z'), reason: 'Analysis complete' },
          { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.EXECUTION, transitionedAt: new Date('2026-03-01T12:00:00Z'), reason: 'Price arrived at KPOI' },
        ],
      }),
    ];
    const patterns = detector.detect(sessions);
    const bottleneckPattern = patterns.find(
      (p) => p.category === 'VALIDATION_BOTTLENECK',
    );
    expect(bottleneckPattern).toBeDefined();
    expect(bottleneckPattern!.type).toBe('BREAKDOWN');
  });

  it('detects KPOI arrival strength', () => {
    const detector = new PatternDetector();
    const sessions = [
      completeSession({
        createdAt: new Date('2026-01-01T10:00:00Z'),
        poiContact: { contacted: true } as any,
      }),
      completeSession({
        createdAt: new Date('2026-02-01T10:00:00Z'),
        poiContact: { contacted: true } as any,
      }),
      completeSession({
        createdAt: new Date('2026-03-01T10:00:00Z'),
        poiContact: { contacted: true } as any,
      }),
    ];
    const patterns = detector.detect(sessions);
    const kpoiStrength = patterns.find(
      (p) => p.type === 'STRENGTH' && p.category === 'WAITING_DISCIPLINE',
    );
    expect(kpoiStrength).toBeDefined();
    expect(kpoiStrength!.title).toContain('KPOI');
  });
});
