import { isPassiveContent } from '#assessment/domain/passive-content/is-passive-content/is-passive-content.ts';
import { isPassiveContentCandidate } from '#assessment/domain/passive-content/is-passive-content-candidate/is-passive-content-candidate.ts';

const REGULAR = 0o100644;
const EXECUTABLE = 0o100755;
const SYMLINK = 0o120000;
const GITLINK = 0o160000;

const text = (value: string): Uint8Array => new TextEncoder().encode(value);
const proves = (path: string, content: Uint8Array): boolean =>
  isPassiveContent({ path, oldContent: content, newContent: content });

describe('isPassiveContentCandidate', () => {
  it.each([
    'docs/guide.md',
    'README.md',
    'Docs/GUIDE.MD',
    'book/chapter.mdx',
    'docs/spec.rst',
    'docs/manual.adoc',
    'assets/logo.png',
    'assets/photo.jpg',
    'assets/photo.jpeg',
    'assets/anim.gif',
    'assets/LOGO.PNG',
  ])('nominates %s', (path) => {
    expect(isPassiveContentCandidate({ path, oldMode: REGULAR, newMode: REGULAR })).toBe(true);
  });

  it.each([
    'docs/diagram.svg',
    'config/settings.yaml',
    'internal/app.go',
    'src/app.ts',
    'docs/notes.txt',
    'docs/page.html',
    'Makefile',
  ])('does not nominate the extension of %s', (path) => {
    expect(isPassiveContentCandidate({ path, oldMode: REGULAR, newMode: REGULAR })).toBe(false);
  });

  it.each([
    'AGENTS.md',
    'claude.md',
    'Gemini.md',
    'KIMI.md',
    'tools.md',
    'soul.md',
    'skills/go/SKILL.md',
    '.github/copilot-instructions.md',
    'prompts/system.md',
    'docs/system-prompt.md',
    'docs/agent-rules.md',
    'docs/workflow.md',
    'docs/runtime.md',
    'docs/review-orchestrator.md',
    'docs/review-instructions.md',
    '.github/workflows/release.md',
    '.claude/commands/deploy.md',
    '.opencode/agents.md',
    'openspec/changes/example/proposal.md',
    'runtime/README.md',
    'internal/assets/claude/agents/review-risk.md',
    'internal/runtime/prompt.md',
    'internal/templates/review.md',
    'book/agents/chapter.mdx',
    'assets/.claude/agents/logo.png',
    '.env.md',
  ])('does not nominate the operational path %s', (path) => {
    expect(isPassiveContentCandidate({ path, oldMode: REGULAR, newMode: REGULAR })).toBe(false);
  });

  it.each([
    ['an added regular file', undefined, REGULAR, true],
    ['a deleted regular file', REGULAR, undefined, true],
    ['no file on either side', undefined, undefined, true],
    ['an executable bit set', REGULAR, EXECUTABLE, false],
    ['an executable file on the old side', EXECUTABLE, REGULAR, false],
    ['a symbolic link', REGULAR, SYMLINK, false],
    ['a gitlink', GITLINK, GITLINK, false],
    ['a link replacing a file', SYMLINK, undefined, false],
  ])('judges the modes of %s', (_, oldMode, newMode, expected) => {
    expect(isPassiveContentCandidate({ path: 'docs/guide.md', oldMode, newMode })).toBe(expected);
  });

  it('applies the mode rule to images as well', () => {
    expect(isPassiveContentCandidate({ path: 'assets/logo.png', oldMode: undefined, newMode: EXECUTABLE })).toBe(false);
  });
});

describe('isPassiveContent on text documents', () => {
  it.each([
    ['ordinary prose', 'docs/guide.md', '# Title\n\nProse.\n'],
    ['reStructuredText', 'docs/spec.rst', 'Title\n=====\n\nProse.\n'],
    ['AsciiDoc', 'docs/manual.adoc', '= Title\n\nProse.\n'],
    ['multi-byte prose', 'docs/guide.md', 'café 中文 \u{1f600}\n'],
    ['prose after a byte order mark', 'docs/guide.md', '﻿# Title\n'],
    ['a hash that is not a shebang', 'docs/guide.md', '# !not a shebang\n'],
    ['empty content', 'docs/guide.md', ''],
    ['static MDX', 'book/chapter.mdx', '# Title\n\nProse.\n'],
  ])('proves %s passive', (_, path, content) => {
    expect(proves(path, text(content))).toBe(true);
  });

  it.each([
    ['an interpreter directive', 'docs/guide.md', '#!/bin/sh\necho hi\n'],
    ['a directive after a byte order mark', 'docs/guide.rst', '﻿#!/bin/sh\n'],
    ['an embedded NUL byte', 'docs/guide.md', 'prose\u0000more\n'],
  ])('refuses %s', (_, path, content) => {
    expect(proves(path, text(content))).toBe(false);
  });

  it.each([
    ['a lone continuation byte', Uint8Array.of(0x61, 0x80)],
    ['bytes that are never UTF-8', Uint8Array.of(0x70, 0xff, 0xfe, 0x0a)],
    ['an overlong encoding', Uint8Array.of(0xc0, 0xaf)],
  ])('refuses invalid UTF-8 made of %s', (_, bytes) => {
    expect(proves('docs/guide.md', bytes)).toBe(false);
  });
});

