import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { sandbox } from '#__test__/compose-verb-handlers-core.fixture.ts';
import { UNREADABLE_ENTRY_SHA256 } from '#compose-server-identity.constants.ts';
import { createServerIdentity } from '#compose-server-identity.ts';

const SHA256 = /^sha256:[0-9a-f]{64}$/u;

describe('createServerIdentity', () => {
  it('hashes the running entry file', () => {
    const entry = join(sandbox.makeTempDir('rdd-entry-'), 'rdd-mcp.js');
    writeFileSync(entry, 'console.log(1);\n');

    const identity = createServerIdentity({ packageName: 'rdd-mcp', packageVersion: '1.0.0', entryFile: entry });

    expect(identity.executableSha256).toBe(`sha256:${createHash('sha256').update('console.log(1);\n').digest('hex')}`);
    expect(identity.buildId).toMatch(SHA256);
    expect(identity.buildId).not.toBe(identity.executableSha256);
  });

  it.each([undefined, '/nonexistent/rdd-mcp.js'])('falls back to the fixed hash for the entry %s', (entryFile) => {
    const identity = createServerIdentity({ packageName: 'rdd-mcp', packageVersion: '1.0.0', entryFile });

    expect(identity.executableSha256).toBe(UNREADABLE_ENTRY_SHA256);
    expect(UNREADABLE_ENTRY_SHA256).toMatch(SHA256);
    expect(identity.buildId).toMatch(SHA256);
  });

  it('derives the build id from the package and the executable', () => {
    const first = createServerIdentity({ packageName: 'rdd-mcp', packageVersion: '1.0.0', entryFile: undefined });
    const second = createServerIdentity({ packageName: 'rdd-mcp', packageVersion: '1.0.1', entryFile: undefined });

    expect(first.buildId).not.toBe(second.buildId);
  });

  it.each([
    ['1.2.3', 'stable'],
    ['0.0.0', 'stable'],
    ['1.2.3-rc.1', 'prerelease'],
    ['2.0.0-beta.4+build.5', 'prerelease'],
  ])('puts %s on the %s channel', (packageVersion, releaseChannel) => {
    expect(createServerIdentity({ packageName: 'rdd-mcp', packageVersion, entryFile: undefined })).toMatchObject({
      packageName: 'rdd-mcp',
      packageVersion,
      releaseChannel,
      consentChannel: 'relay',
    });
  });
});
