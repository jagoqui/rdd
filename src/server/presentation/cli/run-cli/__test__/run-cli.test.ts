import { HELP_TEXT } from '#server/presentation/cli/cli.constants.ts';
import type { CliIo } from '#server/presentation/cli/run-cli/cli-io.model.ts';
import { runCli } from '#server/presentation/cli/run-cli/run-cli.ts';

const createIo = () =>
  ({
    version: '1.2.3',
    stdout: vi.fn<(text: string) => void>(),
    stderr: vi.fn<(text: string) => void>(),
  }) satisfies CliIo;

describe('runCli', () => {
  it.each(['--version', '-v'])('prints the package version for %s', (flag) => {
    const io = createIo();

    expect(runCli([flag], io)).toBe(0);
    expect(io.stdout).toHaveBeenCalledWith('1.2.3\n');
    expect(io.stderr).not.toHaveBeenCalled();
  });

  it.each([['--help'], ['-h'], []])('prints the usage for %j', (...argv: Array<string>) => {
    const io = createIo();

    expect(runCli(argv, io)).toBe(0);
    expect(io.stdout).toHaveBeenCalledWith(HELP_TEXT);
  });

  it('rejects an unknown option with the usage on stderr', () => {
    const io = createIo();

    expect(runCli(['--serve'], io)).toBe(1);
    expect(io.stderr).toHaveBeenCalledWith(`rdd-mcp: unknown option '--serve'\n\n${HELP_TEXT}`);
    expect(io.stdout).not.toHaveBeenCalled();
  });
});
