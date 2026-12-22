import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const SOURCE_ROOT = 'src';
const TESTING_IMPORT = /(?:from|import)\s*\(?\s*['"]#testing\//u;
const TEST_FOLDER = '__test__';
const TESTING_FOLDER = 'testing';

const toPosix = (path) => path.split(sep).join('/');

const isTestSupport = (posixPath) =>
  posixPath.split('/').includes(TEST_FOLDER) || posixPath.startsWith(`${SOURCE_ROOT}/${TESTING_FOLDER}/`);

export const findViolations = (files) =>
  files.filter(({ path, content }) => !isTestSupport(path) && TESTING_IMPORT.test(content)).map(({ path }) => path);

const listSources = (root) =>
  readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.ts'))
    .map((entry) => join(entry.parentPath, entry.name));

const main = () => {
  const files = listSources(SOURCE_ROOT).map((file) => ({
    path: toPosix(relative('.', file)),
    content: readFileSync(file, 'utf8'),
  }));
  const violations = findViolations(files);
  for (const path of violations) {
    console.error(`${path}: imports test doubles or fixtures (#testing/*) outside test files (ENG-TEST-005)`);
  }
  process.exitCode = violations.length === 0 ? 0 : 1;
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main();
}
