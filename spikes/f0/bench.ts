// F0 latency measurement (PRD §16, Q11). Not a test: prints a table.
//
// Usage: node spikes/f0/bench.ts [source-repo] [--latency-ms 5] [--runs 5]
//
// The source repository is copied to a scratch directory (never modified),
// 30 tracked text files get a synthetic edit, and the freeze runs under:
//   local          reads and <ns>/ writes on the local disk
//   gateway-mirror reads from a local mirror, <ns>/ writes over the latency FS
//   remote-fs      every call over the latency FS (old remote-FS model)
// each with "fresh" index stat data and "stale" stat data (a mirror copy whose
// inode/ctime never match the user's index, forcing a full rehash).
// The git binary is used only to prepare the copy and as the oracle.
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { createLatencyFs } from '../../src/adapters/fs/latency-fs.ts';
import { createNodeFs } from '../../src/adapters/fs/node-fs.ts';
import { freezeCurrentChanges, type FreezeResult } from '../../src/git/freeze.ts';
import type { RepositoryFs } from '../../src/ports/repository-fs.ts';
import { git, makeTempDir, oracleFreeze, removeScratch } from '../../test/support/git-fixture.ts';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { 'latency-ms': { type: 'string', default: '5' }, runs: { type: 'string', default: '5' } },
});
const source = resolve(positionals[0] ?? 'assets/gentle-ai');
const latencyMs = Number(values['latency-ms']);
const runs = Number(values.runs);

function prepare(stat: 'fresh' | 'stale'): string {
  const copy = join(makeTempDir('rdd-f0-bench-'), 'repo');
  cpSync(source, copy, { recursive: true, verbatimSymlinks: true });
  const tracked = git(copy, ['ls-files', '-z']).split('\0').filter((path) => /\.(go|md|ts|json|ya?ml|sh)$/.test(path));
  const step = Math.max(1, Math.floor(tracked.length / 30));
  for (let i = 0; i < 30; i += 1) {
    const path = join(copy, tracked[i * step]!);
    writeFileSync(path, readFileSync(path, 'utf8') + `\n// rdd f0 synthetic change ${i}\n`);
  }
  if (stat === 'fresh') {
    try {
      git(copy, ['update-index', '-q', '--refresh']);
    } catch {
      // exit 1 only reports the 30 modified paths
    }
  }
  return copy;
}

interface Row {
  config: string;
  stat: string;
  ms: number[];
  calls: number;
  rehashed: number;
  written: number;
  identity: string;
  candidateTree: string;
}

async function measure(copy: string, config: string, make: () => { fs: RepositoryFs; stateFs: RepositoryFs; calls: () => number }): Promise<Omit<Row, 'stat'>> {
  const ms: number[] = [];
  let last: FreezeResult | undefined;
  let calls = 0;
  for (let run = 0; run < runs; run += 1) {
    rmSync(join(copy, '.git', 'rdd'), { recursive: true, force: true });
    const { fs, stateFs, calls: count } = make();
    const start = performance.now();
    last = await freezeCurrentChanges({ worktree: copy, fs, stateFs });
    ms.push(performance.now() - start);
    calls = count();
  }
  return { config, ms, calls, rehashed: last!.stats.rehashed, written: last!.stats.objectsWritten, identity: last!.identity, candidateTree: last!.candidateTree };
}

const percentile = (values: number[], p: number): number => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)]!;
};

const rows: Row[] = [];
for (const stat of ['fresh', 'stale'] as const) {
  const copy = prepare(stat);
  const node = createNodeFs();
  const configs = {
    local: () => ({ fs: node, stateFs: node, calls: () => 0 }),
    'gateway-mirror': () => {
      const remote = createLatencyFs(node, { latencyMs });
      return { fs: node, stateFs: remote, calls: () => remote.stats().calls };
    },
    'remote-fs': () => {
      const remote = createLatencyFs(node, { latencyMs });
      return { fs: remote, stateFs: remote, calls: () => remote.stats().calls };
    },
  };
  for (const [name, make] of Object.entries(configs)) {
    rows.push({ stat, ...(await measure(copy, name, make)) });
  }
  const oracle = oracleFreeze(copy);
  const ours = rows[rows.length - 1]!;
  const same = rows.filter((row) => row.stat === stat).every((row) => row.identity === ours.identity && row.candidateTree === oracle.candidateTree);
  console.log(`[${stat}] oracle candidate ${oracle.candidateTree}, ${oracle.paths.length} paths; every config matches the oracle tree and shares one identity: ${same}`);
}

const files = git(source, ['ls-files']).split('\n').filter(Boolean).length;
console.log(`\nsource: ${source} (${files} tracked files), latency ${latencyMs} ms per call, ${runs} runs\n`);
console.log('| config | index stat | p50 ms | p95 ms | remote calls | rehashed | objects written |');
console.log('|---|---|---|---|---|---|---|');
for (const row of rows) {
  console.log(`| ${row.config} | ${row.stat} | ${percentile(row.ms, 50).toFixed(0)} | ${percentile(row.ms, 95).toFixed(0)} | ${row.calls} | ${row.rehashed} | ${row.written} |`);
}
removeScratch();
