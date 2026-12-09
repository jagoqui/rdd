import { parseCliArgs } from '#server/presentation/cli/parse-cli-args/parse-cli-args.ts';

describe('parseCliArgs Streamable HTTP options', () => {
  it('serves HTTP on loopback by default when only a port is given', () => {
    expect(parseCliArgs(['--port', '7777'])).toEqual({
      kind: 'serve',
      workspace: undefined,
      http: { host: '127.0.0.1', port: 7777 },
    });
  });

  it('accepts inline values, port 0 and a host beside a workspace', () => {
    expect(parseCliArgs(['--workspace=/repo', '--port=0', '--host', 'localhost'])).toEqual({
      kind: 'serve',
      workspace: '/repo',
      http: { host: 'localhost', port: 0 },
    });
  });

  it.each([[['--port']], [['--port', 'abc']], [['--port', '-1']], [['--port', '65536']], [['--port', '1.5']]])(
    'refuses %j as a bad port',
    (argv) => {
      expect(parseCliArgs(argv)).toEqual({
        kind: 'error',
        message: "option '--port' needs a port number between 0 and 65535",
      });
    },
  );

  it('refuses a host without a port, because stdio has no interface', () => {
    expect(parseCliArgs(['--host', '0.0.0.0'])).toEqual({ kind: 'error', message: "option '--host' needs '--port'" });
  });

  it('refuses a port given twice', () => {
    expect(parseCliArgs(['--port', '1', '--port=2'])).toEqual({
      kind: 'error',
      message: "option '--port' was given more than once",
    });
  });
});
