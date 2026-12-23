import { HELP_TEXT, START_FAILURE_TEXT } from '#server/presentation/cli/cli.constants.ts';
import type { CliIo } from '#server/presentation/cli/run-cli/cli-io.model.ts';
import { runCli } from '#server/presentation/cli/run-cli/run-cli.ts';

const createIo = () =>
  ({
    version: '1.2.3',
    cwd: () => '/current/dir',
    stdout: vi.fn<(text: string) => void>(),
    stderr: vi.fn<(text: string) => void>(),
    serve: vi.fn<CliIo['serve']>().mockResolvedValue(undefined),
  }) satisfies CliIo;

describe('runCli', () => {
  it.each(['--version', '-v'])('prints the package version for %s', async (flag) => {
    const io = createIo();

    expect(await runCli([flag], io)).toBe(0);
    expect(io.stdout).toHaveBeenCalledWith('1.2.3\n');
    expect(io.stderr).not.toHaveBeenCalled();
    expect(io.serve).not.toHaveBeenCalled();
  });

  it.each(['--help', '-h'])('prints the usage for %s', async (flag) => {
    const io = createIo();

    expect(await runCli([flag], io)).toBe(0);
    expect(io.stdout).toHaveBeenCalledWith(HELP_TEXT);
    expect(io.serve).not.toHaveBeenCalled();
  });

  it('documents the workspace option in the usage', () => {
    expect(HELP_TEXT).toContain('--workspace <dir>');
  });

  it('serves the workspace it is given', async () => {
    const io = createIo();

    expect(await runCli(['--workspace', '/repo'], io)).toBe(0);
    expect(io.serve).toHaveBeenCalledWith('/repo');
    expect(io.stdout).not.toHaveBeenCalled();
  });

  it('serves the current directory without a workspace', async () => {
    const io = createIo();

    expect(await runCli([], io)).toBe(0);
    expect(io.serve).toHaveBeenCalledWith('/current/dir');
  });

  it('hands the HTTP listen settings to serve', async () => {
    const io = createIo();

    expect(await runCli(['--port', '7777'], io)).toBe(0);
    expect(io.serve).toHaveBeenCalledWith('/current/dir', { host: '127.0.0.1', port: 7777 });
  });

  it('hands the allowed roots to serve as a third argument, with or without HTTP', async () => {
    const stdio = createIo();
    const http = createIo();

    expect(await runCli(['--allow-root', '/work'], stdio)).toBe(0);
    expect(await runCli(['--port', '7777', '--allow-root', '/work', '--allow-root=/more'], http)).toBe(0);
    expect(stdio.serve).toHaveBeenCalledWith('/current/dir', undefined, ['/work']);
    expect(http.serve).toHaveBeenCalledWith('/current/dir', { host: '127.0.0.1', port: 7777 }, ['/work', '/more']);
  });

  it('rejects an unknown option with the usage on stderr', async () => {
    const io = createIo();

    expect(await runCli(['--serve'], io)).toBe(1);
    expect(io.stderr).toHaveBeenCalledWith(`rdd-mcp: unknown option '--serve'\n\n${HELP_TEXT}`);
    expect(io.stdout).not.toHaveBeenCalled();
    expect(io.serve).not.toHaveBeenCalled();
  });

  it('reports a failed start on stderr without the error text', async () => {
    const io = createIo();
    io.serve.mockRejectedValue(new Error('EACCES /secret/path'));

    expect(await runCli([], io)).toBe(1);
    expect(io.stderr).toHaveBeenCalledWith(START_FAILURE_TEXT);
    expect(io.stdout).not.toHaveBeenCalled();
  });
});
