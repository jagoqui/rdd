import { parseCommand } from '#review-command/domain/parse-command/parse-command.ts';

describe('parseCommand verbs and values', () => {
  it('reads a verb with --name=value flags', () => {
    expect(parseCommand(['start', '--agent=claude', '--base-ref=main'])).toEqual({
      kind: 'parsed',
      verb: 'start',
      flags: { agent: 'claude', 'base-ref': 'main' },
    });
  });

  it('accepts the operation form the server renders in next_transition', () => {
    expect(parseCommand(['review.status', '--lineage=review-a'])).toEqual({
      kind: 'parsed',
      verb: 'status',
      flags: { lineage: 'review-a' },
    });
  });

  it('reads a value from the following token', () => {
    expect(parseCommand(['validate', '--gate', 'pre-commit'])).toEqual({
      kind: 'parsed',
      verb: 'validate',
      flags: { gate: 'pre-commit' },
    });
  });

  it('keeps everything after the first equals sign in the value', () => {
    expect(parseCommand(['invalidate', '--reason=a=b'])).toEqual({
      kind: 'parsed',
      verb: 'invalidate',
      flags: { reason: 'a=b' },
    });
  });

  it.each([
    [['assess', '--committed-only'], 'true'],
    [['assess', '--committed-only=true'], 'true'],
    [['assess', '--committed-only=false'], 'false'],
  ])('normalizes the boolean flag in %j to %s', (command, expected) => {
    expect(parseCommand(command)).toEqual({ kind: 'parsed', verb: 'assess', flags: { 'committed-only': expected } });
  });

  it('takes the mode action as the first bare token or as --action', () => {
    expect(parseCommand(['mode', 'disable', '--scope=clone'])).toEqual({
      kind: 'parsed',
      verb: 'mode',
      flags: { action: 'disable', scope: 'clone' },
    });
    expect(parseCommand(['review.mode', '--action=disable', '--scope=clone'])).toEqual({
      kind: 'parsed',
      verb: 'mode',
      flags: { action: 'disable', scope: 'clone' },
    });
  });
});

describe('parseCommand flag rejections', () => {
  it('rejects a boolean flag with a value that is not true or false', () => {
    expect(parseCommand(['assess', '--committed-only=maybe'])).toEqual({
      kind: 'rejected',
      code: 'flag_value_invalid',
      detail: 'committed-only',
    });
  });

  it('rejects the mode action given twice', () => {
    expect(parseCommand(['mode', 'status', '--action=enable'])).toEqual({
      kind: 'rejected',
      code: 'flag_duplicate',
      detail: 'action',
    });
  });

  it.each([['--cwd=/tmp/x'], ['--cwd']])('forbids %s on every verb (the workspace is fixed at startup)', (token) => {
    expect(parseCommand(['status', token, '/tmp/x'])).toEqual({
      kind: 'rejected',
      code: 'flag_forbidden',
      detail: 'cwd',
    });
  });

  it('rejects a flag the verb does not know, including the relay --input', () => {
    expect(parseCommand(['capture-result', '--input=-'])).toEqual({
      kind: 'rejected',
      code: 'flag_unknown',
      detail: 'input',
    });
    expect(parseCommand(['abandon', '--lenses=risk'])).toEqual({
      kind: 'rejected',
      code: 'flag_unknown',
      detail: 'lenses',
    });
  });

  it('rejects a flag given twice', () => {
    expect(parseCommand(['start', '--agent=a', '--agent=b'])).toEqual({
      kind: 'rejected',
      code: 'flag_duplicate',
      detail: 'agent',
    });
  });

  it.each([[['start', '--agent']], [['start', '--agent=']], [['start', '--agent', '--base-ref=main']]])(
    'rejects a value flag without a value in %j',
    (command) => {
      expect(parseCommand(command)).toEqual({ kind: 'rejected', code: 'flag_value_missing', detail: 'agent' });
    },
  );
});

describe('parseCommand token and verb rejections', () => {
  it.each([
    [['start', 'oops'], 'oops'],
    [['start', '-x'], '-x'],
    [['mode', 'status', 'extra'], 'extra'],
  ])('rejects the bare token in %j', (command, token) => {
    expect(parseCommand(command)).toEqual({ kind: 'rejected', code: 'token_unexpected', detail: token });
  });

  it('rejects an empty command', () => {
    expect(parseCommand([])).toEqual({ kind: 'rejected', code: 'command_empty' });
  });

  it('separates a verb that is not supported yet from one that does not exist', () => {
    expect(parseCommand(['store-reset'])).toEqual({
      kind: 'rejected',
      code: 'verb_unsupported',
      detail: 'store-reset',
    });
    expect(parseCommand(['review.store-reset'])).toEqual({
      kind: 'rejected',
      code: 'verb_unsupported',
      detail: 'store-reset',
    });
    expect(parseCommand(['frobnicate'])).toEqual({ kind: 'rejected', code: 'verb_unknown', detail: 'frobnicate' });
    expect(parseCommand(['--agent=a'])).toEqual({ kind: 'rejected', code: 'verb_unknown', detail: '--agent=a' });
  });
});

describe('parseCommand repeatable flags', () => {
  it('joins every occurrence of a repeatable flag with a NUL, in order', () => {
    expect(parseCommand(['start', '--intended-untracked=a.ts', '--intended-untracked', 'b c.ts'])).toEqual({
      kind: 'parsed',
      verb: 'start',
      flags: { 'intended-untracked': 'a.ts\0b c.ts' },
    });
  });

  it('still rejects a repeated flag that is not repeatable', () => {
    expect(parseCommand(['start', '--base-ref=a', '--base-ref=b'])).toEqual({
      kind: 'rejected',
      code: 'flag_duplicate',
      detail: 'base-ref',
    });
  });

  it('refuses the repeatable flag on a verb that does not declare it', () => {
    expect(parseCommand(['validate', '--intended-untracked=a'])).toEqual({
      kind: 'rejected',
      code: 'flag_unknown',
      detail: 'intended-untracked',
    });
  });
});
