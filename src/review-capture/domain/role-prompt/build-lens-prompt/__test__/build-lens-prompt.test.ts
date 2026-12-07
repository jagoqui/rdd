import { ROLE_PROMPT_BUDGET_BYTES } from '#review-capture/domain/context-limits/context-limits.constants.ts';
import {
  createCandidateContext,
  LINEAGE,
  REVISION,
  SUBJECT_HASH,
  TARGET_IDENTITY,
} from '#review-capture/domain/role-prompt/__test__/candidate-context.fixture.ts';
import { assemblePrompt } from '#review-capture/domain/role-prompt/assemble-prompt/assemble-prompt.ts';
import { buildLensPrompt } from '#review-capture/domain/role-prompt/build-lens-prompt/build-lens-prompt.ts';
import { renderLensInput } from '#review-capture/domain/role-prompt/render-lens-input/render-lens-input.ts';
import { renderLensInstruction } from '#review-capture/domain/role-prompt/render-lens-instruction/render-lens-instruction.ts';

vi.mock('#review-capture/domain/role-prompt/assemble-prompt/assemble-prompt.ts');
vi.mock('#review-capture/domain/role-prompt/render-lens-input/render-lens-input.ts');
vi.mock('#review-capture/domain/role-prompt/render-lens-instruction/render-lens-instruction.ts');

const binding = {
  lineage: LINEAGE,
  revision: REVISION,
  subjectHash: SUBJECT_HASH,
  role: 'lens',
  lens: 'risk',
  order: 0,
} as const;
const context = createCandidateContext();

describe('buildLensPrompt', () => {
  beforeEach(() => {
    vi.mocked(renderLensInstruction).mockReturnValue('INSTRUCTION');
    vi.mocked(renderLensInput).mockReturnValue('INPUT');
    vi.mocked(assemblePrompt).mockReturnValue({ kind: 'ready', prompt: 'PROMPT', bytes: 6 });
  });

  it('assembles the lens instruction, the lens input and the schema text under the role budget', () => {
    const outcome = buildLensPrompt({
      binding,
      lens: 'risk',
      targetIdentity: TARGET_IDENTITY,
      context,
      schemaText: 'SCHEMA',
    });

    expect(renderLensInstruction).toHaveBeenCalledWith('risk', context.manifest.length);
    expect(renderLensInput).toHaveBeenCalledWith({ binding, lens: 'risk', targetIdentity: TARGET_IDENTITY, context });
    expect(assemblePrompt).toHaveBeenCalledWith({
      instruction: 'INSTRUCTION',
      input: 'INPUT',
      schemaText: 'SCHEMA',
      budgetBytes: ROLE_PROMPT_BUDGET_BYTES,
    });
    expect(outcome).toEqual({ kind: 'ready', prompt: 'PROMPT', bytes: 6 });
  });

  it('honors an explicit budget and passes an over-budget answer through untouched', () => {
    vi.mocked(assemblePrompt).mockReturnValue({ kind: 'over_budget', bytes: 99 });

    const outcome = buildLensPrompt({
      binding,
      lens: 'risk',
      targetIdentity: TARGET_IDENTITY,
      context,
      schemaText: 'SCHEMA',
      budgetBytes: 10,
    });

    expect(assemblePrompt).toHaveBeenCalledWith(expect.objectContaining({ budgetBytes: 10 }));
    expect(outcome).toEqual({ kind: 'over_budget', bytes: 99 });
  });
});
