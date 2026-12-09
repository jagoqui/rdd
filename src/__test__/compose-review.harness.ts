import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { Ajv2020 } from 'ajv/dist/2020.js';

import { createAbandonPorts } from '#compose-abandon.ts';
import { createAcknowledgePorts } from '#compose-acknowledge.ts';
import { createInvalidatePorts } from '#compose-invalidate.ts';
import { createReviewPorts } from '#compose-review.ts';
import consentSchema from '#consent/domain/consent-envelope/rdd-review-integration-consent-v3.schema.json' with {
  type: 'json',
};
import { runModeCommand } from '#mode/application/run-mode-command/run-mode-command.use-case.ts';
import { createLocalModePorts } from '#mode/infrastructure/local-mode-ports/create-local-mode-ports.ts';
import { abandonLineage } from '#review-abandon/application/abandon-lineage/abandon-lineage.use-case.ts';
import { acknowledgeApproved } from '#review-acknowledge/application/acknowledge-approved/acknowledge-approved.use-case.ts';
import { invalidatePristine } from '#review-invalidate/application/invalidate-pristine/invalidate-pristine.use-case.ts';
import { boundStatus } from '#review-start/application/bound-status/bound-status.use-case.ts';
import { startReview } from '#review-start/application/start-review/start-review.use-case.ts';
import { statusPreflight } from '#review-start/application/status-preflight/status-preflight.use-case.ts';
import startSchema from '#review-start/domain/start-result/rdd-review-integration-start-v4.schema.json' with {
  type: 'json',
};
import statusSchema from '#review-start/domain/start-result/rdd-review-status.schema.json' with { type: 'json' };
import { createNodeExclusiveFileWriter } from '#shared/infrastructure/node-exclusive-file-writer/node-exclusive-file-writer.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';

export const sandbox = createGitSandbox();

const ajv = new Ajv2020({ strict: true, allErrors: true });
const validators = new Map([
  ['rdd.review-status/v1', ajv.compile(statusSchema)],
  ['rdd.review-integration.start/v4', ajv.compile(startSchema)],
  ['rdd.review-integration.consent/v3', ajv.compile(consentSchema)],
]);
const clock = { now: () => new Date('2026-12-06T10:00:00.000Z') };

export const write = (worktree: string, path: string, text: string): void => {
  mkdirSync(dirname(join(worktree, path)), { recursive: true });
  writeFileSync(join(worktree, path), text);
};

export const newRepository = (): string => {
  const worktree = sandbox.initRepo(join(sandbox.makeTempDir('rdd-review-'), 'repo'));
  write(worktree, 'src/a.ts', 'export const a = 1;\n');
  write(worktree, 'docs/readme.md', '# readme\n');
  sandbox.commitAll(worktree, 'initial');
  return worktree;
};

export const check = (wire: { readonly schema: string }): void => {
  const validate = validators.get(wire.schema);
  expect(validate?.(wire), JSON.stringify(validate?.errors)).toBe(true);
};

export const REVIEWER_ENV = {
  RDD_REVIEWER_BASE_URL: 'https://api.example.com/v1',
  RDD_REVIEWER_MODEL: 'review-model',
  RDD_REVIEWER_API_KEY: 'sk-test-key',
} as const;

const portsFor = (worktree: string, env: Readonly<Record<string, string | undefined>> = REVIEWER_ENV) =>
  createReviewPorts({
    fs: createNodeRepositoryFs(),
    writer: createNodeExclusiveFileWriter(),
    env,
    homeDir: sandbox.makeTempDir('rdd-home-'),
    worktree,
    clock,
  });

export const start = async (
  worktree: string,
  request: Parameters<typeof startReview>[1] = {},
  env?: Readonly<Record<string, string | undefined>>,
) => {
  const wire = await startReview(await portsFor(worktree, env), request);
  check(wire);
  return wire;
};

export const preflight = async (worktree: string, request: Parameters<typeof statusPreflight>[1] = {}) => {
  const wire = await statusPreflight(await portsFor(worktree), request);
  check(wire);
  return wire;
};

export const bound = async (worktree: string, request: Parameters<typeof boundStatus>[1]) => {
  const wire = await boundStatus(await portsFor(worktree), request);
  check(wire);
  return wire;
};

export const acknowledge = async (worktree: string, request: Parameters<typeof acknowledgeApproved>[1]) =>
  acknowledgeApproved(
    await createAcknowledgePorts({
      fs: createNodeRepositoryFs(),
      writer: createNodeExclusiveFileWriter(),
      env: {},
      homeDir: sandbox.makeTempDir('rdd-home-'),
      worktree,
      clock,
    }),
    request,
  );

export const invalidate = async (worktree: string, request: Parameters<typeof invalidatePristine>[1]) =>
  invalidatePristine(
    await createInvalidatePorts({
      fs: createNodeRepositoryFs(),
      writer: createNodeExclusiveFileWriter(),
      env: {},
      homeDir: sandbox.makeTempDir('rdd-home-'),
      worktree,
      clock,
    }),
    request,
  );

export const abandon = async (worktree: string, request: Parameters<typeof abandonLineage>[1]) =>
  abandonLineage(
    await createAbandonPorts({
      fs: createNodeRepositoryFs(),
      writer: createNodeExclusiveFileWriter(),
      env: {},
      homeDir: sandbox.makeTempDir('rdd-home-'),
      worktree,
      clock,
    }),
    request,
  );

export const disableClone = async (worktree: string): Promise<void> => {
  const ports = createLocalModePorts({
    fs: createNodeRepositoryFs(),
    writer: createNodeExclusiveFileWriter(),
    env: {},
    homeDir: sandbox.makeTempDir('rdd-home-'),
    clock,
  });
  await runModeCommand(ports, worktree, { action: 'disable', scope: 'clone' });
};

export const transactionsDir = (worktree: string): string =>
  join(sandbox.gitCommonDir(worktree), 'rdd', 'review-transactions');

export const readRecord = (worktree: string, lineage: string): unknown =>
  JSON.parse(readFileSync(join(transactionsDir(worktree), 'v2', lineage, 'review-state.json'), 'utf8'));

export const writeConsumptionFact = (worktree: string, identity: string): void => {
  // Production keys the fact by the native real path; git prints `D:/x` on Windows.
  const root = realpathSync.native(sandbox.git(worktree, ['rev-parse', '--show-toplevel']).trim());
  const repository = `sha256:${createHash('sha256').update(root).digest('hex')}`;
  const key = createHash('sha256').update(`${repository}\n${identity}`).digest('hex');
  write(
    join(transactionsDir(worktree), 'terminal-consumption', 'v1'),
    `${key}.json`,
    JSON.stringify({
      schema: 'rdd.review-terminal-consumption/v1',
      repository,
      target: identity,
      lineage: 'burned-one',
    }),
  );
};

export const field = (wire: object, key: string): unknown => (key in wire ? Reflect.get(wire, key) : undefined);

export const stringField = (wire: object, key: string): string => {
  const value = field(wire, key);
  if (typeof value !== 'string') {
    throw new TypeError(`expected a string field ${key}`);
  }
  return value;
};

export const argumentValue = (wire: object, name: string): string => {
  const transition = field(wire, 'next_transition');
  const args = typeof transition === 'object' && transition !== null ? field(transition, 'arguments') : undefined;
  const found = Array.isArray(args) ? args.find((entry) => field(entry, 'name') === name) : undefined;
  return found === undefined ? '' : stringField(found, 'value');
};
