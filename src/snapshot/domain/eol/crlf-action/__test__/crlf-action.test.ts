import { crlfAction } from '#snapshot/domain/eol/crlf-action/crlf-action.ts';
import type { AutoCrlf, CrlfAction } from '#snapshot/domain/eol/eol.model.ts';
import type { AttributeState } from '#snapshot/domain/git-attributes/git-attributes.model.ts';

describe('crlfAction', () => {
  it.each<[Record<string, AttributeState>, AutoCrlf, CrlfAction]>([
    [{ text: true }, 'false', 'text'],
    [{ text: 'input' }, 'false', 'text'],
    [{ text: false }, 'true', 'binary'],
    [{ text: 'auto' }, 'false', 'auto'],
    [{ text: 'other', crlf: true }, 'false', 'text'],
    [{ crlf: false }, 'true', 'binary'],
    [{ eol: 'lf' }, 'false', 'text'],
    [{ eol: 'crlf' }, 'false', 'text'],
    [{ eol: 'other' }, 'false', 'binary'],
    [{}, 'true', 'auto'],
    [{}, 'input', 'auto'],
    [{}, 'false', 'binary'],
  ])('attributes %j with core.autocrlf=%s -> %s', (attributes, autocrlf, expected) => {
    expect(crlfAction(new Map(Object.entries(attributes)), autocrlf)).toBe(expected);
  });
});
