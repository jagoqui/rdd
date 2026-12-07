import { evidenceReportsUnavailableInspection } from '#review-capture/domain/lens-result/evidence-reports-unavailable-inspection/evidence-reports-unavailable-inspection.ts';

describe('evidenceReportsUnavailableInspection', () => {
  it.each([
    ['Read denied on the immutable candidate tree', true],
    ['the frozen tree was denied by filesystem policy', true],
    ['cannot read diff for the candidate', true],
    ['Cannot read manifest of changed paths', true],
    ['the reviewer could not read the candidate at all', true],
    ['unable to read the candidate tree sha256:9f2c', true],
    ['inspection blocked by the sandbox', true],
    ['could not be inspected with read-only Git access', true],
    ['inspection blocked: read access denied for the candidate diff', true],
    ['PERMISSION   DENIED\nwhile opening the tree', true],
    ['read the manifest and inspected every path', false],
    ['inspected the tree: the loop still stops one entry short', false],
    ['the fixture was unavailable in the previous release; nothing else changed', false],
    ['', false],
  ])('classifies %j as %s', (text, expected) => {
    expect(evidenceReportsUnavailableInspection(text)).toBe(expected);
  });
});
