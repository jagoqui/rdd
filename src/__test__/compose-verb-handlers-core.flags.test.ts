import { rangeRequestOf, selectionRequestOf } from '#compose-verb-handlers-core-candidate.ts';
import { toRefusalFailure } from '#review-command/domain/failure-envelope/to-refusal-failure/to-refusal-failure.ts';
import { REFUSAL_REASON_CODES } from '#review-start/domain/start-result/start-result.constants.ts';

describe('rangeRequestOf', () => {
  it('maps no flag to a request that reviews the current changes', () => {
    expect(rangeRequestOf({})).toEqual({ committedOnly: false });
  });

  it('maps every range flag to its use case field and reads the boolean strings', () => {
    expect(
      rangeRequestOf({
        'base-ref': 'main',
        'committed-only': 'true',
        'escalate-item': '3',
        'escalate-reason': 'why',
        agent: 'claude-code',
      }),
    ).toEqual({
      baseRef: 'main',
      committedOnly: true,
      escalateItem: '3',
      escalateReason: 'why',
      agent: 'claude-code',
    });
    expect(rangeRequestOf({ 'committed-only': 'false' })).toEqual({ committedOnly: false });
  });
});

describe('selectionRequestOf', () => {
  it('maps no flag to an empty selection', () => {
    expect(selectionRequestOf({})).toEqual({});
  });

  it('splits the comma-joined lenses START renders and keeps the other fields', () => {
    expect(
      selectionRequestOf({ focus: 'risk', lenses: 'risk,reliability', 'lenses-reason': 'why', locale: 'es' }),
    ).toEqual({ focus: 'risk', lenses: ['risk', 'reliability'], lensesReason: 'why', locale: 'es' });
  });
});

describe('refusal reasons of START and STATUS', () => {
  it.each(REFUSAL_REASON_CODES)('maps %s to its own failure code', (reason) => {
    expect(toRefusalFailure({ operation: 'review.start', reason })).toMatchObject({ code: reason });
  });
});
