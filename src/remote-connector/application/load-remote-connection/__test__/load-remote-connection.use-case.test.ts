import { loadRemoteConnection } from '#remote-connector/application/load-remote-connection/load-remote-connection.use-case.ts';
import {
  CHANNEL_METHODS,
  GATEWAY_METHODS,
  MIRROR_METHODS,
} from '#remote-connector/application/remote-connection/remote-connection.constants.ts';

const functionsOf = (names: ReadonlyArray<string>): Record<string, () => void> =>
  Object.fromEntries(names.map((name) => [name, () => undefined]));

const completeConnection = () => ({
  remote: {
    mirror: functionsOf(MIRROR_METHODS),
    channel: functionsOf(CHANNEL_METHODS),
    gateway: functionsOf(GATEWAY_METHODS),
    stateRoot: '/home/user/repo/.git/rdd',
  },
  connector: { isActive: () => true },
});

const CONTEXT = { workspace: '/repo', env: { RDD_REMOTE_CONNECTOR: '/opt/rdd/connector.mjs', OTHER: 'value' } };
const REFERENCE = '/opt/rdd/connector.mjs';

const setup = ({ module, error }: { module?: unknown; error?: unknown } = {}) => {
  const load = vi.fn(async () => {
    if (error !== undefined) {
      throw error;
    }
    return module;
  });
  const runWith = (reference: string | undefined) =>
    loadRemoteConnection({ reference, platform: 'linux', context: CONTEXT, loader: { load } });
  const run = (reference: string | undefined = REFERENCE) => runWith(reference);
  return { load, run, runWith };
};

describe('loadRemoteConnection', () => {
  it.each([undefined, '', '  '])(
    'stays local without touching the loader when the reference is %j',
    async (reference) => {
      const { load, runWith } = setup();
      expect(await runWith(reference)).toEqual({ kind: 'local' });
      expect(load).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['not_absolute', 'connector.mjs'],
    ['not_absolute', '@vendor/connector'],
    ['unsupported_url', 'https://example.com/c.mjs'],
  ] as const)('refuses with %s for %s before loading anything', async (reason, reference) => {
    const { load, run } = setup();
    expect(await run(reference)).toEqual({ kind: 'refused', reason, detail: reference });
    expect(load).not.toHaveBeenCalled();
  });

  it('loads a path through the loader and hands the factory the workspace and the environment', async () => {
    const createRemoteConnection = vi.fn(async () => completeConnection());
    const { load, run } = setup({ module: { createRemoteConnection } });
    const outcome = await run();
    expect(load).toHaveBeenCalledWith({ location: REFERENCE, isUrl: false });
    expect(createRemoteConnection).toHaveBeenCalledWith(CONTEXT);
    expect(outcome.kind).toBe('remote');
  });

  it('loads a file URL as a URL', async () => {
    const { load, run } = setup({ module: { createRemoteConnection: async () => completeConnection() } });
    await run('file:///opt/rdd/connector.mjs');
    expect(load).toHaveBeenCalledWith({ location: 'file:///opt/rdd/connector.mjs', isUrl: true });
  });

  it('returns the connection the factory built', async () => {
    const connection = completeConnection();
    const { run } = setup({ module: { createRemoteConnection: () => connection } });
    expect(await run()).toEqual({ kind: 'remote', connection });
  });

  it('refuses with load_failed and the message when the module cannot be loaded', async () => {
    const { run } = setup({ error: new Error('Cannot find module') });
    expect(await run()).toEqual({ kind: 'refused', reason: 'load_failed', detail: 'Cannot find module' });
  });

  it.each([{}, { createRemoteConnection: 'not a function' }, undefined, null])(
    'refuses with export_missing when the module is %j',
    async (module) => {
      const { run } = setup({ module });
      expect(await run()).toEqual({ kind: 'refused', reason: 'export_missing', detail: 'createRemoteConnection' });
    },
  );
});

describe('loadRemoteConnection when the factory or the connection fails', () => {
  it('refuses with factory_failed and the message when the factory rejects', async () => {
    const { run } = setup({
      module: {
        createRemoteConnection: async () => {
          throw new Error('gateway unreachable');
        },
      },
    });
    expect(await run()).toEqual({ kind: 'refused', reason: 'factory_failed', detail: 'gateway unreachable' });
  });

  it('refuses with factory_failed when the factory rejects with a value that is not an error', async () => {
    const { run } = setup({ module: { createRemoteConnection: vi.fn().mockRejectedValue('boom') } });
    expect(await run()).toEqual({ kind: 'refused', reason: 'factory_failed', detail: 'boom' });
  });

  it('refuses with factory_failed when the factory throws before it returns a promise', async () => {
    const { run } = setup({
      module: {
        createRemoteConnection: () => {
          throw new Error('synchronous failure');
        },
      },
    });
    expect(await run()).toEqual({ kind: 'refused', reason: 'factory_failed', detail: 'synchronous failure' });
  });

  it('refuses with connection_invalid naming the member that is missing', async () => {
    const connection = completeConnection();
    Reflect.deleteProperty(connection.remote.channel, 'acquire');
    const { run } = setup({ module: { createRemoteConnection: () => connection } });
    expect(await run()).toEqual({ kind: 'refused', reason: 'connection_invalid', detail: 'remote.channel.acquire' });
  });

  it('cuts a long message so one line of stderr stays one line', async () => {
    const { run } = setup({ error: new Error(`first line\n${'x'.repeat(500)}`) });
    const outcome = await run();
    expect(outcome.kind === 'refused' && outcome.detail).toBe('first line');
  });
});
