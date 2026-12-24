import { createCaptureRecordStore } from '#compose-capture-store.ts';
import type { ReviewStateStore } from '#review-state/application/ports/review-state-store.port.ts';
import { computeCapturePhaseRevision } from '#review-state/domain/review-state/compute-capture-phase-revision/compute-capture-phase-revision.ts';
import { REVIEW_RECORD_SCHEMA } from '#review-state/domain/review-state/review-state.constants.ts';
import { createReviewCapture, createReviewState } from '#review-state/domain/review-state/review-state.mock.ts';
import type { ReviewRecord, ReviewState } from '#review-state/domain/review-state/review-state.model.ts';

vi.mock('#review-state/domain/review-state/compute-capture-phase-revision/compute-capture-phase-revision.ts');

const LINEAGE = 'review-0123456789abcdef';
const record = (state: ReviewState, revision = 'sha256:rev'): ReviewRecord => ({
  schema: REVIEW_RECORD_SCHEMA,
  revision,
  state,
});
const storeOf = () => ({
  createOrReplayStart: vi.fn(),
  createSuccessor: vi.fn(),
  read: vi.fn(),
  findActive: vi.fn(),
  replace: vi.fn(),
  discard: vi.fn(),
});
const asStore = (store: ReturnType<typeof storeOf>): ReviewStateStore => store;

describe('createCaptureRecordStore read', () => {
  beforeEach(() => {
    vi.mocked(computeCapturePhaseRevision).mockReturnValue('sha256:phase');
  });

  it('maps the stored record and its phase revision, with an empty capture when none is stored', async () => {
    const store = storeOf();
    const state = createReviewState();
    store.read.mockResolvedValue(record(state));

    await expect(createCaptureRecordStore(asStore(store)).read(LINEAGE)).resolves.toEqual({
      revision: 'sha256:rev',
      phaseRevision: 'sha256:phase',
      lineage: LINEAGE,
      status: 'reviewing',
      target: state.target,
      lenses: ['risk', 'reliability'],
      capture: createReviewCapture(),
      correctionBudget: 2,
      changedLines: 40,
    });
    expect(computeCapturePhaseRevision).toHaveBeenCalledWith(state);
  });

  it('carries the frozen reviewer, the stored capture and the acknowledgement token', async () => {
    const store = storeOf();
    const reviewer = {
      baseUrl: 'https://llm.example/v1',
      temperature: 0,
      roles: { lens: { model: 'm' }, refuter: { model: 'm' }, validator: { model: 'm' } },
    };
    const capture = createReviewCapture({ phaseEpoch: 2 });
    store.read.mockResolvedValue(
      record(createReviewState({ status: 'approved', reviewer, capture, acknowledgementToken: 'T' })),
    );

    await expect(createCaptureRecordStore(asStore(store)).read(LINEAGE)).resolves.toMatchObject({
      reviewer,
      capture,
      acknowledgementToken: 'T',
    });
  });

  it('reads nothing for an unknown lineage', async () => {
    const store = storeOf();
    store.read.mockResolvedValue(undefined);

    await expect(createCaptureRecordStore(asStore(store)).read(LINEAGE)).resolves.toBeUndefined();
  });
});

describe('createCaptureRecordStore replace', () => {
  beforeEach(() => {
    vi.mocked(computeCapturePhaseRevision).mockReturnValue('sha256:phase');
  });

  it('writes the update over the current state against the expected revision', async () => {
    const store = storeOf();
    const current = createReviewState({ acknowledgementToken: 'OLD' });
    const capture = createReviewCapture({ phaseEpoch: 1 });
    store.read.mockResolvedValue(record(current));
    store.replace.mockImplementation(async (_lineage: string, _revision: string, next: ReviewState) => ({
      kind: 'replaced',
      record: record(next, 'sha256:new'),
    }));

    const outcome = await createCaptureRecordStore(asStore(store)).replace(LINEAGE, 'sha256:rev', {
      status: 'approved',
      capture,
      acknowledgementToken: 'NEW',
    });

    expect(store.replace).toHaveBeenCalledWith(LINEAGE, 'sha256:rev', {
      ...current,
      status: 'approved',
      capture,
      acknowledgementToken: 'NEW',
    });
    expect(outcome).toMatchObject({ kind: 'replaced', record: { revision: 'sha256:new', status: 'approved' } });
  });

  it('drops a previous acknowledgement token when the update carries none', async () => {
    const store = storeOf();
    store.read.mockResolvedValue(record(createReviewState({ acknowledgementToken: 'OLD' })));
    store.replace.mockResolvedValue({ kind: 'stale', revision: 'sha256:other' });

    await createCaptureRecordStore(asStore(store)).replace(LINEAGE, 'sha256:rev', {
      status: 'reviewing',
      capture: createReviewCapture(),
    });

    expect(store.replace.mock.calls[0]?.[2]).not.toHaveProperty('acknowledgementToken');
  });
});

describe('createCaptureRecordStore replace refusals', () => {
  it('reports a missing lineage without writing', async () => {
    const store = storeOf();
    store.read.mockResolvedValue(undefined);

    await expect(
      createCaptureRecordStore(asStore(store)).replace(LINEAGE, 'sha256:rev', {
        status: 'reviewing',
        capture: createReviewCapture(),
      }),
    ).resolves.toEqual({ kind: 'missing' });
    expect(store.replace).not.toHaveBeenCalled();
  });

  it('reports a stale expected revision without writing', async () => {
    const store = storeOf();
    store.read.mockResolvedValue(record(createReviewState(), 'sha256:newer'));

    await expect(
      createCaptureRecordStore(asStore(store)).replace(LINEAGE, 'sha256:rev', {
        status: 'reviewing',
        capture: createReviewCapture(),
      }),
    ).resolves.toEqual({ kind: 'stale' });
    expect(store.replace).not.toHaveBeenCalled();
  });

  it('passes a stale or missing answer of the store through', async () => {
    const store = storeOf();
    store.read.mockResolvedValue(record(createReviewState()));
    store.replace.mockResolvedValue({ kind: 'missing' });

    await expect(
      createCaptureRecordStore(asStore(store)).replace(LINEAGE, 'sha256:rev', {
        status: 'reviewing',
        capture: createReviewCapture(),
      }),
    ).resolves.toEqual({ kind: 'missing' });
  });
});
