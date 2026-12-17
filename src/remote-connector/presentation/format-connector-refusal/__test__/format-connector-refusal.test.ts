import { formatConnectorRefusal } from '#remote-connector/presentation/format-connector-refusal/format-connector-refusal.ts';

describe('formatConnectorRefusal', () => {
  it.each([
    ['not_absolute', 'connector.mjs', 'rdd-mcp: remote connector refused (not_absolute): connector.mjs\n'],
    [
      'unsupported_url',
      'https://x.test/c.mjs',
      'rdd-mcp: remote connector refused (unsupported_url): https://x.test/c.mjs\n',
    ],
    [
      'export_missing',
      'createRemoteConnection',
      'rdd-mcp: remote connector refused (export_missing): createRemoteConnection\n',
    ],
    [
      'connection_invalid',
      'remote.channel.acquire',
      'rdd-mcp: remote connector refused (connection_invalid): remote.channel.acquire\n',
    ],
  ] as const)('names the reason and what RDD itself found for %s', (reason, detail, line) => {
    expect(formatConnectorRefusal({ kind: 'refused', reason, detail })).toBe(line);
  });

  it.each(['load_failed', 'factory_failed'] as const)(
    'leaves out the message of the module for %s: third-party text never reaches stderr',
    (reason) => {
      expect(formatConnectorRefusal({ kind: 'refused', reason, detail: 'token=secret-value' })).toBe(
        `rdd-mcp: remote connector refused (${reason})\n`,
      );
    },
  );
});
