import { validateGate } from '#review-validate/application/validate-gate/validate-gate.use-case.ts';

const ports = (enabled: boolean) => ({ mode: { isEnabled: async () => enabled } });

describe('validateGate', () => {
  it('reports unmanaged delivery while RDD is on', async () => {
    await expect(validateGate(ports(true), 'pre-commit')).resolves.toMatchObject({
      kind: 'reported',
      wire: { allowed: false, delivery: 'unmanaged', context: { gate: 'pre-commit' } },
    });
  });

  it('reports disabled/unmanaged delivery while RDD is off', async () => {
    await expect(validateGate(ports(false), 'release')).resolves.toMatchObject({
      kind: 'reported',
      wire: { allowed: false, delivery: 'disabled/unmanaged' },
    });
  });

  it('refuses an unknown gate without consulting the mode', async () => {
    const isEnabled = vi.fn(async () => true);

    await expect(validateGate({ mode: { isEnabled } }, 'pre-merge')).resolves.toEqual({
      kind: 'refused',
      reason: 'gate_invalid',
    });
    expect(isEnabled).not.toHaveBeenCalled();
  });
});
