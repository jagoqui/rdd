import { parseCliArgs } from '#server/presentation/cli/parse-cli-args/parse-cli-args.ts';

describe('parseCliArgs --allow-root', () => {
  it('collects every repeated root in the order given, spaced or inline', () => {
    expect(parseCliArgs(['--allow-root', '/work/a', '--allow-root=/work/b'])).toEqual({
      kind: 'serve',
      workspace: undefined,
      allowRoots: ['/work/a', '/work/b'],
    });
  });

  it('keeps the roots beside a workspace and the HTTP options', () => {
    expect(parseCliArgs(['--workspace', '/repo', '--allow-root', '/work', '--port', '0'])).toEqual({
      kind: 'serve',
      workspace: '/repo',
      http: { host: '127.0.0.1', port: 0 },
      allowRoots: ['/work'],
    });
  });

  it('adds no allowRoots key when the option is absent', () => {
    expect(parseCliArgs(['--workspace', '/repo'])).toStrictEqual({ kind: 'serve', workspace: '/repo' });
  });

  it.each([[['--allow-root']], [['--allow-root', '--port', '1']], [['--allow-root=']]])(
    'refuses %j as a missing directory',
    (argv) => {
      expect(parseCliArgs(argv)).toEqual({ kind: 'error', message: "option '--allow-root' needs a directory" });
    },
  );

  it('still refuses a workspace given twice while roots repeat', () => {
    expect(parseCliArgs(['--allow-root', '/a', '--workspace', '/x', '--workspace=/y'])).toEqual({
      kind: 'error',
      message: "option '--workspace' was given more than once",
    });
  });

  it('does not take --allowed-host for the roots option', () => {
    expect(parseCliArgs(['--port', '1', '--allowed-host', 'example.test'])).toEqual({
      kind: 'serve',
      workspace: undefined,
      http: { host: '127.0.0.1', port: 1, allowedHosts: ['example.test'] },
    });
  });
});
