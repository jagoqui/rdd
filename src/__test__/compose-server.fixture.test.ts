import { bodyOf } from '#__test__/compose-server.fixture.ts';

describe('bodyOf', () => {
  it('returns a copy of the structured body', () => {
    expect(bodyOf({ structuredContent: { action: 'created' } })).toEqual({ action: 'created' });
  });

  it.each([[{}], [{ structuredContent: null }], [{ structuredContent: 'text' }]])(
    'refuses %j as a structured body',
    (result) => {
      expect(() => bodyOf(result)).toThrow('expected a structured tool result');
    },
  );
});
