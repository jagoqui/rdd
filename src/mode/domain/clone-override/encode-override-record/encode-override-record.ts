import type { OverrideRecord } from '#mode/domain/clone-override/clone-override.model.ts';
import { serializeOverrideRecord } from '#mode/domain/clone-override/serialize-override-record/serialize-override-record.ts';

const encoder = new TextEncoder();

export const encodeOverrideRecord = (record: OverrideRecord): Uint8Array =>
  encoder.encode(`${serializeOverrideRecord(record)}\n`);
