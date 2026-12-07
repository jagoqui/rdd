import { createCollectPlanner } from '#compose-collect-planner.ts';
import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import { planCollect } from '#review-capture/domain/collect-plan/plan-collect/plan-collect.ts';

vi.mock('#review-capture/domain/collect-plan/plan-collect/plan-collect.ts');

const store = { read: vi.fn(), replace: vi.fn() };

describe('createCollectPlanner', () => {
  it('offers the collect inputs of the plan under its phase revision', async () => {
    const inputs = [{ role: 'refuter' as const, operation: 'review.capture-refuter', arguments: [] }];
    store.read.mockResolvedValue(createCaptureRecord());
    vi.mocked(planCollect).mockReturnValue({
      kind: 'collect',
      reason: 'provider_refuter_required',
      phaseRevision: 'sha256:phase',
      inputs,
    });

    await expect(createCollectPlanner(store).plan('l')).resolves.toEqual({
      kind: 'collect',
      reason: 'provider_refuter_required',
      revision: 'sha256:phase',
      inputs,
    });
  });

  it('offers the stop of the plan under its phase revision', async () => {
    store.read.mockResolvedValue(createCaptureRecord());
    vi.mocked(planCollect).mockReturnValue({
      kind: 'stop',
      reason: 'unachievable_lens_slot',
      phaseRevision: 'sha256:phase',
    });

    await expect(createCollectPlanner(store).plan('l')).resolves.toEqual({
      kind: 'stop',
      reason: 'unachievable_lens_slot',
      revision: 'sha256:phase',
    });
  });

  it('offers nothing for an unknown lineage or a record the planner does not handle', async () => {
    store.read.mockResolvedValueOnce(undefined);

    await expect(createCollectPlanner(store).plan('l')).resolves.toBeUndefined();

    store.read.mockResolvedValue(createCaptureRecord({ status: 'approved' }));
    vi.mocked(planCollect).mockReturnValue(undefined);

    await expect(createCollectPlanner(store).plan('l')).resolves.toBeUndefined();
  });
});
