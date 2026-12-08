import { commitCapture } from '#review-capture/application/capture/commit-capture/commit-capture.ts';
import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import type { CaptureRecord, CaptureUpdate } from '#review-capture/domain/capture-record/capture-record.model.ts';

const record = (revision: string): CaptureRecord => createCaptureRecord({ revision });
const update: CaptureUpdate = { status: 'approved', capture: record('x').capture, acknowledgementToken: 't' };
const next = () => ({ kind: 'next' as const, update });

const storeOf = () => ({ read: vi.fn(), replace: vi.fn() });

describe('commitCapture', () => {
  it('writes the step update against the revision it read', async () => {
    const store = storeOf();
    store.read.mockResolvedValue(record('r1'));
    store.replace.mockResolvedValue({ kind: 'replaced', record: record('r2') });

    await expect(commitCapture(store, 'l', next)).resolves.toEqual({ kind: 'committed', record: record('r2') });
    expect(store.replace).toHaveBeenCalledWith('l', 'r1', update);
  });

  it('re-reads and recomputes the step after a stale write', async () => {
    const store = storeOf();
    store.read.mockResolvedValueOnce(record('r1')).mockResolvedValueOnce(record('r2'));
    store.replace
      .mockResolvedValueOnce({ kind: 'stale' })
      .mockResolvedValueOnce({ kind: 'replaced', record: record('r3') });
    const step = vi.fn(next);

    await expect(commitCapture(store, 'l', step)).resolves.toMatchObject({ kind: 'committed' });
    expect(step).toHaveBeenCalledTimes(2);
    expect(store.replace).toHaveBeenLastCalledWith('l', 'r2', update);
  });

  it('gives up with a conflict after five stale writes', async () => {
    const store = storeOf();
    store.read.mockResolvedValue(record('r1'));
    store.replace.mockResolvedValue({ kind: 'stale' });

    await expect(commitCapture(store, 'l', next)).resolves.toEqual({ kind: 'refused', reason: 'capture_conflict' });
    expect(store.replace).toHaveBeenCalledTimes(5);
  });

  it('refuses a missing record before and during the write', async () => {
    const store = storeOf();
    store.read.mockResolvedValueOnce(undefined);

    await expect(commitCapture(store, 'l', next)).resolves.toEqual({ kind: 'refused', reason: 'record_missing' });

    store.read.mockResolvedValue(record('r1'));
    store.replace.mockResolvedValue({ kind: 'missing' });

    await expect(commitCapture(store, 'l', next)).resolves.toEqual({ kind: 'refused', reason: 'record_missing' });
  });

  it('returns the refusal of the step without writing', async () => {
    const store = storeOf();
    store.read.mockResolvedValue(record('r1'));

    await expect(commitCapture(store, 'l', () => ({ kind: 'refused', reason: 'slot_unavailable' }))).resolves.toEqual({
      kind: 'refused',
      reason: 'slot_unavailable',
    });
    expect(store.replace).not.toHaveBeenCalled();
  });
});
