import { reject } from '#review-capture/domain/admission/reject/reject.ts';
import { describeJsonCensus } from '#review-capture/domain/lens-result/describe-json-census/describe-json-census.ts';
import type { ExtractOutcome } from '#review-capture/domain/lens-result/lens-result.model.ts';
import { objectAfterTaggedProse } from '#review-capture/domain/lens-result/object-after-tagged-prose/object-after-tagged-prose.ts';
import { scanJsonObjects } from '#review-capture/domain/lens-result/scan-json-objects/scan-json-objects.ts';

const encoder = new TextEncoder();

export const extractJsonObject = (raw: string, maxBytes: number): ExtractOutcome => {
  if (maxBytes <= 0 || raw.trim() === '') {
    return reject('incomplete', 'reviewer output is empty or the byte bound is not positive');
  }
  const bytes = encoder.encode(raw).byteLength;
  if (bytes > maxBytes) {
    return reject('oversized', `reviewer output has ${bytes} bytes, over the bound of ${maxBytes}`);
  }
  const scan = scanJsonObjects(raw);
  if (scan.depth !== 0 && scan.candidates.length === 0) {
    const value = objectAfterTaggedProse(raw, scan.openStart);
    if (value !== undefined) {
      return { kind: 'extracted', json: JSON.stringify(value), value };
    }
  }
  const [only, ...others] = scan.candidates;
  if (scan.depth !== 0 || only === undefined) {
    return reject(
      'incomplete',
      `reviewer output contains no complete JSON object: ${describeJsonCensus(scan.census, raw.length)}`,
    );
  }
  if (others.length > 0) {
    return reject('ambiguous', 'reviewer output contains multiple JSON objects');
  }
  return { kind: 'extracted', json: raw.slice(only.start, only.end).trim(), value: only.value };
};
