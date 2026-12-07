import { buildManifest } from '#review-capture/domain/candidate-context/build-manifest/build-manifest.ts';
import type {
  BuildContextInput,
  CandidateContextBuild,
  EvidenceSource,
} from '#review-capture/domain/candidate-context/candidate-context.model.ts';
import { computeSubjectHash } from '#review-capture/domain/candidate-context/compute-subject-hash/compute-subject-hash.ts';
import { renderNameStatus } from '#review-capture/domain/patch/render-name-status/render-name-status.ts';
import { renderNumstat } from '#review-capture/domain/patch/render-numstat/render-numstat.ts';
import { renderPatch } from '#review-capture/domain/patch/render-patch/render-patch.ts';
import { renderEvidenceBlock } from '#review-capture/domain/role-prompt/render-evidence-block/render-evidence-block.ts';
import { renderManifestLine } from '#review-capture/domain/role-prompt/render-manifest-line/render-manifest-line.ts';

const byteLength = (text: string): number => Buffer.byteLength(text, 'utf8');

const measurePrompt = (source: EvidenceSource): number =>
  byteLength(renderManifestLine(source.manifest)) + byteLength(renderEvidenceBlock(source));

export const buildCandidateContext = ({ target, changes, limits }: BuildContextInput): CandidateContextBuild => {
  const rawPatch = renderPatch(changes);
  const rawBytes = byteLength(rawPatch);
  if (rawBytes > limits.diffCapBytes) {
    return { kind: 'over_budget', bytes: rawBytes };
  }
  const manifest = buildManifest(changes);
  const omitted = new Set(manifest.filter((entry) => entry.generated).map((entry) => entry.path));
  const source: EvidenceSource = {
    manifest,
    nameStatus: renderNameStatus(changes),
    numstat: renderNumstat(changes),
    patch: renderPatch(changes.filter((change) => !omitted.has(change.path))),
    omittedPaths: [...omitted],
  };
  const promptBytes = measurePrompt(source);
  if (promptBytes > limits.promptBudgetBytes) {
    return { kind: 'over_budget', bytes: promptBytes };
  }
  return {
    kind: 'ready',
    context: { ...source, promptBytes, subjectHash: computeSubjectHash({ target, manifest, rawPatch }) },
  };
};
