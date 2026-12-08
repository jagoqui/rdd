import type { DangerousSinkEntry } from '#assessment/domain/dangerous-sink/dangerous-sink.model.ts';
import {
  ALL_LANGUAGE_EXTENSIONS,
  EVAL_EXTENSIONS,
  JS_EXTENSIONS,
} from '#assessment/domain/dangerous-sink/dangerous-sink-extensions.constants.ts';

export const CODE_EVALUATION_SINKS: ReadonlyArray<DangerousSinkEntry> = [
  { id: 'eval', cwe: 94, extensions: EVAL_EXTENSIONS, pattern: /(?:^|[^\w.])eval\s*\(/ },
  { id: 'function-constructor', cwe: 94, extensions: JS_EXTENSIONS, pattern: /\bnew\s+Function\s*\(/ },
  { id: 'node-vm', cwe: 94, extensions: JS_EXTENSIONS, pattern: /\bvm\.runInNewContext\s*\(/ },
  { id: 'php-create-function', cwe: 94, extensions: ['.php'], pattern: /\bcreate_function\s*\(/ },
  { id: 'ruby-string-eval', cwe: 94, extensions: ['.rb'], pattern: /\b(?:instance_eval|class_eval)\s*\(\s*["'`]/ },
];

export const SHELL_COMMAND_SINKS: ReadonlyArray<DangerousSinkEntry> = [
  {
    id: 'python-shell',
    cwe: 78,
    extensions: ['.py'],
    pattern:
      /\bsubprocess\.(?:run|Popen|call|check_call|check_output)\s*\(\s*(?:[A-Za-z_]\w*|f["']|["'][^"']*["']\s*\+)[^;\n]*\bshell\s*=\s*True\b/,
  },
  {
    id: 'python-system-composition',
    cwe: 78,
    extensions: ['.py'],
    pattern:
      /\bos\.system\s*\(\s*(?:f["']|[^)\n]*(?:\+\s*[A-Za-z_]\w*|[A-Za-z_]\w*\s*\+|%\s*[A-Za-z_]\w*|\.format\s*\(\s*[A-Za-z_]\w*))/,
  },
  {
    id: 'php-shell-variable',
    cwe: 78,
    extensions: ['.php'],
    pattern: /\b(?:system|exec|shell_exec|passthru)\s*\(\s*\$\w+|`[^`]*\$\w+[^`]*`/,
  },
  {
    id: 'ruby-interpolated-shell',
    cwe: 78,
    extensions: ['.rb'],
    pattern: /`[^`]*#\{[^}]+\}[^`]*`|%x[({][^)}]*#\{[^}]+\}/,
  },
  {
    id: 'composed-sh-c',
    cwe: 78,
    extensions: ALL_LANGUAGE_EXTENSIONS,
    pattern: /(?:["'](?:sh|bash)["']\s*,\s*["']-c["']\s*,\s*(?:\w+|["'][^"']*["']\s*\+|f["']|`))/,
  },
];
