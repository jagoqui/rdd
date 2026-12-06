import { join } from 'node:path';

import { RuleTester } from 'eslint';

import { TYPESCRIPT_LANGUAGE_OPTIONS } from '../../../../eslint/typescript-language-options.mjs';
import layerBoundaries from '../layer-boundaries.mjs';

const fileAt = (relativePath) => join(process.cwd(), relativePath);

const DOMAIN_FILE = fileAt('src/snapshot/domain/identity/paths-digest/paths-digest.ts');
const APPLICATION_FILE = fileAt('src/snapshot/application/load-index/load-index.ts');
const INFRASTRUCTURE_FILE = fileAt('src/snapshot/infrastructure/node-repository-fs/node-repository-fs.adapter.ts');
const PRESENTATION_FILE = fileAt('src/server/presentation/cli/run-cli/run-cli.ts');
const COMPOSITION_ROOT_FILE = fileAt('src/main.ts');
const TEST_FILE = fileAt('src/snapshot/domain/identity/paths-digest/__test__/paths-digest.test.ts');

const ruleTester = new RuleTester({ languageOptions: TYPESCRIPT_LANGUAGE_OPTIONS });

ruleTester.run('layer-boundaries', layerBoundaries, {
  valid: [
    { filename: DOMAIN_FILE, code: "import { x } from '#snapshot/domain/git-object/hash-object/hash-object.ts';" },
    { filename: DOMAIN_FILE, code: "import { createHash } from 'node:crypto';" },
    { filename: DOMAIN_FILE, code: "import { isDefined } from '#shared/domain/is-defined/is-defined.ts';" },
    { filename: DOMAIN_FILE, code: "import { sibling } from './sibling.ts';" },
    {
      filename: APPLICATION_FILE,
      code: "import type { GitIndex } from '#snapshot/domain/git-index/git-index.model.ts';",
    },
    { filename: APPLICATION_FILE, code: "import { mapLimit } from '#shared/application/map-limit/map-limit.ts';" },
    { filename: APPLICATION_FILE, code: "import { join } from 'node:path';" },
    {
      filename: INFRASTRUCTURE_FILE,
      code: "import type { RepositoryFs } from '#snapshot/application/ports/repository-fs.port.ts';",
    },
    { filename: INFRASTRUCTURE_FILE, code: "import { readObject } from 'isomorphic-git';" },
    { filename: PRESENTATION_FILE, code: "import { x } from '#server/presentation/cli/cli.constants.ts';" },
    { filename: TEST_FILE, code: "import { fake } from '#testing/mocks/file-stat.mock.ts';" },
    {
      filename: TEST_FILE,
      code: "import { adapter } from '#snapshot/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';",
    },
    {
      filename: fileAt('src/testing/mocks/file-stat.mock.ts'),
      code: "import { x } from '#snapshot/infrastructure/a/a.ts';",
    },
    { filename: COMPOSITION_ROOT_FILE, code: "import { runCli } from '#server/presentation/cli/run-cli/run-cli.ts';" },
    { filename: fileAt('scripts/bench-freeze.ts'), code: "import { x } from '#testing/fixtures/a/a.ts';" },
  ],
  invalid: [
    {
      filename: DOMAIN_FILE,
      code: "import { readFile } from 'node:fs';",
      errors: [{ messageId: 'domainExternalImport' }],
    },
    {
      filename: DOMAIN_FILE,
      code: "import { readObject } from 'isomorphic-git';",
      errors: [{ messageId: 'domainExternalImport' }],
    },
    {
      filename: DOMAIN_FILE,
      code: "import type { RepositoryFs } from '#snapshot/application/ports/repository-fs.port.ts';",
      errors: [{ messageId: 'layerViolation' }],
    },
    {
      filename: DOMAIN_FILE,
      code: "import { x } from '../../../application/load-index/load-index.ts';",
      errors: [{ messageId: 'layerViolation' }],
    },
    {
      filename: DOMAIN_FILE,
      code: "export { x } from '#snapshot/infrastructure/a/a.ts';",
      errors: [{ messageId: 'layerViolation' }],
    },
    {
      filename: DOMAIN_FILE,
      code: "export * from '#snapshot/infrastructure/a/a.ts';",
      errors: [{ messageId: 'layerViolation' }],
    },
    {
      filename: DOMAIN_FILE,
      code: "const load = () => import('#snapshot/infrastructure/a/a.ts');",
      errors: [{ messageId: 'layerViolation' }],
    },
    {
      filename: APPLICATION_FILE,
      code: "import { x } from '#snapshot/infrastructure/a/a.ts';",
      errors: [{ messageId: 'layerViolation' }],
    },
    {
      filename: INFRASTRUCTURE_FILE,
      code: "import { x } from '#snapshot/presentation/a/a.ts';",
      errors: [{ messageId: 'layerViolation' }],
    },
    {
      filename: APPLICATION_FILE,
      code: "import { x } from '#review/domain/a/a.ts';",
      errors: [{ messageId: 'crossCapability' }],
    },
    {
      filename: APPLICATION_FILE,
      code: "import { fake } from '#testing/mocks/file-stat.mock.ts';",
      errors: [{ messageId: 'testingImport' }],
    },
    {
      filename: APPLICATION_FILE,
      code: "import { helper } from '#snapshot/helper.ts';",
      errors: [{ messageId: 'unlayeredImport' }],
    },
    {
      filename: COMPOSITION_ROOT_FILE,
      code: "import { fake } from '#testing/mocks/file-stat.mock.ts';",
      errors: [{ messageId: 'testingImport' }],
    },
    {
      filename: fileAt('src/snapshot/helper.ts'),
      code: 'export const helper = 1;',
      errors: [{ messageId: 'fileOutsideLayer' }],
    },
  ],
});
