import { DANGEROUS_SINK_CATALOG } from '#assessment/domain/dangerous-sink/dangerous-sink.constants.ts';
import type { DangerousSinkEntry } from '#assessment/domain/dangerous-sink/dangerous-sink.model.ts';
import { UNSAFE_YAML_SINK_ID } from '#assessment/domain/dangerous-sink/deserialization-sinks.constants.ts';
import { hasUnsafeYamlLoad } from '#assessment/domain/dangerous-sink/has-unsafe-yaml-load/has-unsafe-yaml-load.ts';
import { isCommentOnlySourceLine } from '#assessment/domain/dangerous-sink/is-comment-only-source-line/is-comment-only-source-line.ts';
import { readFileExtension } from '#assessment/domain/dangerous-sink/read-file-extension/read-file-extension.ts';
import type { RiskReason } from '#assessment/domain/risk-reason/risk-reason.model.ts';

const confirmsSink = (entry: DangerousSinkEntry, line: string): boolean => {
  if (!entry.pattern.test(line)) {
    return false;
  }
  return entry.id !== UNSAFE_YAML_SINK_ID || line.includes('yaml.unsafe_load(') || hasUnsafeYamlLoad(line);
};

export const detectDangerousSink = (path: string, addedLines: ReadonlyArray<string>): RiskReason | undefined => {
  const extension = readFileExtension(path).toLowerCase();
  const entries = DANGEROUS_SINK_CATALOG.filter((entry) => entry.extensions.includes(extension));
  const found = addedLines.some(
    (line) => !isCommentOnlySourceLine(path, line) && entries.some((entry) => confirmsSink(entry, line)),
  );
  return found ? { code: 'dangerous_sink', signal: 'dangerous_sink', path } : undefined;
};
