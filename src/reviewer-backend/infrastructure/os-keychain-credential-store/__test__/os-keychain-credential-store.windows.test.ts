import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createNodeCommandRunner } from '#reviewer-backend/infrastructure/node-command-runner/node-command-runner.adapter.ts';
import { keychainCommandsFor } from '#reviewer-backend/infrastructure/os-keychain-credential-store/keychain-commands.ts';
import { createOsKeychainCredentialStore } from '#reviewer-backend/infrastructure/os-keychain-credential-store/os-keychain-credential-store.adapter.ts';

const SECRET = 'sk-real-dpapi-4242';

// Real PowerShell and real DPAPI: only a Windows machine can run this, so it is skipped everywhere else. APPDATA points
// at a temporary directory, so the user's profile is never touched.
describe.runIf(process.platform === 'win32')('createOsKeychainCredentialStore with the real Windows DPAPI', () => {
  let appData = '';
  let previous: string | undefined;

  beforeEach(async () => {
    previous = process.env['APPDATA'];
    appData = await mkdtemp(join(tmpdir(), 'rdd-dpapi-'));
    process.env['APPDATA'] = appData;
  });

  afterEach(async () => {
    if (previous === undefined) {
      delete process.env['APPDATA'];
    } else {
      process.env['APPDATA'] = previous;
    }
    await rm(appData, { recursive: true, force: true });
  });

  it('seals the key for the current user, never as plain text, and reads it back', async () => {
    const store = createOsKeychainCredentialStore({ platform: 'win32', runner: createNodeCommandRunner() });

    await expect(store.apiKey()).resolves.toBeUndefined();
    await expect(store.save(SECRET)).resolves.toEqual({ kind: 'saved' });

    const sealed = await readFile(join(appData, 'rdd-mcp', 'reviewer-api-key.dpapi'), 'utf8');
    expect(sealed.length).toBeGreaterThan(SECRET.length);
    expect(sealed).not.toContain(SECRET);
    await expect(store.apiKey()).resolves.toBe(SECRET);
  });

  // The runner reports only an exit code, so a failure of the store hides PowerShell's own message. This runs the very
  // same write command directly and puts stderr and the exit status in the assertion, so a CI log names the cause.
  it('runs the write command with a clean exit and no stderr', () => {
    const command = keychainCommandsFor('win32')?.write(SECRET);
    const result = spawnSync(command?.file ?? '', command?.args ?? [], {
      input: command?.stdin,
      encoding: 'utf8',
      windowsHide: true,
    });

    expect({ status: result.status, stderr: result.stderr, error: result.error?.message }).toEqual({
      status: 0,
      stderr: '',
      error: undefined,
    });
  });
});
