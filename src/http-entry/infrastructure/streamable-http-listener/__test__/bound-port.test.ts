import { boundPort } from '#http-entry/infrastructure/streamable-http-listener/bound-port.ts';

describe('boundPort', () => {
  it('reads the port of a TCP address', () => {
    expect(boundPort({ address: '127.0.0.1', family: 'IPv4', port: 7777 })).toBe(7777);
  });

  it.each([null, '/tmp/pipe'])('has no port for %s', (address) => {
    expect(boundPort(address)).toBe(0);
  });
});
