import { isObjectType } from '#snapshot/domain/git-object/is-object-type/is-object-type.ts';

describe('isObjectType', () => {
  it.each(['blob', 'tree', 'commit', 'tag'])('accepts %s', (type) => {
    expect(isObjectType(type)).toBe(true);
  });

  it.each(['ofs-delta', '', undefined])('rejects %j', (type) => {
    expect(isObjectType(type)).toBe(false);
  });
});
