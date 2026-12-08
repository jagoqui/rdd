import { newRepository } from '#__test__/compose-review.harness.ts';
import { callReview, connect } from '#__test__/compose-server.fixture.ts';
import { emittedWires } from '#__test__/contract-emitted-wires.fixture.ts';

const advertisedSchemas = async (): Promise<Array<string>> => {
  const { capabilities } = await emittedWires();
  const { schemas } = capabilities;
  if (!Array.isArray(schemas) || !schemas.every((id) => typeof id === 'string')) {
    throw new TypeError('expected a list of schema ids');
  }
  return schemas;
};

const unservedIds = async (ids: ReadonlyArray<string>): Promise<Array<string>> => {
  const client = await connect(newRepository());
  const answers = await Promise.all(
    ids.map(async (id) => [id, await callReview(client, ['schema', `--name=${id}`])] as const),
  );
  return answers.filter(([, answer]) => answer.isError !== false).map(([id]) => id);
};

describe('the schemas advertised by capabilities', () => {
  it('are each served by the schema verb', async () => {
    expect(await unservedIds(await advertisedSchemas())).toEqual([]);
  });

  it('would flag an advertised id the schema verb does not serve', async () => {
    expect(await unservedIds(['rdd.review-invented/v9'])).toEqual(['rdd.review-invented/v9']);
  });
});
