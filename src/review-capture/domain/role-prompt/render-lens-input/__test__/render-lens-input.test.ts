import {
  createCandidateContext,
  LINEAGE,
  REVISION,
  SUBJECT_HASH,
  TARGET_IDENTITY,
} from '#review-capture/domain/role-prompt/__test__/candidate-context.fixture.ts';
import { renderEvidenceBlock } from '#review-capture/domain/role-prompt/render-evidence-block/render-evidence-block.ts';
import { renderLensInput } from '#review-capture/domain/role-prompt/render-lens-input/render-lens-input.ts';
import { renderManifestLine } from '#review-capture/domain/role-prompt/render-manifest-line/render-manifest-line.ts';
import {
  LINEAGE_ID_KEY,
  SUBJECT_HASH_KEY,
  TARGET_IDENTITY_KEY,
} from '#review-capture/domain/role-prompt/role-prompt.constants.ts';

vi.mock('#review-capture/domain/role-prompt/render-evidence-block/render-evidence-block.ts');
vi.mock('#review-capture/domain/role-prompt/render-manifest-line/render-manifest-line.ts');

describe('renderLensInput', () => {
  beforeEach(() => {
    vi.mocked(renderManifestLine).mockReturnValue('MANIFEST-LINE');
    vi.mocked(renderEvidenceBlock).mockReturnValue('EVIDENCE-BLOCK');
  });

  it('renders the binding line, the manifest line and the evidence block', () => {
    const context = createCandidateContext();

    const input = renderLensInput({
      binding: {
        lineage: LINEAGE,
        revision: REVISION,
        subjectHash: SUBJECT_HASH,
        role: 'lens',
        lens: 'risk',
        order: 2,
      },
      lens: 'risk',
      targetIdentity: TARGET_IDENTITY,
      context,
    });

    const [bindingLine, ...rest] = input.split('\n');
    expect(bindingLine?.startsWith('RDD_REVIEW_BINDING ')).toBe(true);
    expect(JSON.parse(bindingLine?.slice('RDD_REVIEW_BINDING '.length) ?? '')).toEqual({
      [LINEAGE_ID_KEY]: LINEAGE,
      [TARGET_IDENTITY_KEY]: TARGET_IDENTITY,
      lens: 'risk',
      order: 2,
      revision: REVISION,
      [SUBJECT_HASH_KEY]: SUBJECT_HASH,
    });
    expect(rest).toEqual(['MANIFEST-LINE', 'EVIDENCE-BLOCK']);
    expect(renderManifestLine).toHaveBeenCalledWith(context.manifest);
    expect(renderEvidenceBlock).toHaveBeenCalledWith(context);
  });

  it('defaults the order to zero when the binding has none', () => {
    const input = renderLensInput({
      binding: { lineage: LINEAGE, revision: REVISION, subjectHash: SUBJECT_HASH, role: 'lens' },
      lens: 'reliability',
      targetIdentity: TARGET_IDENTITY,
      context: createCandidateContext(),
    });

    expect(input).toContain('"order":0');
    expect(input).toContain('"lens":"reliability"');
  });
});
