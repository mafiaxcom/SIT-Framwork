import type { TelemetryEvent, TelemetryAdapter } from '../EventTypes';

export class NoopAdapter implements TelemetryAdapter {
  record(_event: TelemetryEvent): void {
    // no-op
  }
}
