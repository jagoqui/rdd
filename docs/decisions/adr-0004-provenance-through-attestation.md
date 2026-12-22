# ADR-0004: Provenance through build attestation, not `--provenance`

- **Status:** accepted · **Date:** 2026-12-22 · **Standard:** ENG-RELEASE-005, ENG-SEC-007

## Context

The package publishes to GitHub Packages (`npm.pkg.github.com`). `npm publish --provenance` is an npmjs.com feature, so the flag does not apply to this registry. The release job also had no check of the tarball before publishing.

## Decision

The release job runs `pnpm run check:pack` (published-files allowlist, secret patterns, `npx` and `pnpm dlx` launch of the packed tarball), packs once, attests the tarball with `actions/attest-build-provenance`, and publishes that exact tarball. The same check runs in CI on every pull request.

## Consequences

Provenance is a GitHub attestation of the tarball, verifiable with `gh attestation verify`. A hash list of banned terms (ENG-SEC-007) is not added because the project defines no banned terms; `SECRET_PATTERNS` in `scripts/check-packed-package.mjs` is the place to extend.
