import { EventEmitter } from 'node:events';

import { createLoopbackConnectPage } from '#mcp-server/infrastructure/loopback-connect-page/loopback-connect-page.adapter.ts';

vi.mock('node:http', () => ({
  createServer: () =>
    Object.assign(new EventEmitter(), {
      unref: () => undefined,
      close: () => undefined,
      closeAllConnections: () => undefined,
      listen: function listen(this: EventEmitter) {
        queueMicrotask(() => this.emit('error', new Error('EADDRNOTAVAIL')));
      },
    }),
}));

describe('createLoopbackConnectPage when the port cannot be opened', () => {
  it('rejects, cancels its timer, and tries again on the next call instead of keeping the failure', async () => {
    const cancel = vi.fn();
    const connect = createLoopbackConnectPage({
      store: { save: vi.fn() },
      scheduler: () => cancel,
      newToken: () => 'tok',
    });

    await expect(connect()).rejects.toThrow('EADDRNOTAVAIL');
    await expect(connect()).rejects.toThrow('EADDRNOTAVAIL');

    expect(cancel).toHaveBeenCalledTimes(2);
  });
});
