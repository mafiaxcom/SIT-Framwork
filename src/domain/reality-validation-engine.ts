// ============================================================
// src/domain/reality-validation-engine.ts
//
// Phase 3: Central Validation Engine.
//
// Entry point for all transition validation. Maps (from → to)
// phase transitions to the applicable validation rule groups,
// evaluates them, and returns a ValidationResult.
//
// INTEGRATION POINTS:
//   - reality-transitions.ts: call validateTransition() before
//     executing any transition
//   - RULE_REGISTRY (reality-validation-rules.ts): all rule
//     validators are registered here
//   - Component Status Manager: uses engine for component-level
//     validation via validateComponent()
//
// DESIGN RULES:
//   1. Single entry point — validateTransition() handles all cases.
//   2. Rule groups are selected by (from → to) phase context.
//   3. Rules evaluate ALL matching rules, not just the first failure.
//   4. Errors block transitions, warnings are advisory.
//   5. Deterministic — same session always produces same result.
// ============================================================

import {
  RealitySession,
  SessionPhase,
  ComponentStatus,
  RealityComponentId,
} from './reality-types';

import {
  ValidationResult,
  ValidationRuleFailure,
  RealityState,
  RealityValidationContext,
  VALIDATION_PASS,
  validationFail,
} from './reality-validation-types';

import {
  RULE_REGISTRY,
  RuleValidator,
} from './reality-validation-rules';

import {
  VALIDATION_RULE_COMPONENT,
} from './reality-state-machine';

// ============================================================
// Rule Group Definitions
//
// Each transition triggers a specific set of rule groups.
// Groups are named by domain area (TOPDOWN, WAIT, ENTRY, etc.).
//
// See WORKFLOW_REALITY_DOMAIN.md for the full rule catalog.
// ============================================================

/**
 * Phase 2 component-level rule IDs — structural validation of
 * individual components (V-MONTHLY, V-WEEKLY, V-DAILY, V-KPOI,
 * V-OPMOVE, V-DROP, V-FC, V-ENTRY, V-MGMT, V-EXIT, V-REVIEW).
 *
 * These are the rules mapped in VALIDATION_RULE_COMPONENT.
 * They check that component data conforms to structural constraints.
 */
const COMPONENT_RULE_IDS: readonly string[] = Object.keys(VALIDATION_RULE_COMPONENT);

/**
 * Rule group mappings: phase → applicable rule prefixes.
 *
 * Each entry maps a transition context (departing phase → arriving phase)
 * to the set of rule ID prefixes that should be evaluated.
 *
 * Wildcard entry '__any__' provides fallback rules for any transition.
 */
const TRANSITION_RULE_MAP: ReadonlyMap<
  string,
  readonly string[]
> = new Map([
  // PLANNING → WAITING: validate top-down cascade completeness
  ['PLANNING-WAITING', ['V-TOPDOWN', 'V-MONTHLY', 'V-WEEKLY', 'V-DAILY', 'V-KPOI']],

  // WAITING → EXECUTION: validate waiting observations, pre-entry checks
  ['WAITING-EXECUTION', ['V-WAIT', 'V-OPP']],

  // EXECUTION → MANAGEMENT: validate entry, opposing move, floors/ceilings
  ['EXECUTION-MANAGEMENT', ['V-ENTRY', 'V-OPP', 'V-FC', 'V-DROP', 'V-OPMOVE']],

  // EXECUTION → REVIEW (skip): validate opposing move + entry status
  ['EXECUTION-REVIEW', ['V-OPP', 'V-FC', 'V-DROP', 'V-OPMOVE']],

  // MANAGEMENT → REVIEW: validate trade management + exit
  ['MANAGEMENT-REVIEW', ['V-MGMT', 'V-EXIT']],

  // Fallback — any transition gets these rules
  ['__any__', ['V-PHASE']],
]);

/**
 * Derived: build a reverse map of prefix → rule IDs for fast lookup.
 */
