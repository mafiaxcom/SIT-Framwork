// ============================================================
// src/infrastructure/clock/system-clock.ts
//
// Production Clock implementation.
//
// Simply returns `new Date()` — delegates to the system clock.
// ============================================================

import type { Clock } from '../../application/ports';

/**
 * System clock implementation.
 *
 * Returns the current system time via `new Date()`.
 */
export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
