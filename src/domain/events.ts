// ============================================================
// src/domain/events.ts
//
// Domain event definitions for the Trading Process Application.
//
// All significant domain state changes are recorded as events:
//   - Session lifecycle (created, abandoned, completed)
//   - Step transitions (started, completed)
//   - Invalidation (single step, cascade)
//
// Events are plain data structures. They are emitted by domain
// services and consumed by the application layer for persistence
// and side effects.
//
// Discriminated union pattern — each event carries a `type`
// discriminant for exhaustive narrowing.
// ============================================================

import {
  type SessionId,
  type StepEntityId,
  type WorkflowStepId,
  type StepInputs,
  type StepOutputs,
  type ValidationResult,
  type Timeframe,
} from './types';

import type { InstrumentType } from '../instruments';

// ============================================================
// Common
// ============================================================

function createId(): string {
  return crypto.randomUUID();
}

// ============================================================
// Event Base
// ============================================================

/**
 * Base fields shared by every domain event.
 */
interface DomainEventBase {
  /** Unique event identifier. */
  eventId: string;
  /** The session aggregate this event belongs to. */
  aggregateId: SessionId;
  /** When the event occurred. */
  timestamp: Date;
  /** Version of the event schema. Incremented on breaking changes. */
  version: 1;
}

// ============================================================
// Session Lifecycle Events
// ============================================================

export interface SessionCreatedEvent extends DomainEventBase {
  type: 'SESSION_CREATED';
  payload: {
    instrument: InstrumentType;
    timeframe: Timeframe;
  };
}

export interface SessionAbandonedEvent extends DomainEventBase {
  type: 'SESSION_ABANDONED';
  payload: {
    /** The step sequence number at which the session was abandoned. */
    currentStepNumber: number;
    /** Reason provided by the user for abandoning. */
    reason: string | null;
  };
}

export interface SessionCompletedEvent extends DomainEventBase {
  type: 'SESSION_COMPLETED';
  payload: {
    /** Session outcome selected during journal step. */
    outcome: string;
    /** The final process-adherence score. */
    totalScore: number;
  };
}

// ============================================================
// Step Transition Events
// ============================================================

export interface StepStartedEvent extends DomainEventBase {
  type: 'STEP_STARTED';
  payload: {
    stepEntityId: StepEntityId;
    stepId: WorkflowStepId;
    sequenceNumber: number;
  };
}

export interface StepCompletedEvent extends DomainEventBase {
  type: 'STEP_COMPLETED';
  payload: {
    stepEntityId: StepEntityId;
    stepId: WorkflowStepId;
    sequenceNumber: number;
    inputs: StepInputs;
    outputs: StepOutputs;
    validationResults: ValidationResult[];
  };
}

// ============================================================
// Invalidation Events
// ============================================================

export interface StepInvalidatedEvent extends DomainEventBase {
  type: 'STEP_INVALIDATED';
  payload: {
    stepEntityId: StepEntityId;
    stepId: WorkflowStepId;
    sequenceNumber: number;
  };
}

export interface StepsInvalidatedEvent extends DomainEventBase {
  type: 'STEPS_INVALIDATED';
  payload: {
    /** The step that was edited, triggering the cascade. */
    sourceStepId: WorkflowStepId;
    sourceSequenceNumber: number;
    /** All step entity ids that were invalidated by the cascade. */
    invalidatedSteps: Array<{
      stepEntityId: StepEntityId;
      stepId: WorkflowStepId;
      sequenceNumber: number;
    }>;
  };
}

// ============================================================
// Discriminated Union
// ============================================================

/**
 * All domain events in the system.
 *
 * Use `switch (event.type)` for exhaustive narrowing.
 */
export type DomainEvent =
  | SessionCreatedEvent
  | SessionAbandonedEvent
  | SessionCompletedEvent
  | StepStartedEvent
  | StepCompletedEvent
  | StepInvalidatedEvent
  | StepsInvalidatedEvent;

// ============================================================
// Factory Functions
// ============================================================

/**
 * Create a SessionCreatedEvent.
 */
export function createSessionCreatedEvent(
  aggregateId: SessionId,
  instrument: InstrumentType,
  timeframe: Timeframe,
): SessionCreatedEvent {
  return {
    eventId: createId(),
    aggregateId,
    timestamp: new Date(),
    version: 1,
    type: 'SESSION_CREATED',
    payload: { instrument, timeframe },
  };
}

/**
 * Create a SessionAbandonedEvent.
 */
export function createSessionAbandonedEvent(
  aggregateId: SessionId,
  currentStepNumber: number,
  reason: string | null,
): SessionAbandonedEvent {
  return {
    eventId: createId(),
    aggregateId,
    timestamp: new Date(),
    version: 1,
    type: 'SESSION_ABANDONED',
    payload: { currentStepNumber, reason },
  };
}

/**
 * Create a SessionCompletedEvent.
 */
export function createSessionCompletedEvent(
  aggregateId: SessionId,
  outcome: string,
  totalScore: number,
): SessionCompletedEvent {
  return {
    eventId: createId(),
    aggregateId,
    timestamp: new Date(),
    version: 1,
    type: 'SESSION_COMPLETED',
    payload: { outcome, totalScore },
  };
}

/**
 * Create a StepStartedEvent.
 */
export function createStepStartedEvent(
  aggregateId: SessionId,
  stepEntityId: StepEntityId,
  stepId: WorkflowStepId,
  sequenceNumber: number,
): StepStartedEvent {
  return {
    eventId: createId(),
    aggregateId,
    timestamp: new Date(),
    version: 1,
    type: 'STEP_STARTED',
    payload: { stepEntityId, stepId, sequenceNumber },
  };
}

/**
 * Create a StepCompletedEvent.
 */
export function createStepCompletedEvent(
  aggregateId: SessionId,
  stepEntityId: StepEntityId,
  stepId: WorkflowStepId,
  sequenceNumber: number,
  inputs: StepInputs,
  outputs: StepOutputs,
  validationResults: ValidationResult[],
): StepCompletedEvent {
  return {
    eventId: createId(),
    aggregateId,
    timestamp: new Date(),
    version: 1,
    type: 'STEP_COMPLETED',
    payload: {
      stepEntityId,
      stepId,
      sequenceNumber,
      inputs,
      outputs,
      validationResults,
    },
  };
}

/**
 * Create a StepInvalidatedEvent for a single step invalidation.
 */
export function createStepInvalidatedEvent(
  aggregateId: SessionId,
  stepEntityId: StepEntityId,
  stepId: WorkflowStepId,
  sequenceNumber: number,
): StepInvalidatedEvent {
  return {
    eventId: createId(),
    aggregateId,
    timestamp: new Date(),
    version: 1,
    type: 'STEP_INVALIDATED',
    payload: { stepEntityId, stepId, sequenceNumber },
  };
}

/**
 * Create a StepsInvalidatedEvent for an invalidation cascade.
 *
 * This event is emitted once for the entire cascade, carrying
 * the list of all steps that were invalidated.
 */
export function createStepsInvalidatedEvent(
  aggregateId: SessionId,
  sourceStepId: WorkflowStepId,
  sourceSequenceNumber: number,
  invalidatedSteps: Array<{
    stepEntityId: StepEntityId;
    stepId: WorkflowStepId;
    sequenceNumber: number;
  }>,
): StepsInvalidatedEvent {
  return {
    eventId: createId(),
    aggregateId,
    timestamp: new Date(),
    version: 1,
    type: 'STEPS_INVALIDATED',
    payload: {
      sourceStepId,
      sourceSequenceNumber,
      invalidatedSteps,
    },
  };
}
