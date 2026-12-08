import { changeCloneMode } from '#mode/application/change-clone-mode/change-clone-mode.use-case.ts';
import { readModeStatus } from '#mode/application/read-mode-status/read-mode-status.use-case.ts';
import { planCloneChange } from '#mode/domain/clone-override/plan-clone-change/plan-clone-change.ts';
import { createModePortsMock, FIXED_NOW } from '#testing/mocks/mode-ports.mock.ts';
import { createModeStatusFixture } from '#testing/mocks/mode-status.mock.ts';
import { createOverrideRecordFixture } from '#testing/mocks/override-record.mock.ts';

vi.mock('#mode/application/read-mode-status/read-mode-status.use-case.ts');
vi.mock('#mode/domain/clone-override/plan-clone-change/plan-clone-change.ts');

const status = createModeStatusFixture({ clone: 'off', effective: 'off', source: 'clone' });
const record = createOverrideRecordFixture();

beforeEach(() => {
  vi.mocked(readModeStatus).mockResolvedValue(status);
  vi.mocked(planCloneChange).mockReturnValue({ kind: 'keep' });
});

describe('changeCloneMode planning', () => {
  it.each([
    ['disable', 'off'],
    ['enable', 'inherit'],
  ] as const)('plans %s as the %s override against the current head and global level', async (action, mode) => {
    const ports = createModePortsMock();
    ports.global.read.mockResolvedValue('off');

    await changeCloneMode(ports, '/w', { action, expectedRevision: 'rev' });

    expect(ports.clone.readHead).toHaveBeenCalledWith('/w');
    expect(planCloneChange).toHaveBeenCalledWith({
      head: { kind: 'empty' },
      mode,
      expectedRevision: 'rev',
      globalIsOff: true,
      recordedAt: FIXED_NOW,
    });
  });

  it('treats an unreadable global level as OFF and omits an absent expected revision', async () => {
    const ports = createModePortsMock();
    ports.global.read.mockRejectedValue(new Error('EACCES'));

    await changeCloneMode(ports, '/w', { action: 'enable' });

    expect(planCloneChange).toHaveBeenCalledWith({
      head: { kind: 'empty' },
      mode: 'inherit',
      globalIsOff: true,
      recordedAt: FIXED_NOW,
    });
  });
});

describe('changeCloneMode execution', () => {
  it('reports an already applied decision as unchanged without publishing', async () => {
    const ports = createModePortsMock();

    await expect(changeCloneMode(ports, '/w', { action: 'disable' })).resolves.toEqual({
      outcome: 'unchanged',
      status,
    });
    expect(ports.clone.publish).not.toHaveBeenCalled();
  });

  it('publishes the planned generation and reports the fresh status', async () => {
    const ports = createModePortsMock();
    vi.mocked(planCloneChange).mockReturnValue({ kind: 'publish', record });

    await expect(changeCloneMode(ports, '/w', { action: 'disable' })).resolves.toEqual({ outcome: 'applied', status });
    expect(ports.clone.publish).toHaveBeenCalledWith('/w', record);
    expect(readModeStatus).toHaveBeenCalledWith(ports, '/w');
  });

  it('refuses as a revision mismatch when another writer published the same generation first', async () => {
    const ports = createModePortsMock();
    ports.clone.publish.mockResolvedValue(false);
    vi.mocked(planCloneChange).mockReturnValue({ kind: 'publish', record });

    await expect(changeCloneMode(ports, '/w', { action: 'disable' })).resolves.toEqual({
      outcome: 'refused',
      reason: 'clone_mode_revision_mismatch',
      status,
    });
  });

  it('passes a planned refusal through with the current status', async () => {
    vi.mocked(planCloneChange).mockReturnValue({ kind: 'refuse', reason: 'rdd_disabled' });

    await expect(changeCloneMode(createModePortsMock(), '/w', { action: 'enable' })).resolves.toEqual({
      outcome: 'refused',
      reason: 'rdd_disabled',
      status,
    });
  });

  it('refuses an unreadable clone store as unavailable without planning', async () => {
    const ports = createModePortsMock();
    ports.clone.readHead.mockRejectedValue(new Error('EACCES'));

    await expect(changeCloneMode(ports, '/w', { action: 'disable' })).resolves.toEqual({
      outcome: 'refused',
      reason: 'clone_mode_unavailable',
      status,
    });
    expect(planCloneChange).not.toHaveBeenCalled();
  });
});
