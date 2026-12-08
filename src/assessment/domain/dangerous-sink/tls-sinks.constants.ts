import type { DangerousSinkEntry } from '#assessment/domain/dangerous-sink/dangerous-sink.model.ts';
import {
  JS_EXTENSIONS,
  JVM_EXTENSIONS,
  SHELL_EXTENSIONS,
} from '#assessment/domain/dangerous-sink/dangerous-sink-extensions.constants.ts';

export const TLS_SINKS: ReadonlyArray<DangerousSinkEntry> = [
  { id: 'tls-go', cwe: 295, extensions: ['.go'], pattern: /\bInsecureSkipVerify\s*:\s*true\b/ },
  {
    id: 'tls-js',
    cwe: 295,
    extensions: JS_EXTENSIONS,
    pattern: /\brejectUnauthorized\s*:\s*false\b|\bNODE_TLS_REJECT_UNAUTHORIZED\s*=\s*['"]?0\b/,
  },
  {
    id: 'tls-python',
    cwe: 295,
    extensions: ['.py'],
    pattern: /\bverify\s*=\s*False\b|\bCERT_NONE\b|\bcheck_hostname\s*=\s*False\b/,
  },
  { id: 'tls-rust', cwe: 295, extensions: ['.rs'], pattern: /\.danger_accept_invalid_certs\s*\(\s*true\s*\)/ },
  { id: 'tls-ruby', cwe: 295, extensions: ['.rb'], pattern: /OpenSSL::SSL::VERIFY_NONE\b/ },
  { id: 'tls-php', cwe: 295, extensions: ['.php'], pattern: /\bCURLOPT_SSL_VERIFYPEER\s*=>\s*(?:false|0)\b/ },
  {
    id: 'tls-csharp',
    cwe: 295,
    extensions: ['.cs'],
    pattern: /ServerCertificateValidationCallback\s*\+=?\s*(?:\([^)]*\)|\w+)\s*=>\s*true\b/,
  },
  {
    id: 'tls-shell',
    cwe: 295,
    extensions: SHELL_EXTENSIONS,
    pattern: /\bcurl\s+(?:[^;|]*\s)?(?:--insecure|-k)(?:\s|$)/,
  },
  {
    id: 'tls-java-trust-all',
    cwe: 295,
    extensions: JVM_EXTENSIONS,
    pattern: /\bcheckServerTrusted\s*\([^)]*\)\s*\{\s*\}|\bHostnameVerifier\b[^;\n]*\([^)]*\)\s*->\s*true\b/,
  },
];
