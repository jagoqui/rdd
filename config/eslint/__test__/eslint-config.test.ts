import { join } from 'node:path';

import { ESLint } from 'eslint';

const eslint = new ESLint({ cwd: process.cwd() });

const ruleIdsFor = async (relativePath: string, code: string): Promise<Array<string | null>> => {
  const [result] = await eslint.lintText(code, { filePath: join(process.cwd(), relativePath) });
  return result?.messages.map((message) => message.ruleId) ?? [];
};

const DOMAIN_UNIT = 'src/snapshot/domain/example-unit/example-unit.ts';

describe('eslint configuration', () => {
  it('accepts a clean domain unit', async () => {
    await expect(
      ruleIdsFor(DOMAIN_UNIT, 'export const exampleUnit = (value: number): number => value + 1;\n'),
    ).resolves.toEqual([]);
  });

  it('rejects type assertions but allows as const', async () => {
    await expect(
      ruleIdsFor(DOMAIN_UNIT, 'export const exampleUnit = (value: unknown) => value as string;\n'),
    ).resolves.toEqual(['no-restricted-syntax']);
    await expect(ruleIdsFor(DOMAIN_UNIT, "export const exampleUnit = ['a', 'b'] as const;\n")).resolves.toEqual([]);
  });

  it('rejects function declarations', async () => {
    await expect(ruleIdsFor(DOMAIN_UNIT, 'export function exampleUnit(): number {\n  return 1;\n}\n')).resolves.toEqual(
      ['func-style'],
    );
  });

  it('rejects test-only imports from production code', async () => {
    const code =
      "import { fileStatMock } from '#testing/mocks/file-stat.mock.ts';\n\nexport const exampleUnit = fileStatMock;\n";
    await expect(ruleIdsFor(DOMAIN_UNIT, code)).resolves.toEqual(['hexagonal/layer-boundaries']);
  });

  it('rejects cross-folder relative imports inside src', async () => {
    const code = "import { other } from '../other-unit/other-unit.ts';\n\nexport const exampleUnit = other;\n";
    await expect(ruleIdsFor(DOMAIN_UNIT, code)).resolves.toEqual(['no-restricted-imports']);
  });

  it('rejects test files outside __test__ folders', async () => {
    await expect(
      ruleIdsFor('src/snapshot/domain/example-unit/example-unit.test.ts', 'export {};\n'),
    ).resolves.toContain('check-file/folder-match-with-fex');
  });

  it('rejects index files and non kebab-case names', async () => {
    await expect(ruleIdsFor('src/snapshot/domain/example-unit/index.ts', 'export {};\n')).resolves.toContain(
      'check-file/no-index',
    );
    await expect(ruleIdsFor('src/snapshot/domain/example-unit/exampleUnit.ts', 'export {};\n')).resolves.toContain(
      'check-file/filename-naming-convention',
    );
  });

  it('rejects exported types outside model and port files', async () => {
    await expect(ruleIdsFor(DOMAIN_UNIT, 'export interface ExampleUnit {\n  value: number;\n}\n')).resolves.toEqual([
      'no-restricted-syntax',
    ]);
    await expect(
      ruleIdsFor(
        'src/snapshot/domain/example-unit/example-unit.model.ts',
        'export interface ExampleUnit {\n  value: number;\n}\n',
      ),
    ).resolves.toEqual([]);
  });

  it('rejects vitest imports in tests because globals are enabled', async () => {
    const code = "import { it } from 'vitest';\n\nit('works', () => undefined);\n";
    await expect(ruleIdsFor('src/snapshot/domain/example-unit/__test__/example-unit.test.ts', code)).resolves.toEqual([
      'no-restricted-imports',
    ]);
  });
});

describe('eslint configuration: control flow', () => {
  it('rejects switch statements in source and in config files', async () => {
    const code =
      "export const exampleUnit = (value: string): number => {\n  switch (value) {\n    case 'a':\n      return 1;\n    default:\n      return 2;\n  }\n};\n";
    await expect(ruleIdsFor(DOMAIN_UNIT, code)).resolves.toEqual(['no-restricted-syntax']);
    await expect(
      ruleIdsFor('scripts/example.mjs', code.replace(': string', '').replace(': number', '')),
    ).resolves.toEqual(['no-restricted-syntax']);
  });

  it('rejects increment and decrement operators', async () => {
    await expect(
      ruleIdsFor(
        DOMAIN_UNIT,
        'export const exampleUnit = (): number => {\n  let tick = 0;\n  tick++;\n  return tick;\n};\n',
      ),
    ).resolves.toEqual(['no-plusplus']);
  });
});
