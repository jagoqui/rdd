import { isTestRiskPath } from '#assessment/domain/risk-evidence/is-test-risk-path/is-test-risk-path.ts';

describe('isTestRiskPath', () => {
  it.each([
    'internal/auth/token_test.go',
    'src/webhook.test.ts',
    'spec/auth/login.spec.ts',
    'tests/payments/test_charge.py',
    'tools/run_test.py',
    'src/payments/__tests__/charge.ts',
    'internal/auth/testdata/session.json',
    'src/Payments/__TESTS__/Charge.ts',
    'src/TOKEN.TEST.ts',
  ])('treats %s as a test', (path) => {
    expect(isTestRiskPath(path)).toBe(true);
  });

  it.each([
    'internal/payments/spec/charge.go',
    'internal/auth/test/session.go',
    'tests/payments/charge.py',
    'spec/security/policy.ts',
    'src/test_helper.ts',
    'src/latest.ts',
    'testdata',
    '__tests__',
  ])('does not treat %s as a test', (path) => {
    expect(isTestRiskPath(path)).toBe(false);
  });
});
