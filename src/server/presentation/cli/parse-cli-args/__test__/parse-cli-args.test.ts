import { parseCliArgs } from '#server/presentation/cli/parse-cli-args/parse-cli-args.ts';

describe('parseCliArgs', () => {
  it.each(['--version', '-v'])('reads %s as a version request', (flag) => {
    expect(parseCliArgs([flag])).toEqual({ kind: 'version' });
  });

  it.each(['--help', '-h'])('reads %s as a help request', (flag) => {
    expect(parseCliArgs([flag])).toEqual({ kind: 'help' });
  });

  it('serves the current directory when no option is given', () => {
    expect(parseCliArgs([])).toEqual({ kind: 'serve', workspace: undefined });
  });

  it.each([[['--workspace', '/repo']], [['--workspace=/repo']]])('serves the workspace of %j', (argv) => {
    expect(parseCliArgs(argv)).toEqual({ kind: 'serve', workspace: '/repo' });
  });

  it('accepts an inline directory that starts with a dash', () => {
    expect(parseCliArgs(['--workspace=-odd'])).toEqual({ kind: 'serve', workspace: '-odd' });
  });

  it('answers version or help even beside a workspace', () => {
    expect(parseCliArgs(['--workspace', '/repo', '--version'])).toEqual({ kind: 'version' });
    expect(parseCliArgs(['--help', '--workspace', '/repo'])).toEqual({ kind: 'help' });
  });

  it.each([[['--workspace']], [['--workspace=']], [['--workspace', '--version']]])(
    'refuses %j for a missing workspace value',
    (argv) => {
      expect(parseCliArgs(argv)).toEqual({ kind: 'error', message: "option '--workspace' needs a directory" });
    },
  );

  it('refuses a workspace given twice', () => {
    expect(parseCliArgs(['--workspace', '/a', '--workspace=/b'])).toEqual({
      kind: 'error',
      message: "option '--workspace' was given more than once",
    });
  });

  it.each([['--serve'], ['/repo'], ['--cwd=/repo']])('refuses the unknown option %s', (option) => {
    expect(parseCliArgs([option])).toEqual({ kind: 'error', message: `unknown option '${option}'` });
  });
});
