import {
  CHANNEL_METHODS,
  GATEWAY_METHODS,
  MIRROR_METHODS,
} from '#remote-connector/application/remote-connection/remote-connection.constants.ts';
import type { RemoteConnection } from '#remote-connector/application/remote-connection/remote-connection.model.ts';

const isObject = (value: unknown): value is object =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const member = (value: object, key: string): unknown => Reflect.get(value, key);

const missingMethod = (port: object, methods: ReadonlyArray<string>): string | undefined =>
  methods.find((method) => typeof member(port, method) !== 'function');

const isSyncPacing = (value: unknown): boolean =>
  isObject(value) &&
  typeof member(value, 'attempts') === 'number' &&
  typeof member(value, 'intervalMs') === 'number' &&
  typeof member(value, 'sleep') === 'function';

const invalidPort = (remote: object, name: string, methods: ReadonlyArray<string>): string | undefined => {
  const port = member(remote, name);
  if (!isObject(port)) {
    return `remote.${name}`;
  }
  const method = missingMethod(port, methods);
  return method === undefined ? undefined : `remote.${name}.${method}`;
};

const invalidRemote = (remote: object): string | undefined => {
  const stateRoot = member(remote, 'stateRoot');
  const sync = member(remote, 'sync');
  if (typeof stateRoot !== 'string' || stateRoot === '') {
    return 'remote.stateRoot';
  }
  return sync !== undefined && !isSyncPacing(sync) ? 'remote.sync' : undefined;
};

// The check is of shape only: a module is third-party code, and a member that is missing would otherwise fail on the
// first review verb, in the middle of a transaction, instead of at startup. It names the first member that is wrong.
export const findInvalidMember = (value: unknown): string | undefined => {
  if (!isObject(value)) {
    return 'connection';
  }
  const remote = member(value, 'remote');
  const connector = member(value, 'connector');
  if (!isObject(remote)) {
    return 'remote';
  }
  if (!isObject(connector)) {
    return 'connector';
  }
  return (
    invalidPort(remote, 'mirror', MIRROR_METHODS) ??
    invalidPort(remote, 'channel', CHANNEL_METHODS) ??
    invalidPort(remote, 'gateway', GATEWAY_METHODS) ??
    invalidRemote(remote) ??
    (typeof member(connector, 'isActive') === 'function' ? undefined : 'connector.isActive')
  );
};

export const isRemoteConnection = (value: unknown): value is RemoteConnection => findInvalidMember(value) === undefined;
