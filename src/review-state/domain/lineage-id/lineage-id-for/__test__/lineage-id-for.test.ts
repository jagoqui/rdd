import { createHash } from 'node:crypto';
import { LINEAGE_ID_PATTERN } from '#review-state/domain/lineage-id/lineage-id.constants.ts';
import { lineageIdFor } from '#review-state/domain/lineage-id/lineage-id-for/lineage-id-for.ts';

const input = { worktree: '/repo', targetIdentity: `sha256:${'a'.repeat(64)}` };

describe('lineageIdFor', () => {
  it('is deterministic for an exact replay', () => {
    expect(lineageIdFor(input)).toBe(lineageIdFor({ ...input }));
  });

  it('derives from the domain-separated hash of worktree and target', () => {
    const payload = JSON.stringify({ worktreeIdentity: input.worktree, targetIdentity: input.targetIdentity });
    const digest = createHash('sha256').update(`rdd.review-start-lineage/v3\0${payload}`).digest('hex');

    expect(lineageIdFor(input)).toBe(`review-${digest.slice(0, 16)}`);
  });

  it('is a valid kebab-case identifier within 128 bytes', () => {
    const lineage = lineageIdFor(input);

    expect(lineage).toMatch(LINEAGE_ID_PATTERN);
    expect(Buffer.byteLength(lineage)).toBeLessThanOrEqual(128);
  });

  it('differs per worktree and per target', () => {
    expect(lineageIdFor({ ...input, worktree: '/other' })).not.toBe(lineageIdFor(input));
    expect(lineageIdFor({ ...input, targetIdentity: 'sha256:b' })).not.toBe(lineageIdFor(input));
  });

  it('ignores surrounding whitespace of the target identity', () => {
    expect(lineageIdFor({ ...input, targetIdentity: `  ${input.targetIdentity}\n` })).toBe(lineageIdFor(input));
  });

  it('does not let the worktree absorb the target boundary', () => {
    expect(lineageIdFor({ worktree: 'a', targetIdentity: 'bc' })).not.toBe(
      lineageIdFor({ worktree: 'ab', targetIdentity: 'c' }),
    );
  });
});
