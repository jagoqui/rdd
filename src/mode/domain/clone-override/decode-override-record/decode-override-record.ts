import {
  MAX_GENERATION,
  OVERRIDE_KEYS,
  OVERRIDE_SCHEMA,
  REVISION_PATTERN,
} from '#mode/domain/clone-override/clone-override.constants.ts';
import type { OverrideMode, OverrideRecord } from '#mode/domain/clone-override/clone-override.model.ts';
import { encodeOverrideRecord } from '#mode/domain/clone-override/encode-override-record/encode-override-record.ts';
import { overrideDigest } from '#mode/domain/clone-override/override-digest/override-digest.ts';
import { parseJsonObject } from '#mode/domain/json/parse-json-object/parse-json-object.ts';

type JsonObject = Readonly<Record<string, unknown>>;

const isOverrideMode = (value: unknown): value is OverrideMode => value === 'off' || value === 'inherit';

const isGeneration = (value: unknown): value is number =>
  Number.isInteger(value) && Number(value) >= 1 && Number(value) <= MAX_GENERATION;

const isTimestamp = (value: unknown): value is string => typeof value === 'string' && !Number.isNaN(Date.parse(value));

const isRevision = (value: unknown): value is string => typeof value === 'string' && REVISION_PATTERN.test(value);

const previousRevisionOf = (object: JsonObject): { readonly previousRevision?: string } | undefined => {
  const previous = object[OVERRIDE_KEYS.previousRevision];
  if (previous === undefined) {
    return {};
  }
  return isRevision(previous) ? { previousRevision: previous } : undefined;
};

const toRecord = (object: JsonObject): OverrideRecord | undefined => {
  const generation = object[OVERRIDE_KEYS.generation];
  const mode = object[OVERRIDE_KEYS.mode];
  const recordedAt = object[OVERRIDE_KEYS.recordedAt];
  const revision = object[OVERRIDE_KEYS.revision];
  const previous = previousRevisionOf(object);
  const valid =
    object[OVERRIDE_KEYS.schema] === OVERRIDE_SCHEMA &&
    isGeneration(generation) &&
    isOverrideMode(mode) &&
    isTimestamp(recordedAt) &&
    isRevision(revision) &&
    previous !== undefined;
  return valid ? { generation, ...previous, mode, recordedAt, revision } : undefined;
};

const sameBytes = (left: Uint8Array, right: Uint8Array): boolean =>
  left.length === right.length && left.every((byte, index) => byte === right[index]);

export const decodeOverrideRecord = (bytes: Uint8Array, generation: number): OverrideRecord | undefined => {
  const object = parseJsonObject(bytes);
  const record = object === undefined ? undefined : toRecord(object);
  if (record === undefined || record.generation !== generation) {
    return undefined;
  }
  const { revision, ...unsigned } = record;
  const authentic = revision === overrideDigest(unsigned) && sameBytes(bytes, encodeOverrideRecord(record));
  return authentic ? record : undefined;
};
