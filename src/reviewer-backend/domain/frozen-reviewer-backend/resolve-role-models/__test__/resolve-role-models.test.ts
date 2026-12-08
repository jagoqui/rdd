import { resolveRoleModels } from '#reviewer-backend/domain/frozen-reviewer-backend/resolve-role-models/resolve-role-models.ts';

describe('resolveRoleModels', () => {
  it('uses each role model before the default', () => {
    expect(
      resolveRoleModels({
        default: { model: 'd' },
        roles: { lens: { model: 'l', reasoningEffort: 'high' }, refuter: { model: 'r' } },
      }),
    ).toEqual({ lens: { model: 'l', reasoningEffort: 'high' }, refuter: { model: 'r' }, validator: { model: 'd' } });
  });

  it('resolves every role from the default alone', () => {
    expect(resolveRoleModels({ default: { model: 'd' }, roles: {} })).toEqual({
      lens: { model: 'd' },
      refuter: { model: 'd' },
      validator: { model: 'd' },
    });
  });

  it('resolves without a default when every role has a model', () => {
    expect(
      resolveRoleModels({ roles: { lens: { model: 'l' }, refuter: { model: 'r' }, validator: { model: 'v' } } }),
    ).toEqual({ lens: { model: 'l' }, refuter: { model: 'r' }, validator: { model: 'v' } });
  });

  it.each([
    { roles: {} },
    { roles: { lens: { model: 'l' }, refuter: { model: 'r' } } },
    { roles: { lens: { model: 'l' }, validator: { model: 'v' } } },
    { roles: { refuter: { model: 'r' }, validator: { model: 'v' } } },
  ])('returns nothing when a role has no model and there is no default in %j', (models) => {
    expect(resolveRoleModels(models)).toBeUndefined();
  });
});