describe('isPassiveContent on MDX', () => {
  it.each([
    ['plain prose', '# Chapter\n\nStatic prose.\n', true],
    ['a fenced example', '```tsx\nexport const Example = <Widget />\n```\n', true],
    ['a tilde fenced example', '~~~\nimport X from "x"\n~~~\n', true],
    ['an inline code example', 'Use `<Widget value={1} />` here.\n', true],
    ['a double-backtick inline example', 'Use ``<Widget value={1} />`` here.\n', true],
    ['comment delimiters in prose', 'C comments begin with /* and end with */.\n', true],
    ['a word that merely starts with import', 'Importance matters, and importing too.\n', true],
    ['a mismatched code span', 'Use `<Widget />`` here.\n', false],
    ['an escaped opening backtick', 'Use \\`<Widget />` here.\n', false],
    ['an escaped closing backtick', 'Use `<Widget />\\` here.\n', false],
    ['an ESM import', "import Widget from './widget'\n", false],
    ['a comment-separated import', "import/* runtime */Widget from './widget'\n", false],
    ['a comment-prefixed import', "/* runtime */ import Widget from './widget'\n", false],
    ['a byte order mark before an import', "﻿import Widget from './widget'\n", false],
    ['an import split over lines', "import\nWidget from './widget'\n", false],
    ['an ESM export', 'export const value = 1\n', false],
    ['a JSX component', 'Read <Widget /> next.\n', false],
    ['an expression', 'Current value: {value}\n', false],
    ['runtime syntax after a closed fence', '```\ncode\n```\nexport const a = 1\n', false],
  ])('judges %s', (_, content, expected) => {
    expect(proves('book/chapter.mdx', text(content))).toBe(expected);
  });

  it('refuses an upper-case MDX extension with runtime syntax', () => {
    expect(proves('book/Chapter.MDX', text('export const value = 1\n'))).toBe(false);
  });

  it('does not hold Markdown to the MDX rules', () => {
    expect(proves('docs/guide.md', text('Read <Widget /> next.\n'))).toBe(true);
  });

  it('refuses a line past the scanner limit', () => {
    expect(proves('book/chapter.mdx', text(`${'a'.repeat(1024 * 1024 + 1)}\n`))).toBe(false);
  });
});

describe('isPassiveContent on images', () => {
  it.each([
    ['PNG', 'assets/logo.png', Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00)],
    ['JPEG', 'assets/photo.jpg', Uint8Array.of(0xff, 0xd8, 0xff, 0xe0, 0x00)],
    ['JPEG with the long extension', 'assets/photo.jpeg', Uint8Array.of(0xff, 0xd8, 0xff, 0xdb)],
    ['GIF87a', 'assets/anim.gif', text('GIF87a\u0001\u0000')],
    ['GIF89a', 'assets/anim.gif', text('GIF89a\u0001\u0000')],
    ['an upper-case extension', 'assets/LOGO.PNG', Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)],
  ])('proves a %s passive', (_, path, bytes) => {
    expect(proves(path, bytes)).toBe(true);
  });

  it.each([
    ['text wearing an image extension', 'assets/logo.png', text('prose\n')],
    ['a script wearing an image extension', 'assets/logo.png', text('#!/bin/sh\necho hi\n')],
    ['an archive wearing an image extension', 'assets/logo.jpg', text('PK\u0003\u0004payload')],
    ['a truncated PNG signature', 'assets/logo.png', Uint8Array.of(0x89, 0x50, 0x4e, 0x47)],
    ['a GIF of an unknown version', 'assets/anim.gif', text('GIF88a')],
    ['empty content', 'assets/logo.png', new Uint8Array()],
  ])('refuses %s', (_, path, bytes) => {
    expect(proves(path, bytes)).toBe(false);
  });
});

describe('isPassiveContent across both sides', () => {
  const passive = text('# Title\n');
  const script = text('#!/bin/sh\n');

  it.each([
    ['an added passive file', undefined, passive, true],
    ['a deleted passive file', passive, undefined, true],
    ['a passive edit', passive, text('# Other\n'), true],
    ['an added script', undefined, script, false],
    ['a deleted script', script, undefined, false],
    ['a passive file that became a script', passive, script, false],
    ['a script that became a passive file', script, passive, false],
    ['no file on either side', undefined, undefined, false],
  ])('judges %s', (_, oldContent, newContent, expected) => {
    expect(isPassiveContent({ path: 'docs/guide.md', oldContent, newContent })).toBe(expected);
  });
});
