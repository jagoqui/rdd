import { judgeDifferences } from '#__test__/contract-allowed-differences.ts';
import { loadFixture } from '#__test__/contract-reference-bundle.fixture.ts';
import { differencesBetween } from '#__test__/contract-shape-diff.ts';
import { observedDifferences, surfaceNamed } from '#__test__/contract-surfaces.ts';

const consent = surfaceNamed('consent');

const fixtureAsRecord = (name: string): Record<string, unknown> => {
  const fixture = loadFixture(name);
  if (typeof fixture !== 'object' || fixture === null) {
    throw new TypeError(`fixture ${name} is not an object`);
  }
  return { ...fixture };
};

const withField = (copy: Record<string, unknown>, key: string, value: unknown): Record<string, unknown> => ({
  ...copy,
  [key]: value,
});

const verdictFor = async (fixtureName: string, mutate: (copy: Record<string, unknown>) => Record<string, unknown>) => {
  const observed = await observedDifferences(consent, mutate(fixtureAsRecord(fixtureName)));
  return judgeDifferences(consent.table, fixtureName, observed);
};

describe('the allowed-differences check', () => {
  it('fails on a difference the table does not list', async () => {
    const verdict = await verdictFor('consent-v3', (copy) => withField(copy, 'surprise_field', 1));

    expect(verdict.unlisted).toEqual(['missing surprise_field']);
    expect(verdict.stale).toEqual([]);
  });

  it('fails on a value change the table does not list', async () => {
    const verdict = await verdictFor('consent-v3', (copy) => withField(copy, 'risk_level', 'medium'));

    expect(verdict.unlisted).toEqual(['risk_level +high', 'risk_level -medium']);
  });

  it('fails on a table entry that no longer differs', async () => {
    const verdict = await verdictFor('consent', (copy) => ({ ...copy, schema: 'rdd.review-integration.consent/v3' }));

    expect(verdict.stale).toEqual([
      'schema +rdd.review-integration.consent/v3',
      'schema -rdd.review-integration.consent/v2',
    ]);
    expect(verdict.unlisted).toEqual([]);
  });

  it('fails on a key the fixture has and the emitted wire lacks', async () => {
    const verdict = await verdictFor('consent-v3', (copy) => withField(copy, 'extra_wire_key', true));

    expect(verdict.unlisted).toEqual(['missing extra_wire_key']);
  });
});

describe('differencesBetween', () => {
  it('reports missing and extra keys once at the topmost path', () => {
    expect(differencesBetween({ a: { b: 1 }, c: 1 }, { d: { e: 1 }, c: 1 })).toEqual(['extra d', 'missing a']);
  });

  it('reports value differences by token and merges array elements', () => {
    expect(differencesBetween({ list: ['x', 'y'] }, { list: ['y', 'z'] })).toEqual(['list[] +z', 'list[] -x']);
  });

  it('treats digests as one token and an opaque path as any value', () => {
    const left = { id: `sha256:${'a'.repeat(64)}`, name: 'one' };
    const right = { id: `sha256:${'b'.repeat(64)}`, name: 'two' };

    expect(differencesBetween(left, right, { opaque: ['name'] })).toEqual([]);
  });

  it('tells an empty array from an absent one', () => {
    expect(differencesBetween({ items: [] }, { other: 1 })).toEqual(['extra other', 'missing items']);
    expect(differencesBetween({ items: [] }, { items: [1] })).toEqual(['extra items[]', 'items -[]']);
  });
});
