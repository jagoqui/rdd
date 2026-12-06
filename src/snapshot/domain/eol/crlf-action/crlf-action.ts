import type { AutoCrlf, CrlfAction } from '#snapshot/domain/eol/eol.model.ts';
import type { AttributeState, Attributes } from '#snapshot/domain/git-attributes/git-attributes.model.ts';

const checkCrlf = (state: AttributeState | undefined): CrlfAction | undefined => {
  if (state === true || state === 'input') {
    return 'text';
  }
  if (state === false) {
    return 'binary';
  }
  return state === 'auto' ? 'auto' : undefined;
};

// git convert.c convert_attrs: `text`, then legacy `crlf`, then `eol`, then core.autocrlf.
export const crlfAction = (attributes: Attributes, autocrlf: AutoCrlf): CrlfAction => {
  const explicit = checkCrlf(attributes.get('text')) ?? checkCrlf(attributes.get('crlf'));
  if (explicit !== undefined) {
    return explicit;
  }
  const eol = attributes.get('eol');
  if (eol === 'lf' || eol === 'crlf') {
    return 'text';
  }
  return autocrlf === 'false' ? 'binary' : 'auto';
};
