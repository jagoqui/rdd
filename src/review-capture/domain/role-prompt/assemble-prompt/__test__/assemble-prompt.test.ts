import { assemblePrompt } from '#review-capture/domain/role-prompt/assemble-prompt/assemble-prompt.ts';

describe('assemblePrompt', () => {
  it('lays out the instruction, the input and the output schema', () => {
    const outcome = assemblePrompt({ instruction: 'DO', input: 'IN', schemaText: '{}', budgetBytes: 1000 });

    expect(outcome).toEqual({ kind: 'ready', prompt: 'DO\n\nInput:\nIN\n\nOutput schema:\n{}', bytes: 32 });
  });

  it('measures utf8 bytes, not characters', () => {
    const outcome = assemblePrompt({ instruction: 'ñ', input: 'é', schemaText: '€', budgetBytes: 1000 });

    expect(outcome.kind === 'ready' && outcome.bytes).toBe(Buffer.byteLength('ñ\n\nInput:\né\n\nOutput schema:\n€'));
  });

  it('accepts a prompt that exactly fits the budget', () => {
    const outcome = assemblePrompt({ instruction: 'a', input: 'b', schemaText: 'c', budgetBytes: 29 });

    expect(outcome.kind).toBe('ready');
  });

  it('refuses a prompt one byte over the budget and reports its size without truncating', () => {
    const outcome = assemblePrompt({ instruction: 'a', input: 'b', schemaText: 'c', budgetBytes: 28 });

    expect(outcome).toEqual({ kind: 'over_budget', bytes: 29 });
  });
});
