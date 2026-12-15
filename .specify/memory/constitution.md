<!--
Sync Impact Report
Version change: unversioned scaffold → 1.0.0 (initial adoption)
Modified principles: none
Added principles: Type Safety, Accessibility, Simple and Composable Architecture,
Critical Behavior Tests, and Verifiable Acceptance Criteria
Added sections: Architecture Review and Feature Completion
Governance: established amendment, versioning, and compliance review rules
Removed sections: none
Follow-up TODOs: none
-->

# Chat AI Constitution

## Core Principles

### I. Type Safety

Application code MUST maintain type safety across components, business logic, and data
boundaries. Untrusted data MUST be validated or narrowed before use as a known type. Code
MUST resolve type errors without suppressing diagnostics or using unchecked assertions
to bypass type checking.

### II. Accessibility

All user interfaces MUST conform to WCAG 2.2 AA across supported interactions and states.
UI changes MUST document how conformance was verified for the affected interfaces,
using automated checks where applicable and manual checks for criteria that require them.

### III. Simple and Composable Architecture

The application MUST use the simplest design that satisfies the feature's acceptance criteria.
Components and modules MUST have clear responsibilities and interfaces so they can be
composed and maintained independently. New abstractions and dependencies MUST address a
documented need that direct implementation or existing project code cannot meet adequately.

### IV. Critical Behavior Tests

Critical user behaviors MUST be covered by automated tests. Each feature MUST identify the
critical user journeys it adds or changes, including failure and recovery behavior where
relevant, and add or update automated tests to verify the expected outcomes.

### V. Verifiable Acceptance Criteria

Every feature specification MUST define explicit, verifiable acceptance criteria before
implementation. Each criterion MUST state an observable outcome and how to verify it.
Completion review MUST record evidence that each criterion is met.

## Architecture Review

Significant architectural decisions MUST be documented and approved by a human reviewer
before implementation begins. This applies to changes to the core stack, shared system
boundaries, persistence model, or public contracts. The decision record MUST include the
proposal, its rationale, the alternatives considered, the expected impact, and the reviewer's
approval.

## Feature Completion

Type checking, linting, automated tests, and builds MUST all pass for the revision being
reviewed before a feature is marked complete. Completion review MUST record the results
of all four checks.

## Governance

This constitution governs project specifications, plans, implementation, and completion
reviews. Feature reviews MUST verify compliance with all applicable rules and resolve any
violations before marking the feature complete.

Amendments MUST document the proposed changes, rationale, and impact on existing work.
A project maintainer MUST approve each amendment before it takes effect. Each amendment MUST
record its version and amendment date and include a migration plan if it changes existing
obligations.

Use semantic versioning for amendments. A major version removes or incompatibly redefines
an existing rule. A minor version adds a principle or section or materially expands guidance
while preserving compatibility. A patch version clarifies wording without changing obligations.

**Version**: 1.0.0 | **Ratified**: 2026-12-15 | **Last Amended**: 2026-12-15
