import { configKey } from '#snapshot/domain/git-config/config-key/config-key.ts';
import { IMPLICIT_TRUE } from '#snapshot/domain/git-config/git-config.constants.ts';
import type { ConfigValues } from '#snapshot/domain/git-config/git-config.model.ts';
import { parseConfigValue } from '#snapshot/domain/git-config/parse-config-value/parse-config-value.ts';

const HEADER = /^\[\s*([A-Za-z0-9.-]+)(?:\s+"((?:[^"\\]|\\.)*)")?\s*\]\s*(.*)$/;
const ASSIGNMENT = /^([A-Za-z][A-Za-z0-9-]*)\s*(?:=\s*(.*))?$/;
const CONTINUED_LINE = /(^|[^\\])(\\\\)*\\$/;

interface Section {
  readonly name: string;
  readonly subsection: string | undefined;
}

const NO_SECTION: Section = { name: '', subsection: undefined };

const isSkippable = (line: string): boolean => line === '' || line.startsWith('#') || line.startsWith(';');

const parseHeader = ([, name = '', quoted]: RegExpExecArray): Section => {
  if (quoted !== undefined) {
    return { name, subsection: quoted.replace(/\\(.)/g, '$1') };
  }
  const dot = name.indexOf('.');
  return dot < 0
    ? { name, subsection: undefined }
    : { name: name.slice(0, dot), subsection: name.slice(dot + 1).toLowerCase() };
};

const joinContinuations = (value: string, lines: Iterator<string>): string => {
  let raw = value;
  while (CONTINUED_LINE.test(raw)) {
    const next = lines.next();
    if (next.done) {
      return raw;
    }
    raw = raw.slice(0, -1) + next.value;
  }
  return raw;
};

// git config.c: sections, quoted subsections, implicit booleans and backslash line continuations.
// `include` and `includeIf` are not followed (F0 gap, feature log L6).
export const parseConfig = (text: string): ConfigValues => {
  const values = new Map<string, string>();
  const lines = text.split(/\r?\n/).values();
  let section = NO_SECTION;
  for (const rawLine of lines) {
    let line = rawLine.trim();
    const header = line.startsWith('[') ? HEADER.exec(line) : null;
    if (header !== null) {
      section = parseHeader(header);
      const [, , , rest = ''] = header;
      line = rest.trim();
    }
    const assignment = isSkippable(line) || section.name === '' ? null : ASSIGNMENT.exec(line);
    if (assignment === null) {
      continue;
    }
    const [, name = '', value] = assignment;
    const key = configKey(section.name, section.subsection, name);
    values.set(key, value === undefined ? IMPLICIT_TRUE : parseConfigValue(joinContinuations(value, lines)));
  }
  return values;
};
