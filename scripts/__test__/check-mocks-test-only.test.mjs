import { findViolations } from '../check-mocks-test-only.mjs';

const file = (path, content) => ({ path, content });

describe('findViolations', () => {
  it('reports a production file that imports a test double', () => {
    const files = [file('src/snapshot/domain/a.ts', "import { x } from '#testing/mocks/x.mock.ts';")];

    expect(findViolations(files)).toEqual(['src/snapshot/domain/a.ts']);
  });

  it('allows test files and the testing folder to import test doubles', () => {
    const files = [
      file('src/snapshot/domain/__test__/a.test.ts', "import { x } from '#testing/mocks/x.mock.ts';"),
      file('src/testing/mocks/y.mock.ts', "import { x } from '#testing/fixtures/x.ts';"),
    ];

    expect(findViolations(files)).toEqual([]);
  });

  it('ignores production files that do not import test support', () => {
    expect(findViolations([file('src/main.ts', "import { a } from '#snapshot/domain/a.ts';")])).toEqual([]);
  });
});
