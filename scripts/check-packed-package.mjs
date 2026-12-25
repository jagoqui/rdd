import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const ALLOWED_PATH = /^package\/(?:package\.json|README\.md|CHANGELOG\.md|LICENSE|dist\/.+)$/u;
const SECRET_PATTERNS = [
  /gh[pousr]_[A-Za-z0-9]{36,}/u,
  /github_pat_[A-Za-z0-9_]{20,}/u,
  /npm_[A-Za-z0-9]{36}/u,
  /AKIA[0-9A-Z]{16}/u,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/u,
];

export const findProblems = (entries) =>
  entries.flatMap(({ path, content }) => [
    ...(ALLOWED_PATH.test(path) ? [] : [`${path}: not part of the published files (ENG-RELEASE-006)`]),
    ...(SECRET_PATTERNS.some((pattern) => pattern.test(content)) ? [`${path}: looks like a secret (ENG-SEC-007)`] : []),
  ]);

const run = (command, args, cwd) =>
  execFileSync(command, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

const readEntries = (directory) =>
  readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const absolute = join(entry.parentPath, entry.name);
      return {
        path: absolute
          .slice(directory.length + 1)
          .split('\\')
          .join('/'),
        content: readFileSync(absolute, 'utf8'),
      };
    });

const main = () => {
  const expected = JSON.parse(readFileSync('package.json', 'utf8')).version;
  const scratch = mkdtempSync(join(tmpdir(), 'rdd-pack-'));
  try {
    run('pnpm', ['pack', '--pack-destination', scratch], '.');
    const tarball = join(scratch, readdirSync(scratch).find((name) => name.endsWith('.tgz')) ?? '');
    run('tar', ['-xzf', tarball, '-C', scratch], '.');
    const problems = findProblems(
      readEntries(join(scratch, 'package')).map((entry) => ({ ...entry, path: `package/${entry.path}` })),
    );
    const launchers = [
      ['npx', ['--yes', '--package', tarball, 'rdd-mcp', '--version']],
      ['pnpm', ['dlx', '--package', tarball, 'rdd-mcp', '--version']],
    ];
    for (const [command, args] of launchers) {
      const version = run(command, args, scratch).trim();
      if (version !== expected) {
        problems.push(`${command} ${args[0]} printed "${version}", expected "${expected}" (ENG-RELEASE-004)`);
      }
    }
    for (const problem of problems) {
      console.error(problem);
    }
    process.exitCode = problems.length === 0 ? 0 : 1;
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main();
}
