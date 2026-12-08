import { describeJsonCensus } from '#review-capture/domain/lens-result/describe-json-census/describe-json-census.ts';

const census = (overrides: Partial<Parameters<typeof describeJsonCensus>[0]> = {}) => ({
  objectsOpened: 0,
  objectsClosed: 0,
  arraysOpened: 0,
  arraysClosed: 0,
  lastStructuralEnd: 0,
  ...overrides,
});

describe('describeJsonCensus', () => {
  it('names the missing object start with the payload length', () => {
    expect(describeJsonCensus(census(), 54)).toBe('no object start was found in 54 characters');
  });

  it('pluralizes the open and closed counts and names where the scan ended', () => {
    expect(
      describeJsonCensus(
        census({ objectsOpened: 2, objectsClosed: 0, arraysOpened: 2, arraysClosed: 0, lastStructuralEnd: 42 }),
        60,
      ),
    ).toBe('2 objects opened, 0 closed; 2 arrays opened, 0 closed; scan ended at offset 42');
  });

  it('uses the singular for one object and one array', () => {
    expect(
      describeJsonCensus(
        census({ objectsOpened: 1, objectsClosed: 0, arraysOpened: 1, arraysClosed: 1, lastStructuralEnd: 7 }),
        9,
      ),
    ).toBe('1 object opened, 0 closed; 1 array opened, 1 closed; scan ended at offset 7');
  });
});
