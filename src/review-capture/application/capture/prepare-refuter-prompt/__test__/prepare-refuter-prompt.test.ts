import { prepareRefuterPrompt } from '#review-capture/application/capture/prepare-refuter-prompt/prepare-refuter-prompt.ts';
import { createCandidateContext } from '#review-capture/domain/candidate-context/candidate-context.mock.ts';
import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import { createRefuterRequest } from '#review-capture/domain/refuter/__test__/refuter.fixture.ts';
import { renderRefuterInput } from '#review-capture/domain/refuter/render-refuter-input/render-refuter-input.ts';
import { buildRolePrompt } from '#review-capture/domain/role-prompt/build-role-prompt/build-role-prompt.ts';
import { renderEvidenceBlock } from '#review-capture/domain/role-prompt/render-evidence-block/render-evidence-block.ts';
import { renderManifestLine } from '#review-capture/domain/role-prompt/render-manifest-line/render-manifest-line.ts';

vi.mock('#review-capture/domain/refuter/render-refuter-input/render-refuter-input.ts');
vi.mock('#review-capture/domain/role-prompt/build-role-prompt/build-role-prompt.ts');
vi.mock('#review-capture/domain/role-prompt/render-evidence-block/render-evidence-block.ts');
vi.mock('#review-capture/domain/role-prompt/render-manifest-line/render-manifest-line.ts');

const record = createCaptureRecord();
const request = createRefuterRequest();
const limits = { promptBudgetBytes: 100, diffCapBytes: 200 };
const schemas = { lens: 'L', refuter: 'REFUTER-SCHEMA', validator: 'V' };
const context = createCandidateContext();

const portsOf = (outcome: unknown) => ({ contexts: { read: vi.fn().mockResolvedValue(outcome) }, schemas, limits });

describe('prepareRefuterPrompt', () => {
  beforeEach(() => {
    vi.mocked(renderRefuterInput).mockReturnValue('INPUT');
    vi.mocked(renderManifestLine).mockReturnValue('MANIFEST');
    vi.mocked(renderEvidenceBlock).mockReturnValue('EVIDENCE');
    vi.mocked(buildRolePrompt).mockReturnValue({ kind: 'ready', prompt: 'PROMPT', bytes: 6 });
  });

  it('builds the refuter prompt from the claims request and the frozen evidence', async () => {
    const ports = portsOf({ kind: 'ready', context });

    await expect(prepareRefuterPrompt(ports, record, request)).resolves.toEqual({ kind: 'ready', prompt: 'PROMPT' });
    expect(ports.contexts.read).toHaveBeenCalledWith(record.target, limits);
    expect(renderRefuterInput).toHaveBeenCalledWith(request);
    expect(renderManifestLine).toHaveBeenCalledWith(context.manifest);
    expect(renderEvidenceBlock).toHaveBeenCalledWith(context);
    expect(buildRolePrompt).toHaveBeenCalledWith({
      role: 'refuter',
      inputText: 'INPUT',
      evidenceText: 'MANIFEST\nEVIDENCE',
      schemaText: 'REFUTER-SCHEMA',
      budgetBytes: 100,
    });
  });

  it('refuses a candidate that is over its context budget', async () => {
    await expect(prepareRefuterPrompt(portsOf({ kind: 'over_budget', bytes: 1 }), record, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'lens_context_budget_exceeded',
    });
  });

  it('refuses a prompt that is over the role budget', async () => {
    vi.mocked(buildRolePrompt).mockReturnValue({ kind: 'over_budget', bytes: 999 });

    await expect(prepareRefuterPrompt(portsOf({ kind: 'ready', context }), record, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'lens_context_budget_exceeded',
    });
  });

  it('refuses a candidate whose trees cannot be read', async () => {
    await expect(prepareRefuterPrompt(portsOf({ kind: 'unreadable', reason: 'x' }), record, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'candidate_unreadable',
    });
  });
});
