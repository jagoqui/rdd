import { createHash } from 'node:crypto';

import { Ajv2020 } from 'ajv/dist/2020.js';

import {
  admit,
  dispositionsOf,
  finding,
  MANIFEST,
  output,
  SUBJECT,
} from '#review-capture/application/admit-lens/admit-lens-result/__test__/admit-lens.fixtures.ts';
import { selectRefuterClaims } from '#review-capture/domain/finding-outcome/select-refuter-claims/select-refuter-claims.ts';
import { canonicalizeLensResult } from '#review-capture/domain/lens-result/canonicalize-lens-result/canonicalize-lens-result.ts';
import { computeResultHash } from '#review-capture/domain/lens-result/compute-result-hash/compute-result-hash.ts';
import {
  CAUSAL_DISPOSITION_KEY,
  EVIDENCE_CLASS_KEY,
  INSPECTION_KEY,
  PROOF_REFS_KEY,
  SUBJECT_HASH_KEY,
} from '#review-capture/domain/lens-result/lens-result.constants.ts';
import schema from '#review-capture/domain/lens-result/rdd-review-lens-result.schema.json' with { type: 'json' };
import { readAdmittedFindings } from '#review-capture/domain/review-finding/read-admitted-findings/read-admitted-findings.ts';

const validateSchema = new Ajv2020({ strict: true, allErrors: true }).compile(schema);
const blocker = (overrides: Record<string, unknown> = {}) =>
  finding({
    severity: 'BLOCKER',
    [EVIDENCE_CLASS_KEY]: 'deterministic',
    [CAUSAL_DISPOSITION_KEY]: 'introduced',
    ...overrides,
  });

describe('admitLensResult against the reference cases', () => {
  it('admits a complete, in scope result and binds the slot, the hashes and the value', () => {
    const raw = `review complete\n${JSON.stringify(output())}\n`;

    const decision = admit(raw);

    if (decision.kind !== 'admitted') {
      throw new Error(`expected an admission, got ${JSON.stringify(decision)}`);
    }
    expect(decision.role).toMatchObject({ role: 'lens', lens: 'reliability', order: 0, subjectHash: SUBJECT });
    expect(decision.role.artifactDigest).toBe(`sha256:${createHash('sha256').update(raw).digest('hex')}`);
    expect(decision.role.resultHash).toBe(computeResultHash(canonicalizeLensResult(decision.role.value)));
    expect(decision.role.value[INSPECTION_KEY]).toEqual({
      status: 'completed',
      paths: ['cmd/main.go', 'internal/a.go', 'internal/b.go'],
    });
    expect(validateSchema(decision.role.value), JSON.stringify(validateSchema.errors)).toBe(true);
  });

  it('round trips the persisted value into the findings the classifier reads', () => {
    const decision = admit(
      output({ findings: [blocker({ [EVIDENCE_CLASS_KEY]: 'inferential' }), finding({ id: 'R3-002' })] }),
    );

    const findings =
      decision.kind === 'admitted' ? readAdmittedFindings(decision.role.value, 'reliability') : undefined;

    expect(findings?.map(({ id, severity }) => `${id}:${severity}`)).toEqual(['R3-001:blocker', 'R3-002:major']);
    expect(selectRefuterClaims(findings ?? []).map(({ id }) => id)).toEqual(['R3-001']);
  });

  it('assigns ids to findings that carry none, with the prefix of the bound lens', () => {
    const { id: _id, ...anonymous } = finding();

    const decision = admit(output({ findings: [anonymous] }));

    expect(dispositionsOf(decision)).toEqual({ 'R3-001': undefined });
  });

  it.each([
    [
      'canonical unordered coverage and a contiguous location',
      output({ findings: [finding({ location: 'internal/a.go:7-7' })] }),
    ],
    [
      'wording outside the phrase family',
      output({ evidence: ['the fixture was unavailable in the previous release; nothing else changed'] }),
    ],
    ['an ipv4 socket address in evidence', output({ evidence: ['gunicorn.conf.py binds to 127.0.0.1:8000 only'] })],
    [
      'a dotted host and port in evidence',
      output({ evidence: ['reverse_proxy api.example.test:8000 behind the middleware'] }),
    ],
    ['a path shaped sentence in evidence', output({ evidence: ['helper moved: bogus.go:7'] })],
    [
      'a unique basename citation',
      output({ findings: [finding({ location: 'a.go:7', [PROOF_REFS_KEY]: ['diff: a.go:7'] })] }),
    ],
    [
      'a supporting proof the predicate knows',
      output({ findings: [finding({ [PROOF_REFS_KEY]: ['diff: docs/guide.md:3'] })] }),
    ],
    [
      'output after a leading reasoning block',
      `<think>\nthe guard opens with \`if err != nil {\`\n</think>\n${JSON.stringify(output())}\n`,
    ],
    ['a fenced block', `\`\`\`json\n${JSON.stringify(output())}\n\`\`\``],
  ])('admits %s', (_name, raw) => {
    expect(admit(raw, { isKnownPath: (path) => MANIFEST.includes(path) || path === 'docs/guide.md' }).kind).toBe(
      'admitted',
    );
  });
});

