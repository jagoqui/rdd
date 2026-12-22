# ADR-0003: No `*.public.ts` entry files

- **Status:** accepted · **Date:** 2026-12-22 · **Standard:** ENG-ARCH-006

## Context

ENG-ARCH-006 asks each capability to expose a named public entry so other capabilities import only from it. The `hexagonal/layer-boundaries` rule already forbids any import between capabilities except `shared`. Only the composition root (`src/compose-*.ts`, `src/main.ts`) crosses capabilities, and it wires concrete adapters on purpose.

## Decision

Do not add public entry files. Capabilities are isolated by the lint rule instead of by an entry convention. The composition root imports the units it wires.

## Consequences

No barrel layer to maintain. If a capability ever needs to be consumed by another capability, add its `<name>.public.ts` entry and relax the rule in the same change.
