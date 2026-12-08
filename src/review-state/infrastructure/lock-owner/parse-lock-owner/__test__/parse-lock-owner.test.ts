import { parseLockOwner } from '#review-state/infrastructure/lock-owner/parse-lock-owner/parse-lock-owner.ts';

describe('parseLockOwner', () => {
  it('reads the pid, host and token of an owner', () => {
    expect(parseLockOwner('{"pid":7,"host":"h","token":"t","extra":1}')).toEqual({ pid: 7, host: 'h', token: 't' });
  });

  it.each([
    ['an empty text', ''],
    ['text that is not json', 'half-writ'],
    ['json that is not an object', '[1]'],
    ['json null', 'null'],
    ['an owner without a pid', '{"host":"h","token":"t"}'],
    ['an owner without a host', '{"pid":7,"token":"t"}'],
    ['an owner without a token', '{"pid":7,"host":"h"}'],
    ['an owner with a text pid', '{"pid":"7","host":"h","token":"t"}'],
    ['an owner with a numeric host', '{"pid":7,"host":1,"token":"t"}'],
    ['an owner with a numeric token', '{"pid":7,"host":"h","token":1}'],
  ])('answers nothing for %s', (_label, text) => {
    expect(parseLockOwner(text)).toBeUndefined();
  });
});
