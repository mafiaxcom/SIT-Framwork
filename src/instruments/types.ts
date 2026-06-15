/**
 * Instrument type definitions — single source of truth for
 * supported trading instruments.
 *
 * Only VIX 75 (Volatility 75 Index) and VIX 25 (Volatility 25
 * Index) are supported per Milestone 13. No forex, stocks,
 * crypto, or other synthetic indices.
 */

// ============================================================
// Instrument Type Enum
// ============================================================

/**
 * The supported trading instruments.
 *
 * This is a string enum — values are plain strings at runtime,
 * so persisted data (loaded via JSON.parse) is compatible
 * without migration.
 */
export enum InstrumentType {
  VIX75 = "VIX 75",
  VIX25 = "VIX 25",
}

// ============================================================
// Instrument Metadata
// ============================================================

/**
 * Rich metadata for a supported instrument.
 */
export interface InstrumentMetadata {
  /** Enum value (used as the persisted instrument identifier). */
  type: InstrumentType;

  /** User-facing display name. */
  displayName: string;

  /** Deriv WebSocket symbol code for tick subscriptions. */
  symbol: string;

  /** Deriv 1-second tick symbol code (for high-frequency data). */
  symbol1s: string;

  /** Short description of the instrument. */
  description: string;

  /** The constant volatility level this index targets. */
  volatilityLevel: number;
}

// ============================================================
// Instrument Registry
// ============================================================

/**
 * Registry of all supported instruments.
 *
 * This is the single source of truth — no hardcoded VIX strings
 * should appear elsewhere in the application.
 */
export const INSTRUMENTS: Record<InstrumentType, InstrumentMetadata> = {
  [InstrumentType.VIX75]: {
    type: InstrumentType.VIX75,
    displayName: "Volatility 75 Index",
    symbol: "R_75",
    symbol1s: "1HZ75V",
    description: "Synthetic index with constant 75 % volatility.",
    volatilityLevel: 75,
  },
  [InstrumentType.VIX25]: {
    type: InstrumentType.VIX25,
    displayName: "Volatility 25 Index",
    symbol: "R_25",
    symbol1s: "1HZ25V",
    description: "Synthetic index with constant 25 % volatility.",
    volatilityLevel: 25,
  },
};

// ============================================================
// Helpers
// ============================================================

/**
 * All supported instrument types as an array (for iteration
 * and UI dropdown rendering).
 */
export const ALL_INSTRUMENT_TYPES: InstrumentType[] = Object.values(InstrumentType);

/**
 * Look up metadata for an instrument type.
 * Returns undefined for unknown / legacy instrument values.
 */
export function getInstrumentMetadata(
  type: InstrumentType | string,
): InstrumentMetadata | undefined {
  return INSTRUMENTS[type as InstrumentType];
}

/**
 * Validate that a string is a supported instrument type.
 */
export function validateInstrument(
  value: string,
): value is InstrumentType {
  return Object.values(InstrumentType).includes(value as InstrumentType);
}
