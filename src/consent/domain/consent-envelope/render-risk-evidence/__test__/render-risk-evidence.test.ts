import { CONSENT_CATALOG_EN } from '#consent/domain/consent-envelope/consent-catalog/consent-catalog-en.constants.ts';
import { CONSENT_CATALOG_ES } from '#consent/domain/consent-envelope/consent-catalog/consent-catalog-es.constants.ts';
import { readReasonSignal } from '#consent/domain/consent-envelope/read-reason-signal/read-reason-signal.ts';
import { renderRiskEvidence } from '#consent/domain/consent-envelope/render-risk-evidence/render-risk-evidence.ts';

vi.mock('#consent/domain/consent-envelope/read-reason-signal/read-reason-signal.ts');

describe('renderRiskEvidence', () => {
  beforeEach(() => {
    vi.mocked(readReasonSignal).mockReturnValue(undefined);
  });

  it('renders a code subject followed by its path', () => {
    const reasons = [{ code: 'shell_source', path: 'scripts/deploy.sh' }];

    expect(renderRiskEvidence('high', reasons, CONSENT_CATALOG_EN)).toEqual(['shell scripting in scripts/deploy.sh']);
    expect(renderRiskEvidence('high', reasons, CONSENT_CATALOG_ES)).toEqual(['scripts de shell en scripts/deploy.sh']);
  });

  it('renders the subject alone when the path is absent or blank', () => {
    expect(renderRiskEvidence('high', [{ code: 'service_token' }], CONSENT_CATALOG_EN)).toEqual([
      'service credentials',
    ]);
    expect(renderRiskEvidence('high', [{ code: 'service_token', path: '  ' }], CONSENT_CATALOG_EN)).toEqual([
      'service credentials',
    ]);
  });

  it('prefixes a medium risk with the consolidated review notice and keeps high risk without it', () => {
    const reasons = [{ code: 'executable_change', path: 'src/a.ts' }];

    expect(renderRiskEvidence('medium', reasons, CONSENT_CATALOG_EN)).toEqual([
      CONSENT_CATALOG_EN.evidence.mediumNotice,
      'an executable change in src/a.ts',
    ]);
    expect(renderRiskEvidence('medium', [], CONSENT_CATALOG_ES)).toEqual([CONSENT_CATALOG_ES.evidence.mediumNotice]);
    expect(renderRiskEvidence('high', [], CONSENT_CATALOG_EN)).toEqual([]);
  });

  it('names an empty file by its path first', () => {
    expect(renderRiskEvidence('high', [{ code: 'empty_content', path: 'a.bin' }], CONSENT_CATALOG_EN)).toEqual([
      'a.bin, an empty file whose type cannot be determined from its content',
    ]);
    expect(renderRiskEvidence('high', [{ code: 'empty_content' }], CONSENT_CATALOG_ES)).toEqual([
      'un archivo vacío cuyo tipo no puede determinarse por su contenido',
    ]);
  });
});

describe('renderRiskEvidence signals and fallbacks', () => {
  beforeEach(() => {
    vi.mocked(readReasonSignal).mockReturnValue(undefined);
  });

  it('describes a hot path by the signal its reason carries', () => {
    vi.mocked(readReasonSignal).mockReturnValueOnce('payments');

    expect(renderRiskEvidence('high', [{ code: 'hot_path', path: 'pay.ts' }], CONSENT_CATALOG_ES)).toEqual([
      'pagos en pay.ts',
    ]);
  });

  it('describes a hot path with an unknown or missing signal as a sensitive area', () => {
    vi.mocked(readReasonSignal).mockReturnValueOnce('mystery').mockReturnValueOnce(undefined);
    const reasons = [{ code: 'hot_path' }, { code: 'hot_path', path: 'x.ts' }];

    expect(renderRiskEvidence('high', reasons, CONSENT_CATALOG_EN)).toEqual([
      'a sensitive area',
      'a sensitive area in x.ts',
    ]);
  });

  it('keeps the escalation detail between the subject and the path', () => {
    const reason = { code: 'agent_escalation', detail: 'item 3 (Contracts): breaks the wire', path: 'api.ts' };

    expect(renderRiskEvidence('high', [reason], CONSENT_CATALOG_EN)).toEqual([
      'the agent that made this change flagged it as high risk: item 3 (Contracts): breaks the wire in api.ts',
    ]);
  });

  it('falls back to the code of a reason without a catalog subject', () => {
    expect(renderRiskEvidence('high', [{ code: 'future_code', path: 'p.ts' }], CONSENT_CATALOG_EN)).toEqual([
      'future_code in p.ts',
    ]);
  });

  it('renders every reason in order without truncation', () => {
    const reasons = Array.from({ length: 40 }, (_, index) => ({ code: 'shell_source', path: `s/${index}.sh` }));

    const evidence = renderRiskEvidence('high', reasons, CONSENT_CATALOG_EN);

    expect(evidence).toHaveLength(40);
    expect(evidence.at(-1)).toBe('shell scripting in s/39.sh');
  });
});
