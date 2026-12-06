import { classifyChanges } from '#assessment/application/assess-candidate/classify-changes/classify-changes.ts';
import { createCandidateChange } from '#testing/mocks/candidate-change.mock.ts';

describe('classifyChanges', () => {
  it('classifies proven passive documentation as passive', async () => {
    const result = await classifyChanges([createCandidateChange({ path: 'docs/a.md', newText: '# a\n' })]);

    expect(result).toEqual({ risk: 'passive', reasons: [{ code: 'non_executable_only' }] });
  });

  it('classifies a passive extension whose bytes are not passive as medium executable_change', async () => {
    const result = await classifyChanges([createCandidateChange({ path: 'docs/a.md', newText: '#!/bin/sh\n' })]);

    expect(result).toEqual({ risk: 'medium', reasons: [{ code: 'executable_change', path: 'docs/a.md' }] });
  });

  it('classifies plain source as medium and a hot path as high', async () => {
    const plain = await classifyChanges([createCandidateChange({ path: 'src/a.ts', newText: 'x\n' })]);
    const hot = await classifyChanges([createCandidateChange({ path: 'src/auth/login.ts', newText: 'x\n' })]);

    expect(plain.risk).toBe('medium');
    expect(hot).toMatchObject({ risk: 'high', reasons: [{ code: 'hot_path', signal: 'auth' }] });
  });

  it('adds content evidence and removes the fallback it replaces', async () => {
    const result = await classifyChanges([
      createCandidateChange({ path: 'src/tls.go', newText: 'cfg := tls.Config{InsecureSkipVerify: true}\n' }),
    ]);

    expect(result).toEqual({
      risk: 'high',
      reasons: [{ code: 'dangerous_sink', signal: 'dangerous_sink', path: 'src/tls.go' }],
    });
  });
});
