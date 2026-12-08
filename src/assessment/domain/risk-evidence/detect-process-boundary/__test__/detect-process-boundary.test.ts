import { detectProcessBoundary } from '#assessment/domain/risk-evidence/detect-process-boundary/detect-process-boundary.ts';
import { isCommentOnlySourceLine } from '#assessment/domain/risk-evidence/is-comment-only-source-line/is-comment-only-source-line.ts';
import { isContentScanEligiblePath } from '#assessment/domain/risk-evidence/is-content-scan-eligible-path/is-content-scan-eligible-path.ts';
import { isTestRiskPath } from '#assessment/domain/risk-evidence/is-test-risk-path/is-test-risk-path.ts';
import type { RiskReason } from '#assessment/domain/risk-reason/risk-reason.model.ts';

vi.mock('#assessment/domain/risk-evidence/is-comment-only-source-line/is-comment-only-source-line.ts');
vi.mock('#assessment/domain/risk-evidence/is-content-scan-eligible-path/is-content-scan-eligible-path.ts');
vi.mock('#assessment/domain/risk-evidence/is-test-risk-path/is-test-risk-path.ts');

const boundary = (path: string): RiskReason => ({ code: 'process_boundary', signal: 'shell_process', path });
const scan = (path: string, addedLines: ReadonlyArray<string>, hasInterpreterDirective = false) =>
  detectProcessBoundary({ path, addedLines, hasInterpreterDirective });

const SPAWN_LINES = [
  'exec(command)',
  'func run() { exec(command) }',
  'import subprocess',
  'subprocess.run(argv)',
  "require('child_process')",
  'execute_process(COMMAND ls)',
  'Exec(command);',
  'EXEC(cmd)',
  'exec "$@"',
  'exec',
  '*cmd = *exec.Command("sh")',
  'var run = exec // spawns',
  "let i = 1; execSync('ls')",
  'Runtime.getRuntime().exec(cmd)',
  'new ProcessBuilder(args)',
  'os.system("ls")',
  'os.execl(path)',
  'os.execv(path, args)',
  'os.execvp(path, args)',
  'os.execve(path, args, env)',
  'os.execlp(path)',
  'posix_spawn(&pid, path)',
  'proc_open($cmd)',
  'shell_exec($cmd)',
  'passthru($cmd)',
  'popen(c, "r")',
  'Process.Start(info)',
  '#define OPEN(c) popen(c, "r")',
  '-exec',
];

const NON_SPAWN_LINES = [
  'db.Exec(query)',
  'stmt.Exec()',
  'const match = /re/.exec(text);',
  'return subprocessing.run(argv)',
  'return executor.run(command)',
  'def subprocess_helper(value):',
  'my_exec(command)',
  'exec_path = 1',
  'execute(command)',
  'const value = 1;',
  'popen',
  '',
];

beforeEach(() => {
  vi.mocked(isCommentOnlySourceLine).mockReturnValue(false);
  vi.mocked(isContentScanEligiblePath).mockReturnValue(true);
  vi.mocked(isTestRiskPath).mockReturnValue(false);
});

describe('detectProcessBoundary added lines', () => {
  it.each(SPAWN_LINES)('detects a spawn in %o', (line) => {
    expect(scan('tools/runner.ts', [line])).toEqual(boundary('tools/runner.ts'));
  });

  it.each(NON_SPAWN_LINES)('ignores %o', (line) => {
    expect(scan('tools/runner.ts', [line])).toBeUndefined();
  });

  it('finds a spawn on any added line', () => {
    expect(scan('tools/runner.ts', ['const a = 1;', 'const b = 2;', 'exec(c)'])).toEqual(boundary('tools/runner.ts'));
  });

  it('skips comment-only lines but still finds a later real spawn', () => {
    vi.mocked(isCommentOnlySourceLine).mockImplementation((_path, line) => line.startsWith('#'));

    expect(scan('tools/run.py', ['# wrap subprocess.run later', 'VALUE = 1'])).toBeUndefined();
    expect(scan('tools/run.py', ['# spawn the tool', 'subprocess.run(argv)'])).toEqual(boundary('tools/run.py'));
    expect(isCommentOnlySourceLine).toHaveBeenCalledWith('tools/run.py', '# wrap subprocess.run later');
  });

  it('answers undefined for no added lines', () => {
    expect(scan('tools/runner.ts', [])).toBeUndefined();
  });

  it('does not read a path whose bytes are not scanned', () => {
    vi.mocked(isContentScanEligiblePath).mockReturnValue(false);

    expect(scan('docs/spawning.md', ['subprocess.run(argv)'])).toBeUndefined();
    expect(isContentScanEligiblePath).toHaveBeenCalledWith('docs/spawning.md');
  });

  it('does not read a test file', () => {
    vi.mocked(isTestRiskPath).mockReturnValue(true);

    expect(scan('tools/test_run.py', ['subprocess.run(argv)'])).toBeUndefined();
    expect(isTestRiskPath).toHaveBeenCalledWith('tools/test_run.py');
  });
});

describe('detectProcessBoundary interpreter directive', () => {
  it('counts for a scanned, non-test path', () => {
    expect(scan('tools/run.sh', [], true)).toEqual(boundary('tools/run.sh'));
  });

  it('counts for an extensionless path even outside the scanned set', () => {
    vi.mocked(isContentScanEligiblePath).mockReturnValue(false);

    expect(scan('bin/runner', [], true)).toEqual(boundary('bin/runner'));
  });

  it('counts for an extensionless test path', () => {
    vi.mocked(isContentScanEligiblePath).mockReturnValue(false);
    vi.mocked(isTestRiskPath).mockReturnValue(true);

    expect(scan('testdata/runner', [], true)).toEqual(boundary('testdata/runner'));
  });

  it('does not count for a path with an extension that is not scanned', () => {
    vi.mocked(isContentScanEligiblePath).mockReturnValue(false);

    expect(scan('docs/run.sh', [], true)).toBeUndefined();
  });

  it('does not count for a test file with an extension', () => {
    vi.mocked(isTestRiskPath).mockReturnValue(true);

    expect(scan('tools/test_run.py', [], true)).toBeUndefined();
  });

  it('does not count when the file has no directive and no spawn', () => {
    expect(scan('tools/run.sh', ['echo hi'], false)).toBeUndefined();
  });
});
