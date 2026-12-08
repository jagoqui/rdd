import type { ReviewLens } from '#review-capture/domain/review-lens/review-lens.model.ts';
import { LENS_MANDATES } from '#review-capture/domain/role-prompt/lens-mandates.constants.ts';
import {
  INJECTION_GUARD,
  LENS_CAUSALITY,
  LENS_CITATIONS,
  LENS_HONESTY,
  NO_TOOLS_NOTICE,
  SEVERITY_RULES,
} from '#review-capture/domain/role-prompt/prompt-instructions.constants.ts';
import {
  GENERATED_MARKER,
  MANIFEST_MARKER,
  PATCH_MARKER,
} from '#review-capture/domain/role-prompt/role-prompt.constants.ts';

const scope = (pathCount: number): string =>
  `Scope. The sections in the Input below are the complete and only view of this candidate: all ${pathCount} changed paths are represented in the canonical manifest order carried by ${MANIFEST_MARKER}. Authored paths and dependency lockfiles carry full patches in ${PATCH_MARKER}; other generated paths carry metadata summaries in ${GENERATED_MARKER} sections, marked content_omitted, without content hunks. ${NO_TOOLS_NOTICE}`;

const returnShape =
  'Return. Emit exactly one JSON object and nothing else: no prose before or after it, no markdown fence, no task envelope. It must validate against the schema in the Output schema section at the end of this prompt. When you inspected the complete candidate, set inspection.status to "completed" and inspection.paths to the complete unique unordered set of every manifest path. When you could not inspect the candidate, set inspection.status to "unavailable", leave inspection.paths empty, and set inspection.reason to a non-empty explanation -- inspection.status and inspection.reason are the typed signal admission reads for this decision; evidence prose is not a substitute for them. Each finding location is one path:line or path:start-end inclusive span. findings and evidence must both be present, and evidence must be non-empty.';

export const renderLensInstruction = (lens: ReviewLens, pathCount: number): string => {
  const { title, focus } = LENS_MANDATES[lens];
  return [
    `You are the ${title} lens of one bounded RDD review. ${focus}`,
    scope(pathCount),
    INJECTION_GUARD,
    LENS_CAUSALITY,
    SEVERITY_RULES,
    returnShape,
    LENS_CITATIONS,
    LENS_HONESTY,
  ].join('\n\n');
};
