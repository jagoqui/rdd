import { isConfigurationReviewPath } from '#assessment/domain/risk-evidence/is-configuration-review-path/is-configuration-review-path.ts';
import { isServiceTokenReviewPath } from '#assessment/domain/risk-evidence/is-service-token-review-path/is-service-token-review-path.ts';

vi.mock('#assessment/domain/risk-evidence/is-configuration-review-path/is-configuration-review-path.ts');

describe('isServiceTokenReviewPath', () => {
  beforeEach(() => {
    vi.mocked(isConfigurationReviewPath).mockImplementation((path) => path.endsWith('.yaml'));
  });

  it.each([
    'internal/identity/service_token.go',
    'internal/identity/service-token.ts',
    'config/service-token.yaml',
    'Service_Token.PY',
    'service-token/readme.ts',
    'a/service_token_store.go',
    'a/my-service-token-x.ts',
    'a/service--token.ts',
  ])('recognizes %s', (path) => {
    expect(isServiceTokenReviewPath(path)).toBe(true);
  });

  it.each([
    'internal/identity/servicetoken.go',
    'internal/service/token.go',
    'internal/token-service.go',
    'service.ts',
    'token.ts',
    'service-x-token.ts',
    '',
  ])('rejects %s', (path) => {
    expect(isServiceTokenReviewPath(path)).toBe(false);
  });

  it('strips a configuration extension before reading tokens', () => {
    expect(isServiceTokenReviewPath('service-token.yaml')).toBe(true);
    expect(isConfigurationReviewPath).toHaveBeenCalledWith('service-token.yaml');
  });

  it('keeps an unknown extension attached to its segment', () => {
    expect(isServiceTokenReviewPath('service-token.mdx')).toBe(false);
  });
});
