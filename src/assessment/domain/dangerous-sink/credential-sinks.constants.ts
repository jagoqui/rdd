import type { DangerousSinkEntry } from '#assessment/domain/dangerous-sink/dangerous-sink.model.ts';
import {
  ALL_LANGUAGE_EXTENSIONS,
  FILE_MODE_EXTENSIONS,
  JVM_EXTENSIONS,
  SHELL_EXTENSIONS,
} from '#assessment/domain/dangerous-sink/dangerous-sink-extensions.constants.ts';

export const CREDENTIAL_SINKS: ReadonlyArray<DangerousSinkEntry> = [
  {
    id: 'weak-credential-hash',
    cwe: 327,
    extensions: ALL_LANGUAGE_EXTENSIONS,
    pattern:
      /\b(?:hashlib\.)?(?:md5|sha1)(?:\.Sum)?\s*\(\s*\$?\w*(?:password|passwd|secret|token)\w*\b|\bcreateHash\s*\(\s*['"](?:md5|sha1)['"]\s*\)\s*\.update\s*\(\s*\w*(?:password|passwd|secret|token)\w*\b|\bMessageDigest\.getInstance\s*\(\s*['"](?:MD5|SHA-1)['"]\s*\)\.digest\s*\(\s*\w*(?:password|passwd|secret|token)\w*\b/i,
  },
  {
    id: 'credentialed-wildcard-cors',
    cwe: 942,
    extensions: ALL_LANGUAGE_EXTENSIONS,
    pattern: /Access-Control-Allow-Origin[^;\n]*\*[^;\n]*;[^\n]*Access-Control-Allow-Credentials[^\n]*true/i,
  },
  {
    id: 'world-writable-api',
    cwe: 732,
    extensions: FILE_MODE_EXTENSIONS,
    pattern: /\b(?:chmod|mkdir|WriteFile)\s*\([^\n]*\b(?:0o777|0777|0666)\b|\bumask\s*\(\s*0\s*\)/i,
  },
  {
    id: 'world-writable-shell',
    cwe: 732,
    extensions: SHELL_EXTENSIONS,
    pattern: /\bchmod\s+(?:-R\s+)?(?:777\b|o\+w\b)/,
  },
  {
    id: 'jwt-python-bypass',
    cwe: 347,
    extensions: ['.py'],
    pattern:
      /\bjwt\.decode\s*\([^\n]*(?:\bverify\s*=\s*False\b|["']verify_signature["']\s*:\s*False\b|\balgorithms\s*=\s*\[\s*["']none["']\s*\])/,
  },
  { id: 'jwt-go-unverified', cwe: 347, extensions: ['.go'], pattern: /\b(?:jwt|\w+)\.ParseUnverified\s*\(/ },
  { id: 'jwt-java-unsecured', cwe: 347, extensions: JVM_EXTENSIONS, pattern: /\.parseUnsecuredClaims\s*\(/ },
];
