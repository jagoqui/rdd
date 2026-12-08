import { createCandidateContext } from '#review-capture/domain/role-prompt/__test__/candidate-context.fixture.ts';
import { renderEvidenceBlock } from '#review-capture/domain/role-prompt/render-evidence-block/render-evidence-block.ts';
import { renderGeneratedSummary } from '#review-capture/domain/role-prompt/render-generated-summary/render-generated-summary.ts';

vi.mock('#review-capture/domain/role-prompt/render-generated-summary/render-generated-summary.ts');

describe('renderEvidenceBlock', () => {
  beforeEach(() => {
    vi.mocked(renderGeneratedSummary).mockImplementation((path) => `{"summary":"${path}"}`);
  });

  it('embeds name-status, numstat and patch verbatim under fixed headings', () => {
    const context = createCandidateContext({ omittedPaths: [] });

    const block = renderEvidenceBlock(context);

    expect(block).toBe(
      [
        `RDD_REVIEW_NAME_STATUS\n${context.nameStatus}\nRDD_REVIEW_NAME_STATUS_END`,
        `RDD_REVIEW_NUMSTAT\n${context.numstat}\nRDD_REVIEW_NUMSTAT_END`,
        `RDD_REVIEW_PATCH\n${context.patch}\nRDD_REVIEW_PATCH_END`,
      ].join('\n'),
    );
  });

  it('adds one generated section per omitted path with its manifest index', () => {
    const context = createCandidateContext();

    const block = renderEvidenceBlock(context);

    expect(renderGeneratedSummary).toHaveBeenCalledWith('dist/gen.js', context.manifest[2]);
    expect(
      block.endsWith('RDD_REVIEW_GENERATED 2 dist/gen.js\n{"summary":"dist/gen.js"}\nRDD_REVIEW_GENERATED_END'),
    ).toBe(true);
  });

  it('summarizes an omitted path that has no manifest entry', () => {
    const context = createCandidateContext({ omittedPaths: ['ghost.js'] });

    const block = renderEvidenceBlock(context);

    expect(renderGeneratedSummary).toHaveBeenCalledWith('ghost.js', undefined);
    expect(block).toContain('RDD_REVIEW_GENERATED -1 ghost.js\n');
  });
});
