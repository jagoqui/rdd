import type {
  CommandOutcome,
  CommandRequest,
  CommandRunner,
} from '#reviewer-backend/application/ports/command-runner.port.ts';
import { createOsKeychainCredentialStore } from '#reviewer-backend/infrastructure/os-keychain-credential-store/os-keychain-credential-store.adapter.ts';

const SECRET = 'sk-sentinel-4242';

const exited = (stdout = '', exitCode = 0): CommandOutcome => ({ kind: 'exited', exitCode, stdout });

const runnerReplying = (...outcomes: Array<CommandOutcome>) => {
  const run = vi.fn<(request: CommandRequest) => Promise<CommandOutcome>>();
  for (const outcome of outcomes) {
    run.mockResolvedValueOnce(outcome);
  }
  return { run } satisfies CommandRunner;
};

describe('createOsKeychainCredentialStore on linux', () => {
  it('stores through secret-tool with the secret on stdin only, then reads it back to confirm', async () => {
    const runner = runnerReplying(exited(), exited(SECRET));

    await expect(createOsKeychainCredentialStore({ platform: 'linux', runner }).save(SECRET)).resolves.toEqual({
      kind: 'saved',
    });

    expect(runner.run.mock.calls).toEqual([
      [
        {
          file: 'secret-tool',
          args: ['store', '--label=RDD reviewer API key', 'service', 'rdd-mcp', 'account', 'reviewer-api-key'],
          stdin: SECRET,
        },
      ],
      [{ file: 'secret-tool', args: ['lookup', 'service', 'rdd-mcp', 'account', 'reviewer-api-key'] }],
    ]);
    expect(JSON.stringify(runner.run.mock.calls.map(([{ args }]) => args))).not.toContain(SECRET);
  });

  it('reads the stored key with secret-tool lookup', async () => {
    const runner = runnerReplying(exited(`${SECRET}\n`));

    await expect(createOsKeychainCredentialStore({ platform: 'linux', runner }).apiKey()).resolves.toBe(SECRET);
  });

  it.each([
    ['a lookup that finds nothing', exited('', 1)],
    ['a missing binary', { kind: 'not_started' } satisfies CommandOutcome],
    ['a stored value that is not a usable key', exited('has space')],
  ])('has no key after %s', async (_name, outcome) => {
    const runner = runnerReplying(outcome);

    await expect(createOsKeychainCredentialStore({ platform: 'linux', runner }).apiKey()).resolves.toBeUndefined();
  });

  it.each([
    ['a store command that fails', [exited('', 1)]],
    ['a missing binary', [{ kind: 'not_started' } satisfies CommandOutcome]],
    ['a store that cannot be read back', [exited(), exited('', 1)]],
    ['a store that reads back another value', [exited(), exited('sk-other')]],
  ])('reports the keychain as unavailable for %s', async (_name, outcomes) => {
    const runner = runnerReplying(...outcomes);

    const outcome = await createOsKeychainCredentialStore({ platform: 'linux', runner }).save(SECRET);

    expect(outcome).toEqual({ kind: 'failed', reason: 'keychain_unavailable' });
    expect(JSON.stringify(outcome)).not.toContain(SECRET);
  });

  it.each(['', '  ', 'has space', 'new\nline', ' sk-padded', 'café'])(
    'refuses %j without running any command',
    async (secret) => {
      const runner = runnerReplying();

      await expect(createOsKeychainCredentialStore({ platform: 'linux', runner }).save(secret)).resolves.toEqual({
        kind: 'failed',
        reason: 'secret_not_storable',
      });

      expect(runner.run).not.toHaveBeenCalled();
    },
  );
});

