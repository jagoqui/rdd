import { canonicalJson } from '#review-capture/domain/role-prompt/canonical-json/canonical-json.ts';
import { renderEvidenceBlock } from '#review-capture/domain/role-prompt/render-evidence-block/render-evidence-block.ts';
import { renderManifestLine } from '#review-capture/domain/role-prompt/render-manifest-line/render-manifest-line.ts';
import {
  BINDING_MARKER,
  LENS_KEY,
  LINEAGE_ID_KEY,
  ORDER_KEY,
  REVISION_KEY,
  SUBJECT_HASH_KEY,
  TARGET_IDENTITY_KEY,
} from '#review-capture/domain/role-prompt/role-prompt.constants.ts';
import type { LensInputParts } from '#review-capture/domain/role-prompt/role-prompt.model.ts';

export const renderLensInput = ({ binding, lens, targetIdentity, context }: LensInputParts): string =>
  [
    `${BINDING_MARKER} ${canonicalJson({
      [LINEAGE_ID_KEY]: binding.lineage,
      [TARGET_IDENTITY_KEY]: targetIdentity,
      [LENS_KEY]: lens,
      [ORDER_KEY]: binding.order ?? 0,
      [REVISION_KEY]: binding.revision,
      [SUBJECT_HASH_KEY]: binding.subjectHash,
    })}`,
    renderManifestLine(context.manifest),
    renderEvidenceBlock(context),
  ].join('\n');
