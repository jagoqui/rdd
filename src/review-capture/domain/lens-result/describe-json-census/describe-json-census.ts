import type { JsonCensus } from '#review-capture/domain/lens-result/lens-result.model.ts';

const pluralCount = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? '' : 's'}`;

export const describeJsonCensus = (census: JsonCensus, length: number): string => {
  if (census.objectsOpened === 0) {
    return `no object start was found in ${length} characters`;
  }
  return `${pluralCount(census.objectsOpened, 'object')} opened, ${census.objectsClosed} closed; ${pluralCount(
    census.arraysOpened,
    'array',
  )} opened, ${census.arraysClosed} closed; scan ended at offset ${census.lastStructuralEnd}`;
};
