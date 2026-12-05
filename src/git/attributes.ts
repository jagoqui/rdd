// gitattributes resolution for the check-in direction (worktree -> index).
// Precedence, lowest to highest: root .gitattributes, deeper .gitattributes,
// then <common-dir>/info/attributes; later lines win inside a file.
// Gaps (F0): core.attributesFile and custom `[attr]` macros are not read.
import { join } from 'node:path';

import type { RepositoryFs } from '../ports/repository-fs.ts';

/** true = set, false = unset, string = value; absent = unspecified. */
export type AttributeState = true | false | string;
export type Attributes = Map<string, AttributeState>;

interface Rule {
  matcher: RegExp;
  basenameOnly: boolean;
  assignments: Array<[string, AttributeState | undefined]>;
}

const BUILTIN_MACROS: Record<string, Array<[string, AttributeState]>> = {
  binary: [
    ['diff', false],
    ['merge', false],
    ['text', false],
  ],
};

function globToRegExp(pattern: string): RegExp {
  let source = '';
  for (let i = 0; i < pattern.length; i += 1) {
    const char = pattern[i]!;
    if (char === '*') {
      if (pattern[i + 1] === '*') {
        const atStart = i === 0 || pattern[i - 1] === '/';
        const atEnd = i + 2 === pattern.length || pattern[i + 2] === '/';
        if (atStart && atEnd) {
          if (i + 2 === pattern.length) {
            source += '.*';
            i += 1;
          } else {
            source += '(?:.*/)?';
            i += 2;
          }
          continue;
        }
      }
      source += '[^/]*';
    } else if (char === '?') {
      source += '[^/]';
    } else if (char === '[') {
      const close = pattern.indexOf(']', i + 2);
      if (close < 0) {
        source += '\\[';
        continue;
      }
      let body = pattern.slice(i + 1, close);
      if (body.startsWith('!')) {
        body = '^' + body.slice(1);
      }
      source += `[${body.replace(/\\/g, '\\\\')}]`;
      i = close;
    } else if (char === '\\' && i + 1 < pattern.length) {
      source += pattern[++i]!.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    } else {
      source += char.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    }
  }
  return new RegExp(`^${source}$`, 'u');
}

function parseAttributes(text: string): Rule[] {
  const rules: Rule[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === '' || line.startsWith('#') || line.startsWith('[attr]')) {
      continue;
    }
    const [pattern, ...tokens] = line.split(/\s+/);
    if (pattern === undefined || pattern.startsWith('!') || pattern.endsWith('/')) {
      continue; // negative and directory-only patterns never match files
    }
    const assignments: Array<[string, AttributeState | undefined]> = [];
    for (const token of tokens) {
      if (token.startsWith('-')) {
        assignments.push([token.slice(1), false]);
      } else if (token.startsWith('!')) {
        assignments.push([token.slice(1), undefined]);
      } else if (token.includes('=')) {
        const eq = token.indexOf('=');
        assignments.push([token.slice(0, eq), token.slice(eq + 1)]);
      } else {
        assignments.push([token, true]);
        for (const expanded of BUILTIN_MACROS[token] ?? []) {
          assignments.push(expanded);
        }
      }
    }
    const anchored = pattern.includes('/');
    rules.push({
      matcher: globToRegExp(anchored ? pattern.replace(/^\//, '') : pattern),
      basenameOnly: !anchored,
      assignments,
    });
  }
  return rules;
}

export class AttributeResolver {
  readonly #fs: RepositoryFs;
  readonly #worktree: string;
  readonly #infoPath: string;
  readonly #cache = new Map<string, Promise<Rule[]>>();

  constructor(fs: RepositoryFs, worktree: string, commonDir: string) {
    this.#fs = fs;
    this.#worktree = worktree;
    this.#infoPath = join(commonDir, 'info', 'attributes');
  }

  #rules(file: string): Promise<Rule[]> {
    let pending = this.#cache.get(file);
    if (pending === undefined) {
      pending = this.#fs.readFileIfExists(file).then((bytes) => (bytes === undefined ? [] : parseAttributes(new TextDecoder().decode(bytes))));
      this.#cache.set(file, pending);
    }
    return pending;
  }

  async attributesFor(logicalPath: string): Promise<Attributes> {
    const segments = logicalPath.split('/');
    const sources: Array<{ base: string; file: string }> = [];
    for (let depth = 0; depth < segments.length; depth += 1) {
      const base = segments.slice(0, depth).join('/');
      sources.push({ base, file: join(this.#worktree, ...segments.slice(0, depth), '.gitattributes') });
    }
    sources.push({ base: '', file: this.#infoPath });

    const result: Attributes = new Map();
    const basename = segments[segments.length - 1]!;
    for (const source of sources) {
      const relative = source.base === '' ? logicalPath : logicalPath.slice(source.base.length + 1);
      for (const rule of await this.#rules(source.file)) {
        if (!rule.matcher.test(rule.basenameOnly ? basename : relative)) {
          continue;
        }
        for (const [name, state] of rule.assignments) {
          if (state === undefined) {
            result.delete(name);
          } else {
            result.set(name, state);
          }
        }
      }
    }
    return result;
  }
}
