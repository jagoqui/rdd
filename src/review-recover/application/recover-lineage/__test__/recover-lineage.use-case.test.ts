import {
  created,
  flags,
  moved,
  portsOf,
  REVISION,
  raw,
  signed,
  stateOf,
  target,
} from '#review-recover/application/recover-lineage/__test__/recover-lineage.harness.ts';
import { recoverLineage } from '#review-recover/application/recover-lineage/recover-lineage.use-case.ts';
import { authorizationSha256 } from '#review-recover/domain/recovery-binding/render-recovery-binding.ts';

describe('recoverLineage: request and candidate', () => {
  it('refuses a malformed request naming the field', async () => {
    const { ports } = portsOf();

    await expect(recoverLineage(ports, { ...raw, disposition: 'nope' }, flags)).resolves.toEqual({
      kind: 'refused',
      reason: 'request_invalid',
      field: 'disposition',
    });
  });

  it('refuses an unknown predecessor as absent authority', async () => {
    const { ports } = portsOf();

    await expect(recoverLineage(ports, { ...raw, predecessorLineage: 'ghost' }, flags)).resolves.toEqual({
      kind: 'refused',
      reason: 'authority_absent',
    });
  });

  it('passes a candidate refusal through under its own code', async () => {
    const { ports, createSuccessor } = portsOf({
      candidates: { resolve: async () => ({ kind: 'refused', reason: 'base_ref_unresolvable' }) },
    });

    await expect(recoverLineage(ports, raw, flags)).resolves.toEqual({
      kind: 'refused',
      reason: 'base_ref_unresolvable',
    });
    expect(createSuccessor).not.toHaveBeenCalled();
  });

  it.each([
    ['another kind of review', target({ kind: 'base-diff', baseTree: 'base' }), stateOf()],
    [
      'another base',
      target({ kind: 'base-diff', baseTree: 'other', candidateTree: 'x', identity: 'sha256:x' }),
      stateOf({ target: target({ kind: 'base-diff' }) }),
    ],
  ])('refuses a request that resolves %s than the predecessor', async (_label, candidate, predecessor) => {
    const { ports } = portsOf({
      candidates: { resolve: async () => ({ kind: 'resolved', candidate }) },
      store: {
        read: async (lineage) => (lineage === 'pred' ? { revision: REVISION, state: predecessor } : undefined),
        createSuccessor: vi.fn(),
      },
    });

    await expect(recoverLineage(ports, raw, flags)).resolves.toEqual({
      kind: 'refused',
      reason: 'request_invalid',
      field: 'base-ref',
    });
  });

  it('lets a base-diff predecessor be recovered on the same base', async () => {
    const baseTarget = target({ kind: 'base-diff', baseTree: 'base' });
    const candidate = { ...moved, kind: 'base-diff' as const };
    const createSuccessor = vi.fn(async () => created());
    const { ports } = portsOf({
      candidates: { resolve: async () => ({ kind: 'resolved', candidate }) },
      store: {
        read: async (lineage) =>
          lineage === 'pred' ? { revision: REVISION, state: stateOf({ target: baseTarget }) } : undefined,
        createSuccessor,
      },
    });

    await expect(recoverLineage(ports, raw, flags)).resolves.toMatchObject({ kind: 'recovered' });
    expect(createSuccessor).toHaveBeenCalledTimes(1);
  });
});

describe('recoverLineage: target resolution', () => {
  it('inherits a staged projection from the predecessor unless the request names one', async () => {
    const staged = stateOf({ target: target({ projection: 'staged' }) });
    const read = async (lineage: string) => (lineage === 'pred' ? { revision: REVISION, state: staged } : undefined);
    const inherited = portsOf({ store: { read, createSuccessor: vi.fn() } });
    const explicit = portsOf({ store: { read, createSuccessor: vi.fn() } });

    await recoverLineage(inherited.ports, { ...raw, preflight: 'true' }, flags);
    await recoverLineage(explicit.ports, { ...raw, preflight: 'true' }, { ...flags, projection: 'workspace' });

    expect(inherited.resolve).toHaveBeenCalledWith({ committedOnly: false, projection: 'staged' });
    expect(explicit.resolve).toHaveBeenCalledWith({ committedOnly: false, projection: 'workspace' });
  });

  it('passes the disposition judgement through, so an escalated recovery that did not move is refused', async () => {
    const { ports } = portsOf({
      candidates: { resolve: async () => ({ kind: 'resolved', candidate: target() }) },
    });

    await expect(recoverLineage(ports, raw, flags)).resolves.toEqual({
      kind: 'refused',
      reason: 'recovery_scope_unchanged',
    });
  });
});

describe('recoverLineage: preflight', () => {
  it('publishes the text to sign and writes nothing', async () => {
    const { ports, createSuccessor } = portsOf();

    const outcome = await recoverLineage(ports, { ...raw, preflight: 'true' }, flags);

    expect(outcome).toMatchObject({ kind: 'prepared', wire: { mode: 'preflight' } });
    expect(JSON.stringify(outcome)).toContain('predecessor_revision=');
    expect(createSuccessor).not.toHaveBeenCalled();
    expect(ports.lines.count).not.toHaveBeenCalled();
  });
});

describe('recoverLineage: execute', () => {
  it('creates the successor against the predecessor revision the maintainer signed', async () => {
    const { ports, createSuccessor } = portsOf();

    const outcome = await recoverLineage(ports, raw, flags);

    expect(outcome).toMatchObject({
      kind: 'recovered',
      wire: { mode: 'execute', record: { status: 'recovered', lineage_id: 'succ', replayed: false } },
    });
    expect(createSuccessor).toHaveBeenCalledWith(
      expect.objectContaining({
        lineage: 'succ',
        target: moved,
        changedLines: 40,
        correctionBudget: 7,
        recovery: expect.objectContaining({
          predecessorLineage: 'pred',
          predecessorRevision: REVISION,
          disposition: 'escalated',
          actor: 'maintainer',
          reason: 'target moved',
          authorizationSha256: authorizationSha256(signed),
          recoveredAt: '2026-12-23T00:00:00.000Z',
        }),
      }),
      REVISION,
    );
  });
});
