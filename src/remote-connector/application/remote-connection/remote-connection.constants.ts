import type { ConnectorGateway } from '#remote-connector/application/ports/connector-probes.port.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import type { WriteBackChannel } from '#shared/application/ports/write-back-channel.port.ts';

export const MIRROR_METHODS: ReadonlyArray<keyof RepositoryFs> = [
  'readFile',
  'readFileIfExists',
  'lstat',
  'readlink',
  'readdir',
  'mkdir',
  'writeFileAtomic',
  'removeTree',
];

export const CHANNEL_METHODS: ReadonlyArray<keyof WriteBackChannel> = [
  'read',
  'stat',
  'list',
  'mkdirp',
  'writeAtomic',
  'writeExclusive',
  'rename',
  'remove',
  'acquire',
  'renew',
  'release',
];

export const GATEWAY_METHODS: ReadonlyArray<keyof ConnectorGateway> = ['status', 'requestSync'];
