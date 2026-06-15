// ============================================================
// test: CoachingInsightGenerator.test.ts
//
// WR-1.3 Deliverable 4: CoachingInsightGenerator unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { CoachingInsightGenerator } from '../CoachingInsightGenerator';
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

describe('CoachingInsightGenerator', () => {
  it('constructor works', () => {
    const generator = new CoachingInsightGenerator();
    expect(generator).toBeInstanceOf(CoachingInsightGenerator);
  });

  it('returns empty array for empty sessions', () => {
    const generator = new CoachingInsightGenerator();
    expect(generator.generate([])).toHaveLength(0);
  });

  it('single session may produce limited output', () => {
    const generator = new CoachingInsightGenerator();
    const statements = generator.generate([completeSession()]);
    // Single session cannot trigger most coaching (requires 2+ sessions)
    // but pattern-based checks may still fire
    expect(statements).toBeDefined();
  });

  it('generates coaching statements for sufficient completions', () => {
    const generator = new CoachingInsightGenerator();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];
    const statements = generator.generate(sessions);
    expect(statements.length).toBeGreaterThan(0);
  });

  it('coaching statements have required fields', () => {
    const generator = new CoachingInsightGenerator();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];
    const statements = generator.generate(sessions);

    for (const stmt of statements) {
      expect(stmt.id).toBeTruthy();
      expect(stmt.category).toMatch(/^(ADHERENCE|VALIDATION|WAITING|ENTRY|OUTCOME|TREND)$/);
      expect(stmt.severity).toMatch(/^(INFO|NOTICE|WARNING)$/);
      expect(stmt.title).toBeTruthy();
      expect(stmt.description).toBeTruthy();
      expect(stmt.source).toBeTruthy();
      expect(stmt.evidence.length).toBeGreaterThan(0);
    }
  });

  it('is deterministic — same input produces same output', () => {
    const generator = new CoachingInsightGenerator();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];

    const s1 = generator.generate(sessions);
    const s2 = generator.generate(sessions);

    expect(s1.length).toBe(s2.length);
    for (let i = 0; i < s1.length; i++) {
      expect(s1[i].id).toBe(s2[i].id);
      expect(s1[i].title).toBe(s2[i].title);
      expect(s1[i].description).toBe(s2[i].description);
    }
  });

  it('is read-only — no mutation', () => {
    const generator = new CoachingInsightGenerator();
    const session = completeSession();
    const createdAtBefore = session.createdAt.getTime();
    generator.generate([session, completeSession(), completeSession()]);
    expect(session.createdAt.getTime()).toBe(createdAtBefore);
  });

  it('sorts WARNING before NOTICE before INFO', () => {
    const generator = new CoachingInsightGenerator();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];
    const statements = generator.generate(sessions);

    let lastRank = 3; // WARNING = 3, NOTICE = 2, INFO = 1
    for (const stmt of statements) {
      const rank = stmt.severity === 'WARNING' ? 3 : stmt.severity === 'NOTICE' ? 2 : 1;
      expect(rank).toBeLessThanOrEqual(lastRank);
      lastRank = rank;
    }
  });

  it('no statements contain prescriptive language', () => {
    const generator = new CoachingInsightGenerator();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];
    const statements = generator.generate(sessions);
    const prescriptive = ['you should', 'you must', 'you need to', 'try to', 'make sure to', 'remember to', 'do not', 'dont'];

    for (const stmt of statements) {
      const lower = stmt.description.toLowerCase();
      for (const word of prescriptive) {
        expect(lower).not.toContain(word);
      }
    }
  });

  it('no statements contain trade terminology', () => {
    const generator = new CoachingInsightGenerator();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];
    const statements = generator.generate(sessions);
    const forbidden = ['buy', 'sell', 'profit', 'pnl', 'signal', 'recommend', 'entry price', 'take profit', 'stop loss'];

    for (const stmt of statements) {
      const lower = stmt.description.toLowerCase();
      for (const word of forbidden) {
        expect(lower).not.toContain(word);
      }
    }
  });

  it('generates warning for high abandonment', () => {
    const generator = new CoachingInsightGenerator();
    const sessions = [
      completeSession({
        createdAt: new Date('2026-01-01T10:00:00Z'),
        sessionReview: {
          outcome: 'SESSION_ABANDONED' as any,
          processReflection: 'Struggled',
          emotionalState: 'Frustrated',
          whatWentWell: 'Nothing',
          whatToImprove: 'Everything',
          keyLesson: 'Need better preparation',
          processAdherenceScore: 30,
          completedAt: new Date(),
        },
      }),
      completeSession({
        createdAt: new Date('2026-02-01T10:00:00Z'),
        sessionReview: {
          outcome: 'SESSION_ABANDONED' as any,
          processReflection: 'Struggled',
          emotionalState: 'Frustrated',
          whatWentWell: 'Nothing',
          whatToImprove: 'Everything',
          keyLesson: 'Need better preparation',
          processAdherenceScore: 25,
          completedAt: new Date(),
        },
      }),
      completeSession({
        createdAt: new Date('2026-03-01T10:00:00Z'),
        sessionReview: {
          outcome: 'SETUP_PLAYED_OUT_AS_PLANNED' as any,
          processReflection: 'Good',
          emotionalState: 'Calm',
          whatWentWell: 'Discipline',
          whatToImprove: 'Timing',
          keyLesson: 'Patience',
          processAdherenceScore: 80,
          completedAt: new Date(),
        },
      }),
    ];
    const statements = generator.generate(sessions);
    const abandonWarning = statements.find(
      (s) => s.title.includes('Abandonment') || s.title.includes('Abandoned'),
    );
    expect(abandonWarning).toBeDefined();
    expect(abandonWarning!.severity).toBe('WARNING');
  });

  it('generates coaching from patterns', () => {
    const generator = new CoachingInsightGenerator();
    const detector = new PatternDetector();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];
    const patterns = detector.detect(sessions);
    const statements = generator.generate(sessions, patterns);

    // Should include pattern-based statements
    const patternBased = statements.filter((s) => s.source.startsWith('PatternDetector'));
    expect(patternBased.length).toBeGreaterThan(0);
  });

  it('every evidence array has at least one entry', () => {
    const generator = new CoachingInsightGenerator();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];
    const statements = generator.generate(sessions);

    for (const stmt of statements) {
      expect(stmt.evidence.length).toBeGreaterThanOrEqual(1);
      for (const item of stmt.evidence) {
        expect(typeof item).toBe('string');
        expect(item.length).toBeGreaterThan(0);
      }
    }
  });

  it('generates ADHERENCE category coaching', () => {
    const generator = new CoachingInsightGenerator();
    // Mix of low-adherence and complete sessions to trigger adherence coaching
    const sessions = [
      minimalSession({
        currentPhase: SessionPhase.PLANNING,
        createdAt: new Date('2026-01-01T10:00:00Z'),
      }),
      minimalSession({
        currentPhase: SessionPhase.PLANNING,
        createdAt: new Date('2026-02-01T10:00:00Z'),
      }),
    ];
    const statements = generator.generate(sessions);
    const adherenceStmts = statements.filter((s) => s.category === 'ADHERENCE');
    expect(adherenceStmts.length).toBeGreaterThan(0);
  });

  it('each coaching statement traces to a source', () => {
    const generator = new CoachingInsightGenerator();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];
    const statements = generator.generate(sessions);

    for (const stmt of statements) {
      expect(stmt.source).toBeTruthy();
      expect(stmt.source).toMatch(/^(ProcessAdherenceAnalytics|ValidationFailureAnalytics|WaitingDisciplineAnalytics|EntryQualityAnalytics|SessionOutcomeAnalytics|AdherenceOutcomeCorrelation|InsightTrendAnalyzer|PatternDetector)/);
    }
  });
});
