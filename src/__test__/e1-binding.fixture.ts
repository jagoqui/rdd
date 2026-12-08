import { readRecord } from '#__test__/compose-review.harness.ts';
import { fieldOf, textValue } from '#__test__/e1-server.fixture.ts';

export const ACTOR = 'maintainer';

const targetIdentityOf = (worktree: string, lineage: string): string => {
  const state = fieldOf(readRecord(worktree, lineage), 'state');
  return textValue(fieldOf(state, 'target'), 'identity');
};

export const abandonBinding = (worktree: string, lineage: string, revision: string): string =>
  [
    'rdd.review-abandon-authorization/v2',
    `lineage=${lineage}`,
    `revision=${revision}`,
    `snapshot_identity=${targetIdentityOf(worktree, lineage)}`,
    'reason=operator_disposition',
    'captured_lens_results=',
    'findings_present=false',
    `actor=${ACTOR}`,
  ].join('\n');

export const abandonCommand = (lineage: string, revision: string, binding: string): ReadonlyArray<string> => [
  'abandon',
  `--lineage=${lineage}`,
  `--expected-revision=${revision}`,
  '--reason=operator_disposition',
  `--actor=${ACTOR}`,
  `--maintainer-authorization=${binding}`,
];
