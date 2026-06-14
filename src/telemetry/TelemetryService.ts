import type { TelemetryEvent, TelemetryEventType, TelemetryAdapter } from './EventTypes';

export class TelemetryService {
  private adapter: TelemetryAdapter;
  private buffer: TelemetryEvent[] = [];
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private batchIntervalMs: number;

  constructor(adapter: TelemetryAdapter, batchIntervalMs = 2000) {
    this.adapter = adapter;
    this.batchIntervalMs = batchIntervalMs;
  }

  setAdapter(adapter: TelemetryAdapter): void {
    this.flush();
    this.adapter = adapter;
  }

  track(type: TelemetryEventType, data?: Record<string, unknown>): void {
    const event: TelemetryEvent = {
      type,
      timestamp: new Date().toISOString(),
      data,
    };
    this.buffer.push(event);
    this.scheduleFlush();
  }

  private scheduleFlush(): void {
    if (this.flushTimer !== null) return;
    if (this.batchIntervalMs <= 0) {
      this.flush();
      return;
    }
    this.flushTimer = setTimeout(() => {
      this.flush();
    }, this.batchIntervalMs);
  }

  flush(): void {
    if (this.flushTimer !== null) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    if (this.buffer.length === 0) return;
    const batch = this.buffer.splice(0);
    for (const event of batch) {
      this.adapter.record(event);
    }
    this.adapter.flush?.();
  }

  get pendingCount(): number {
    return this.buffer.length;
  }

  dispose(): void {
    this.flush();
    this.buffer = [];
  }
}
