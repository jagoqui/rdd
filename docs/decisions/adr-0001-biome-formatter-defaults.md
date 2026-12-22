# ADR-0001: Keep Biome's default trailing commas and arrow parentheses

- **Status:** accepted · **Date:** 2026-12-22 · **Standard:** ENG-FORMAT (Biome `es5` / `asNeeded`)

## Context

The standard asks for `trailingCommas: es5` and `arrowParentheses: asNeeded`. This repository uses Biome's defaults (`all` and `always`). Applying the standard rewrites 674 tracked files (about 3,400 changed lines) with no behavior change.

## Decision

Keep the defaults here. New projects created from the standard follow `es5` and `asNeeded`.

## Consequences

Blame and review history stay intact. The audit lists this as a known, accepted divergence. Revisit if the project is ever reformatted for another reason.
