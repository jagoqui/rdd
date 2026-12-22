# ADR-0005: Test layout

- **Status:** accepted · **Date:** 2026-12-22 · **Standard:** ENG-TEST-001, ENG-TEST-011, ENG-LAYOUT-005

## Context

Unit tests sit in `__test__/` next to each unit. Integration tests that drive the composition root (`compose-*.integration.test.ts`, `contract-*`) lived in `src/__test__/`, together with the end-to-end tests that talk to the server through a real MCP client.

## Decision

End-to-end tests (`e1-*`, `e2-*`) now live in `e2e/` with `config/tsconfig/tsconfig.e2e.json`. Integration tests stay in `src/__test__/` because they belong to the composition root, which has no capability folder. The Vitest base config is `config/vite/vitest.config.base.ts`, merged by the root `vitest.config.ts`.

## Consequences

One Vitest run covers all of them, so coverage is unchanged (100%). The `e2e/` folder is exempt from the `__test__/` folder rule.
