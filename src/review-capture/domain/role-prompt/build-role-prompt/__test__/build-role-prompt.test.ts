import { ROLE_PROMPT_BUDGET_BYTES } from '#review-capture/domain/context-limits/context-limits.constants.ts';
import { assemblePrompt } from '#review-capture/domain/role-prompt/assemble-prompt/assemble-prompt.ts';
import { buildRolePrompt } from '#review-capture/domain/role-prompt/build-role-prompt/build-role-prompt.ts';
import {
  REFUTER_INSTRUCTION,
  VALIDATOR_INSTRUCTION,
} from '#review-capture/domain/role-prompt/prompt-instructions.constants.ts';

vi.mock('#review-capture/domain/role-prompt/assemble-prompt/assemble-prompt.ts');

describe('buildRolePrompt', () => {
  beforeEach(() => {
    vi.mocked(assemblePrompt).mockReturnValue({ kind: 'ready', prompt: 'PROMPT', bytes: 6 });
  });

  it.each([
    ['refuter', REFUTER_INSTRUCTION],
    ['validator', VALIDATOR_INSTRUCTION],
  ] as const)('uses the %s instruction and the input followed by its evidence', (role, instruction) => {
    const outcome = buildRolePrompt({ role, inputText: 'REQUEST', evidenceText: 'EVIDENCE', schemaText: 'SCHEMA' });

    expect(assemblePrompt).toHaveBeenCalledWith({
      instruction,
      input: 'REQUEST\nEVIDENCE',
      schemaText: 'SCHEMA',
      budgetBytes: ROLE_PROMPT_BUDGET_BYTES,
    });
    expect(outcome).toEqual({ kind: 'ready', prompt: 'PROMPT', bytes: 6 });
  });

  it('honors an explicit budget and passes an over-budget answer through', () => {
    vi.mocked(assemblePrompt).mockReturnValue({ kind: 'over_budget', bytes: 50 });

    const outcome = buildRolePrompt({
      role: 'refuter',
      inputText: 'a',
      evidenceText: 'b',
      schemaText: 'c',
      budgetBytes: 7,
    });

    expect(assemblePrompt).toHaveBeenCalledWith(expect.objectContaining({ budgetBytes: 7 }));
    expect(outcome).toEqual({ kind: 'over_budget', bytes: 50 });
  });
});
