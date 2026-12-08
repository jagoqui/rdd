import { baseNameOf } from '#assessment/domain/passive-content/base-name-of/base-name-of.ts';
import { isOperationalMarkdownPath } from '#assessment/domain/passive-content/is-operational-markdown-path/is-operational-markdown-path.ts';
import { stemOf } from '#assessment/domain/passive-content/stem-of/stem-of.ts';

vi.mock('#assessment/domain/passive-content/base-name-of/base-name-of.ts');
vi.mock('#assessment/domain/passive-content/stem-of/stem-of.ts');

describe('isOperationalMarkdownPath', () => {
  beforeEach(() => {
    vi.mocked(baseNameOf).mockImplementation((path) => path.slice(path.lastIndexOf('/') + 1));
    vi.mocked(stemOf).mockImplementation((name) =>
      name.slice(0, name.lastIndexOf('.') < 0 ? undefined : name.lastIndexOf('.')),
    );
  });

  it.each([
    'AGENTS.md',
    'docs/CLAUDE.md',
    'GEMINI.md',
    'KIMI.md',
    'skills/go/SKILL.md',
    '.github/copilot-instructions.md',
    'docs/review-agent.md',
    'skills/review/guide.md',
    'prompts/review.md',
    'docs/review-instructions.md',
    'docs/review-orchestrator.md',
    'workflows/release.md',
    'docs/Review_Workflow.md',
    '.agent/rules.md',
    '.agents/reviewer.md',
    '.claude/commands/deploy.md',
    '.codex/instructions.md',
    '.cursor/rules.md',
    '.opencode/agents.md',
    'internal/runtime/prompt.md',
    'internal/assets/note.md',
    'internal/templates/review.md',
    'runtime/policy.md',
    'docs/runtime/policy.md',
    'openspec/changes/example/proposal.md',
  ])('treats %s as operational', (path) => {
    expect(isOperationalMarkdownPath(path)).toBe(true);
  });

  it.each([
    'docs/guide.md',
    'README.md',
    'docs/agentic-design.md',
    'docs/internal/assets/note.md',
    'assets/internal/templates/note.md',
    'internal/guide.md',
    'internal/docs/templates.md',
    'docs/Kimi.md',
  ])('treats %s as ordinary prose', (path) => {
    expect(isOperationalMarkdownPath(path)).toBe(false);
  });

  it('reads the base name and the stem of each segment through its units', () => {
    isOperationalMarkdownPath('Docs/Guide.md');

    expect(baseNameOf).toHaveBeenCalledWith('docs/guide.md');
    expect(stemOf).toHaveBeenCalledWith('docs');
    expect(stemOf).toHaveBeenCalledWith('guide.md');
  });
});
