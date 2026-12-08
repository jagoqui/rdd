export const mapInBatches = async <Item, Result>(
  items: ReadonlyArray<Item>,
  batchSize: number,
  map: (item: Item) => Promise<Result>,
): Promise<Array<Result>> => {
  const batches = Array.from({ length: Math.ceil(items.length / batchSize) }, (_unused, index) =>
    items.slice(index * batchSize, (index + 1) * batchSize),
  );
  return batches.reduce<Promise<Array<Result>>>(
    async (previous, batch) => [...(await previous), ...(await Promise.all(batch.map(map)))],
    Promise.resolve([]),
  );
};
