import type { OverrideRecord } from '#mode/domain/clone-override/clone-override.model.ts';

export const REVISION_A = `sha256:${'a'.repeat(64)}`;
export const REVISION_B = `sha256:${'b'.repeat(64)}`;

export const createOverrideRecordFixture = (overrides: Partial<OverrideRecord> = {}): OverrideRecord => ({
  generation: 1,
  mode: 'off',
  recordedAt: '2026-12-06T10:20:30.456Z',
  revision: REVISION_A,
  ...overrides,
});
