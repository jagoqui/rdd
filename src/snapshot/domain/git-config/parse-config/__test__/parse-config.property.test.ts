import fc from 'fast-check';

import { layeredConfig } from '#snapshot/domain/git-config/layered-config/layered-config.ts';
import { parseConfig } from '#snapshot/domain/git-config/parse-config/parse-config.ts';

const quote = (value: string): string =>
  `"${value.replaceAll('\\', '\\\\').replaceAll('"', '\\"').replaceAll('\n', '\\n').replaceAll('\t', '\\t')}"`;

const name = fc.stringMatching(/^[A-Za-z][A-Za-z0-9-]{0,10}$/);

describe('parseConfig properties', () => {
  it('reads back quoted values written under any section and key', () => {
    fc.assert(
      fc.property(name, name, fc.string(), (section, key, value) => {
        const config = layeredConfig([parseConfig(`[${section}]\n\t${key} = ${quote(value)}\n`)]);

        expect(config.get(section.toUpperCase(), key.toLowerCase())).toBe(value);
      }),
    );
  });

  it('never throws on arbitrary text', () => {
    fc.assert(fc.property(fc.string(), (text) => parseConfig(text) instanceof Map));
  });
});
