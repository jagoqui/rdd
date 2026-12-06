import { classifyRiskLevel } from '#assessment/domain/risk-evidence/classify-risk-level/classify-risk-level.ts';
import { RISK_SIGNALS } from '#assessment/domain/risk-reason/risk-reason.model.ts';

describe('classifyRiskLevel', () => {
  it.each(RISK_SIGNALS)('classifies a reason carrying the %s signal as high', (signal) => {
    expect(classifyRiskLevel([{ code: 'hot_path', signal, path: 'a.ts' }])).toBe('high');
  });

  it('classifies a signal anywhere in the list as high', () => {
    expect(
      classifyRiskLevel([
        { code: 'configuration_change', path: 'a.json' },
        { code: 'executable_mode', signal: 'permissions' },
      ]),
    ).toBe('high');
  });

  it('classifies exactly one non_executable_only reason as passive', () => {
    expect(classifyRiskLevel([{ code: 'non_executable_only' }])).toBe('passive');
  });

  it.each([
    ['a configuration change', [{ code: 'configuration_change', path: 'a.json' }]],
    ['an executable change', [{ code: 'executable_change', path: 'a.go' }]],
    ['an empty file', [{ code: 'empty_content', path: 'EMPTY' }]],
    ['two non_executable_only reasons', [{ code: 'non_executable_only' }, { code: 'non_executable_only' }]],
    ['no reasons', []],
  ] as const)('classifies %s as medium', (_name, reasons) => {
    expect(classifyRiskLevel(reasons)).toBe('medium');
  });
});
