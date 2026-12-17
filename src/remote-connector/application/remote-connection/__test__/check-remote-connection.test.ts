import {
  findInvalidMember,
  isRemoteConnection,
} from '#remote-connector/application/remote-connection/check-remote-connection.ts';
import {
  CHANNEL_METHODS,
  GATEWAY_METHODS,
  MIRROR_METHODS,
} from '#remote-connector/application/remote-connection/remote-connection.constants.ts';

type Members = Record<string, unknown>;

const functionsOf = (names: ReadonlyArray<string>): Members =>
  Object.fromEntries(names.map((name) => [name, () => undefined]));

interface Draft {
  remote: Members & { mirror: Members; channel: Members; gateway: Members };
  connector: Members;
}

const connection = (): Draft => ({
  remote: {
    mirror: functionsOf(MIRROR_METHODS),
    channel: functionsOf(CHANNEL_METHODS),
    gateway: functionsOf(GATEWAY_METHODS),
    stateRoot: '/home/user/repo/.git/rdd',
  },
  connector: { isActive: () => true },
});

describe('findInvalidMember', () => {
  it('finds nothing wrong in a complete connection and accepts the optional sync pacing', () => {
    const value = connection();
    expect(findInvalidMember(value)).toBeUndefined();
    Reflect.set(value.remote, 'sync', { attempts: 3, intervalMs: 10, sleep: () => Promise.resolve() });
    expect(findInvalidMember(value)).toBeUndefined();
  });

  it.each([undefined, null, 'connection', 42, []])('names the whole value when it is %j', (value) => {
    expect(findInvalidMember(value)).toBe('connection');
  });

  it.each([
    ['remote', (value: Draft) => Reflect.deleteProperty(value, 'remote')],
    ['connector', (value: Draft) => Reflect.deleteProperty(value, 'connector')],
    ['remote.stateRoot', (value: Draft) => Reflect.deleteProperty(value.remote, 'stateRoot')],
    ['remote.mirror', (value: Draft) => Reflect.deleteProperty(value.remote, 'mirror')],
    ['remote.channel', (value: Draft) => Reflect.deleteProperty(value.remote, 'channel')],
    ['remote.gateway', (value: Draft) => Reflect.deleteProperty(value.remote, 'gateway')],
    ['connector.isActive', (value: Draft) => Reflect.deleteProperty(value.connector, 'isActive')],
    ['remote.mirror.readFile', (value: Draft) => Reflect.deleteProperty(value.remote.mirror, 'readFile')],
    ['remote.channel.acquire', (value: Draft) => Reflect.deleteProperty(value.remote.channel, 'acquire')],
    ['remote.channel.release', (value: Draft) => Reflect.deleteProperty(value.remote.channel, 'release')],
    ['remote.gateway.requestSync', (value: Draft) => Reflect.deleteProperty(value.remote.gateway, 'requestSync')],
  ])('names the member that is missing: %s', (member, remove) => {
    const value = connection();
    remove(value);
    expect(findInvalidMember(value)).toBe(member);
  });

  it('refuses an empty state root', () => {
    const value = connection();
    Reflect.set(value.remote, 'stateRoot', '');
    expect(findInvalidMember(value)).toBe('remote.stateRoot');
  });

  it.each([{ attempts: 'x', intervalMs: 1, sleep: () => undefined }, { attempts: 1, intervalMs: 1 }, 'fast'])(
    'refuses sync pacing that is incomplete or mistyped: %j',
    (sync) => {
      const value = connection();
      Reflect.set(value.remote, 'sync', sync);
      expect(findInvalidMember(value)).toBe('remote.sync');
    },
  );

  it('refuses a member that is not a function', () => {
    const value = connection();
    Reflect.set(value.remote.channel, 'read', 'read');
    expect(findInvalidMember(value)).toBe('remote.channel.read');
  });
});

describe('isRemoteConnection', () => {
  it('agrees with findInvalidMember', () => {
    expect(isRemoteConnection(connection())).toBe(true);
    expect(isRemoteConnection({ ...connection(), connector: {} })).toBe(false);
  });
});