function buildPrefixIndex(): Map<string, string[]> {
  const allRuleIds = [...Object.keys(RULE_REGISTRY), ...COMPONENT_RULE_IDS];
  const index = new Map<string, string[]>();

  for (const ruleId of allRuleIds) {
    // Extract the group prefix (e.g., 'V-TOPDOWN' from 'V-TOPDOWN-1')
    const dashIndex = ruleId.indexOf('-', 2); // second dash after 'V-'
    const prefix = dashIndex === -1 ? ruleId : ruleId.substring(0, dashIndex + 1).replace(/-$/, '');

    if (!index.has(prefix)) {
      index.set(prefix, []);
    }
    index.get(prefix)!.push(ruleId);
  }

  return index;
}

const PREFIX_INDEX = buildPrefixIndex();

// ============================================================
// Rule Scoping Helpers
// ============================================================

/**
 * Determine which rule prefixes apply for a given transition.
 *
 * @param fromPhase Phase being transitioned FROM
 * @param toPhase Phase being transitioned TO
 * @returns Array of rule prefixes to evaluate
 */
function getRulePrefixesForTransition(
  fromPhase: SessionPhase,
  toPhase: SessionPhase | null,
): string[] {
  const key = `${fromPhase}-${toPhase}`;
  const prefixes = TRANSITION_RULE_MAP.get(key);
  if (prefixes) {
    return [...prefixes];
  }

  // Fallback: use generic prefixes
  const anyPrefixes = TRANSITION_RULE_MAP.get('__any__');
  return anyPrefixes ? [...anyPrefixes] : [];
}

/**
 * Resolve a rule prefix to actual rule IDs from the registry.
 *
 * @param prefix Rule prefix (e.g., 'V-TOPDOWN')
 * @returns Array of rule IDs matching the prefix
 */
function resolvePrefix(prefix: string): string[] {
  return PREFIX_INDEX.get(prefix) ?? [];
}

// ============================================================
// Validation Functions
// ============================================================

/**
 * Validate an entire session against ALL rules regardless of phase.
 * Used for full session audits and pre-completion checks.
 *
 * This is more permissive than validateTransition — it reports
 * warnings but does not block unless the session state is
 * structurally invalid for its current phase.
 */
export function validateSession(
  session: RealitySession,
  ctx?: RealityValidationContext,
): ValidationResult {
  const failures: ValidationRuleFailure[] = [];

  // Run all registered Phase 3 semantic rules
  for (const [ruleId, validator] of Object.entries(RULE_REGISTRY)) {
    const ruleFailures = safeRunValidator(ruleId, validator, session, ctx);
    failures.push(...ruleFailures);
  }

  return validationFail(failures);
}

/**
 * Validate a pending transition between two states.
 *
 * This is the PRIMARY API for the validation engine.
 * Call it BEFORE executing a transition to check if all preconditions
 * are satisfied.
 *
 * @param from The current state node (before transition)
 * @param to The target state node (after transition)
 * @param session The full session object (provides data for rules)
 * @param ctx Optional validation context (lenient mode, overrides)
 * @returns ValidationResult — valid=true if all error-severity rules pass
 */
export function validateTransition(
  from: RealityState,
  to: RealityState,
  session: RealitySession,
  ctx?: RealityValidationContext,
): ValidationResult {
  const failures: ValidationRuleFailure[] = [];

  // 1. Determine which rule groups apply
  const prefixes = getRulePrefixesForTransition(from.phase, to.phase);

  // 2. Collect all rule IDs for those groups
  const ruleIdsToRun = new Set<string>();
  for (const prefix of prefixes) {
    const resolved = resolvePrefix(prefix);
    for (const ruleId of resolved) {
      ruleIdsToRun.add(ruleId);
    }
  }

  // 3. Evaluate each rule
  for (const ruleId of ruleIdsToRun) {
    const validator = RULE_REGISTRY[ruleId];
    if (!validator) {
      // Phase 2 component rules may not have Phase 3 semantic validators.
      // They are structural constraints enforced by the Component Status Manager.
      // Skip silently — they are not blocking at the semantic level.
      continue;
    }

    const ruleFailures = safeRunValidator(ruleId, validator, session, ctx);
    failures.push(...ruleFailures);
  }

  return validationFail(failures);
}

/**
 * Validate a specific component within a session.
 * Used by the Component Status Manager to check if a component
 * can be marked COMPLETE.
 *
 * @param componentId The component to validate
 * @param session Current session state
 * @param ctx Optional validation context
 * @returns ValidationResult for the component
 */
