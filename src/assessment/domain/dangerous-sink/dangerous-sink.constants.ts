import { CREDENTIAL_SINKS } from '#assessment/domain/dangerous-sink/credential-sinks.constants.ts';
import type { DangerousSinkEntry } from '#assessment/domain/dangerous-sink/dangerous-sink.model.ts';
import { DESERIALIZATION_SINKS } from '#assessment/domain/dangerous-sink/deserialization-sinks.constants.ts';
import {
  CODE_EVALUATION_SINKS,
  SHELL_COMMAND_SINKS,
} from '#assessment/domain/dangerous-sink/execution-sinks.constants.ts';
import { FORGERY_AND_ENTITY_SINKS } from '#assessment/domain/dangerous-sink/forgery-and-entity-sinks.constants.ts';
import { TLS_SINKS } from '#assessment/domain/dangerous-sink/tls-sinks.constants.ts';

export const DANGEROUS_SINK_CATALOG_VERSION = 1;

export const DANGEROUS_SINK_CATALOG: ReadonlyArray<DangerousSinkEntry> = [
  ...TLS_SINKS,
  ...DESERIALIZATION_SINKS,
  ...CODE_EVALUATION_SINKS,
  ...SHELL_COMMAND_SINKS,
  ...CREDENTIAL_SINKS,
  ...FORGERY_AND_ENTITY_SINKS,
];
