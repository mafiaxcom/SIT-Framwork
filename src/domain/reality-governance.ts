// ============================================================
// src/domain/reality-governance.ts
//
// WR-1.1 Track 5.1: Change Classification Helper.
//
// Provides:
//   - classifyChange() — classify a set of changed files
//     into CLASS_A (workflow), CLASS_B (platform), or CLASS_C
//     (maintenance) per CHANGE_CONTROL.md
//   - describeChange() — human-readable description
//
// DESIGN RULES:
//   1. Pure function — no side effects, no I/O
//   2. Deterministic — same input always same classification
//   3. Read-only — never modifies files or state
// ============================================================

// ============================================================
// Types
// ============================================================

/**
 * Change classification per CHANGE_CONTROL.md:
 *   CLASS_A — Workflow changes (transcript evidence + approval required)
 *   CLASS_B — Platform enhancements (regression pass required)
 *   CLASS_C — Maintenance (standard procedures)
 */
export type ChangeClass = 'CLASS_A' | 'CLASS_B' | 'CLASS_C';

/**
 * Human-readable change description.
 */
export interface ChangeDescription {
  changeClass: ChangeClass;
  details: string;
}

// ============================================================
// Classification Rules
// ============================================================

/** Patterns that trigger CLASS_A classification. */
const CLASS_A_PATTERNS: readonly string[] = [
  'reality-state-machine',
  'reality-transitions',
  'reality-types',
  'reality-guards',
  'reality-validation-rules',
  'WORKFLOW_REALITY_BASELINE.md',
  'CHANGE_CONTROL.md',
];

/** Patterns that trigger CLASS_B classification. */
const CLASS_B_PATTERNS: readonly string[] = [
  'reality-validation',
  'reality-ui-adapter',
  'reality-component-status',
  'analytics/',
  'ui/components/diagnostics/',
  'ui/components/analytics/',
  'persistence/',
];

// ============================================================
// Public API
// ============================================================

/**
 * Classify a set of changed files into CLASS_A, CLASS_B, or CLASS_C.
 *
 * Priority:
 *   1. Any CLASS_A file → entire change is CLASS_A
 *   2. Any CLASS_B file → entire change is CLASS_B
 *   3. Otherwise → CLASS_C
 *
 * @param changedFiles  Array of file paths that were changed
 * @returns The highest-priority change class applicable
 */
export function classifyChange(changedFiles: string[]): ChangeClass {
  if (changedFiles.length === 0) return 'CLASS_C';

  let hasClassB = false;

  for (const filePath of changedFiles) {
    // Check CLASS_A first (highest priority)
    for (const pattern of CLASS_A_PATTERNS) {
      if (filePath.includes(pattern)) {
        return 'CLASS_A';
      }
    }

    // Check CLASS_B
    if (!hasClassB) {
      for (const pattern of CLASS_B_PATTERNS) {
        if (filePath.includes(pattern)) {
          hasClassB = true;
          break;
        }
      }
    }
  }

  // If any CLASS_B pattern matched → CLASS_B
  if (hasClassB) return 'CLASS_B';

  // Otherwise → CLASS_C
  return 'CLASS_C';
}

/**
 * Classify and describe a set of changed files.
 *
 * @param changedFiles  Array of file paths that were changed
 * @returns A ChangeDescription with classification and human-readable details
 */
export function describeChange(changedFiles: string[]): ChangeDescription {
  const changeClass = classifyChange(changedFiles);

  let details: string;
  switch (changeClass) {
    case 'CLASS_A':
      details = 'Workflow change — requires transcript evidence, spec update, state machine/validation impact analysis, and certification review per CHANGE_CONTROL.md.';
      break;
    case 'CLASS_B':
      details = 'Platform enhancement — requires full regression suite pass. No workflow behavior changes.';
      break;
    case 'CLASS_C':
      details = 'Maintenance change — standard development procedures apply.';
      break;
  }

  if (changedFiles.length === 0) {
    details = 'No files changed — no classification needed.';
  }

  return { changeClass, details };
}
