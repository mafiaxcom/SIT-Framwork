// ============================================================
// src/domain/index.ts
//
// Domain layer barrel export.
//
// Re-exports all public types, enums, functions, and utilities
// from the domain sub-modules. Consumers import from this barrel
// rather than individual files.
// ============================================================

export * from './types';
export * from './workflow';
export * from './session';
export * from './scoring';
export * from './validation';
export * from './events';