export function validateComponent(
  componentId: RealityComponentId,
  session: RealitySession,
  ctx?: RealityValidationContext,
): ValidationResult {
  const failures: ValidationRuleFailure[] = [];

  // Find all rules associated with this component
  const componentRuleIds = Object.entries(VALIDATION_RULE_COMPONENT)
    .filter(([_, cId]) => cId === componentId)
    .map(([ruleId, _]) => ruleId);

  // Also include Phase 3 semantic rules that map to this component
  // (TOPDOWN rules map to planning components, ENTRY rules map to entry, etc.)
  const phase3ComponentMapping: Partial<Record<RealityComponentId, string[]>> = {
    [RealityComponentId.MONTHLY_ANALYSIS]: ['V-TOPDOWN-1', 'V-TOPDOWN-2'],
    [RealityComponentId.WEEKLY_ANALYSIS]: ['V-TOPDOWN-2', 'V-TOPDOWN-3'],
    [RealityComponentId.DAILY_ANALYSIS]: ['V-TOPDOWN-3', 'V-TOPDOWN-4', 'V-DAILY-1'],
    [RealityComponentId.KPOI_IDENTIFICATION]: ['V-TOPDOWN-5'],
    [RealityComponentId.WAITING_STATE]: ['V-WAIT-1', 'V-WAIT-2', 'V-WAIT-3', 'V-WAIT-5', 'V-WAIT-6'],
    [RealityComponentId.EXECUTION_OPPOSING_MOVE]: ['V-OPP-1', 'V-OPP-2', 'V-OPP-3'],
    [RealityComponentId.DERIVED_FLOORS_CEILINGS]: ['V-OPP-4'],
    [RealityComponentId.ENTRY_SEQUENCE]: ['V-OPP-5', 'V-ENTRY-1', 'V-ENTRY-2', 'V-ENTRY-3', 'V-ENTRY-4', 'V-ENTRY-5', 'V-ENTRY-6', 'V-ENTRY-7', 'V-ENTRY-8'],
    [RealityComponentId.TRADE_MANAGEMENT_DECISION]: ['V-MGMT-1'],
    [RealityComponentId.DROP_TO_EXECUTION_TIMEFRAME]: ['V-DROP-1'],
    [RealityComponentId.EXIT_RECORD]: ['V-EXIT-1'],
    [RealityComponentId.SESSION_REVIEW]: ['V-REVIEW-1'],
  };

  const phase3RuleIds = phase3ComponentMapping[componentId] ?? [];

  // Run all applicable validators
  const allRuleIds = [...componentRuleIds, ...phase3RuleIds];
  for (const ruleId of allRuleIds) {
    const validator = RULE_REGISTRY[ruleId];
    if (!validator) continue;

    const ruleFailures = safeRunValidator(ruleId, validator, session, ctx);
    failures.push(...ruleFailures);
  }

  return validationFail(failures);
}

/**
 * Convenience: check if a transition passes all validation rules.
 * Useful for quick boolean checks in guards.
 */
export function isTransitionValid(
  from: RealityState,
  to: RealityState,
  session: RealitySession,
  ctx?: RealityValidationContext,
): boolean {
  return validateTransition(from, to, session, ctx).valid;
}

/**
 * Convenience: check if a component passes all validation rules.
 */
export function isComponentValid(
  componentId: RealityComponentId,
  session: RealitySession,
  ctx?: RealityValidationContext,
): boolean {
  return validateComponent(componentId, session, ctx).valid;
}

// ============================================================
// Internal Helpers
// ============================================================

/**
 * Safely run a validator and catch any unexpected errors.
 * This ensures the engine never throws — rule failures are always
 * returned as structured errors.
 */
function safeRunValidator(
  ruleId: string,
  validator: RuleValidator,
  session: RealitySession,
  ctx?: RealityValidationContext,
): ValidationRuleFailure[] {
  try {
    return validator(session, ctx);
  } catch (error) {
    return [{
      ruleId,
      severity: 'error',
      message: `Validator threw an unexpected error: ${error instanceof Error ? error.message : String(error)}`,
    }];
  }
}
