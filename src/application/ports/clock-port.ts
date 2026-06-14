// ============================================================
// src/application/ports/clock-port.ts
//
// Clock port interface for the Trading Process Application.
//
// Abstracts time source so that application & domain code can
// be tested deterministically without depending on `new Date()`.
// Infrastructure layer provides the production SystemClock;
// test helpers provide a FakeClock with controlled time.
// ============================================================

/**
 * Clock abstraction over the system clock.
 *
 * Application services depend on Clock rather than calling
 * `new Date()` directly. This allows deterministic time in
 * tests (FakeClock) and flexibility for future time-zone or
 * synchronisation needs.
 */
export interface Clock {
  /**
   * Return the current instant as a Date.
   *
   * Implementations:
   *   - SystemClock  → return new Date()    (production)
   *   - FakeClock    → return this.fixedNow (tests)
   */
  now(): Date;
}
