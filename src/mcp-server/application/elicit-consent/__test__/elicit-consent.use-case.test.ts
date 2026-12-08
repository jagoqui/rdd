import { elicitConsent } from '#mcp-server/application/elicit-consent/elicit-consent.use-case.ts';

const invocation = (answer: string) => ({
  operation: 'review.start',
  arguments: [{ token: `--consent=${answer}` }],
});

const promptOutcome = {
  isError: false,
  body: {
    action: 'consent_required',
    headline: 'h',
    reason: 'r',
    value: 'v',
    risk_evidence: [],
    choices: [
      { answer: 'granted', label: 'g', effect: 'e', invocation: invocation('granted') },
      { answer: 'declined', label: 'd', effect: 'e', invocation: invocation('declined') },
    ],
  },
};

const setup = (outcome: { isError: boolean; body: object }, answer: 'granted' | 'declined' | 'unavailable') => {
  const run = vi.fn().mockResolvedValue(outcome);
  const runElicited = vi.fn().mockResolvedValue({ isError: false, body: { action: 'created' } });
  const elicit = vi.fn().mockResolvedValue(answer);
  return { run, runElicited, elicit, runner: elicitConsent({ run, runElicited, elicit }) };
};

describe('elicitConsent', () => {
  it('runs the invocation of the choice the human made through the elicited runner only', async () => {
    const { run, runElicited, runner } = setup(promptOutcome, 'granted');

    await expect(runner(['start'])).resolves.toEqual({ isError: false, body: { action: 'created' } });

    expect(run).toHaveBeenCalledExactlyOnceWith(['start']);
    expect(runElicited).toHaveBeenCalledExactlyOnceWith(['review.start', '--consent=granted']);
  });

  it('runs the declined invocation when the human declined', async () => {
    const { runElicited, runner } = setup(promptOutcome, 'declined');

    await runner(['start']);

    expect(runElicited).toHaveBeenCalledExactlyOnceWith(['review.start', '--consent=declined']);
  });

  it('returns the prompt untouched for the relay when the client cannot answer', async () => {
    const { runElicited, runner } = setup(promptOutcome, 'unavailable');

    await expect(runner(['start'])).resolves.toBe(promptOutcome);

    expect(runElicited).not.toHaveBeenCalled();
  });

  it('never elicits for an outcome that is not a consent prompt', async () => {
    const closed = { isError: false, body: { action: 'created' } };
    const { elicit, runner } = setup(closed, 'granted');

    await expect(runner(['status'])).resolves.toBe(closed);

    expect(elicit).not.toHaveBeenCalled();
  });
});
