import { newRepository, write } from '#__test__/compose-review.harness.ts';
import { field, run, sandbox, stringField, tokensOf } from '#__test__/compose-verb-handlers-core.fixture.ts';
import { parseCommand } from '#review-command/domain/parse-command/parse-command.ts';

afterAll(() => sandbox.cleanup());

const changeSource = (worktree: string): void => write(worktree, 'src/a.ts', 'export const a = 2;\n');

const flagsOf = (command: ReadonlyArray<string>): Readonly<Record<string, string>> => {
  const parsed = parseCommand(command);
  if (parsed.kind !== 'parsed') {
    throw new TypeError(`command did not parse: ${parsed.code}`);
  }
  return parsed.flags;
};

describe('rendered tokens parse back into the same use case input', () => {
  it('feeds the START arguments STATUS rendered back into START', async () => {
    const worktree = newRepository();
    const base = sandbox.git(worktree, ['rev-parse', 'HEAD']).trim();
    changeSource(worktree);
    sandbox.commitAll(worktree, 'change');
    const status = await run(worktree, [
      'status',
      `--base-ref=${base}`,
      '--committed-only',
      '--agent=claude-code',
      '--locale=es',
      '--focus=risk',
      '--escalate-item=security',
      '--escalate-reason=touches the auth boundary',
    ]);
    const tokens = tokensOf(status.body);
    const flags = flagsOf(['start', ...tokens]);

    expect(flags).toMatchObject({
      'base-ref': base,
      'committed-only': 'true',
      agent: 'claude-code',
      locale: 'es',
      focus: 'risk',
      'escalate-item': 'security',
      'escalate-reason': 'touches the auth boundary',
      contract: 'rdd.review-integration/v2',
    });
    await expect(run(worktree, ['start', ...tokens, '--consent=granted'])).resolves.toMatchObject({
      isError: false,
      body: { action: 'created', risk_level: 'high', escalation: { id: 'security' } },
    });
  });

  it('feeds an explicit lens selection through the consent prompt and back', async () => {
    const worktree = newRepository();
    changeSource(worktree);
    const status = await run(worktree, ['status', '--lenses=risk,reliability', '--lenses-reason=focus on safety']);
    const tokens = tokensOf(status.body);
    expect(flagsOf(['start', ...tokens])).toMatchObject({ lenses: 'risk,reliability' });

    const prompt = await run(worktree, ['start', ...tokens]);
    const choices = field(prompt.body, 'choices');
    const granted = Array.isArray(choices)
      ? choices.find((choice) => field(choice, 'answer') === 'granted')
      : undefined;
    const invocation = field(granted ?? {}, 'invocation');
    const consentTokens = tokensOf({ next_transition: invocation });

    await expect(run(worktree, ['start', ...consentTokens])).resolves.toMatchObject({
      isError: false,
      body: { action: 'created', selected_lenses: ['review-risk', 'review-reliability'] },
    });
  });

  it('feeds the bound STATUS invocation START rendered back into the bound STATUS', async () => {
    const worktree = newRepository();
    changeSource(worktree);
    const created = (await run(worktree, ['start', '--consent=granted', '--agent=claude-code'])).body;
    const tokens = tokensOf(created);

    expect(flagsOf(['status', ...tokens])).toMatchObject({
      lineage: stringField(created, 'lineage_id'),
      revision: stringField(created, 'revision'),
      'next-transition': 'true',
      agent: 'claude-code',
    });
    await expect(run(worktree, ['status', ...tokens])).resolves.toMatchObject({
      isError: false,
      body: { action: 'collect', lineage_id: stringField(created, 'lineage_id') },
    });
  });
});
