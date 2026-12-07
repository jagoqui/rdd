import { createLatencyRepositoryFs } from '#snapshot/infrastructure/latency-repository-fs/latency-repository-fs.adapter.ts';
import { createFileStat } from '#testing/mocks/file-stat.mock.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

describe('createLatencyRepositoryFs', () => {
  it('forwards every call to the inner FS and counts round trips and bytes', async () => {
    const inner = createRepositoryFsMock({
      files: { '/a': 'abc' },
      stats: { '/a': createFileStat() },
      links: { '/l': 'target' },
      directories: { '/d': ['x'] },
    });
    const fs = createLatencyRepositoryFs(inner, { latencyMs: 0 });

    await expect(fs.readFile('/a')).resolves.toEqual(new TextEncoder().encode('abc'));
    await expect(fs.readFileIfExists('/a')).resolves.toHaveLength(3);
    await expect(fs.readFileIfExists('/missing')).resolves.toBeUndefined();
    await expect(fs.lstat('/a')).resolves.toEqual(createFileStat());
    await expect(fs.readlink('/l')).resolves.toBe('target');
    await expect(fs.readdir('/d')).resolves.toEqual(['x']);
    await fs.mkdir('/new');
    await fs.writeFileAtomic('/new/f', new Uint8Array(5));
    await fs.removeTree('/new');

    expect(inner.removeTree).toHaveBeenCalledWith('/new');
    expect(inner.writeFileAtomic).toHaveBeenCalledWith('/new/f', new Uint8Array(5));
    expect(fs.stats()).toEqual({
      calls: 9,
      bytesRead: 6,
      bytesWritten: 5,
      byOperation: { readFile: 3, lstat: 1, readlink: 1, readdir: 1, mkdir: 1, writeFileAtomic: 1, removeTree: 1 },
    });
  });

  it('waits the configured latency before each call', async () => {
    const fs = createLatencyRepositoryFs(createRepositoryFsMock(), { latencyMs: 20 });
    const start = performance.now();

    await fs.lstat('/x');

    expect(performance.now() - start).toBeGreaterThanOrEqual(15);
  });

  it('returns a snapshot of the counters', async () => {
    const fs = createLatencyRepositoryFs(createRepositoryFsMock(), { latencyMs: 0 });
    const before = fs.stats();
    await fs.lstat('/x');

    expect(before).toEqual({ calls: 0, bytesRead: 0, bytesWritten: 0, byOperation: {} });
  });
});
