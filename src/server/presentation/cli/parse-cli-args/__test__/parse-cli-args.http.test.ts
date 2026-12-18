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

  it('collects a comma separated list of allowed hosts, lower-cased', () => {
    expect(
      parseCliArgs(['--port', '7777', '--host', '0.0.0.0', '--allowed-host', 'Localhost,rdd.example.test']),
    ).toEqual({
      kind: 'serve',
      workspace: undefined,
      http: { host: '0.0.0.0', port: 7777, allowedHosts: ['localhost', 'rdd.example.test'] },
    });
  });

  it('refuses allowed hosts without a port, because stdio has no interface', () => {
    expect(parseCliArgs(['--allowed-host', 'localhost'])).toEqual({
      kind: 'error',
      message: "option '--allowed-host' needs '--port'",
    });
  });

  it.each([['localhost:3000'], ['http://localhost'], ['a b'], ['host/path'], ['ok,'], ['']])(
    'refuses %j as an allowed host',
    (value) => {
      expect(parseCliArgs(['--port', '1', `--allowed-host=${value}`])).toEqual({
        kind: 'error',
        message: "option '--allowed-host' needs a comma separated list of hostnames, without port or path",
      });
    },
  );

  it('refuses allowed hosts given twice', () => {
    expect(parseCliArgs(['--port', '1', '--allowed-host', 'a', '--allowed-host=b'])).toEqual({
      kind: 'error',
      message: "option '--allowed-host' was given more than once",
    });
  });
});
