// Minimal git-config reader: sections, subsections, quoted values, escapes
// and line continuations. `include`/`includeIf` are not followed (F0 gap).
export interface GitConfig {
  get(section: string, key: string, subsection?: string): string | undefined;
  getBool(section: string, key: string, fallback: boolean, subsection?: string): boolean;
}

const IMPLICIT_TRUE = '\u0000implicit-true';

function configKey(section: string, subsection: string | undefined, key: string): string {
  return `${section.toLowerCase()}\u0001${subsection ?? ''}\u0001${key.toLowerCase()}`;
}

export function parseConfig(text: string): Map<string, string> {
  const values = new Map<string, string>();
  let section = '';
  let subsection: string | undefined;
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    let line = lines[i]!.trim();
    if (line === '' || line.startsWith('#') || line.startsWith(';')) {
      continue;
    }
    if (line.startsWith('[')) {
      const header = /^\[\s*([A-Za-z0-9.-]+)(?:\s+"((?:[^"\\]|\\.)*)")?\s*\]\s*(.*)$/.exec(line);
      if (!header) {
        continue;
      }
      const name = header[1]!;
      if (header[2] !== undefined) {
        section = name;
        subsection = header[2].replace(/\\(.)/g, '$1');
      } else {
        const dot = name.indexOf('.');
        section = dot < 0 ? name : name.slice(0, dot);
        subsection = dot < 0 ? undefined : name.slice(dot + 1).toLowerCase();
      }
      line = header[3]!.trim();
      if (line === '' || line.startsWith('#') || line.startsWith(';')) {
        continue;
      }
    }
    const assignment = /^([A-Za-z][A-Za-z0-9-]*)\s*(?:=\s*(.*))?$/.exec(line);
    if (!assignment || section === '') {
      continue;
    }
    const key = assignment[1]!;
    if (assignment[2] === undefined) {
      values.set(configKey(section, subsection, key), IMPLICIT_TRUE);
      continue;
    }
    let raw = assignment[2];
    while (/(^|[^\\])(\\\\)*\\$/.test(raw) && i + 1 < lines.length) {
      raw = raw.slice(0, -1) + lines[++i]!;
    }
    values.set(configKey(section, subsection, key), parseValue(raw));
  }
  return values;
}

function parseValue(raw: string): string {
  let result = '';
  let quoted = false;
  let pendingSpace = '';
  for (let i = 0; i < raw.length; i += 1) {
    const char = raw[i]!;
    if (!quoted && (char === '#' || char === ';')) {
      break;
    }
    if (char === '"') {
      quoted = !quoted;
      result += pendingSpace;
      pendingSpace = '';
      continue;
    }
    if (char === '\\') {
      const next = raw[++i];
      const escaped = next === 'n' ? '\n' : next === 't' ? '\t' : next === 'b' ? '\b' : (next ?? '');
      result += pendingSpace + escaped;
      pendingSpace = '';
      continue;
    }
    if (!quoted && (char === ' ' || char === '\t')) {
      if (result !== '') {
        pendingSpace += char;
      }
      continue;
    }
    result += pendingSpace + char;
    pendingSpace = '';
  }
  return result;
}

/** Later layers win (system < global < local < worktree), like git. */
export function layeredConfig(layers: readonly Map<string, string>[]): GitConfig {
  const merged = new Map<string, string>();
  for (const layer of layers) {
    for (const [key, value] of layer) {
      merged.set(key, value);
    }
  }
  return {
    get(section, key, subsection) {
      const value = merged.get(configKey(section, subsection, key));
      return value === IMPLICIT_TRUE ? 'true' : value;
    },
    getBool(section, key, fallback, subsection) {
      const value = merged.get(configKey(section, subsection, key));
      if (value === undefined) {
        return fallback;
      }
      if (value === IMPLICIT_TRUE) {
        return true;
      }
      const normalized = value.toLowerCase();
      if (['true', 'yes', 'on', '1'].includes(normalized)) {
        return true;
      }
      if (['false', 'no', 'off', '0', ''].includes(normalized)) {
        return false;
      }
      return fallback;
    },
  };
}
