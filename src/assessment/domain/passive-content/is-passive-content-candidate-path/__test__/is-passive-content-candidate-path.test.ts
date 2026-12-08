import { baseNameOf } from '#assessment/domain/passive-content/base-name-of/base-name-of.ts';
import { isPassiveContentCandidatePath } from '#assessment/domain/passive-content/is-passive-content-candidate-path/is-passive-content-candidate-path.ts';
import { isPassiveDocumentExtension } from '#assessment/domain/passive-content/is-passive-document-extension/is-passive-document-extension.ts';
import { stemOf } from '#assessment/domain/passive-content/stem-of/stem-of.ts';

vi.mock('#assessment/domain/passive-content/base-name-of/base-name-of.ts');
vi.mock('#assessment/domain/passive-content/is-passive-document-extension/is-passive-document-extension.ts');
vi.mock('#assessment/domain/passive-content/stem-of/stem-of.ts');

describe('isPassiveContentCandidatePath', () => {
  beforeEach(() => {
    vi.mocked(isPassiveDocumentExtension).mockReturnValue(true);
    vi.mocked(baseNameOf).mockImplementation((path) => path.slice(path.lastIndexOf('/') + 1));
    vi.mocked(stemOf).mockImplementation((name) => {
      const dot = name.lastIndexOf('.');
      return dot < 0 ? name : name.slice(0, dot);
    });
  });

  it.each(['docs/guide.md', 'README.md', 'book/chapter.mdx', 'assets/logo.png', 'docs/Guide-Notes.md'])(
    'nominates %s',
    (path) => {
      expect(isPassiveContentCandidatePath(path)).toBe(true);
      expect(isPassiveDocumentExtension).toHaveBeenCalledWith(path);
    },
  );

  it('does not nominate a path whose extension is not passive', () => {
    vi.mocked(isPassiveDocumentExtension).mockReturnValue(false);

    expect(isPassiveContentCandidatePath('docs/diagram.svg')).toBe(false);
  });

  it.each([
    '.env',
    '.env.md',
    'config/.ENV.local.md',
    'AGENTS.md',
    'claude.md',
    'Gemini.md',
    'KIMI.md',
    'tools.md',
    'SOUL.md',
    'skills/go/SKILL.md',
    '.github/copilot-instructions.md',
    'internal/assets/claude/agents/review-risk.md',
    'Internal/Assets/note.md',
  ])('does not nominate the operational file %s', (path) => {
    expect(isPassiveContentCandidatePath(path)).toBe(false);
  });

  it.each([
    'docs/agents-overview.md',
    'docs/system-prompt.md',
    'docs/agent-rules.md',
    'docs/workflow.md',
    'docs/runtime.md',
    'docs/my_commands.md',
    'docs/release skills.md',
    'docs/rules.v2.md',
    'docs/Review-Skills.md',
  ])('does not nominate %s because a name token is operational', (path) => {
    expect(isPassiveContentCandidatePath(path)).toBe(false);
  });

  it.each([
    'prompts/system.md',
    '.github/workflows/release.md',
    'runtime/README.md',
    'docs/Agents/overview.md',
    '.kiro/notes.md',
    '.kilo/notes.md',
    '.windsurf/notes.md',
    '.gemini/notes.md',
    'docs/commands/list.md',
    'docs/rules/list.md',
  ])('does not nominate %s because a directory is operational', (path) => {
    expect(isPassiveContentCandidatePath(path)).toBe(false);
  });

  it('keeps names whose tokens only contain operational words', () => {
    expect(isPassiveContentCandidatePath('docs/agentic-design.md')).toBe(true);
    expect(isPassiveContentCandidatePath('docs/internal-assets.md')).toBe(true);
  });
});
