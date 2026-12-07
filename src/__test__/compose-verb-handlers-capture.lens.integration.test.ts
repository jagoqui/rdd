import { bound, readRecord } from '#__test__/compose-review.harness.ts';
import { handlersWith, lensReply, sandbox, startedReview } from '#__test__/compose-verb-handlers-capture.fixture.ts';

afterAll(() => sandbox.cleanup());

const REASON_CODE_KEY = 'reason_code';
const REFUSED = 'rdd.review-capture-refused/v1';

const lensFlags = async () => {
  const { worktree, lineage, flags } = await startedReview();
  const { lens, 'subject-hash': subjectHash } = flags;
  const { handlers, calls } = handlersWith(worktree, [() => lensReply(String(lens), String(subjectHash))]);
  return { worktree, lineage, flags, handlers, calls };
};

describe('capture-result over a real repository', () => {
  it('captures a clean lens result and closes the review to approved', async () => {
    const { worktree, lineage, flags, handlers, calls } = await lensFlags();

    const result = await handlers['capture-result']({ flags: { ...flags, agent: 'claude' } });

    expect(result).toMatchObject({
      isError: false,
      body: {
        schema: 'rdd.review-capture-recorded/v1',
        operation: 'review/capture-result',
        outcome: 'captured',
        lineage_id: lineage,
        state: 'approved',
      },
    });
    expect(calls).toHaveLength(1);
    expect(JSON.stringify(result)).not.toContain('sk-test-key');
    await expect(bound(worktree, { lineage })).resolves.toMatchObject({
      [REASON_CODE_KEY]: 'approved_acknowledgement_required',
    });
  });

  it('answers a rejected wire as an error and leaves the slot open', async () => {
    const { worktree, flags, handlers } = await lensFlags();
    const { handlers: garbled } = handlersWith(worktree, [() => 'not json at all']);

    const result = await garbled['capture-result']({ flags });

    expect(result).toMatchObject({
      isError: true,
      body: { schema: 'rdd.review-capture-rejected/v1', outcome: 'rejected' },
    });
    expect(JSON.stringify(result)).not.toContain('not json');
    await expect(handlers['capture-result']({ flags })).resolves.toMatchObject({ isError: false });
  });

  it('answers an unavailable wire as an error when the backend fails', async () => {
    const { worktree, flags } = await lensFlags();
    const failing = handlersWith(worktree, [
      () => {
        throw new Error('network down');
      },
    ]);
    const result = await failing.handlers['capture-result']({ flags });

    expect(result).toMatchObject({ isError: true, body: { schema: 'rdd.review-capture-unavailable/v1' } });
  });
});

describe('capture-result refusals over a real repository', () => {
  it.each([
    ['revision', { 'expected-revision': `sha256:${'0'.repeat(64)}` }],
    ['subject hash', { 'subject-hash': `sha256:${'0'.repeat(64)}` }],
    ['target', { target: `sha256:${'0'.repeat(64)}` }],
  ])('refuses a binding with a wrong %s without calling the backend or mutating', async (_name, wrong) => {
    const { worktree, lineage, flags, handlers, calls } = await lensFlags();
    const before = readRecord(worktree, lineage);

    const result = await handlers['capture-result']({ flags: { ...flags, ...wrong } });

    expect(result).toMatchObject({
      isError: true,
      body: { schema: REFUSED, operation: 'review/capture-result', reason: 'capture_binding_mismatch' },
    });
    expect(calls).toHaveLength(0);
    expect(readRecord(worktree, lineage)).toEqual(before);
  });

  it('refuses a lineage with no record', async () => {
    const { flags, handlers } = await lensFlags();

    await expect(
      handlers['capture-result']({ flags: { ...flags, lineage: 'no-such-lineage' } }),
    ).resolves.toMatchObject({
      isError: true,
      body: { schema: REFUSED, reason: 'record_missing' },
    });
  });

  it('answers invalid_lineage_id without echoing a non-canonical lineage', async () => {
    const { flags, handlers } = await lensFlags();

    const result = await handlers['capture-result']({ flags: { ...flags, lineage: '../Not Canonical' } });

    expect(result).toMatchObject({ isError: true, body: { code: 'invalid_lineage_id' } });
    expect(JSON.stringify(result)).not.toContain('Not Canonical');
  });
});

describe('capture-unachievable over a real repository', () => {
  it('declares the slot, repeats it as unchanged, then withdraws it and reopens the slot', async () => {
    const { worktree, lineage, flags } = await startedReview();
    const { handlers, calls } = handlersWith(worktree, []);
    const declare = { ...flags, reason: 'unreviewable', detail: 'binary only' };

    await expect(handlers['capture-unachievable']({ flags: declare })).resolves.toMatchObject({
      isError: false,
      body: { operation: 'review/capture-unachievable', outcome: 'declared', lineage_id: lineage },
    });
    await expect(bound(worktree, { lineage })).resolves.toMatchObject({ action: 'stop' });
    await expect(handlers['capture-unachievable']({ flags: declare })).resolves.toMatchObject({
      isError: false,
      body: { outcome: 'unchanged' },
    });
    await expect(
      handlers['capture-unachievable']({ flags: { ...declare, reason: 'other reason' } }),
    ).resolves.toMatchObject({ isError: true, body: { schema: REFUSED, reason: 'slot_unavailable' } });
    await expect(handlers['capture-unachievable']({ flags: { ...flags, withdraw: 'true' } })).resolves.toMatchObject({
      isError: false,
      body: { outcome: 'withdrawn', removed: true },
    });
    await expect(handlers['capture-unachievable']({ flags: { ...flags, withdraw: 'true' } })).resolves.toMatchObject({
      isError: false,
      body: { outcome: 'withdrawn', removed: false },
    });
    await expect(bound(worktree, { lineage })).resolves.toMatchObject({
      [REASON_CODE_KEY]: 'reviewer_results_required',
    });
    expect(calls).toHaveLength(0);
  });

  it('refuses a blank reason and ignores the reason when withdrawing', async () => {
    const { worktree, flags } = await startedReview();
    const { handlers } = handlersWith(worktree, []);

    await expect(handlers['capture-unachievable']({ flags: { ...flags, reason: '  ' } })).resolves.toMatchObject({
      isError: true,
      body: { schema: REFUSED, reason: 'invalid_unachievable_declaration' },
    });
    await expect(
      handlers['capture-unachievable']({ flags: { ...flags, withdraw: 'true', reason: 'ignored' } }),
    ).resolves.toMatchObject({ isError: false, body: { outcome: 'withdrawn', removed: false } });
  });

  it('treats withdraw=false as a declaration and refuses a wrong target', async () => {
    const { worktree, flags } = await startedReview();
    const { handlers } = handlersWith(worktree, []);
    const declare = { ...flags, withdraw: 'false', reason: 'unreviewable' };

    await expect(
      handlers['capture-unachievable']({ flags: { ...declare, target: `sha256:${'0'.repeat(64)}` } }),
    ).resolves.toMatchObject({ isError: true, body: { reason: 'capture_binding_mismatch' } });
    await expect(handlers['capture-unachievable']({ flags: declare })).resolves.toMatchObject({
      isError: false,
      body: { outcome: 'declared' },
    });
  });
});
