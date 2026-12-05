# `.agents/` — RDD client harness reference

Temporary context for building the RDD MCP server. In the final design the client harness (plugin, CLAUDE.md, agents, skills) owns these files; they live here only so the implementation has the full usage context. See [`docs/PRD.md`](../docs/PRD.md).

All brand identifiers were neutralized: the command is written as `rdd`, schemas and hash domains use the `rdd.` prefix, environment variables and prompt markers use `RDD_`, and schema URLs use `https://rdd.local/`. These are **placeholders** until the namespace question is answered ([Q01](../docs/discovery/questions-log.md)). Where the text says `rdd review <verb> ...`, read it as "the MCP `review` operation with these ordered tokens".

| Folder | Content | How the harness uses it |
|---|---|---|
| `orchestrator/claude-orchestrator.md` | Orchestrator template for Claude Code (ODD + RDD) | Rendered into the user's `CLAUDE.md` managed section |
| `orchestrator/review-ledger-contract.md` | Review lifecycle contract (entry rule, lenses, atomic lifecycle, consent, stop-reason table) | Injected as the `#### Review Execution Contract` body |
| `orchestrator/odd-orchestrator-sections.md` | Shared ODD sections, including the Delegated Verification Gate (RDD and ODD-only variants) | Expanded into the `{{RDD_ODD_SECTION:<name>}}` placeholders |
| `agents/claude/review-*.md` | Frontmatter of the 4 lens reviewers + refuter (`tools: []`) | The body is replaced at install by the engine-generated prompt; on Claude the engine runs the reviewer itself |
| `agents/opencode/review-*.md` | Lens prompts for hosts that relay a Task | Only for host-relay transports |
| `skills/verify-method.md` | Independent verifier handoff method | Referenced by the verification gate |
| `skills/rdd-defect-workflow/SKILL.md` | Maintainer workflow for fixing defects in the RDD engine itself | Maintainers of this MCP only |
| `hooks/opencode-review-transport.ts` | Host plugin that rewrites review Task prompts with the engine-materialized prompt | Reference for a host-relay transport |
| `reference/*.md` | Integration guide, review boundaries, authority threat model | Behavioral spec |
| `reference/contracts/v2/` | JSON Schemas and fixtures of the integration contract | Contract parity tests |

Template placeholders that remain on purpose: `{{RDD_RUNTIME_AGENT_ID}}`, `{{RDD_ODD_SECTION:<name>}}`, `{{CLAUDE_MODEL}}`, `{{CLAUDE_EFFORT_FRONTMATTER}}`.

Not copied (out of RDD scope): persona/output styles, telemetry, installer, the provider defect-report skill (it files issues against an upstream repository), Pi and Codex specific assets.
