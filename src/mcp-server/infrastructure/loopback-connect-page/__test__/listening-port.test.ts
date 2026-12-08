import { listeningPort } from '#mcp-server/infrastructure/loopback-connect-page/listening-port.ts';

describe('listeningPort', () => {
  it('reads the port of a TCP address', () => {
    expect(listeningPort({ address: '127.0.0.1', family: 'IPv4', port: 4321 })).toBe(4321);
  });

  it.each([
    ['a pipe path', '/tmp/pipe'],
    ['no address', null],
  ])('has no port for %s', (_name, address) => {
    expect(listeningPort(address)).toBe(0);
  });
});
