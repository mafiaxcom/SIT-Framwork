import { describe, it, expect } from 'vitest';

import {
  createSessionCreatedEvent,
  createSessionAbandonedEvent,
  createSessionCompletedEvent,
  createStepStartedEvent,
  createStepCompletedEvent,
  createStepInvalidatedEvent,
  createStepsInvalidatedEvent,
} from '../events';
import type { DomainEvent } from '../events';
import type { SessionId, StepEntityId } from '../types';

// Helper to create a valid SessionId
const sid = '00000000-0000-0000-0000-000000000001' as unknown as SessionId;
const eid = '00000000-0000-0000-0000-000000000010' as unknown as StepEntityId;

// ============================================================
// events.ts — 90%+ coverage
// ============================================================

describe('events.ts — createSessionCreatedEvent()', () => {
  it('creates a SESSION_CREATED event with correct shape', () => {
    const event = createSessionCreatedEvent(sid, 'EUR/USD', 'H1');
    expect(event.type).toBe('SESSION_CREATED');
    expect(event.aggregateId).toBe(sid);
    expect(event.payload.instrument).toBe('EUR/USD');
    expect(event.payload.timeframe).toBe('H1');
  });

  it('sets version to 1', () => {
    const event = createSessionCreatedEvent(sid, 'BTC/USD', 'D1');
    expect(event.version).toBe(1);
  });

  it('generates a unique eventId each call', () => {
    const a = createSessionCreatedEvent(sid, 'X', 'H1');
    const b = createSessionCreatedEvent(sid, 'Y', 'H4');
    expect(a.eventId).not.toBe(b.eventId);
  });

  it('sets timestamp to a Date', () => {
    const event = createSessionCreatedEvent(sid, 'X', 'H1');
    expect(event.timestamp).toBeInstanceOf(Date);
  });
});

describe('events.ts — createSessionAbandonedEvent()', () => {
  it('creates a SESSION_ABANDONED event', () => {
    const event = createSessionAbandonedEvent(sid, 5, 'Lost interest');
    expect(event.type).toBe('SESSION_ABANDONED');
    expect(event.payload.currentStepNumber).toBe(5);
    expect(event.payload.reason).toBe('Lost interest');
  });

  it('accepts null reason', () => {
    const event = createSessionAbandonedEvent(sid, 3, null);
    expect(event.payload.reason).toBeNull();
  });

  it('sets version and timestamp', () => {
    const event = createSessionAbandonedEvent(sid, 1, null);
    expect(event.version).toBe(1);
    expect(event.timestamp).toBeInstanceOf(Date);
  });
});

describe('events.ts — createSessionCompletedEvent()', () => {
  it('creates a SESSION_COMPLETED event', () => {
    const event = createSessionCompletedEvent(sid, 'PROFITABLE', 87.5);
    expect(event.type).toBe('SESSION_COMPLETED');
    expect(event.payload.outcome).toBe('PROFITABLE');
    expect(event.payload.totalScore).toBe(87.5);
  });

  it('handles zero score', () => {
    const event = createSessionCompletedEvent(sid, 'NO_TRADE', 0);
    expect(event.payload.totalScore).toBe(0);
  });

  it('sets version and timestamp', () => {
    const event = createSessionCompletedEvent(sid, 'LOSS', 45);
    expect(event.version).toBe(1);
    expect(event.timestamp).toBeInstanceOf(Date);
  });
});

describe('events.ts — createStepStartedEvent()', () => {
  it('creates a STEP_STARTED event', () => {
    const event = createStepStartedEvent(sid, eid, 'htf_bias', 1);
    expect(event.type).toBe('STEP_STARTED');
    expect(event.payload.stepEntityId).toBe(eid);
    expect(event.payload.stepId).toBe('htf_bias');
    expect(event.payload.sequenceNumber).toBe(1);
  });

  it('handles step 13', () => {
    const event = createStepStartedEvent(sid, eid, 'journal_and_score', 13);
    expect(event.payload.sequenceNumber).toBe(13);
  });
});

