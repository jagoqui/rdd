import { createNodeCommandRunner } from '#reviewer-backend/infrastructure/node-command-runner/node-command-runner.adapter.ts';

const node = (script: string, stdin?: string) => ({
  file: process.execPath,
  args: ['-e', script],
  ...(stdin === undefined ? {} : { stdin }),
});

describe('createNodeCommandRunner', () => {
  it('returns the exit code and the stdout of a command that succeeds', async () => {
    await expect(createNodeCommandRunner().run(node('process.stdout.write("out")'))).resolves.toEqual({
      kind: 'exited',
      exitCode: 0,
      stdout: 'out',
    });
  });

  it('feeds the stdin to the command and keeps it off the argument vector', async () => {
    const script =
      'let t="";process.stdin.on("data",d=>t+=d).on("end",()=>process.stdout.write(t+":"+process.argv.length))';

    await expect(createNodeCommandRunner().run(node(script, 'sentinel'))).resolves.toEqual({
      kind: 'exited',
      exitCode: 0,
      stdout: 'sentinel:1',
    });
  });

  it('returns a non-zero exit code as an exit, not as a failure to start', async () => {
    await expect(createNodeCommandRunner().run(node('process.exit(3)'))).resolves.toEqual({
      kind: 'exited',
      exitCode: 3,
      stdout: '',
    });
  });

  it('passes shell metacharacters to the command as plain text, never through a shell', async () => {
    const script = 'process.stdout.write(process.argv[1])';
    const hostile = '$(echo pwned); `echo pwned` && echo pwned';

    await expect(
      createNodeCommandRunner().run({ file: process.execPath, args: ['-e', script, hostile] }),
    ).resolves.toEqual({ kind: 'exited', exitCode: 0, stdout: hostile });
  });

  it('reports a missing binary as not started', async () => {
    await expect(createNodeCommandRunner().run({ file: 'rdd-no-such-binary-xyz', args: [] })).resolves.toEqual({
      kind: 'not_started',
    });
  });

  it('tolerates a command that exits without reading its stdin', async () => {
    await expect(createNodeCommandRunner().run(node('process.exit(0)', 'x'.repeat(1_000_000)))).resolves.toMatchObject({
      kind: 'exited',
    });
  });
});
