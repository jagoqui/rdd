import { parseRoleModel } from '#reviewer-backend/domain/reviewer-settings/parse-role-model/parse-role-model.ts';
import { REASONING_EFFORT_KEY } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.constants.ts';

describe('parseRoleModel', () => {
  it('reports an absent model for undefined', () => {
    expect(parseRoleModel(undefined)).toEqual({ kind: 'absent' });
  });

  it('keeps a trimmed model without effort', () => {
    expect(parseRoleModel({ model: '  gpt-5  ' })).toEqual({ kind: 'valid', value: { model: 'gpt-5' } });
  });

  it('keeps a trimmed model with its reasoning effort', () => {
    expect(parseRoleModel({ model: 'o3', [REASONING_EFFORT_KEY]: ' high ' })).toEqual({
      kind: 'valid',
      value: { model: 'o3', reasoningEffort: 'high' },
    });
  });

  it('ignores unknown keys', () => {
    expect(parseRoleModel({ model: 'o3', extra: 1 })).toEqual({ kind: 'valid', value: { model: 'o3' } });
  });

  it.each([
    null,
    'gpt-5',
    1,
    [],
    {},
    { model: '' },
    { model: '   ' },
    { model: 3 },
    { model: 'o3', [REASONING_EFFORT_KEY]: '' },
    { model: 'o3', [REASONING_EFFORT_KEY]: '  ' },
    { model: 'o3', [REASONING_EFFORT_KEY]: 1 },
    { model: 'o3', [REASONING_EFFORT_KEY]: null },
  ])('marks %j as invalid', (raw) => {
    expect(parseRoleModel(raw)).toEqual({ kind: 'invalid' });
  });
});
