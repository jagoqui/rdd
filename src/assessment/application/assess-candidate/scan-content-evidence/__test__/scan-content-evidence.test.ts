import { scanContentEvidence } from '#assessment/application/assess-candidate/scan-content-evidence/scan-content-evidence.ts';
import { createCandidateChange } from '#testing/mocks/candidate-change.mock.ts';

describe('scanContentEvidence', () => {
  it('reports a dangerous sink in an added line of a source file', async () => {
    const change = createCandidateChange({
      path: 'src/tls.go',
      oldText: 'a := 1\n',
      newText: 'a := 1\ncfg := tls.Config{InsecureSkipVerify: true}\n',
    });

    await expect(scanContentEvidence([change])).resolves.toEqual([
      { code: 'dangerous_sink', signal: 'dangerous_sink', path: 'src/tls.go' },
    ]);
  });

  it('skips sinks in test paths and in lines that were not added', async () => {
    const test = createCandidateChange({
      path: 'src/tls_test.go',
      newText: 'cfg := tls.Config{InsecureSkipVerify: true}\n',
    });
    const untouched = createCandidateChange({
      path: 'src/tls.go',
      oldText: 'cfg := tls.Config{InsecureSkipVerify: true}\n',
      newText: 'cfg := tls.Config{InsecureSkipVerify: true}\nx := 1\n',
    });

    await expect(scanContentEvidence([test, untouched])).resolves.toEqual([]);
  });

  it('reports a process boundary in added source lines', async () => {
    const change = createCandidateChange({
      path: 'src/run.py',
      newText: 'import subprocess\nsubprocess.run(["ls"])\n',
    });

    await expect(scanContentEvidence([change])).resolves.toEqual([
      { code: 'process_boundary', signal: 'shell_process', path: 'src/run.py' },
    ]);
  });

  it('reports an extensionless regular file that starts with an interpreter directive', async () => {
    const script = createCandidateChange({ path: 'bin/tool', newText: '#!/bin/sh\necho hi\n' });
    const plain = createCandidateChange({ path: 'bin/data', newText: 'just text\n' });
    const symlink = createCandidateChange({ path: 'bin/link', newText: '#!/bin/sh\n', newMode: 0o120000 });

    await expect(scanContentEvidence([script, plain, symlink])).resolves.toEqual([
      { code: 'process_boundary', signal: 'shell_process', path: 'bin/tool' },
    ]);
  });

  it('skips entries that cannot carry authored evidence', async () => {
    const binary = createCandidateChange({ path: 'src/a.go', newText: 'exec.Command("sh")\n', binary: true });
    const docs = createCandidateChange({ path: 'docs/a.go', newText: 'exec.Command("sh")\n' });

    await expect(scanContentEvidence([binary, docs])).resolves.toEqual([]);
  });

  it('reports process_scan_limit and reads no content when the candidate is over 8 MiB', async () => {
    const big = createCandidateChange({
      path: 'src/a.go',
      newText: 'exec.Command("sh")\n',
      newSize: 8 * 1024 * 1024 + 1,
    });
    const readNew = vi.spyOn(big, 'readNew');

    await expect(scanContentEvidence([big])).resolves.toEqual([
      { code: 'process_scan_limit', signal: 'shell_process' },
    ]);
    expect(readNew).not.toHaveBeenCalled();
  });
});
