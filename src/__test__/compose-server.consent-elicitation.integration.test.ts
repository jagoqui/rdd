import {
  newRepository,
  REVIEWER_ENV,
  readRecord,
  sandbox,
  stringField,
  write,
} from '#__test__/compose-review.harness.ts';
import { bodyOf, callReview, connect } from '#__test__/compose-server.fixture.ts';

afterAll(() => sandbox.cleanup());

const START = ['start', '--contract', 'rdd.review-integration/v2', '--agent', 'claude', '--locale', 'en'];

const changedRepository = (): string => {
  const worktree = newRepository();
  write(worktree, 'src/a.ts', 'export const a = 2;\n');
  return worktree;
};

describe('RF-C4: consent by form elicitation over the wire', () => {
  it('records the elicitation channel when the human grants the form, and the agent relays nothing', async () => {
    const worktree = changedRepository();
    const messages: Array<string> = [];
    const client = await connect(worktree, {
      env: REVIEWER_ENV,
      elicitation: (message) => {
        messages.push(message);
        return { action: 'accept', content: { answer: 'granted' } };
      },
    });

    const structuredContent = bodyOf(await callReview(client, START));

    expect(structuredContent).toMatchObject({ action: 'created', state: 'reviewing', consent_channel: 'elicitation' });
    expect(messages).toHaveLength(1);
    expect(readRecord(worktree, stringField(structuredContent, 'lineage_id'))).toMatchObject({
      state: { status: 'reviewing', consentChannel: 'elicitation' },
    });
  });

  it('answers declined, and creates no review, when the human declines in the form', async () => {
    const client = await connect(changedRepository(), {
      env: REVIEWER_ENV,
      elicitation: () => ({ action: 'accept', content: { answer: 'declined' } }),
    });

    await expect(callReview(client, START)).resolves.toMatchObject({ structuredContent: { action: 'declined' } });
  });

  it('treats a decline of the form as a refusal to review this candidate', async () => {
    const client = await connect(changedRepository(), {
      env: REVIEWER_ENV,
      elicitation: () => ({ action: 'decline' }),
    });

    await expect(callReview(client, START)).resolves.toMatchObject({ structuredContent: { action: 'declined' } });
  });

  it('leaves the prompt for the relay when the human cancels the form', async () => {
    const client = await connect(changedRepository(), { env: REVIEWER_ENV, elicitation: () => ({ action: 'cancel' }) });

    await expect(callReview(client, START)).resolves.toMatchObject({
      structuredContent: { action: 'consent_required' },
    });
  });

  it('keeps the relay unchanged for a client that declares no elicitation', async () => {
    const worktree = changedRepository();
    const client = await connect(worktree, { env: REVIEWER_ENV });

    await expect(callReview(client, START)).resolves.toMatchObject({
      structuredContent: { action: 'consent_required' },
    });
    const granted = await callReview(client, [...START, '--consent', 'granted']);

    expect(granted.structuredContent).toMatchObject({ action: 'created', consent_channel: 'relay' });
  });

  it('never lets the agent name the channel itself', async () => {
    const client = await connect(changedRepository(), { env: REVIEWER_ENV });

    await expect(
      callReview(client, [...START, '--consent', 'granted', '--consent-channel', 'elicitation']),
    ).resolves.toMatchObject({ isError: true, structuredContent: { code: 'flag_unknown' } });
  });
});
