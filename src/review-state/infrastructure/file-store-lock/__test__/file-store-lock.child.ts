import { appendFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

import { createFileStoreLock } from '#review-state/infrastructure/file-store-lock/file-store-lock.adapter.ts';

const [lockPath = '', counterPath = '', rounds = '1'] = process.argv.slice(2);
const busyPath = `${counterPath}.busy`;
const lock = createFileStoreLock({ lockPath, timeoutMs: 20_000, pollMs: 2 });

for (let round = 0; round < Number(rounds); round += 1) {
  await lock.withLock(async () => {
    try {
      writeFileSync(busyPath, String(process.pid), { flag: 'wx' });
    } catch {
      appendFileSync(`${counterPath}.overlap`, `${process.pid}\n`);
    }
    const value = Number(readFileSync(counterPath, 'utf8'));
    await new Promise((resolve) => setTimeout(resolve, 2));
    writeFileSync(counterPath, String(value + 1));
    rmSync(busyPath, { force: true });
  });
}
