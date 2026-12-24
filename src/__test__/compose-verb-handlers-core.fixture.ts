import { Ajv2020 } from 'ajv/dist/2020.js';

import { REVIEWER_ENV, sandbox } from '#__test__/compose-review.harness.ts';
import { withRepositorySelector } from '#compose-repository-selector.ts';
import { createCoreVerbHandlers } from '#compose-verb-handlers-core.ts';
import { PUBLISHED_SCHEMAS } from '#compose-verb-handlers-core-schemas.constants.ts';
import type { VerbHandler, VerbHandlers, VerbResult } from '#review-command/application/ports/verb-handlers.port.ts';
import { runReviewCommand } from '#review-command/application/run-review-command/run-review-command.use-case.ts';
import { createNodeExclusiveFileWriter } from '#shared/infrastructure/node-exclusive-file-writer/node-exclusive-file-writer.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';

export { sandbox };

const clock = { now: () => new Date('2026-12-06T10:00:00.000Z') };

export const IDENTITY = {
  packageName: 'rdd-mcp',
  packageVersion: '0.0.0',
  releaseChannel: 'prerelease',
  buildId: `sha256:${'a'.repeat(64)}`,
  executableSha256: `sha256:${'b'.repeat(64)}`,
  consentChannel: 'relay',
} as const;

const notCore: VerbHandler = async () => {
  throw new TypeError('not a core verb');
};

const ajv = new Ajv2020({ strict: true, allErrors: true });

export const optionsFor = (
  worktree: string,
  env: Readonly<Record<string, string | undefined>> = REVIEWER_ENV,
  allowRoots?: ReadonlyArray<string>,
) => ({
  ...(allowRoots === undefined ? {} : { allowRoots }),
  fs: createNodeRepositoryFs(),
  writer: createNodeExclusiveFileWriter(),
  env,
  homeDir: sandbox.makeTempDir('rdd-home-'),
  worktree,
  clock,
  identity: IDENTITY,
});

export const verbHandlersFor = (
  worktree: string,
  env: Readonly<Record<string, string | undefined>> = REVIEWER_ENV,
  allowRoots?: ReadonlyArray<string>,
): VerbHandlers => ({
  ...createCoreVerbHandlers(optionsFor(worktree, env, allowRoots)),
  'capture-result': notCore,
  'capture-refuter': notCore,
  'capture-correction-plan': notCore,
  'capture-validation': notCore,
  'capture-unachievable': notCore,
});

export const field = (body: object, key: string): unknown => (key in body ? Reflect.get(body, key) : undefined);

export const stringField = (body: object, key: string): string => {
  const value = field(body, key);
  if (typeof value !== 'string') {
    throw new TypeError(`expected a string field ${key}`);
  }
  return value;
};

const assertSchemaValid = (body: object): void => {
  const id = field(body, 'schema');
  const schema = typeof id === 'string' ? PUBLISHED_SCHEMAS.get(id) : undefined;
  expect(schema, `no published schema for ${String(id)}`).toBeDefined();
  const validate =
    ajv.getSchema(String(id)) ??
    (schema === undefined ? undefined : ajv.addSchema(schema, String(id)).getSchema(String(id)));
  expect(validate?.(body), JSON.stringify(validate?.errors)).toBe(true);
};

export const run = async (
  worktree: string,
  command: ReadonlyArray<string>,
  env: Readonly<Record<string, string | undefined>> = REVIEWER_ENV,
  allowRoots?: ReadonlyArray<string>,
): Promise<VerbResult> => {
  const result = await runReviewCommand(verbHandlersFor(worktree, env, allowRoots), command);
  if (typeof field(result.body, 'schema') === 'string') {
    assertSchemaValid(result.body);
  }
  return result;
};

// The same table behind the `--repository` selector, the way the server composes it.
export const runSelecting = async (
  worktree: string,
  allowRoots: ReadonlyArray<string>,
  command: ReadonlyArray<string>,
): Promise<VerbResult> =>
  runReviewCommand(
    withRepositorySelector((root) => verbHandlersFor(root), { worktree, allowRoots }),
    command,
  );

export const tokensOf = (wire: object): ReadonlyArray<string> => {
  const transition = field(wire, 'next_transition');
  const args = typeof transition === 'object' && transition !== null ? field(transition, 'arguments') : undefined;
  return Array.isArray(args) ? args.map((entry) => stringField(entry, 'token')) : [];
};
