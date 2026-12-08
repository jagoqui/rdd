import { join } from 'node:path';

import type { AbandonmentRecorder } from '#review-abandon/application/ports/abandon-ports.port.ts';
import type { TerminalAbandonmentRecorderOptions } from '#review-abandon/infrastructure/terminal-abandonment-recorder/terminal-abandonment-recorder.model.ts';

const encoder = new TextEncoder();

export const createTerminalAbandonmentRecorder = ({
  fs,
  reviewTransactionsDir,
}: TerminalAbandonmentRecorderOptions): AbandonmentRecorder => ({
  record: (body) =>
    fs.writeFileAtomic(
      join(reviewTransactionsDir, 'abandoned', 'v1', `${body.lineage}.json`),
      encoder.encode(JSON.stringify(body)),
    ),
});
