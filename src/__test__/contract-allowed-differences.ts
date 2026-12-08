import type { AllowedTable, Verdict } from '#__test__/contract-allowed-differences.model.ts';

const listedFor = (table: AllowedTable, fixture: string): Array<string> =>
  table.groups.filter((group) => group.fixtures.includes(fixture)).flatMap((group) => [...group.differences]);

// `unlisted` differences are not in the table; `stale` entries are in the table but no longer differ.
export const judgeDifferences = (table: AllowedTable, fixture: string, observed: ReadonlyArray<string>): Verdict => {
  const listed = new Set(listedFor(table, fixture));
  const seen = new Set(observed);
  return {
    unlisted: observed.filter((line) => !listed.has(line)),
    stale: [...listed].filter((line) => !seen.has(line)),
  };
};

export const tableProblems = (table: AllowedTable, knownFixtures: ReadonlyArray<string>): Array<string> =>
  table.groups.flatMap((group) => [
    ...(group.reason.trim() === '' || group.reason.includes('\n') ? [`reason is not one line: ${group.reason}`] : []),
    ...(group.fixtures.length === 0 ? [`no fixture for: ${group.reason}`] : []),
    ...group.fixtures.filter((name) => !knownFixtures.includes(name)).map((name) => `unknown fixture ${name}`),
    ...(group.differences.length === 0 ? [`no difference for: ${group.reason}`] : []),
  ]);
