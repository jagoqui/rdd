import type { DangerousSinkEntry } from '#assessment/domain/dangerous-sink/dangerous-sink.model.ts';
import {
  JS_EXTENSIONS,
  JVM_EXTENSIONS,
} from '#assessment/domain/dangerous-sink/dangerous-sink-extensions.constants.ts';

export const UNSAFE_YAML_SINK_ID = 'unsafe-yaml-python';

export const DESERIALIZATION_SINKS: ReadonlyArray<DangerousSinkEntry> = [
  { id: 'pickle', cwe: 502, extensions: ['.py'], pattern: /\bpickle\.loads?\s*\(/ },
  { id: UNSAFE_YAML_SINK_ID, cwe: 502, extensions: ['.py'], pattern: /\byaml\.(?:unsafe_load|load)\s*\(/ },
  { id: 'marshal-python', cwe: 502, extensions: ['.py'], pattern: /\bmarshal\.loads?\s*\(/ },
  { id: 'java-object-stream', cwe: 502, extensions: JVM_EXTENSIONS, pattern: /\bObjectInputStream\s*\(/ },
  { id: 'csharp-binary-formatter', cwe: 502, extensions: ['.cs'], pattern: /\bBinaryFormatter\s*\(/ },
  { id: 'php-unserialize', cwe: 502, extensions: ['.php'], pattern: /(?:^|[^\w.])unserialize\s*\(/ },
  { id: 'ruby-marshal', cwe: 502, extensions: ['.rb'], pattern: /\bMarshal\.load\s*\(/ },
  { id: 'ruby-yaml', cwe: 502, extensions: ['.rb'], pattern: /\bYAML\.load\s*\(/ },
  {
    id: 'csharp-type-names',
    cwe: 502,
    extensions: ['.cs'],
    pattern: /\bTypeNameHandling\s*(?:=|:)\s*TypeNameHandling\.(?:All|Auto)\b/,
  },
  {
    id: 'node-serialize',
    cwe: 502,
    extensions: JS_EXTENSIONS,
    pattern: /\b(?:serialize|nodeSerialize)\.unserialize\s*\(/,
  },
];
