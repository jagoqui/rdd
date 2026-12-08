import { optionsFor } from '#__test__/compose-verb-handlers-capture.fixture.ts';
import { createCaptureVerbHandlers } from '#compose-verb-handlers-capture.ts';

const unused: typeof fetch = async () => {
  throw new Error('the backend must not be called');
};
const handlers = createCaptureVerbHandlers(optionsFor('/nonexistent/worktree', unused));

const HASH = `sha256:${'a'.repeat(64)}`;
const BINDING = { lineage: 'one-lineage', target: HASH, 'expected-revision': HASH };
const SLOT = { ...BINDING, lens: 'risk', order: '0', 'subject-hash': HASH };
const PLAN = { ...BINDING, 'request-hash': HASH, 'correction-lines': '2' };

const CASES = [
  ['capture-result', SLOT],
  ['capture-refuter', BINDING],
  ['capture-correction-plan', PLAN],
  ['capture-validation', { ...BINDING, 'request-hash': HASH }],
  ['capture-unachievable', { ...SLOT, reason: 'unreviewable' }],
] as const;

const missing = CASES.flatMap(([verb, flags]) => Object.keys(flags).map((flag) => [verb, flag] as const));

describe('capture verb handlers reject a request that cannot be parsed', () => {
  it.each(missing)('%s without --%s answers flag_value_missing and touches nothing', async (verb, flag) => {
    const flags = Object.fromEntries(
      Object.entries(CASES.find(([name]) => name === verb)?.[1] ?? {}).filter(([name]) => name !== flag),
    );

    const result = await handlers[verb]({ flags });

    expect(result).toMatchObject({
      isError: true,
      body: {
        schema: 'rdd.review-integration.failure/v2',
        operation: `review.${verb}`,
        code: 'flag_value_missing',
        mutation_outcome: 'not_started',
      },
    });
    expect(JSON.stringify(result.body)).toContain(`[${flag}]`);
  });

  it.each([
    ['capture-result', { ...SLOT, lens: 'security' }, 'lens'],
    ['capture-result', { ...SLOT, order: '-1' }, 'order'],
    ['capture-result', { ...SLOT, order: '1.5' }, 'order'],
    ['capture-result', { ...SLOT, order: 'first' }, 'order'],
    ['capture-unachievable', { ...SLOT, lens: 'security', reason: 'x' }, 'lens'],
    ['capture-unachievable', { ...SLOT, withdraw: 'true', order: 'x' }, 'order'],
  ] as const)('%s with a bad value answers flag_value_invalid for --%s', async (verb, flags, flag) => {
    const result = await handlers[verb]({ flags });

    expect(result).toMatchObject({ isError: true, body: { code: 'flag_value_invalid' } });
    expect(JSON.stringify(result.body)).toContain(`[${flag}]`);
  });

  it('answers invalid_lineage_id for a lineage that is not canonical', async () => {
    const result = await handlers['capture-refuter']({ flags: { ...BINDING, lineage: 'Bad Lineage' } });

    expect(result).toMatchObject({ isError: true, body: { code: 'invalid_lineage_id' } });
  });

  it('does not need a reason to withdraw', async () => {
    await expect(handlers['capture-unachievable']({ flags: { ...SLOT, withdraw: 'true' } })).rejects.toThrow();
  });
});
