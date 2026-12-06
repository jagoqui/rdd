import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import type { FreezeResult } from '#snapshot/application/freeze-current-changes/freeze-current-changes.model.ts';
import { freezeCurrentChanges } from '#snapshot/application/freeze-current-changes/freeze-current-changes.use-case.ts';
import type { RepositoryFs } from '#snapshot/application/ports/repository-fs.port.ts';
import { createLatencyRepositoryFs } from '#snapshot/infrastructure/latency-repository-fs/latency-repository-fs.adapter.ts';
import { createNodeRepositoryFs } from '#snapshot/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';
import { oracleFreeze } from '#testing/fixtures/git-oracle/oracle-freeze.fixture.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';

type IndexStat = 'fresh' | 'stale';

interface FsSetup {
  readonly fs: RepositoryFs;
  readonly stateFs: RepositoryFs;
  readonly calls: () => number;
}

interface Row {
  readonly config: string;
  readonly stat: IndexStat;
  readonly ms: ReadonlyArray<number>;
  readonly calls: number;
  readonly result: FreezeResult;
}

const SYNTHETIC_CHANGES = 30;
const EDITABLE = /\.(go|md|ts|json|ya?ml|sh)$/;

const cliArgs = process.argv.slice(2);
const { values, positionals } = parseArgs({
  args: cliArgs[0] === '--' ? cliArgs.slice(1) : cliArgs,
  allowPositionals: true,
  options: { 'latency-ms': { type: 'string', default: '5' }, runs: { type: 'string', default: '5' } },
});
const source = resolve(positionals[0] ?? 'assets/gentle-ai');
const latencyMs = Number(values['latency-ms']);
const runs = Number(values.runs);
const sandbox = createGitSandbox();

const prepare = (stat: IndexStat): string => {
  const copy = join(sandbox.makeTempDir('rdd-bench-'), 'repo');
  cpSync(source, copy, { recursive: true, verbatimSymlinks: true });
  const tracked = sandbox
    .git(copy, ['ls-files', '-z'])
    .split('\0')
    .filter((path) => EDITABLE.test(path));
  const step = Math.max(1, Math.floor(tracked.length / SYNTHETIC_CHANGES));
  const edited = tracked.filter((_, index) => index % step === 0).slice(0, SYNTHETIC_CHANGES);
  for (const [change, trackedPath] of edited.entries()) {
    const path = join(copy, trackedPath);
    writeFileSync(path, `${readFileSync(path, 'utf8')}\n// rdd synthetic change ${change}\n`);
  }
  if (stat === 'fresh') {
    try {
      sandbox.git(copy, ['update-index', '-q', '--refresh']);
    } catch {
      console.info('[bench] update-index --refresh reported the modified paths (expected)');
    }
  }
  return copy;
};

const fsSetups = (node: RepositoryFs): Record<string, () => FsSetup> => ({
  local: () => ({ fs: node, stateFs: node, calls: () => 0 }),
  'gateway-mirror': () => {
    const remote = createLatencyRepositoryFs(node, { latencyMs });
    return { fs: node, stateFs: remote, calls: () => remote.stats().calls };
  },
  'remote-fs': () => {
    const remote = createLatencyRepositoryFs(node, { latencyMs });
    return { fs: remote, stateFs: remote, calls: () => remote.stats().calls };
  },
});

const measure = async (copy: string, config: string, stat: IndexStat, setup: () => FsSetup): Promise<Row> => {
  const ms: Array<number> = [];
  let last: { result: FreezeResult; calls: number } | undefined;
  for (let run = 0; run < runs; run += 1) {
    rmSync(join(copy, '.git', 'rdd'), { recursive: true, force: true });
    const { fs, stateFs, calls } = setup();
    const start = performance.now();
    const result = await freezeCurrentChanges(createRepositoryPorts({ fs, stateFs }), { worktree: copy });
    ms.push(performance.now() - start);
    last = { result, calls: calls() };
  }
  if (last === undefined) {
    throw new Error('--runs must be at least 1');
  }
  return { config, stat, ms, calls: last.calls, result: last.result };
};

const percentile = (samples: ReadonlyArray<number>, p: number): number => {
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted.at(Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)) ?? Number.NaN;
};

const run = async (): Promise<void> => {
  const rows: Array<Row> = [];
  for (const stat of ['fresh', 'stale'] as const) {
    const copy = prepare(stat);
    for (const [config, setup] of Object.entries(fsSetups(createNodeRepositoryFs()))) {
      rows.push(await measure(copy, config, stat, setup));
    }
    const oracle = oracleFreeze(sandbox, copy);
    const sameStat = rows.filter((row) => row.stat === stat);
    const identity = sameStat[0]?.result.identity;
    const matches = sameStat.every(
      (row) => row.result.identity === identity && row.result.candidateTree === oracle.candidateTree,
    );
    console.info(
      `[${stat}] oracle candidate ${oracle.candidateTree}, ${oracle.paths.length} paths; every config matches the oracle tree and shares one identity: ${matches}`,
    );
  }

  const files = sandbox.git(source, ['ls-files']).split('\n').filter(Boolean).length;
  console.info(`\nsource: ${source} (${files} tracked files), latency ${latencyMs} ms per call, ${runs} runs\n`);
  console.info('| config | index stat | p50 ms | p95 ms | remote calls | rehashed | objects written |');
  console.info('|---|---|---|---|---|---|---|');
  for (const row of rows) {
    const { rehashed, objectsWritten } = row.result.stats;
    console.info(
      `| ${row.config} | ${row.stat} | ${percentile(row.ms, 50).toFixed(0)} | ${percentile(row.ms, 95).toFixed(0)} | ${row.calls} | ${rehashed} | ${objectsWritten} |`,
    );
  }
};

try {
  await run();
} finally {
  sandbox.cleanup();
}
