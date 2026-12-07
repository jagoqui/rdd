import { UNFROZEN_POLICY } from '#review-capture/application/capture/prepare-validator-prompt/prepare-validator-prompt.constants.ts';
import { prepareValidatorPrompt } from '#review-capture/application/capture/prepare-validator-prompt/prepare-validator-prompt.ts';
import {
  createCandidateContext,
  createTarget,
} from '#review-capture/domain/candidate-context/candidate-context.mock.ts';
import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import { createFixFinding } from '#review-capture/domain/correction-plan/__test__/correction-plan.fixture.ts';
import { readFixFindings } from '#review-capture/domain/reduction/settle-correction-plan/read-fix-findings/read-fix-findings.ts';
import { buildRolePrompt } from '#review-capture/domain/role-prompt/build-role-prompt/build-role-prompt.ts';
import { renderEvidenceBlock } from '#review-capture/domain/role-prompt/render-evidence-block/render-evidence-block.ts';
import { createValidatorRequest } from '#review-capture/domain/validator/__test__/validator.fixture.ts';
import { buildValidatorRequest } from '#review-capture/domain/validator/build-validator-request/build-validator-request.ts';
import { renderValidatorInput } from '#review-capture/domain/validator/render-validator-input/render-validator-input.ts';

vi.mock('#review-capture/domain/reduction/settle-correction-plan/read-fix-findings/read-fix-findings.ts');
vi.mock('#review-capture/domain/role-prompt/build-role-prompt/build-role-prompt.ts');
vi.mock('#review-capture/domain/role-prompt/render-evidence-block/render-evidence-block.ts');
vi.mock('#review-capture/domain/validator/build-validator-request/build-validator-request.ts');
vi.mock('#review-capture/domain/validator/render-validator-input/render-validator-input.ts');

const record = createCaptureRecord({ status: 'correction_required' });
const fixTarget = createTarget({ kind: 'fix-diff', identity: 'sha256:fix' });
const input = { record, fixTarget, changedPaths: ['src/a.ts'], requestHash: 'sha256:validation' };
const limits = { promptBudgetBytes: 100, diffCapBytes: 200 };
const schemas = { lens: 'L', refuter: 'R', validator: 'VALIDATOR-SCHEMA' };
const context = createCandidateContext();
const request = createValidatorRequest();

const portsOf = (outcome: unknown) => ({ contexts: { read: vi.fn().mockResolvedValue(outcome) }, schemas, limits });

describe('prepareValidatorPrompt', () => {
  beforeEach(() => {
    vi.mocked(readFixFindings).mockReturnValue([createFixFinding()]);
    vi.mocked(buildValidatorRequest).mockReturnValue(request);
    vi.mocked(renderValidatorInput).mockReturnValue('INPUT');
    vi.mocked(renderEvidenceBlock).mockReturnValue('EVIDENCE');
    vi.mocked(buildRolePrompt).mockReturnValue({ kind: 'ready', prompt: 'PROMPT', bytes: 6 });
  });

  it('binds the validator request to the fix target and builds the prompt from the fix-diff evidence', async () => {
    const ports = portsOf({ kind: 'ready', context });

    await expect(prepareValidatorPrompt(ports, input)).resolves.toEqual({ kind: 'ready', prompt: 'PROMPT', request });
    expect(readFixFindings).toHaveBeenCalledWith(record.capture);
    expect(ports.contexts.read).toHaveBeenCalledWith(fixTarget, limits);
    expect(buildValidatorRequest).toHaveBeenCalledWith({
      policy: UNFROZEN_POLICY,
      fixFindings: [createFixFinding()],
      correctionPaths: ['src/a.ts'],
      correctionTargetIdentity: 'sha256:fix',
      requestHash: 'sha256:validation',
    });
    expect(renderValidatorInput).toHaveBeenCalledWith(request);
    expect(renderEvidenceBlock).toHaveBeenCalledWith(context);
    expect(buildRolePrompt).toHaveBeenCalledWith({
      role: 'validator',
      inputText: 'INPUT',
      evidenceText: 'EVIDENCE',
      schemaText: 'VALIDATOR-SCHEMA',
      budgetBytes: 100,
    });
  });

  it('refuses a record whose fix findings can no longer be read before touching the repository', async () => {
    vi.mocked(readFixFindings).mockReturnValue(undefined);
    const ports = portsOf({ kind: 'ready', context });

    await expect(prepareValidatorPrompt(ports, input)).resolves.toEqual({
      kind: 'refused',
      reason: 'capture_binding_mismatch',
    });
    expect(ports.contexts.read).not.toHaveBeenCalled();
  });

  it('refuses a fix-diff over its context budget', async () => {
    await expect(prepareValidatorPrompt(portsOf({ kind: 'over_budget', bytes: 1 }), input)).resolves.toEqual({
      kind: 'refused',
      reason: 'lens_context_budget_exceeded',
    });
  });

  it('refuses a fix-diff whose trees cannot be read', async () => {
    await expect(prepareValidatorPrompt(portsOf({ kind: 'unreadable', reason: 'x' }), input)).resolves.toEqual({
      kind: 'refused',
      reason: 'candidate_unreadable',
    });
  });

  it('refuses a prompt over the role budget', async () => {
    vi.mocked(buildRolePrompt).mockReturnValue({ kind: 'over_budget', bytes: 999 });

    await expect(prepareValidatorPrompt(portsOf({ kind: 'ready', context }), input)).resolves.toEqual({
      kind: 'refused',
      reason: 'lens_context_budget_exceeded',
    });
  });
});
