import { judgeDifferences, tableProblems } from '#__test__/contract-allowed-differences.ts';
import knownInvalid from '#__test__/contract-known-invalid-fixtures.json' with { type: 'json' };
import { FIXTURE_NAMES, loadFixture, validatorOf } from '#__test__/contract-reference-bundle.fixture.ts';
import { observedDifferences, SURFACES, surfaceNamed } from '#__test__/contract-surfaces.ts';

const invalidNames = knownInvalid.fixtures.map(({ name }) => name);
const validNames = FIXTURE_NAMES.filter((name) => !invalidNames.includes(name));
const fixtureCases = SURFACES.flatMap(({ name, fixtures }) => fixtures.map((fixture) => [name, fixture] as const));

describe('the reference fixtures against their reference schemas', () => {
  it('covers every fixture of the bundle with a surface', () => {
    expect(fixtureCases.map(([, fixture]) => fixture).sort()).toEqual([...FIXTURE_NAMES]);
  });

  it.each(validNames)('validates %s', (name) => {
    const validate = validatorOf(name);

    expect(validate(loadFixture(name)), JSON.stringify(validate.errors)).toBe(true);
  });

  it.each(knownInvalid.fixtures)(
    'keeps $name invalid for its recorded reason: $reason',
    ({ name, missingProperty }) => {
      const validate = validatorOf(name);

      expect(validate(loadFixture(name))).toBe(false);
      expect(validate.errors?.map(({ params }) => Reflect.get(params, 'missingProperty'))).toContain(missingProperty);
    },
  );
});

describe('the allowed-differences tables', () => {
  it.each(SURFACES)('are well formed for $name', ({ table, fixtures }) => {
    expect(tableProblems(table, fixtures)).toEqual([]);
  });
});

describe('what the server emits against the reference fixtures', () => {
  it.each(fixtureCases)('differs from %s fixture %s only as the table allows', async (surfaceName, fixture) => {
    const surface = surfaceNamed(surfaceName);
    const observed = await observedDifferences(surface, loadFixture(fixture));

    expect(judgeDifferences(surface.table, fixture, observed)).toEqual({ unlisted: [], stale: [] });
  });
});
