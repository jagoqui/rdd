import { promises as fsp, writeFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { join } from 'node:path';

import {
  deadPid,
  sandbox,
  setModifiedAt,
} from '#review-state/infrastructure/file-store-lock/__test__/file-store-lock.harness.ts';
import { readDeadOwnerText } from '#review-state/infrastructure/lock-owner/read-dead-owner-text/read-dead-owner-text.ts';

afterAll(() => sandbox.cleanup());

const WRITTEN_AT = 1_000_000_000;
const GRACE_MS = 1000;
const fileWith = (text: string): string => {
  const path = join(sandbox.makeTempDir('rdd-owner-'), 'OWNER');
  writeFileSync(path, text);
  setModifiedAt(path, WRITTEN_AT);
  return path;
};
const clockAt = (age: number) => ({ now: () => WRITTEN_AT + age, graceMs: GRACE_MS });
const ownerText = (owner: { pid: number; host: string }): string => JSON.stringify({ ...owner, token: 't' });

describe('readDeadOwnerText', () => {
  it('answers the text of an owner whose process on this host is gone', async () => {
    const text = ownerText({ pid: deadPid(), host: hostname() });

    await expect(readDeadOwnerText(fileWith(text), clockAt(0))).resolves.toBe(text);
  });

  it('answers nothing for an owner process that is alive', async () => {
    await expect(
      readDeadOwnerText(fileWith(ownerText({ pid: process.pid, host: hostname() })), clockAt(10 * GRACE_MS)),
    ).resolves.toBeUndefined();
  });

  it('answers nothing for an owner on another host however old the file is', async () => {
    await expect(
      readDeadOwnerText(fileWith(ownerText({ pid: deadPid(), host: 'elsewhere.invalid' })), clockAt(10 * GRACE_MS)),
    ).resolves.toBeUndefined();
  });

  it('answers nothing for a file that does not exist', async () => {
    await expect(
      readDeadOwnerText(join(sandbox.makeTempDir('rdd-owner-'), 'MISSING'), clockAt(0)),
    ).resolves.toBeUndefined();
  });

  it.each([
    ['empty', ''],
    ['unparseable', 'half-writ'],
  ])('answers the text of an %s owner file older than the grace period', async (_label, text) => {
    await expect(readDeadOwnerText(fileWith(text), clockAt(GRACE_MS + 1))).resolves.toBe(text);
  });

  it('answers nothing for an unparseable owner file that is not older than the grace period', async () => {
    await expect(readDeadOwnerText(fileWith(''), clockAt(GRACE_MS))).resolves.toBeUndefined();
  });

  it('answers nothing when an unparseable file vanished before its age could be read', async () => {
    vi.spyOn(fsp, 'stat').mockRejectedValue(new Error('gone'));

    await expect(readDeadOwnerText(fileWith(''), clockAt(10 * GRACE_MS))).resolves.toBeUndefined();
  });
});
