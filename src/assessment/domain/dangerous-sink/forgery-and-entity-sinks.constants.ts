import type { DangerousSinkEntry } from '#assessment/domain/dangerous-sink/dangerous-sink.model.ts';
import {
  CSRF_CONFIG_EXTENSIONS,
  JVM_EXTENSIONS,
} from '#assessment/domain/dangerous-sink/dangerous-sink-extensions.constants.ts';

export const FORGERY_AND_ENTITY_SINKS: ReadonlyArray<DangerousSinkEntry> = [
  { id: 'csrf-python', cwe: 352, extensions: ['.py'], pattern: /@csrf_exempt\b|\bWTF_CSRF_ENABLED\s*=\s*False\b/ },
  { id: 'csrf-spring', cwe: 352, extensions: JVM_EXTENSIONS, pattern: /\.csrf\s*\(\s*\)\.disable\s*\(/ },
  { id: 'csrf-rails', cwe: 352, extensions: ['.rb'], pattern: /\bskip_before_action\s+:verify_authenticity_token\b/ },
  {
    id: 'csrf-config',
    cwe: 352,
    extensions: CSRF_CONFIG_EXTENSIONS,
    pattern: /\bcsrf\s*:\s*false\b|\bcsrf\s*=>\s*false\b/,
  },
  { id: 'csrf-csharp', cwe: 352, extensions: ['.cs'], pattern: /\[IgnoreAntiforgeryToken\]/ },
  { id: 'xxe-python', cwe: 611, extensions: ['.py'], pattern: /\bresolve_entities\s*=\s*True\b/ },
  {
    id: 'xxe-java',
    cwe: 611,
    extensions: JVM_EXTENSIONS,
    pattern:
      /\bXMLInputFactory\.IS_SUPPORTING_EXTERNAL_ENTITIES\s*,\s*true\b|\.setExpandEntityReferences\s*\(\s*true\s*\)/,
  },
  { id: 'xxe-php', cwe: 611, extensions: ['.php'], pattern: /\bLIBXML_NOENT\b/ },
  { id: 'xxe-csharp', cwe: 611, extensions: ['.cs'], pattern: /\bDtdProcessing\.Parse\b/ },
];
