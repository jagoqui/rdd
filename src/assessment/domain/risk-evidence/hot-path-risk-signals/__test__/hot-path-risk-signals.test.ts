import { hotPathRiskSignals } from '#assessment/domain/risk-evidence/hot-path-risk-signals/hot-path-risk-signals.ts';
import { isTestRiskPath } from '#assessment/domain/risk-evidence/is-test-risk-path/is-test-risk-path.ts';

vi.mock('#assessment/domain/risk-evidence/is-test-risk-path/is-test-risk-path.ts');

describe('hotPathRiskSignals', () => {
  beforeEach(() => {
    vi.mocked(isTestRiskPath).mockReturnValue(false);
  });

  it.each([
    ['internal/auth/token.go', ['auth']],
    ['internal/security/check.go', ['security']],
    ['internal/webhook/handler.go', ['security']],
    ['backend/app/api/routes/meta_webhook.py', ['security']],
    ['src/webhook-dispatcher.ts', ['security']],
    ['internal/payments/charge.go', ['payments']],
    ['src/Auth.Service.ts', ['auth']],
    ['src\\payments\\charge.ts', ['payments']],
    ['auth/payments/security.ts', ['auth', 'payments', 'security']],
    ['auth/auth-security/webhook.ts', ['auth', 'security']],
  ])('reads the hot-path signals of %s', (path, expected) => {
    expect(hotPathRiskSignals(path)).toEqual(expected);
  });

  it.each([
    'internal/ui/view.go',
    'docs/guide.md',
    'src/author.ts',
    'src/authentication.ts',
    'src/payment.ts',
    'src/authsecurity.ts',
  ])('finds no hot-path signal in %s', (path) => {
    expect(hotPathRiskSignals(path)).toEqual([]);
  });

  it('finds nothing in a test path even when it carries a hot-path token', () => {
    vi.mocked(isTestRiskPath).mockReturnValue(true);

    expect(hotPathRiskSignals('internal/auth/token_test.go')).toEqual([]);
    expect(isTestRiskPath).toHaveBeenCalledWith('internal/auth/token_test.go');
  });
});
