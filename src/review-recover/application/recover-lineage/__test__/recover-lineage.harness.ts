import type {
  RecoverPorts,
  RecoverRecord,
  RecoverStore,
  SuccessorRecord,
  SuccessorResult,
} from '#review-recover/application/ports/recover-ports.port.ts';
import type {
  RecoverableState,
  RecoverTarget,
} from '#review-recover/domain/recoverable-state/recoverable-state.model.ts';
import {
  authorizationSha256,
  renderRecoveryBinding,
} from '#review-recover/domain/recovery-binding/render-recovery-binding.ts';

export const REVISION = `sha256:${'a'.repeat(64)}`;
export const target = (overrides: Partial<RecoverTarget> = {}): RecoverTarget => ({
  kind: 'current-changes',
  baseTree: 'base',
  candidateTree: 'tree-a',
  identity: 'sha256:a',
  pathsDigest: 'paths',
  ...overrides,
});
export const moved = target({ candidateTree: 'tree-b', identity: 'sha256:b' });
export const stateOf = (overrides: Partial<RecoverableState> = {}): RecoverableState => ({
  lineage: 'pred',
  status: 'escalated',
  worktree: '/repo',
  target: target(),
  tier: 'high',
  lenses: ['risk'],
  consentChannel: 'relay',
  ...overrides,
});
export const subject = {
  repository: '/repo',
  predecessorLineage: 'pred',
  predecessorRevision: REVISION,
  successorLineage: 'succ',
  disposition: 'escalated' as const,
  targetIdentity: 'sha256:b',
};
export const signed = renderRecoveryBinding(subject, { actor: 'maintainer', reason: 'target moved' });
export const raw = {
  predecessorLineage: 'pred',
  successorLineage: 'succ',
  disposition: 'escalated',
  expectedPredecessorRevision: REVISION,
  actor: 'maintainer',
  reason: 'target moved',
  maintainerAuthorization: signed,
};
export const flags = { committedOnly: false };
export const created = (recovery = true): SuccessorResult => ({
  kind: 'created',
  record: {
    revision: 'sha256:s',
    state: {
      ...stateOf({ lineage: 'succ', status: 'reviewing', target: moved }),
      ...(recovery
        ? {
            recovery: {
              predecessorLineage: 'pred',
              predecessorRevision: REVISION,
              disposition: 'escalated',
              authorizationSha256: authorizationSha256(signed),
              recoveredAt: 'then',
            },
          }
        : {}),
    },
  },
});

export const predecessorOnly = async (lineage: string): Promise<RecoverRecord | undefined> =>
  lineage === 'pred' ? { revision: REVISION, state: stateOf() } : undefined;

export const otherAuthority = (record: SuccessorRecord): SuccessorRecord => {
  const { recovery, ...rest } = record.state;
  return {
    ...record,
    state: { ...rest, ...(recovery === undefined ? {} : { recovery: { ...recovery, authorizationSha256: 'other' } }) },
  };
};

export const portsOf = (overrides: Partial<RecoverPorts> = {}, readImpl: RecoverStore['read'] = predecessorOnly) => {
  const read = vi.fn(readImpl);
  const createSuccessor = vi.fn(async (): Promise<SuccessorResult> => created());
  const resolve = vi.fn(async () => ({ kind: 'resolved' as const, candidate: moved }));
  const ports: RecoverPorts = {
    repository: '/repo',
    store: { read, createSuccessor },
    candidates: { resolve },
    lines: { count: vi.fn(async () => 40) },
    budget: { forLines: vi.fn(() => 7) },
    clock: { now: () => new Date('2026-12-23T00:00:00.000Z') },
    ...overrides,
  };
  return { ports, read, createSuccessor, resolve };
};

// The record a `created` answer stored, as a later `read` of the successor lineage would return it.
export const storedRecord = (answer: SuccessorResult): SuccessorRecord | undefined =>
  answer.kind === 'created' || answer.kind === 'replayed' ? answer.record : undefined;

export const readWith =
  (successor: SuccessorRecord | undefined): RecoverStore['read'] =>
  async (lineage) => {
    if (lineage === 'pred') {
      return { revision: REVISION, state: stateOf() };
    }
    return successor;
  };
