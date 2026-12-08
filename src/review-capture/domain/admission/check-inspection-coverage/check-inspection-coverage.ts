import type { Rejection } from '#review-capture/domain/admission/admission.model.ts';
import { reject } from '#review-capture/domain/admission/reject/reject.ts';
import { isCanonicalLogicalPath } from '#review-capture/domain/lens-result/is-canonical-logical-path/is-canonical-logical-path.ts';

export const checkInspectionCoverage = (
  paths: ReadonlyArray<string>,
  manifestPaths: ReadonlyArray<string>,
): Rejection | undefined => {
  const inspected = new Set(paths);
  if (inspected.size !== paths.length || !paths.every(isCanonicalLogicalPath)) {
    return reject('out_of_scope', 'inspection_paths_not_canonical');
  }
  const frozen = new Set(manifestPaths);
  const foreign = [...inspected].filter((path) => !frozen.has(path)).length;
  if (foreign > 0) {
    return reject('out_of_scope', `foreign_inspection_paths:${foreign}`);
  }
  const missing = [...frozen].filter((path) => !inspected.has(path)).length;
  return missing > 0 ? reject('coverage', `missing_frozen_manifest_paths:${missing}`) : undefined;
};
