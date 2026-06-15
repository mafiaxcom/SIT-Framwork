// ============================================================
// user-message.test.ts
//
// Tests for user-safe error message extraction and sanitisation.
//
// Covers:
//   - toUserMessage returns displayMessage for ApplicationError
//   - toUserMessage returns default for non-ApplicationError
//   - toUserSafeError produces safe payloads
//   - Internal details are never exposed
//   - ApplicationError.message (developer-facing) is never
//     used as the user-facing message
// ============================================================

import { describe, it, expect } from 'vitest';

import {
  ApplicationError,
  UnexpectedApplicationError,
  ErrorCategory,
  ErrorSeverity,
} from '../../../application/errors/application-error';

import {
  toUserMessage,
  toUserSafeError,
  DEFAULT_USER_MESSAGE,
} from '../../../application/errors/user-message';

// ============================================================
// 1. toUserMessage
// ============================================================

describe('toUserMessage', () => {
  it('returns displayMessage for ApplicationError', () => {
    const error = new ApplicationError(
      'SESSION_NOT_FOUND',
      'Session ID does not exist.',
      'Session not found. It may have been deleted or never existed.',
      404,
      ErrorCategory.USER_ERROR,
      ErrorSeverity.ERROR,
      true,
    );

    expect(toUserMessage(error)).toBe(
      'Session not found. It may have been deleted or never existed.',
    );
  });

  it('never returns the developer message for ApplicationError', () => {
    const error = new ApplicationError(
      'INTERNAL_ERROR',
      'This is a developer message with internal details: Connection pool exhausted at /etc/db/config.json',
      'An unexpected error occurred. Please try again.',
      500,
      ErrorCategory.SYSTEM_ERROR,
      ErrorSeverity.FATAL,
      false,
    );

    const userMsg = toUserMessage(error);
    expect(userMsg).toBe('An unexpected error occurred. Please try again.');
    expect(userMsg).not.toContain('Connection pool exhausted');
    expect(userMsg).not.toContain('/etc/db/config.json');
  });

  it('returns default message for non-ApplicationError errors', () => {
    expect(toUserMessage(new Error('Raw error with /internal/path'))).toBe(DEFAULT_USER_MESSAGE);
    expect(toUserMessage('string error')).toBe(DEFAULT_USER_MESSAGE);
    expect(toUserMessage(null)).toBe(DEFAULT_USER_MESSAGE);
    expect(toUserMessage(undefined)).toBe(DEFAULT_USER_MESSAGE);
    expect(toUserMessage(42)).toBe(DEFAULT_USER_MESSAGE);
  });
});

// ============================================================
// 2. toUserSafeError
// ============================================================

describe('toUserSafeError', () => {
  it('returns code and displayMessage for ApplicationError', () => {
    const error = new ApplicationError(
      'INVALID_INSTRUMENT',
      'Instrument is empty.',
      'Please select a valid trading instrument (Volatility 75 Index or Volatility 25 Index).',
      400,
      ErrorCategory.USER_ERROR,
      ErrorSeverity.ERROR,
      true,
    );

    const safe = toUserSafeError(error);

    expect(safe).toEqual({
      code: 'INVALID_INSTRUMENT',
      message: 'Please select a valid trading instrument (Volatility 75 Index or Volatility 25 Index).',
    });
  });

  it('includes details when they are a plain object', () => {
    const details = { field: 'instrument', provided: '' };
    const error = new ApplicationError(
      'VALIDATION_FAILED',
      'test',
      'test display',
      422,
      ErrorCategory.VALIDATION_ERROR,
      ErrorSeverity.ERROR,
      true,
      details,
    );

    const safe = toUserSafeError(error);

    expect(safe.details).toEqual(details);
  });

  it('does NOT expose stack traces through details', () => {
    const error = new ApplicationError(
      'TEST',
      'dev message',
      'user message',
      500,
      ErrorCategory.SYSTEM_ERROR,
      ErrorSeverity.FATAL,
      false,
    );

    const safe = toUserSafeError(error);

    expect((safe as any).stack).toBeUndefined();
    expect((safe as any).message).not.toBe('dev message');
    expect(safe.message).toBe('user message');
  });

  it('does NOT expose details that are class instances', () => {
    const error = new ApplicationError(
      'TEST',
      'dev',
      'user',
      500,
      ErrorCategory.SYSTEM_ERROR,
      ErrorSeverity.FATAL,
      false,
      new Error('Hidden error'),
    );

    const safe = toUserSafeError(error);
    expect(safe.details).toBeUndefined();
  });

  it('returns INTERNAL_ERROR for non-ApplicationError', () => {
    const safe = toUserSafeError(new Error('Raw error'));
    expect(safe).toEqual({
      code: 'INTERNAL_ERROR',
      message: DEFAULT_USER_MESSAGE,
    });
  });

  it('returns INTERNAL_ERROR for null', () => {
    const safe = toUserSafeError(null);
    expect(safe).toEqual({
      code: 'INTERNAL_ERROR',
      message: DEFAULT_USER_MESSAGE,
    });
  });

  it('returns INTERNAL_ERROR for string', () => {
    const safe = toUserSafeError('some string error');
    expect(safe).toEqual({
      code: 'INTERNAL_ERROR',
      message: DEFAULT_USER_MESSAGE,
    });
  });
});

// ============================================================
// 3. Display Message Quality
// ============================================================

describe('displayMessage quality', () => {
  it('contains no technical jargon', () => {
    const error = new ApplicationError(
      'INTERNAL_ERROR',
      'Invalid state transition in session aggregate',
      'An unexpected error occurred. Please try again.',
      500,
      ErrorCategory.SYSTEM_ERROR,
      ErrorSeverity.FATAL,
      false,
    );

    const userMsg = toUserMessage(error);
    // Neither the code nor technical terms should appear
    expect(userMsg).not.toContain('INTERNAL_ERROR');
    expect(userMsg).not.toContain('aggregate');
    expect(userMsg).not.toContain('state transition');
  });
});
