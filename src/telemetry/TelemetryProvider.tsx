import React, { createContext, useContext, useRef, useEffect } from 'react';
import { TelemetryService } from './TelemetryService';
import { NoopAdapter, ConsoleAdapter } from './adapters';
import type { TelemetryEventType } from './EventTypes';

export interface TelemetryContextValue {
  track: (type: TelemetryEventType, data?: Record<string, unknown>) => void;
  flush: () => void;
}

const TelemetryContext = createContext<TelemetryContextValue | null>(null);

export interface TelemetryProviderProps {
  adapterName?: 'console' | 'noop';
  batchIntervalMs?: number;
  children: React.ReactNode;
}

export function TelemetryProvider({
  adapterName = 'noop',
  batchIntervalMs = 2000,
  children,
}: TelemetryProviderProps) {
  const serviceRef = useRef<TelemetryService | null>(null);

  if (!serviceRef.current) {
    const adapter = adapterName === 'console' ? new ConsoleAdapter() : new NoopAdapter();
    serviceRef.current = new TelemetryService(adapter, batchIntervalMs);
  }

  useEffect(() => {
    return () => {
      serviceRef.current?.dispose();
    };
  }, []);

  const value: TelemetryContextValue = {
    track: (type, data) => serviceRef.current?.track(type, data),
    flush: () => serviceRef.current?.flush(),
  };

  return (
    <TelemetryContext.Provider value={value}>
      {children}
    </TelemetryContext.Provider>
  );
}

export function useTelemetry(): TelemetryContextValue {
  const ctx = useContext(TelemetryContext);
  if (!ctx) {
    // Return no-op tracker if no provider (allows partial adoption)
    return {
      track: () => {},
      flush: () => {},
    };
  }
  return ctx;
}
