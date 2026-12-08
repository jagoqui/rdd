import { prepareLensPrompt } from '#review-capture/application/capture/prepare-lens-prompt/prepare-lens-prompt.ts';
import {
  createCandidateContext,
  createManifestEntry,
} from '#review-capture/domain/candidate-context/candidate-context.mock.ts';
import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import { buildLensPrompt } from '#review-capture/domain/role-prompt/build-lens-prompt/build-lens-prompt.ts';

vi.mock('#review-capture/domain/role-prompt/build-lens-prompt/build-lens-prompt.ts');

const record = createCaptureRecord();
const binding = { lineage: 'l', revision: 'p', subjectHash: 's', role: 'lens' as const, lens: 'risk', order: 0 };
const limits = { promptBudgetBytes: 100, diffCapBytes: 200 };
const schemas = { lens: 'LENS-SCHEMA', refuter: 'R', validator: 'V' };
const context = createCandidateContext({
  manifest: [createManifestEntry({ path: 'a.ts' }), createManifestEntry({ path: 'b.ts' })],
});

const portsOf = (outcome: unknown) => ({ contexts: { read: vi.fn().mockResolvedValue(outcome) }, schemas, limits });

describe('prepareLensPrompt', () => {
  it('builds the lens prompt from the frozen context and lists the manifest paths', async () => {
    vi.mocked(buildLensPrompt).mockReturnValue({ kind: 'ready', prompt: 'PROMPT', bytes: 6 });
    const ports = portsOf({ kind: 'ready', context });

    await expect(prepareLensPrompt(ports, record, 'risk', binding)).resolves.toEqual({
      kind: 'ready',
      prompt: 'PROMPT',
      manifestPaths: ['a.ts', 'b.ts'],
    });
    expect(ports.contexts.read).toHaveBeenCalledWith(record.target, limits);
    expect(buildLensPrompt).toHaveBeenCalledWith({
      binding,
      lens: 'risk',
      targetIdentity: record.target.identity,
      context,
      schemaText: 'LENS-SCHEMA',
      budgetBytes: 100,
    });
  });

  it('refuses a candidate that is over its context budget', async () => {
    await expect(
      prepareLensPrompt(portsOf({ kind: 'over_budget', bytes: 1 }), record, 'risk', binding),
    ).resolves.toEqual({
      kind: 'refused',
      reason: 'lens_context_budget_exceeded',
    });
  });

  it('refuses a prompt that is over the role budget', async () => {
    vi.mocked(buildLensPrompt).mockReturnValue({ kind: 'over_budget', bytes: 999 });

    await expect(prepareLensPrompt(portsOf({ kind: 'ready', context }), record, 'risk', binding)).resolves.toEqual({
      kind: 'refused',
      reason: 'lens_context_budget_exceeded',
    });
  });

  it('refuses a candidate whose trees cannot be read', async () => {
    await expect(
      prepareLensPrompt(portsOf({ kind: 'unreadable', reason: 'x' }), record, 'risk', binding),
    ).resolves.toEqual({ kind: 'refused', reason: 'candidate_unreadable' });
  });
});