describe('createOsKeychainCredentialStore on darwin', () => {
  it('stores through security -i reading the command from stdin, so the secret is never in the arguments', async () => {
    const runner = runnerReplying(exited(), exited(`${SECRET}\n`));

    await expect(createOsKeychainCredentialStore({ platform: 'darwin', runner }).save(SECRET)).resolves.toEqual({
      kind: 'saved',
    });

    expect(runner.run.mock.calls).toEqual([
      [
        {
          file: 'security',
          args: ['-i'],
          stdin: `add-generic-password -U -s rdd-mcp -a reviewer-api-key -w "${SECRET}"\n`,
        },
      ],
      [{ file: 'security', args: ['find-generic-password', '-s', 'rdd-mcp', '-a', 'reviewer-api-key', '-w'] }],
    ]);
    expect(JSON.stringify(runner.run.mock.calls.map(([{ args }]) => args))).not.toContain(SECRET);
  });

  it.each(['sk"quote', 'sk\\back'])(
    'rejects %j instead of guessing an escaping, running no command',
    async (secret) => {
      const runner = runnerReplying();

      await expect(createOsKeychainCredentialStore({ platform: 'darwin', runner }).save(secret)).resolves.toEqual({
        kind: 'failed',
        reason: 'secret_not_storable',
      });

      expect(runner.run).not.toHaveBeenCalled();
    },
  );

  it('reads the stored key with security find-generic-password -w', async () => {
    const runner = runnerReplying(exited(`${SECRET}\n`));

    await expect(createOsKeychainCredentialStore({ platform: 'darwin', runner }).apiKey()).resolves.toBe(SECRET);
  });

  it('reports an interactive session that stored nothing as unavailable', async () => {
    const runner = runnerReplying(exited(), exited('', 44));

    await expect(createOsKeychainCredentialStore({ platform: 'darwin', runner }).save(SECRET)).resolves.toEqual({
      kind: 'failed',
      reason: 'keychain_unavailable',
    });
  });
});

describe('createOsKeychainCredentialStore on a platform without a native read command', () => {
  it.each<NodeJS.Platform>(['freebsd'])('reports %s as unsupported and runs nothing', async (platform) => {
    const runner = runnerReplying();
    const store = createOsKeychainCredentialStore({ platform, runner });

    await expect(store.save(SECRET)).resolves.toEqual({ kind: 'failed', reason: 'unsupported_platform' });
    await expect(store.apiKey()).resolves.toBeUndefined();

    expect(runner.run).not.toHaveBeenCalled();
  });
});

describe('createOsKeychainCredentialStore on win32', () => {
  it('stores through PowerShell DPAPI with the secret on stdin only, then reads it back to confirm', async () => {
    const runner = runnerReplying(exited(), exited(`${SECRET}\r\n`));

    await expect(createOsKeychainCredentialStore({ platform: 'win32', runner }).save(SECRET)).resolves.toEqual({
      kind: 'saved',
    });

    const write = runner.run.mock.calls[0]?.[0];
    const read = runner.run.mock.calls[1]?.[0];
    expect(write?.file).toBe('powershell.exe');
    expect(write?.args.slice(0, 3)).toEqual(['-NoProfile', '-NonInteractive', '-Command']);
    expect(write?.args.join(' ')).toContain('ConvertFrom-SecureString');
    expect(write?.stdin).toBe(SECRET);
    expect(read?.file).toBe('powershell.exe');
    expect(read?.args.join(' ')).toContain('ConvertTo-SecureString');
    expect(JSON.stringify(runner.run.mock.calls.map(([{ args }]) => args))).not.toContain(SECRET);
  });

  it('reads the stored key back through PowerShell', async () => {
    const runner = runnerReplying(exited(`${SECRET}\r\n`));

    await expect(createOsKeychainCredentialStore({ platform: 'win32', runner }).apiKey()).resolves.toBe(SECRET);
  });

  it('reports a PowerShell that cannot store as unavailable', async () => {
    const runner = runnerReplying({ kind: 'not_started' });

    await expect(createOsKeychainCredentialStore({ platform: 'win32', runner }).save(SECRET)).resolves.toEqual({
      kind: 'failed',
      reason: 'keychain_unavailable',
    });
  });
});
