import { chmod, mkdir, mkdtemp, readdir, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createFileCredentialStore } from '#reviewer-backend/infrastructure/file-credential-store/file-credential-store.adapter.ts';

const SECRET = 'sk-sentinel-4242';

// Linux-only store: it relies on POSIX mode bits and '/' separated paths, neither of which Windows provides.
describe.skipIf(process.platform === 'win32')('createFileCredentialStore', () => {
  let root = '';

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'rdd-file-credential-'));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('saves the key owner-only and reads it back', async () => {
    const path = join(root, 'config', 'reviewer-api-key');
    const store = createFileCredentialStore({ path });

    await expect(store.save(SECRET)).resolves.toEqual({ kind: 'saved' });

    await expect(store.apiKey()).resolves.toBe(SECRET);
    expect((await stat(path)).mode & 0o777).toBe(0o600);
    expect((await stat(join(root, 'config'))).mode & 0o777).toBe(0o700);
  });

  it('overwrites a previous key', async () => {
    const store = createFileCredentialStore({ path: join(root, 'key') });
    await store.save('sk-old');

    await store.save(SECRET);

    await expect(store.apiKey()).resolves.toBe(SECRET);
  });

  it('has no key when the file is absent or holds something unusable', async () => {
    const path = join(root, 'key');
    const store = createFileCredentialStore({ path });
    await expect(store.apiKey()).resolves.toBeUndefined();

    await writeFile(path, 'has space');

    await expect(store.apiKey()).resolves.toBeUndefined();
  });

  it('refuses to read a key file that other users can read', async () => {
    const path = join(root, 'key');
    await writeFile(path, SECRET, { mode: 0o644 });

    await expect(createFileCredentialStore({ path }).apiKey()).resolves.toBeUndefined();
  });

  it.each(['', 'has space', 'new\nline'])('refuses %j without writing', async (secret) => {
    const path = join(root, 'key');

    await expect(createFileCredentialStore({ path }).save(secret)).resolves.toEqual({
      kind: 'failed',
      reason: 'secret_not_storable',
    });

    await expect(readFile(path)).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('reports an unwritable location as unavailable without the secret', async () => {
    const blocker = join(root, 'blocker');
    await writeFile(blocker, 'x');

    const outcome = await createFileCredentialStore({ path: join(blocker, 'key') }).save(SECRET);

    expect(outcome).toEqual({ kind: 'failed', reason: 'keychain_unavailable' });
    expect(JSON.stringify(outcome)).not.toContain(SECRET);
  });
});

describe.skipIf(process.platform === 'win32')('createFileCredentialStore hardening', () => {
  let root = '';

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'rdd-file-credential-'));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('tightens a config directory that already exists with wider permissions', async () => {
    const dir = join(root, 'config');
    await mkdir(dir, { mode: 0o755 });
    await chmod(dir, 0o755);

    await createFileCredentialStore({ path: join(dir, 'key') }).save(SECRET);

    expect((await stat(dir)).mode & 0o777).toBe(0o700);
  });

  it('leaves no staging file behind when the key cannot be put in place', async () => {
    const dir = join(root, 'config');
    await mkdir(join(dir, 'key'), { recursive: true });

    await expect(createFileCredentialStore({ path: join(dir, 'key') }).save(SECRET)).resolves.toMatchObject({
      kind: 'failed',
    });

    expect(await readdir(dir)).toEqual(['key']);
  });

  it('does not follow a symlink at the key path', async () => {
    const target = join(root, 'elsewhere');
    await writeFile(target, SECRET, { mode: 0o600 });
    const path = join(root, 'key');
    await symlink(target, path);

    await expect(createFileCredentialStore({ path }).apiKey()).resolves.toBeUndefined();
  });
});
