import type { RehashTarget } from '#snapshot/application/refresh-entry/refresh-context.model.ts';
import { rehashEntry } from '#snapshot/application/refresh-entry/rehash-entry/rehash-entry.ts';
import { checkinMode } from '#snapshot/domain/candidate-tree/checkin-mode/checkin-mode.ts';
import { blobHasCrlf } from '#snapshot/domain/eol/blob-has-crlf/blob-has-crlf.ts';
import { convertToGit } from '#snapshot/domain/eol/convert-to-git/convert-to-git.ts';
import { crlfAction } from '#snapshot/domain/eol/crlf-action/crlf-action.ts';
import { unsupportedAttributeFeatures } from '#snapshot/domain/git-attributes/unsupported-attribute-features/unsupported-attribute-features.ts';
import { hashObject } from '#snapshot/domain/git-object/hash-object/hash-object.ts';
import { createCheckinSettings } from '#testing/mocks/checkin-settings.mock.ts';
import { createFileStat } from '#testing/mocks/file-stat.mock.ts';
import { createIndexEntry } from '#testing/mocks/index-entry.mock.ts';
import { createRefreshContext } from '#testing/mocks/refresh-context.mock.ts';

vi.mock('#snapshot/domain/candidate-tree/checkin-mode/checkin-mode.ts');
vi.mock('#snapshot/domain/eol/blob-has-crlf/blob-has-crlf.ts');
vi.mock('#snapshot/domain/eol/convert-to-git/convert-to-git.ts');
vi.mock('#snapshot/domain/eol/crlf-action/crlf-action.ts');
vi.mock('#snapshot/domain/git-attributes/unsupported-attribute-features/unsupported-attribute-features.ts');
vi.mock('#snapshot/domain/git-object/hash-object/hash-object.ts');

const stage0 = createIndexEntry({ path: 'a.txt', oid: 'old' });
const target = (overrides: Partial<RehashTarget> = {}): RehashTarget => ({
  path: 'a.txt',
  absolute: '/repo/a.txt',
  stat: createFileStat(),
  group: [stage0],
  stage0,
  ...overrides,
});
const converted = new Uint8Array([1, 2]);

const contextWithFile = (...overrides: Parameters<typeof createRefreshContext>) => {
  const mocks = createRefreshContext(...overrides);
  mocks.fs.readFile.mockResolvedValue(new Uint8Array([9]));
  return mocks;
};

describe('rehashEntry', () => {
  beforeEach(() => {
    vi.mocked(unsupportedAttributeFeatures).mockReturnValue([]);
    vi.mocked(crlfAction).mockReturnValue('auto');
    vi.mocked(convertToGit).mockResolvedValue(converted);
    vi.mocked(checkinMode).mockReturnValue(0o100755);
    vi.mocked(hashObject).mockReturnValue('new');
  });

  it('converts a changed file, hashes it and queues the new blob', async () => {
    const { context, attributes } = contextWithFile();
    const attrs = new Map([['text', 'auto']]);
    attributes.attributesFor.mockResolvedValue(attrs);

    await expect(rehashEntry(context, target())).resolves.toEqual({
      path: 'a.txt',
      mode: 0o100755,
      oid: 'new',
      skipWorktree: false,
    });
    expect(crlfAction).toHaveBeenCalledWith(attrs, 'false');
    expect(convertToGit).toHaveBeenCalledWith(new Uint8Array([9]), 'auto', expect.any(Function));
    expect(hashObject).toHaveBeenCalledWith('blob', converted);
    expect(context.pendingBlobs).toEqual([{ oid: 'new', content: converted }]);
    expect(context.counters.rehashed).toBe(1);
  });

  it('records every unsupported attribute feature as a refusal', async () => {
    const { context, refusals } = contextWithFile();
    vi.mocked(unsupportedAttributeFeatures).mockReturnValue(['filter', 'ident']);

    await rehashEntry(context, target());

    expect(refusals.refuse.mock.calls).toEqual([
      ['filter', 'a.txt'],
      ['ident', 'a.txt'],
    ]);
  });

  it('does not queue a blob whose oid did not change', async () => {
    const { context } = contextWithFile();
    vi.mocked(hashObject).mockReturnValue('old');

    await rehashEntry(context, target());

    expect(context.pendingBlobs).toEqual([]);
  });

  it('queues the blob of a new or intent-to-add path', async () => {
    const { context } = contextWithFile();
    vi.mocked(hashObject).mockReturnValue('old');
    const intent = createIndexEntry({ oid: 'old', intentToAdd: true });

    await rehashEntry(context, target({ stage0: undefined, group: [] }));
    await rehashEntry(context, target({ stage0: intent, group: [intent] }));

    expect(context.pendingBlobs).toHaveLength(2);
  });

  it('hashes the link target of a symlink when core.symlinks is true', async () => {
    const { context, fs } = contextWithFile();
    fs.readlink.mockResolvedValue('target.txt');

    const entry = await rehashEntry(context, target({ stat: createFileStat({ kind: 'symlink' }) }));

    expect(entry.mode).toBe(0o120000);
    expect(hashObject).toHaveBeenCalledWith('blob', new TextEncoder().encode('target.txt'));
    expect(fs.readFile).not.toHaveBeenCalled();
  });

  it('still hashes the link target of a real symlink when core.symlinks is false, like git', async () => {
    const { context, fs } = contextWithFile({ settings: createCheckinSettings({ symlinks: false }) });
    fs.readlink.mockResolvedValue('target.txt');

    const entry = await rehashEntry(context, target({ stat: createFileStat({ kind: 'symlink' }) }));

    expect(entry.mode).toBe(0o120000);
    expect(fs.readFile).not.toHaveBeenCalled();
  });
});

describe('rehashEntry index CRLF lookup', () => {
  const indexHasCrlf = async (rehashTarget: RehashTarget, context = contextWithFile()): Promise<boolean> => {
    vi.mocked(convertToGit).mockImplementation(
      async (_data, _action, lookup) => new Uint8Array([Number(await lookup())]),
    );
    vi.mocked(unsupportedAttributeFeatures).mockReturnValue([]);
    vi.mocked(hashObject).mockReturnValue('x');
    await rehashEntry(context.context, rehashTarget);
    return context.context.pendingBlobs[0]?.content[0] === 1;
  };

  it('reads the stage 0 blob, or the stage 2 blob during a conflict', async () => {
    const context = contextWithFile();
    context.objects.read.mockResolvedValue({ type: 'blob', content: new Uint8Array([7]) });
    vi.mocked(blobHasCrlf).mockReturnValue(true);
    const ours = createIndexEntry({ stage: 2, oid: 'ours' });

    await expect(
      indexHasCrlf(target({ stage0: undefined, group: [createIndexEntry({ stage: 1 }), ours] }), context),
    ).resolves.toBe(true);
    expect(context.objects.read).toHaveBeenCalledWith('ours');
    expect(blobHasCrlf).toHaveBeenCalledWith(new Uint8Array([7]));
  });

  it('answers false without reading when there is no index blob or it is intent-to-add', async () => {
    const context = contextWithFile();

    await expect(indexHasCrlf(target({ stage0: undefined, group: [] }), context)).resolves.toBe(false);
    await expect(indexHasCrlf(target({ stage0: createIndexEntry({ intentToAdd: true }) }), context)).resolves.toBe(
      false,
    );
    expect(context.objects.read).not.toHaveBeenCalled();
  });
});
