import { newRepository, REVIEWER_ENV, sandbox, write } from '#__test__/compose-review.harness.ts';
import { bodyOf, callReview, connect, createFakeSecretTool } from '#__test__/compose-server.fixture.ts';

afterAll(() => sandbox.cleanup());

const SECRET = 'sk-sentinel-from-the-page-7c1e';
const START = ['start', '--contract', 'rdd.review-integration/v2', '--agent', 'claude', '--locale', 'en'];
const WITHOUT_KEY = { ...REVIEWER_ENV, RDD_REVIEWER_API_KEY: undefined };

const changedRepository = (): string => {
  const worktree = newRepository();
  write(worktree, 'src/a.ts', 'export const a = 2;\n');
  return worktree;
};

const connectUrlOf = (result: object): string => {
  const { stop } = bodyOf(result);
  const url = typeof stop === 'object' && stop !== null && 'connect_url' in stop ? stop.connect_url : undefined;
  if (typeof url !== 'string') {
    throw new TypeError('expected a connect_url on the stop');
  }
  return url;
};

const submitKey = (url: string, key: string): Promise<Response> =>
  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ key }),
  });

const credentialConfigured = async (client: Awaited<ReturnType<typeof connect>>): Promise<unknown> => {
  const result = await client.callTool({
    name: 'review_capabilities',
    arguments: { contract: 'rdd.review-integration/v2' },
  });
  return JSON.stringify(result.structuredContent).match(/"credential":"(configured|missing)"/u)?.[1];
};

describe('RF-T6: connecting the reviewer when the credential is missing', () => {
  it('gives a tools-only client the same typed stop with the link, then reads the saved key back on the next run', async () => {
    const worktree = changedRepository();
    const keychain = createFakeSecretTool();
    const client = await connect(worktree, { env: WITHOUT_KEY, commandRunner: keychain.runner });
    const wire: Array<unknown> = [];

    const stopped = await callReview(client, START);
    wire.push(stopped);

    expect(stopped.isError).toBe(false);
    expect(bodyOf(stopped)).toMatchObject({
      action: 'stop',
      reason_code: 'reviewer_backend_unavailable',
      stop: { reason: 'reviewer_credential_missing' },
    });
    const url = connectUrlOf(stopped);
    expect(url).toMatch(/^http:\/\/127\.0\.0\.1:[0-9]+\/connect\/[A-Za-z0-9_-]{43}$/u);
    expect(await credentialConfigured(client)).toBe('missing');

    const form = await fetch(url);
    expect(form.status).toBe(200);
    expect(await form.text()).toContain('type="password"');
    const saved = await submitKey(url, SECRET);
    const savedText = await saved.text();

    expect(saved.status).toBe(200);
    expect(savedText).not.toContain(SECRET);
    expect(keychain.stored()).toBe(SECRET);
    expect(await credentialConfigured(client)).toBe('configured');
    const next = await callReview(client, START);
    wire.push(next, await client.listTools(), savedText);
    expect(bodyOf(next)).toMatchObject({ action: 'consent_required' });
    expect(JSON.stringify(wire)).not.toContain(SECRET);
  });

  it('serves a second START while the page is open the same link', async () => {
    const client = await connect(changedRepository(), { env: WITHOUT_KEY });

    const first = connectUrlOf(await callReview(client, START));
    const second = connectUrlOf(await callReview(client, START));

    expect(second).toBe(first);
  });

  it('keeps the stop valid against the published START schema', async () => {
    const client = await connect(changedRepository(), { env: WITHOUT_KEY });

    const { check } = await import('#__test__/compose-review.harness.ts');

    check({ ...bodyOf(await callReview(client, START)), schema: 'rdd.review-integration.start/v4' });
  });
});

