import { newRepository } from '#__test__/compose-review.harness.ts';
import { callReview, connect } from '#__test__/compose-server.fixture.ts';
import { emittedWires } from '#__test__/contract-emitted-wires.fixture.ts';
import unemittedTable from '#__test__/contract-unemitted-schemas.json' with { type: 'json' };

const advertisedSchemas = async (): Promise<Array<string>> => {
  const { capabilities } = await emittedWires();
  const { schemas } = capabilities;
  if (!Array.isArray(schemas) || !schemas.every((id) => typeof id === 'string')) {
    throw new TypeError('expected a list of schema ids');
  }
  return schemas;
};

const resolvableIds = async (ids: ReadonlyArray<string>): Promise<Array<string>> => {
  const client = await connect(newRepository());
  const answers = await Promise.all(
    ids.map(async (id) => [id, await callReview(client, ['schema', `--name=${id}`])] as const),
  );
  return answers.filter(([, answer]) => answer.isError === false).map(([id]) => id);
};

describe('the schemas advertised by capabilities', () => {
  it('are each served by the schema verb or listed as unemitted with a reason', async () => {
    const advertised = await advertisedSchemas();
    const served = new Set(await resolvableIds(advertised));
    const listed = new Set(unemittedTable.unemitted.map(({ id }) => id));

    expect(advertised.filter((id) => !served.has(id) && !listed.has(id))).toEqual([]);
  });

  it('list as unemitted only ids that are advertised and not served', async () => {
    const advertised = await advertisedSchemas();
    const served = new Set(await resolvableIds(advertised));

    const stale = unemittedTable.unemitted
      .map(({ id }) => id)
      .filter((id) => !advertised.includes(id) || served.has(id));

    expect(stale).toEqual([]);
  });

  it('carry a one-line reason for every unemitted id', () => {
    const unreasoned = unemittedTable.unemitted.filter(({ reason }) => reason.trim() === '' || reason.includes('\n'));

    expect(unreasoned).toEqual([]);
  });

  it('would flag an advertised id that is neither served nor listed', async () => {
    const served = new Set(await resolvableIds(['rdd.review-invented/v9']));
    const listed = new Set(unemittedTable.unemitted.map(({ id }) => id));

    expect(['rdd.review-invented/v9'].filter((id) => !served.has(id) && !listed.has(id))).toEqual([
      'rdd.review-invented/v9',
    ]);
  });
});
