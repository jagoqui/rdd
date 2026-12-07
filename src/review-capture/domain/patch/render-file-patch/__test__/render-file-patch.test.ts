import {
  createAdded,
  createDeleted,
  createFileDiff,
  createModified,
  createRenamed,
  NEW_ID,
  OLD_ID,
} from '#review-capture/domain/patch/patch.mock.ts';
import { quotePath } from '#review-capture/domain/patch/quote-path/quote-path.ts';
import { renderFilePatch } from '#review-capture/domain/patch/render-file-patch/render-file-patch.ts';
import { renderHunk } from '#review-capture/domain/patch/render-hunk/render-hunk.ts';

vi.mock('#review-capture/domain/patch/quote-path/quote-path.ts');
vi.mock('#review-capture/domain/patch/render-hunk/render-hunk.ts');

const HUNK = { oldStart: 1, oldCount: 1, newStart: 1, newCount: 1, removed: ['a\n'], added: ['b\n'] };
const withHunk = createFileDiff({ hunks: [HUNK] });
const ZEROS = '0'.repeat(40);

describe('renderFilePatch', () => {
  beforeEach(() => {
    vi.mocked(quotePath).mockImplementation((path) => path);
    vi.mocked(renderHunk).mockReturnValue('@@ hunk @@\n');
  });

  it('renders a modified file', () => {
    expect(renderFilePatch(createModified({ diff: withHunk }))).toBe(
      [
        'diff --git a/src/edit.ts b/src/edit.ts',
        `index ${OLD_ID}..${NEW_ID} 100644`,
        '--- a/src/edit.ts',
        '+++ b/src/edit.ts',
        '@@ hunk @@',
        '',
      ].join('\n'),
    );
    expect(renderHunk).toHaveBeenCalledWith(HUNK);
  });

  it('renders an added file against /dev/null', () => {
    expect(renderFilePatch(createAdded({ diff: withHunk }))).toBe(
      [
        'diff --git a/src/new.ts b/src/new.ts',
        'new file mode 100644',
        `index ${ZEROS}..${NEW_ID}`,
        '--- /dev/null',
        '+++ b/src/new.ts',
        '@@ hunk @@',
        '',
      ].join('\n'),
    );
  });

  it('renders an empty added file with no file markers', () => {
    expect(renderFilePatch(createAdded())).toBe(
      ['diff --git a/src/new.ts b/src/new.ts', 'new file mode 100644', `index ${ZEROS}..${NEW_ID}`, ''].join('\n'),
    );
  });

  it('renders a deleted file against /dev/null', () => {
    expect(renderFilePatch(createDeleted({ diff: withHunk }))).toBe(
      [
        'diff --git a/src/gone.ts b/src/gone.ts',
        'deleted file mode 100644',
        `index ${OLD_ID}..${ZEROS}`,
        '--- a/src/gone.ts',
        '+++ /dev/null',
        '@@ hunk @@',
        '',
      ].join('\n'),
    );
  });
});

describe('renderFilePatch with modes, renames and binaries', () => {
  beforeEach(() => {
    vi.mocked(quotePath).mockImplementation((path) => path);
    vi.mocked(renderHunk).mockReturnValue('@@ hunk @@\n');
  });

  it('renders a mode change without an index line when the content is the same', () => {
    expect(renderFilePatch(createModified({ newMode: '100755', newId: OLD_ID }))).toBe(
      ['diff --git a/src/edit.ts b/src/edit.ts', 'old mode 100644', 'new mode 100755', ''].join('\n'),
    );
  });

  it('renders a mode change with content and drops the mode from the index line', () => {
    expect(renderFilePatch(createModified({ newMode: '100755', diff: withHunk }))).toBe(
      [
        'diff --git a/src/edit.ts b/src/edit.ts',
        'old mode 100644',
        'new mode 100755',
        `index ${OLD_ID}..${NEW_ID}`,
        '--- a/src/edit.ts',
        '+++ b/src/edit.ts',
        '@@ hunk @@',
        '',
      ].join('\n'),
    );
  });

  it('renders a rename with its similarity and the changed content', () => {
    expect(renderFilePatch(createRenamed({ diff: withHunk }))).toBe(
      [
        'diff --git a/src/before.ts b/src/after.ts',
        'similarity index 90%',
        'rename from src/before.ts',
        'rename to src/after.ts',
        `index ${OLD_ID}..${NEW_ID} 100644`,
        '--- a/src/before.ts',
        '+++ b/src/after.ts',
        '@@ hunk @@',
        '',
      ].join('\n'),
    );
  });

  it('renders an exact rename with no index line and no file markers', () => {
    expect(renderFilePatch(createRenamed({ similarity: 100, newId: OLD_ID }))).toBe(
      [
        'diff --git a/src/before.ts b/src/after.ts',
        'similarity index 100%',
        'rename from src/before.ts',
        'rename to src/after.ts',
        '',
      ].join('\n'),
    );
  });

  it('puts the mode change before the rename lines', () => {
    expect(renderFilePatch(createRenamed({ similarity: 100, newId: OLD_ID, newMode: '100755' }))).toBe(
      [
        'diff --git a/src/before.ts b/src/after.ts',
        'old mode 100644',
        'new mode 100755',
        'similarity index 100%',
        'rename from src/before.ts',
        'rename to src/after.ts',
        '',
      ].join('\n'),
    );
  });
});

describe('renderFilePatch with binaries and quoting', () => {
  beforeEach(() => {
    vi.mocked(quotePath).mockImplementation((path) => path);
    vi.mocked(renderHunk).mockReturnValue('@@ hunk @@\n');
  });

  it('states that a binary file differs instead of printing hunks', () => {
    expect(renderFilePatch(createModified({ diff: createFileDiff({ binary: true }) }))).toBe(
      [
        'diff --git a/src/edit.ts b/src/edit.ts',
        `index ${OLD_ID}..${NEW_ID} 100644`,
        'Binary files a/src/edit.ts and b/src/edit.ts differ',
        '',
      ].join('\n'),
    );
  });

  it('states that an added binary file differs from /dev/null', () => {
    expect(renderFilePatch(createAdded({ diff: createFileDiff({ binary: true }) }))).toContain(
      'Binary files /dev/null and b/src/new.ts differ\n',
    );
  });

  it('states that a deleted binary file differs from /dev/null', () => {
    expect(renderFilePatch(createDeleted({ diff: createFileDiff({ binary: true }) }))).toContain(
      'Binary files a/src/gone.ts and /dev/null differ\n',
    );
  });

  it('quotes the names and adds a tab after names with a space on the file markers', () => {
    vi.mocked(quotePath).mockImplementation((path) => path);

    const patch = renderFilePatch(createModified({ path: 'my file.ts', diff: withHunk }));

    expect(patch).toContain('diff --git a/my file.ts b/my file.ts\n');
    expect(patch).toContain('--- a/my file.ts\t\n+++ b/my file.ts\t\n');
    expect(quotePath).toHaveBeenCalledWith('a/my file.ts');
    expect(quotePath).toHaveBeenCalledWith('b/my file.ts');
  });

  it('uses the quoted spelling in the rename lines', () => {
    vi.mocked(quotePath).mockImplementation((path) => `Q(${path})`);

    const patch = renderFilePatch(createRenamed({ similarity: 100, newId: OLD_ID }));

    expect(patch).toContain('rename from Q(src/before.ts)\nrename to Q(src/after.ts)\n');
  });
});