describe('RF-T6: the URL-mode and form-only clients', () => {
  it('also asks a URL-mode client with the same link, and completes the elicitation once the key is saved', async () => {
    const asked: Array<{ message: string; url: string; elicitationId: string }> = [];
    const completed: Array<string> = [];
    const client = await connect(changedRepository(), {
      env: WITHOUT_KEY,
      commandRunner: createFakeSecretTool().runner,
      urlElicitation: (request) => {
        asked.push(request);
        return { action: 'accept' };
      },
      onElicitationComplete: (id) => completed.push(id),
    });

    const url = connectUrlOf(await callReview(client, START));
    await submitKey(url, SECRET);

    expect(asked).toHaveLength(1);
    expect(asked[0]).toMatchObject({ url, message: expect.stringContaining('never passes through the chat') });
    await vi.waitFor(() => expect(completed).toEqual([asked[0]?.elicitationId]));
    expect(JSON.stringify(asked)).not.toContain(SECRET);
  });

  it.each([
    ['declines', { action: 'decline' } as const],
    ['cancels', { action: 'cancel' } as const],
  ])('still returns the link, and sends no completion, when the URL-mode client %s', async (_name, answer) => {
    const completed: Array<string> = [];
    const client = await connect(changedRepository(), {
      env: WITHOUT_KEY,
      commandRunner: createFakeSecretTool().runner,
      urlElicitation: () => answer,
      onElicitationComplete: (id) => completed.push(id),
    });

    const url = connectUrlOf(await callReview(client, START));
    await submitKey(url, SECRET);
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(completed).toEqual([]);
  });

  it('gives a form-only client the link and never asks it for the key by form', async () => {
    const forms: Array<string> = [];
    const client = await connect(changedRepository(), {
      env: WITHOUT_KEY,
      elicitation: (message) => {
        forms.push(message);
        return { action: 'cancel' };
      },
    });

    const stopped = await callReview(client, START);

    expect(connectUrlOf(stopped)).toMatch(/^http:\/\/127\.0\.0\.1:/u);
    expect(forms).toEqual([]);
  });
});

describe('RF-T6: what stays as it was', () => {
  it('opens no page and adds no link when the key comes from the environment', async () => {
    const client = await connect(changedRepository(), { env: REVIEWER_ENV });

    const result = await callReview(client, START);

    expect(bodyOf(result)).toMatchObject({ action: 'consent_required' });
    expect(JSON.stringify(bodyOf(result))).not.toContain('connect_url');
  });

  it('uses the keychain key when the environment has none, and prefers the environment when both exist', async () => {
    const worktree = changedRepository();
    const keychainOnly = await connect(worktree, {
      env: WITHOUT_KEY,
      commandRunner: createFakeSecretTool('sk-from-keychain').runner,
    });
    const both = await connect(worktree, { env: REVIEWER_ENV, commandRunner: createFakeSecretTool('sk-other').runner });

    expect(bodyOf(await callReview(keychainOnly, START))).toMatchObject({ action: 'consent_required' });
    expect(bodyOf(await callReview(both, START))).toMatchObject({ action: 'consent_required' });
    expect(await credentialConfigured(keychainOnly)).toBe('configured');
  });

  it('adds the link to no other stop', async () => {
    const client = await connect(newRepository(), { env: WITHOUT_KEY });

    const result = await callReview(client, ['status', '--contract', 'rdd.review-integration/v2']);

    expect(JSON.stringify(result)).not.toContain('connect_url');
  });

  // Linux-only: the owner-only fallback file is not used on Windows, which seals the key with DPAPI instead.
  it.skipIf(process.platform === 'win32')(
    'on Linux without secret-tool, keeps the key in the owner-only fallback file and reads it back',
    async () => {
      const client = await connect(changedRepository(), { env: WITHOUT_KEY });
      const url = connectUrlOf(await callReview(client, START));

      const saved = await submitKey(url, SECRET);

      expect(saved.status).toBe(200);
      expect(await saved.text()).not.toContain(SECRET);
      expect(await credentialConfigured(client)).toBe('configured');
    },
  );

  it('on a platform without a keychain command, says so on the page and stores nothing', async () => {
    const keychain = createFakeSecretTool();
    const client = await connect(changedRepository(), {
      env: WITHOUT_KEY,
      platform: 'freebsd',
      commandRunner: keychain.runner,
    });
    const url = connectUrlOf(await callReview(client, START));

    const answered = await submitKey(url, SECRET);
    const text = await answered.text();

    expect(answered.status).toBe(503);
    expect(text).toContain('RDD_REVIEWER_API_KEY');
    expect(text).not.toContain(SECRET);
    expect(keychain.stored()).toBeUndefined();
  });

  it('exposes no tool or resource that reads or writes the credential', async () => {
    const client = await connect(newRepository(), { env: WITHOUT_KEY });

    const { tools } = await client.listTools();
    const { resources } = await client.listResources();

    expect(tools.map(({ name }) => name).sort()).toEqual([
      'review',
      'review_assess',
      'review_capabilities',
      'review_mode_status',
      'review_status',
    ]);
    expect(JSON.stringify([tools, resources])).not.toMatch(/credential|api[-_ ]?key|secret|keychain/iu);
  });
});
