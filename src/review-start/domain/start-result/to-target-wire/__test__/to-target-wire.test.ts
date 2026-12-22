import type { ReviewedTarget } from '#review-start/domain/start-result/start-record.model.ts';
import { toStartTargetWire, toTargetWire } from '#review-start/domain/start-result/to-target-wire/to-target-wire.ts';

const target: ReviewedTarget = {
  kind: 'current-changes',
  baseTree: 'a'.repeat(40),
  candidateTree: 'b'.repeat(40),
  identity: `sha256:${'c'.repeat(64)}`,
  pathsDigest: `sha256:${'d'.repeat(64)}`,
};

describe('toTargetWire', () => {
  it('keeps only the kind and the identity of a working-tree target', () => {
    expect(toTargetWire(target)).toEqual({ kind: 'current-changes', identity: target.identity });
  });

  it('echoes the base ref of a committed range', () => {
    expect(toTargetWire({ ...target, kind: 'base-diff', baseRef: 'main' })).toEqual({
      kind: 'base-diff',
      identity: target.identity,
      base_ref: 'main',
    });
  });
});

describe('toStartTargetWire', () => {
  it('adds the frozen trees', () => {
    expect(toStartTargetWire(target)).toEqual({
      kind: 'current-changes',
      identity: target.identity,
      base_tree: target.baseTree,
      candidate_tree: target.candidateTree,
    });
  });
});

describe('target wire projection', () => {
  it('omits the projection for a workspace target', () => {
    expect(toTargetWire(target)).not.toHaveProperty('projection');
    expect(toStartTargetWire(target)).not.toHaveProperty('projection');
  });

  it('names the staged projection on both target wires', () => {
    const staged: ReviewedTarget = { ...target, projection: 'staged' };

    expect(toTargetWire(staged)).toEqual({ kind: 'current-changes', identity: target.identity, projection: 'staged' });
    expect(toStartTargetWire(staged)).toMatchObject({ projection: 'staged', base_tree: target.baseTree });
  });
});
