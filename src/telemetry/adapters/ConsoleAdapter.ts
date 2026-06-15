import type { TelemetryEvent, TelemetryAdapter } from '../EventTypes';

declare const process: { env: { NODE_ENV?: string } } | undefined;

export class ConsoleAdapter implements TelemetryAdapter {
  private readonly prefix: string;

  constructor(prefix = '[Telemetry]') {
    this.prefix = prefix;
  }

  record(event: TelemetryEvent): void {
    if (typeof process !== 'undefined' && process.env?.NODE_ENV === 'test') return;
    console.log(`${this.prefix} ${event.type}`, {
      timestamp: event.timestamp,
      ...(event.data ? { data: event.data } : {}),
    });
  }

  flush(): void {
    // no buffering at the adapter level
  }
}
