/**
 * Instruments module — single source of truth for supported
 * trading instruments and their metadata.
 *
 * Architecture: This module is consumed by the domain layer
 * (for type safety on AnalysisSession.instrument) and by
 * the UI layer (for dropdown options and display labels).
 *
 * Supported instruments (Milestone 13):
 *   - VIX 75  (Volatility 75 Index)
 *   - VIX 25  (Volatility 25 Index)
 *
 * No future extensibility work. No generic market selector.
 * No forex / stock / crypto support.
 */

export {
  InstrumentType,
  type InstrumentMetadata,
  INSTRUMENTS,
  ALL_INSTRUMENT_TYPES,
  getInstrumentMetadata,
  validateInstrument,
} from './types';
