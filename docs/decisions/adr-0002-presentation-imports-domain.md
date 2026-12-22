# ADR-0002: `presentation` may import its own `domain`

- **Status:** accepted · **Date:** 2026-12-22 · **Standard:** ENG-ARCH-003

## Context

An audit flagged five files in `src/mcp-server/presentation/` that import `#mcp-server/domain/...`. ENG-ARCH-003 says `presentation` and `infrastructure` may depend on `application` and `domain`, and the `hexagonal/layer-boundaries` rule encodes the same table.

## Decision

No code change. The imports comply with the standard and with the lint rule. The audit finding was a misreading.

## Consequences

The rule stays the single source of truth for layer direction.
