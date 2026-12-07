import { commitValidation } from '#review-capture/application/capture/capture-validation/commit-validation/commit-validation.ts';
import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import type { CaptureRecord, CaptureUpdate } from '#review-capture/domain/capture-record/capture-record.model.ts';

const record = (revision: string): CaptureRecord => createCaptureRecord({ revision });
const update: CaptureUpdate = { status: 'escalated', capture: record('x').capture };
const next = () => ({ kind: 'next' as const, update });

const storeOf = () => ({ read: vi.fn(), replace: vi.fn() });

describe('commitValidation', () => {
  it('writes the step update against the revision it read', async () => {
    const store = storeOf();
    store.read.mockResolvedValue(record('r1'));
    store.replace.mockResolvedValue({ kind: 'replaced', record: record('r2') });

    await expect(commitValidation(store, 'l', next)).resolves.toEqual({ kind: 'committed', record: record('r2') });
    expect(store.replace).toHaveBeenCalledWith('l', 'r1', update);
  });

  it('re-reads and recomputes the step after a stale write', async () => {
    const store = storeOf();
    store.read.mockResolvedValueOnce(record('r1')).mockResolvedValueOnce(record('r2'));
    store.replace
      .mockResolvedValueOnce({ kind: 'stale' })
      .mockResolvedValueOnce({ kind: 'replaced', record: record('r3') });
    const step = vi.fn(next);

    await expect(commitValidation(store, 'l', step)).resolves.toMatchObject({ kind: 'committed' });
    expect(step).toHaveBeenCalledTimes(2);
    expect(store.replace).toHaveBeenLastCalledWith('l', 'r2', update);
  });

  it('gives up with a conflict after five stale writes', async () => {
    const store = storeOf();
    store.read.mockResolvedValue(record('r1'));
    store.replace.mockResolvedValue({ kind: 'stale' });

    await expect(commitValidation(store, 'l', next)).resolves.toEqual({ kind: 'refused', reason: 'capture_conflict' });
    expect(store.replace).toHaveBeenCalledTimes(5);
  });

  it('refuses a record that disappeared before the read', async () => {
    const store = storeOf();
    store.read.mockResolvedValue(undefined);

    await expect(commitValidation(store, 'l', next)).resolves.toEqual({ kind: 'refused', reason: 'record_missing' });
    expect(store.replace).not.toHaveBeenCalled();
  });

  it('refuses a record that disappeared before the write', async () => {
    const store = storeOf();
    store.read.mockResolvedValue(record('r1'));
    store.replace.mockResolvedValue({ kind: 'missing' });

    await expect(commitValidation(store, 'l', next)).resolves.toEqual({ kind: 'refused', reason: 'record_missing' });
  });

  it('hands a step refusal back without writing', async () => {
    const store = storeOf();
    store.read.mockResolvedValue(record('r1'));

    await expect(
      commitValidation(store, 'l', () => ({ kind: 'refused', reason: 'validator_attempts_exhausted' })),
    ).resolves.toEqual({ kind: 'refused', reason: 'validator_attempts_exhausted' });
    expect(store.replace).not.toHaveBeenCalled();
  });

  it('writes nothing when the step leaves the record unchanged', async () => {
    const store = storeOf();
    store.read.mockResolvedValue(record('r1'));

    await expect(commitValidation(store, 'l', () => ({ kind: 'unchanged' }))).resolves.toEqual({
      kind: 'unchanged',
      record: record('r1'),
    });
    expect(store.replace).not.toHaveBeenCalled();
  });
});
