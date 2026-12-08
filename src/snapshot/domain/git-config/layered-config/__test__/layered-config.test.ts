import { layeredConfig } from '#snapshot/domain/git-config/layered-config/layered-config.ts';

const layer = (entries: Record<string, string>): Map<string, string> =>
  new Map(Object.entries(entries).map(([dotted, value]) => [dotted.split('.').join('\u0001'), value]));

describe('layeredConfig', () => {
  it('lets later layers win and reads subsections', () => {
    const config = layeredConfig([
      layer({ 'core..autocrlf': 'true', 'remote.origin.url': 'a' }),
      layer({ 'core..autocrlf': 'input' }),
    ]);

    expect(config.get('core', 'autocrlf')).toBe('input');
    expect(config.get('remote', 'url', 'origin')).toBe('a');
    expect(config.get('core', 'missing')).toBeUndefined();
  });

  it('reports implicit true as "true"', () => {
    expect(layeredConfig([layer({ 'core..bare': '\u0000implicit-true' })]).get('core', 'bare')).toBe('true');
  });

  it.each([
    ['\u0000implicit-true', true],
    ['YES', true],
    ['on', true],
    ['1', true],
    ['false', false],
    ['off', false],
    ['0', false],
    ['', false],
    ['maybe', 'fallback'],
  ])('reads %j as a boolean', (value, expected) => {
    const config = layeredConfig([layer({ 'core..flag': value })]);

    expect(config.getBool('core', 'flag', true)).toBe(expected === 'fallback' ? true : expected);
  });

  it('falls back when the key is missing', () => {
    expect(layeredConfig([]).getBool('core', 'flag', false)).toBe(false);
  });
});
