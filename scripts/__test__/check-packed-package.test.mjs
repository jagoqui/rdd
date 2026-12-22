import { findProblems } from '../check-packed-package.mjs';

const entry = (path, content = 'ok') => ({ path, content });

describe('findProblems', () => {
  it('accepts the published files only', () => {
    const entries = [entry('package/package.json'), entry('package/README.md'), entry('package/dist/rdd-mcp.js')];

    expect(findProblems(entries)).toEqual([]);
  });

  it('reports a file that is not part of the published files', () => {
    expect(findProblems([entry('package/src/main.ts')])).toEqual([
      'package/src/main.ts: not part of the published files (ENG-RELEASE-006)',
    ]);
  });

  it('reports a file whose content looks like a secret', () => {
    const token = `ghp_${'a'.repeat(36)}`;

    expect(findProblems([entry('package/dist/rdd-mcp.js', `const t = "${token}"`)])).toEqual([
      'package/dist/rdd-mcp.js: looks like a secret (ENG-SEC-007)',
    ]);
  });
});