describe('admitLensResult against the reference rejections', () => {
  it.each([
    ['output with no JSON', 'no JSON here', 'incomplete'],
    ['two JSON objects', `before ${JSON.stringify(output())} between {"evidence":[]} after`, 'ambiguous'],
    ['a truncated object', '{"findings":[{"id":"R3-001","proof_refs":["x"', 'incomplete'],
    [
      'a nested result behind a malformed wrapper',
      '<think>`if err != nil {`</think>{"wrapper":!,"result":{"findings":[]}',
      'incomplete',
    ],
    ['an unknown top level field', JSON.stringify(output({ extra: true })), 'unknown_field'],
    [
      'an unknown finding field',
      JSON.stringify(output({ findings: [finding({ lens: 'reliability' })] })),
      'unknown_field',
    ],
    [
      'another subject hash echo',
      JSON.stringify(output({ [SUBJECT_HASH_KEY]: `sha256:${'9'.repeat(64)}` })),
      'binding_mismatch',
    ],
    ['another lens echo', JSON.stringify(output({ lens: 'risk' })), 'binding_mismatch'],
    ['an id of another lens', JSON.stringify(output({ findings: [finding({ id: 'R1-001' })] })), 'binding_mismatch'],
    ['a non ascii id', JSON.stringify(output({ findings: [finding({ id: 'R3-é' })] })), 'binding_mismatch'],
    ['a repeated finding id', JSON.stringify(output({ findings: [finding(), finding()] })), 'ambiguous'],
    [
      'a severe finding without classification',
      JSON.stringify(output({ findings: [finding({ severity: 'CRITICAL' })] })),
      'incomplete',
    ],
    [
      'a finding outside the frozen candidate',
      JSON.stringify(output({ findings: [finding({ location: 'unrelated/old.go:3' })] })),
      'out_of_scope',
    ],
    [
      'an invalid finding location',
      JSON.stringify(output({ findings: [finding({ location: 'internal/a.go:7-9,10' })] })),
      'out_of_scope',
    ],
    [
      'an unknown repository proof',
      JSON.stringify(output({ findings: [finding({ [PROOF_REFS_KEY]: ['diff: missing/old.go:3'] })] })),
      'out_of_scope',
    ],
    [
      'a non canonical repository proof',
      JSON.stringify(output({ findings: [finding({ [PROOF_REFS_KEY]: ['diff: ./secret.go:42'] })] })),
      'out_of_scope',
    ],
    [
      'a bare basename proof that is not in the manifest',
      JSON.stringify(output({ findings: [finding({ [PROOF_REFS_KEY]: ['diff: bogus.go:7'] })] })),
      'out_of_scope',
    ],
    [
      'evidence that reports a read failure under a completed status',
      JSON.stringify(output({ evidence: ['inspection blocked: read access denied for the candidate diff'] })),
      'incomplete',
    ],
  ])('rejects %s as %s', (_name, raw, reason) => {
    expect(admit(raw)).toMatchObject({ kind: 'rejected', reason });
  });
});