describe('events.ts — createStepCompletedEvent()', () => {
  it('creates a STEP_COMPLETED event', () => {
    const inputs = { stepId: 'htf_bias' as const, data: { instrument: 'EUR/USD' } };
    const outputs = { stepId: 'htf_bias' as const, data: { biasDirection: 'BULLISH' } };
    const results = [{ validationId: 'v1' as any, stepEntityId: eid, validationName: 'test', passed: true, message: 'ok', severity: 0 as any, validatedAt: new Date() }];

    const event = createStepCompletedEvent(sid, eid, 'htf_bias', 1, inputs, outputs, results);
    expect(event.type).toBe('STEP_COMPLETED');
    expect(event.payload.inputs).toBe(inputs);
    expect(event.payload.outputs).toBe(outputs);
    expect(event.payload.validationResults).toBe(results);
  });

  it('accepts empty validation results', () => {
    const inputs = { stepId: 'htf_bias' as const, data: {} };
    const outputs = { stepId: 'htf_bias' as const, data: {} };
    const event = createStepCompletedEvent(sid, eid, 'htf_bias', 1, inputs, outputs, []);
    expect(event.payload.validationResults).toEqual([]);
  });
});

describe('events.ts — createStepInvalidatedEvent()', () => {
  it('creates a STEP_INVALIDATED event', () => {
    const event = createStepInvalidatedEvent(sid, eid, 'htf_poi', 2);
    expect(event.type).toBe('STEP_INVALIDATED');
    expect(event.payload.stepId).toBe('htf_poi');
    expect(event.payload.sequenceNumber).toBe(2);
  });
});

describe('events.ts — createStepsInvalidatedEvent()', () => {
  it('creates a STEPS_INVALIDATED event', () => {
    const invalidated = [
      { stepEntityId: eid, stepId: 'htf_poi' as const, sequenceNumber: 2 },
      { stepEntityId: eid, stepId: 'poi_contact' as const, sequenceNumber: 3 },
    ];
    const event = createStepsInvalidatedEvent(sid, 'htf_bias', 1, invalidated);
    expect(event.type).toBe('STEPS_INVALIDATED');
    expect(event.payload.sourceStepId).toBe('htf_bias');
    expect(event.payload.sourceSequenceNumber).toBe(1);
    expect(event.payload.invalidatedSteps).toHaveLength(2);
  });

  it('handles empty invalidated steps array', () => {
    const event = createStepsInvalidatedEvent(sid, 'journal_and_score', 13, []);
    expect(event.payload.invalidatedSteps).toEqual([]);
  });
});

describe('events.ts — DomainEvent discriminated union', () => {
  it('narrows correctly on SESSION_CREATED type', () => {
    const event: DomainEvent = createSessionCreatedEvent(sid, 'X', 'H1');
    if (event.type === 'SESSION_CREATED') {
      expect(event.payload.instrument).toBeDefined();
    } else {
      throw new Error('Should have narrowed to SESSION_CREATED');
    }
  });

  it('narrows correctly on STEPS_INVALIDATED type', () => {
    const event: DomainEvent = createStepsInvalidatedEvent(sid, 'htf_bias', 1, []);
    if (event.type === 'STEPS_INVALIDATED') {
      expect(event.payload.sourceStepId).toBe('htf_bias');
    } else {
      throw new Error('Should have narrowed to STEPS_INVALIDATED');
    }
  });
});

describe('events.ts — eventId uniqueness across types', () => {
  it('generates unique IDs for different event types', () => {
    const created = createSessionCreatedEvent(sid, 'X', 'H1');
    const abandoned = createSessionAbandonedEvent(sid, 3, null);
    const completed = createSessionCompletedEvent(sid, 'OK', 80);
    const started = createStepStartedEvent(sid, eid, 'htf_bias', 1);
    const ids = [created.eventId, abandoned.eventId, completed.eventId, started.eventId];
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(4);
  });
});
