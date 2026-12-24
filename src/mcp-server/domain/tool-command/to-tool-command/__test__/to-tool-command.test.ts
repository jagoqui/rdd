import { toToolCommand } from '#mcp-server/domain/tool-command/to-tool-command/to-tool-command.ts';

describe('toToolCommand', () => {
  it('passes the tokens of the review tool exactly as given', () => {
    const command = ['status', '--lineage=review-a', '--cwd=/tmp/x'];

    expect(toToolCommand({ tool: 'review', input: { command } })).toEqual(command);
  });

  it('maps the mode status tool to the mode status verb', () => {
    expect(toToolCommand({ tool: 'review_mode_status' })).toEqual(['mode', 'status']);
  });

  it('maps the status tool to the status verb, with the lineage when given', () => {
    expect(toToolCommand({ tool: 'review_status', input: {} })).toEqual(['status']);
    expect(toToolCommand({ tool: 'review_status', input: { lineage: 'review-a' } })).toEqual([
      'status',
      '--lineage=review-a',
    ]);
  });

  it('maps the capabilities tool with and without a contract', () => {
    expect(toToolCommand({ tool: 'review_capabilities', input: {} })).toEqual(['capabilities']);
    expect(toToolCommand({ tool: 'review_capabilities', input: { contract: 'rdd.review-integration/v2' } })).toEqual([
      'capabilities',
      '--contract=rdd.review-integration/v2',
    ]);
  });

  it('maps an assess call without options to the bare verb', () => {
    expect(toToolCommand({ tool: 'review_assess', input: {} })).toEqual(['assess']);
  });

  it('maps every assess option to one inline token', () => {
    expect(
      toToolCommand({
        tool: 'review_assess',
        input: {
          base_ref: '--main',
          committed_only: true,
          escalate_item: 3,
          escalate_reason: 'touches the lock protocol',
        },
      }),
    ).toEqual([
      'assess',
      '--base-ref=--main',
      '--committed-only',
      '--escalate-item=3',
      '--escalate-reason=touches the lock protocol',
    ]);
  });

  it('passes the untracked declaration, one flag for each intended path', () => {
    expect(
      toToolCommand({
        tool: 'review_assess',
        input: {
          untracked_scope: 'select',
          expected_untracked_inventory: 'sha256:abc',
          intended_untracked: ['a b', 'c'],
        },
      }),
    ).toEqual([
      'assess',
      '--untracked-scope=select',
      '--expected-untracked-inventory=sha256:abc',
      '--intended-untracked=a b',
      '--intended-untracked=c',
    ]);
  });

  it('omits committed-only when it is false', () => {
    expect(toToolCommand({ tool: 'review_assess', input: { committed_only: false } })).toEqual(['assess']);
  });
});
