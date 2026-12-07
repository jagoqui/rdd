import { buildCandidateContext } from '#review-capture/domain/candidate-context/build-candidate-context/build-candidate-context.ts';
import { buildManifest } from '#review-capture/domain/candidate-context/build-manifest/build-manifest.ts';
import { createManifestEntry, createTarget } from '#review-capture/domain/candidate-context/candidate-context.mock.ts';
import { computeSubjectHash } from '#review-capture/domain/candidate-context/compute-subject-hash/compute-subject-hash.ts';
import { createAdded } from '#review-capture/domain/patch/patch.mock.ts';
import { renderNameStatus } from '#review-capture/domain/patch/render-name-status/render-name-status.ts';
import { renderNumstat } from '#review-capture/domain/patch/render-numstat/render-numstat.ts';
import { renderPatch } from '#review-capture/domain/patch/render-patch/render-patch.ts';
import { renderEvidenceBlock } from '#review-capture/domain/role-prompt/render-evidence-block/render-evidence-block.ts';
import { renderManifestLine } from '#review-capture/domain/role-prompt/render-manifest-line/render-manifest-line.ts';

vi.mock('#review-capture/domain/candidate-context/build-manifest/build-manifest.ts');
vi.mock('#review-capture/domain/candidate-context/compute-subject-hash/compute-subject-hash.ts');
vi.mock('#review-capture/domain/patch/render-name-status/render-name-status.ts');
vi.mock('#review-capture/domain/patch/render-numstat/render-numstat.ts');
vi.mock('#review-capture/domain/patch/render-patch/render-patch.ts');
vi.mock('#review-capture/domain/role-prompt/render-evidence-block/render-evidence-block.ts');
vi.mock('#review-capture/domain/role-prompt/render-manifest-line/render-manifest-line.ts');

const patchOf = (changes: ReadonlyArray<{ path: string }>): string => changes.map(({ path }) => `P:${path};`).join('');
const limits = { promptBudgetBytes: 100, diffCapBytes: 50 };
const plain = createAdded({ path: 'a.ts' });
const generated = createAdded({ path: 'dist/app.js' });

describe('buildCandidateContext', () => {
  beforeEach(() => {
    vi.mocked(renderPatch).mockImplementation(patchOf);
    vi.mocked(renderNameStatus).mockReturnValue('NS');
    vi.mocked(renderNumstat).mockReturnValue('NU');
    vi.mocked(buildManifest).mockReturnValue([
      createManifestEntry({ path: 'a.ts' }),
      createManifestEntry({ path: 'dist/app.js', generated: true }),
    ]);
    vi.mocked(renderManifestLine).mockReturnValue('1234567890');
    vi.mocked(renderEvidenceBlock).mockReturnValue('abcdefghij');
    vi.mocked(computeSubjectHash).mockReturnValue('sha256:subject');
  });

  it('builds the context with the generated paths listed but their patch omitted', () => {
    const outcome = buildCandidateContext({ target: createTarget(), changes: [plain, generated], limits });

    expect(outcome).toEqual({
      kind: 'ready',
      context: {
        manifest: expect.any(Array),
        nameStatus: 'NS',
        numstat: 'NU',
        patch: 'P:a.ts;',
        omittedPaths: ['dist/app.js'],
        promptBytes: 20,
        subjectHash: 'sha256:subject',
      },
    });
  });

  it('hashes the whole raw patch, generated content included', () => {
    const target = createTarget();

    buildCandidateContext({ target, changes: [plain, generated], limits });

    expect(computeSubjectHash).toHaveBeenCalledWith({
      target,
      manifest: expect.any(Array),
      rawPatch: 'P:a.ts;P:dist/app.js;',
    });
  });

  it('measures the manifest line and the evidence block in UTF-8 bytes', () => {
    vi.mocked(renderEvidenceBlock).mockReturnValue('ééé');

    const outcome = buildCandidateContext({ target: createTarget(), changes: [plain], limits });

    expect(outcome).toMatchObject({ kind: 'ready', context: { promptBytes: 16 } });
  });

  it('is over budget when the raw diff passes its cap, before any rendering', () => {
    vi.mocked(renderPatch).mockReturnValue('x'.repeat(51));

    expect(buildCandidateContext({ target: createTarget(), changes: [plain], limits })).toEqual({
      kind: 'over_budget',
      bytes: 51,
    });
    expect(buildManifest).not.toHaveBeenCalled();
  });

  it('is over budget when the prompt passes its budget and never truncates', () => {
    vi.mocked(renderEvidenceBlock).mockReturnValue('x'.repeat(91));

    expect(buildCandidateContext({ target: createTarget(), changes: [plain], limits })).toEqual({
      kind: 'over_budget',
      bytes: 101,
    });
  });

  it('accepts a diff and a prompt that exactly reach their limits', () => {
    vi.mocked(renderPatch).mockReturnValue('x'.repeat(50));
    vi.mocked(renderEvidenceBlock).mockReturnValue('x'.repeat(90));

    expect(buildCandidateContext({ target: createTarget(), changes: [plain], limits }).kind).toBe('ready');
  });
});
