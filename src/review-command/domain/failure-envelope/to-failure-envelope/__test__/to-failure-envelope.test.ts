import { Ajv2020 } from 'ajv/dist/2020.js';

import { VERB_NAMES } from '#review-command/domain/command-verb/command-verb.constants.ts';
import { FAILURE_CATALOG } from '#review-command/domain/failure-envelope/failure-envelope.constants.ts';
import type { FailureCode } from '#review-command/domain/failure-envelope/failure-envelope.model.ts';
import schema from '#review-command/domain/failure-envelope/rdd-review-integration-failure.schema.json' with {
  type: 'json',
};
import { toFailureEnvelope } from '#review-command/domain/failure-envelope/to-failure-envelope/to-failure-envelope.ts';

const validate = new Ajv2020({ strict: true, allErrors: true }).compile(schema);
const isFailureCode = (code: string): code is FailureCode => Object.hasOwn(FAILURE_CATALOG, code);
const codes = Object.keys(FAILURE_CATALOG).filter(isFailureCode);

describe('toFailureEnvelope', () => {
  it.each(codes)('builds a schema-valid envelope for %s', (code) => {
    const envelope = toFailureEnvelope({ operation: 'review.status', code });

    expect(validate(envelope), JSON.stringify(validate.errors)).toBe(true);
    expect(envelope).toMatchObject({
      schema: 'rdd.review-integration.failure/v2',
      contract: 'rdd.review-integration/v2',
      operation: 'review.status',
      code,
      required_inputs: [],
    });
  });

  it.each(VERB_NAMES)('names review.%s as an operation the schema accepts', (verb) => {
    const envelope = toFailureEnvelope({ operation: `review.${verb}`, code: 'internal_error' });

    expect(validate(envelope), JSON.stringify(validate.errors)).toBe(true);
  });

  it('accepts review.command for a command that never reached a verb', () => {
    const envelope = toFailureEnvelope({ operation: 'review.command', code: 'command_empty' });

    expect(validate(envelope), JSON.stringify(validate.errors)).toBe(true);
    expect(envelope).toMatchObject({
      phase: 'preflight',
      mutation_outcome: 'not_started',
      next_action: 'correct_request',
    });
  });

  it('appends a safe detail to the message', () => {
    const envelope = toFailureEnvelope({ operation: 'review.command', code: 'flag_unknown', detail: 'input' });

    expect(envelope.message).toBe('The flag is not accepted by this verb [input].');
  });

  it.each(['two words', 'new\nline', 'x'.repeat(65), '', '../../etc/passwd'])(
    'omits an unsafe detail (%j) from the message',
    (detail) => {
      const envelope = toFailureEnvelope({ operation: 'review.command', code: 'flag_unknown', detail });

      expect(envelope.message).toBe('The flag is not accepted by this verb.');
      expect(validate(envelope), JSON.stringify(validate.errors)).toBe(true);
    },
  );

  it('carries a canonical lineage and drops one that is not', () => {
    expect(
      toFailureEnvelope({ operation: 'review.status', code: 'review_state_corrupt', lineage: 'review-a' }),
    ).toMatchObject({
      lineage_id: 'review-a',
    });
    expect(
      toFailureEnvelope({ operation: 'review.status', code: 'review_state_corrupt', lineage: '../x' }),
    ).not.toHaveProperty('lineage_id');
  });

  it('tells the caller that a corrupted record needs a maintainer', () => {
    expect(toFailureEnvelope({ operation: 'review.status', code: 'review_state_corrupt' })).toMatchObject({
      authority_applicability: 'corrupted',
      replayability: 'manual_action_required',
      next_action: 'explicit-maintainer-action',
      retry_safe: false,
    });
  });

  it('tells the caller that a lock timeout is safe to retry with backoff', () => {
    expect(toFailureEnvelope({ operation: 'review.start', code: 'review_store_lock_timeout' })).toMatchObject({
      mutation_outcome: 'not_started',
      retry_safe: true,
      next_action: 'retry_with_bounded_backoff',
    });
  });
});

describe('toFailureEnvelope continuation', () => {
  it('sends a stale contract digest back to the contract resource without mutating', () => {
    const envelope = toFailureEnvelope({ operation: 'review.status', code: 'managed_assets_outdated' });

    expect(validate(envelope), JSON.stringify(validate.errors)).toBe(true);
    expect(envelope).toMatchObject({
      phase: 'preflight',
      mutation_outcome: 'not_started',
      next_action: 'stop',
      continuation: { operation: 'read_resource', uri: 'rdd://contract/orchestrator' },
    });
  });

  it('sends a refused invalidate with RDD off to the contract row that names how to turn it on', () => {
    const envelope = toFailureEnvelope({ operation: 'review.invalidate', code: 'rdd_disabled' });

    expect(validate(envelope), JSON.stringify(validate.errors)).toBe(true);
    expect(envelope).toMatchObject({
      mutation_outcome: 'not_started',
      next_action: 'stop',
      continuation: { operation: 'read_resource', uri: 'rdd://contract/orchestrator' },
    });
  });

  it('adds no continuation to a code that has none', () => {
    expect(toFailureEnvelope({ operation: 'review.status', code: 'internal_error' })).not.toHaveProperty(
      'continuation',
    );
  });
});
