import { buildStartArguments } from '#review-start/domain/start-arguments/build-start-arguments/build-start-arguments.ts';

const evidence = `v1:current-changes:${'a'.repeat(40)}:${'b'.repeat(40)}:sha256:${'c'.repeat(64)}`;

describe('buildStartArguments', () => {
  it('renders the contract and the target evidence for the minimal request', () => {
    expect(buildStartArguments({ targetEvidence: evidence })).toEqual([
      { name: 'contract', value: 'rdd.review-integration/v2' },
      { name: 'target-evidence', value: evidence },
    ]);
  });

  it('renders every argument in the fixed order whatever the input order', () => {
    const args = buildStartArguments({
      locale: 'es',
      escalateReason: 'touches auth',
      escalateItem: 3,
      lensesReason: 'docs and auth',
      lenses: ['risk', 'readability'],
      focus: 'risk',
      committedOnly: true,
      baseRef: 'origin/main',
      agent: 'claude-code',
      targetEvidence: evidence,
    });

    expect(args).toEqual([
      { name: 'contract', value: 'rdd.review-integration/v2' },
      { name: 'agent', value: 'claude-code' },
      { name: 'target-evidence', value: evidence },
      { name: 'base-ref', value: 'origin/main' },
      { name: 'committed-only', value: 'true' },
      { name: 'focus', value: 'risk' },
      { name: 'lenses', value: 'risk,readability' },
      { name: 'lenses-reason', value: 'docs and auth' },
      { name: 'escalate-item', value: '3' },
      { name: 'escalate-reason', value: 'touches auth' },
      { name: 'locale', value: 'es' },
    ]);
  });

  it('joins the lenses with commas in the order given', () => {
    const args = buildStartArguments({ targetEvidence: evidence, lenses: ['risk', 'resilience', 'reliability'] });

    expect(args.find(({ name }) => name === 'lenses')).toEqual({
      name: 'lenses',
      value: 'risk,resilience,reliability',
    });
  });

  it('omits the lenses when the list is empty', () => {
    expect(buildStartArguments({ targetEvidence: evidence, lenses: [] }).map(({ name }) => name)).toEqual([
      'contract',
      'target-evidence',
    ]);
  });

  it('renders a string escalation item as given', () => {
    const args = buildStartArguments({ targetEvidence: evidence, escalateItem: '4' });

    expect(args.at(-1)).toEqual({ name: 'escalate-item', value: '4' });
  });
});

describe('buildStartArguments committed-only', () => {
  it('renders a base ref without committed-only when it is not set', () => {
    expect(buildStartArguments({ targetEvidence: evidence, baseRef: 'abc' }).map(({ name }) => name)).toEqual([
      'contract',
      'target-evidence',
      'base-ref',
    ]);
  });

  it('omits committed-only when it is false', () => {
    const names = buildStartArguments({ targetEvidence: evidence, baseRef: 'abc', committedOnly: false }).map(
      ({ name }) => name,
    );

    expect(names).not.toContain('committed-only');
  });

  it('renders committed-only without a base ref when asked', () => {
    expect(buildStartArguments({ targetEvidence: evidence, committedOnly: true }).at(-1)).toEqual({
      name: 'committed-only',
      value: 'true',
    });
  });
});

describe('buildStartArguments projection', () => {
  it('renders the staged projection after the committed-only flag, so the consent-bound START freezes the index', () => {
    const args = buildStartArguments({ targetEvidence: evidence, projection: 'staged', committedOnly: true });

    expect(args.map(({ name }) => name)).toEqual(['contract', 'target-evidence', 'committed-only', 'projection']);
    expect(args.at(-1)).toEqual({ name: 'projection', value: 'staged' });
  });

  it('renders nothing for the workspace projection', () => {
    expect(buildStartArguments({ targetEvidence: evidence, projection: 'workspace' })).toEqual(
      buildStartArguments({ targetEvidence: evidence }),
    );
  });
});

describe('buildStartArguments with an untracked declaration', () => {
  it('carries the scope, the expected inventory and every intended path', () => {
    const expectedInventory = 'sha256:ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff';
    expect(
      buildStartArguments({
        targetEvidence: evidence,
        untracked: { scope: 'select', expectedInventory, paths: ['a.ts', 'b c.ts'] },
      }),
    ).toEqual([
      { name: 'contract', value: 'rdd.review-integration/v2' },
      { name: 'target-evidence', value: evidence },
      { name: 'untracked-scope', value: 'select' },
      { name: 'expected-untracked-inventory', value: expectedInventory },
      { name: 'intended-untracked', value: 'a.ts' },
      { name: 'intended-untracked', value: 'b c.ts' },
    ]);
  });
});
