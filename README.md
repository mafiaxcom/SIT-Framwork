# SIT — Structured Investment Trading Process Platform

A workflow enforcement application for structured trading process analysis. This platform guides traders through a mentor-defined 13-step workflow, scoring process adherence rather than financial outcomes.

## Overview

SIT enforces a strict, immutable trading workflow designed to build process discipline. The application tracks each step of the analysis process, validates inputs, and scores the trader on workflow compliance — not on profit or loss.

### Core Features

- **Mentor Workflow Engine** — 13-step immutable trading process with state machine enforcement
- **Error Recovery & Resilience** — Graceful failure handling with recovery flows
- **Persistence & Migration** — Local storage with schema versioning and auto-save
- **Analytics & Reporting** — Process-adherence scoring, trends, and exportable reports
- **Search & Command Palette** — Global search, keyboard shortcuts, navigation history
- **Telemetry & Diagnostics** — Health monitoring, audit logging, performance metrics
- **Accessibility** — Full keyboard navigation, screen reader support, focus management

## Installation

```bash
npm ci
```

## Development

```bash
# Run tests
npm test

# Watch mode
npm run test:watch

# With coverage
npm run test:coverage

# Production build
npm run build
```

## Testing

The project includes **1073 automated tests** across **88 test files** covering:

- Domain model & workflow logic
- State machine transitions
- Validation & scoring
- UI components
- Integration flows
- Error handling & recovery
- Persistence & migration
- Telemetry & diagnostics

```bash
# Run full test suite
npm test
```

## Project Structure

```
src/
├── domain/          # Core domain logic (workflow, session, scoring, validation)
├── application/     # Use cases, commands, queries, DTOs
├── state/           # Application & presentation state management
├── ui/              # React components, contexts, hooks
├── persistence/     # Local storage, drafts, migrations
├── analytics/       # Report generation, trend analysis
├── search/          # Search index, command palette, keyboard shortcuts
├── telemetry/       # Event tracking, error analytics
├── health/          # Application health monitoring
├── audit/           # Audit logging
├── featureFlags/    # Feature flag framework
├── config/          # Environment configuration
└── infrastructure/  # Infrastructure support
```

## License

ISC
