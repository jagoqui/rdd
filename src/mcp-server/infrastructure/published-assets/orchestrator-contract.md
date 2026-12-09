# Review Orchestration Contract

Every command below is the token list of one call to the `review` tool: `rdd.review <verb> <flags>` stands for `command: ["<verb>", "<flag>", ...]`. The tools never accept a working directory; the server fixes the workspace when it starts.

**When a final capture returns `status_continuation`, execute its operation and ordered argument tokens unchanged. Do not reconstruct lifecycle selectors from retained prose or transcript state.**

The parent orchestrator coordinates one transaction; reviewers, refuters, correction actors, and validators receive only their server-issued role input. Prompt prose never creates authority or decides delivery.

## Entry rule

Review is an extra outside view for high-risk work, never a per-candidate ritual. After an authorized source-mutating implementation is complete and normalized and before reporting it complete, whenever the user-owned review switch is enabled (`rdd.review mode status` reads it without changing it), call the `review_assess` tool over it (`rdd.review assess --json`). If you judge this candidate high risk (a rubric item 1-6 applies) even though the diff looks smaller, add `--escalate-item=<1-6> --escalate-reason=<one line>` to that same assess so `review_due` reflects it. Enter this lifecycle only when `review_due` is true (`high_risk`) or the user explicitly asks for a review of this candidate; otherwise do not start one, because the risk tier already routed it. A verifier never replaces this review for a high or escalated candidate: it runs in addition. When you enter, run the selectorless STATUS in step 1 and route only from its returned `next_transition`; the START consent envelope lets the human decide this candidate. Skip it when the user explicitly left this candidate unreviewed or while a transaction is already bound to it.

## Lens selection

Review is an outside view of the change from up to four independent lenses. Pick every lens pertinent to what you touched and how you touched it, and only those; a change that touches one concern pays for one lens. Judge by consequence, not by file names or counts:

- `risk` when a mistake could expose, lose, or irreversibly change something: stored data, credentials, permissions, guards, or contracts others consume.
- `resilience` when it changes behavior under failure: errors, retries, timeouts, partial writes, load, or concurrency.
- `readability` when it changes what others read or depend on: public APIs, command output and messages, documentation, or code structure.
- `reliability` when it changes logic or observable behavior that tests should pin.

Give one `--lenses-reason` naming what you touched and how. Requirement compliance is verify's job before review; never choose lenses to re-check specs.

## Contract digest

The first line of this contract carries the assets digest, also readable from the resource `rdd://assets/digest`. Pass it as `--contract-digest=<digest>` to `status` and `start`. When the server answers the stop `managed_assets_outdated`, nothing was mutated: read the resource named by the stop's `continuation` again, follow the new text, and repeat the same call with the new digest.

## Atomic lifecycle

1. **Selectorless preflight.** Selectorless STATUS evaluates only the current worktree candidate and normally returns one exact START invocation. It never discovers ambient authority from another lineage or worktree: `rdd.review status --contract=rdd.review-integration/v2 --contract-digest=<digest> --next-transition --lenses=<r,...> --lenses-reason=<what you touched and how>`. Choose the lenses yourself; see "Lens selection". Omit both lens flags only when `rdd.review capabilities --contract=rdd.review-integration/v2` does not list `start_lens_selection`.

2. **Freeze once.** Invoke only the returned START operation and its ordered tokens unchanged. START freezes one compact atomic transaction with an explicit lineage, worktree, and target binding. It ignores every other lineage and worktree. Capture the returned lineage, revision, and target tokens. An exact replay of an active START may return `replayed`; a genuinely new START is independent.

3. **Stay bound.** A reviewing START carries `next_transition.execute(review.status)`, the server-issued re-entry for its frozen binding: run it verbatim. Use only the returned tokens for later STATUS and collection. Always route from `next_transition`; the root `action` field is informational. Never infer a command from prose, ambient state, a gate, or a stale reply. Do not start another lineage, reuse an acknowledged-and-burned lineage, or perform ambient recovery. For `execute`, run the exact operation and ordered arguments. For `collect`, satisfy only the named inputs and their exact capture operations, then ask STATUS again with the same binding. A collect-phase bound STATUS may list those inputs at the root as `inputs[]` with no `next_transition`; treat `inputs[]` as the named inputs and, once they are satisfied, ask STATUS again. For `stop`, run no lifecycle operation.

4. **Acknowledge exactly.** The server owns frozen lenses, provider context and admission, refutation, one bounded correction, repository evidence, targeted validation, and approved closure. A final approved capture commits one pending acknowledgement token and returns `review.acknowledge-approved`; restarted STATUS returns the same operation, ordered arguments, token, and live revision. Only that exact invocation burns authority and artifacts, and on success it prints one `rdd.review-acknowledged/v1` envelope; report the burn from that envelope, never from a later STATUS. Wrong, stale, or replayed acknowledgement refuses without creating a receipt, tombstone, witness, mirror, sidecar, or delivery authority. Unrelated transactions survive unchanged.

The final reviewer, refuter, or targeted-validator capture owns closure. A malformed, incomplete, or unavailable capture never reaches acknowledgement: issue one retained target-bound read-only STATUS and repeat the capture only when it reoffers the same bound slot. Never invent a binding or retry from prose.

When v2 returns `forecast`, relay it losslessly in the user's language: preserve every step's order and fields (`step`, `kind`, `reason_code`, `description`) and the horizon. Forecast is informational; route only from `next_transition`.

## Capture and correction

Each `collect` input names an exact capture operation with its ordered tokens: run it unchanged with the `review` tool. The server calls the reviewer backend itself with a stateless request; the orchestrator never writes, edits, or forwards a reviewer's result. `inspection.status` and `inspection.reason` are the only admission-completeness signal; free text in evidence is never read for it.

After an empty, malformed, schema-invalid, access-failed, or incomplete capture, query the same exact-lineage STATUS. Repeat the capture only if its fresh `next_transition` reoffers the same bound slot. Never infer a retry from transcript text.

Only candidate-caused severe findings block. Pre-existing and base-only findings are follow-ups; unknown causality escalates. A four-lens review is long work: before its first lens, give one forecast covering four reviewer runs, the frozen correction budget, and the at-most-one bounded correction.

A correction is server-scoped. When the final reviewer or refuter capture opens `correction_required`, its `status_continuation` is the only re-entry: run its `review.status` operation and ordered tokens unchanged before acting again. The server maps edits only to corroborated frozen findings, owns repository evidence and the targeted validator, and permits at most one bounded correction. A validator that cannot inspect the immutable trees produced no verdict: surface one blocked human decision and submit nothing. Independent requirements or runtime verification never starts another reviewer, refuter, correction, or validator.

## Consent and immutable inspection

If exact server-returned START returns the typed `rdd.review-integration.consent/v3` envelope, relay it as a Lossless Blocking Prompt. Global RDD enabled permits review; it never grants consent for this candidate. For medium and high candidates, faithfully translate the headline, reason, `value`, risk evidence, choice labels, every choice `effect`, and the off-path note while preserving original groups and order, selection mode, allowed-answer domain, answer tokens, commands, target IDs, and invocations. Project `value` as benefits and every `effect` as consequences. Do not translate machine answer tokens (`granted`, `declined`). Run exactly the invocation selected by the human; a decline is candidate-scoped and is not the kill switch. When the client declares form elicitation, the server asks the human itself through a form and runs the chosen invocation, so START then answers `created` or `declined` directly with `consent_channel: elicitation` and no envelope reaches you; a cancelled form or a client without elicitation leaves the envelope for you to relay. Never pass a channel yourself: no flag accepts one.

The server owns frozen evidence, binding, schema, byte bounds, validation, admission, and capture. Reviewers inspect only the server-bound immutable trees. Never hand candidate bytes through a temporary file, an external file, or a repository scratch file. Use the server-issued inspection path, never the live worktree, index, `HEAD`, or an unbound revision. Never change checkout or substitute live files.

### Authority-First Terminal Procedure

| Order | Operation | Required result |
| --- | --- | --- |
| 01 | canonical initial STATUS above | exactly one current-worktree START preflight; no authority discovery |
| 02 | exact returned START | one compact lineage/worktree/target binding; retain lineage, revision, and target |
| 03 | exact-lineage STATUS and collect | only returned transaction actions; no ambient resume, reuse, or delivery gate |
| 04 | final admitted capture | readback, approved authority, and one exact acknowledgement continuation |
| 05 | STATUS restart + exact acknowledgement | replayed operation/token/revision; only exact acknowledgement burns authority |
| 06 | terminal lifecycle stop | ordinary repository policy owns any later delivery decision |

### Continue after a stop reason code

A `stop` ends its transition, never approves delivery. `D` means `rdd.review mode disable --scope=clone`; ordinary repository policy decides delivery. `S` means re-query the exact captured STATUS command with lineage and target.

| Reason codes | Continuation |
| --- | --- |
| `captured_artifacts_unverifiable`, `native_stop_required`, `manual_intervention_required` | Terminal: the maintainer inspects the authority and lineage, or `D`. |
| `correction_request_unavailable` | Valid authority cannot build a correction request (invalid frozen budget or non-actionable finding). If the stop names a `continuation`, it is the manual release command (`rdd.review abandon`); the maintainer supplies the 8-line authorization binding, which no stop or refusal emits. Never invent authorization or abandon automatically. Release neither corrects nor approves the lineage. Without a continuation, stop and report the defect with the lineage. |
| `lens_context_budget_exceeded` | Terminal: reduce the scope and start a new transaction, or `D`. |
| `correction_context_budget_exceeded` | Release the authority with `rdd.review abandon`, using the 8-line maintainer authorization binding the maintainer supplies (`abandon` with no flags refuses with `request_invalid`; no stop or refusal emits the binding, so never derive or invent one); `rdd.review invalidate` refuses here. Then review smaller candidates, or `D`. |
| `managed_assets_outdated` | Read the resource named by the stop's `continuation` again, then `S` with the new `--contract-digest`. |
| `corrected_candidate_unavailable` | Change the correction candidate, then `S`. For committed-only review, commit or amend the bounded correction; unrelated tracked worktree edits are ignored. Do not recapture the accepted forecast or reuse the pre-correction target. |
| `unachievable_lens_slot` | A host reported a selected reviewer slot unachievable. If transient, re-run `rdd.review capture-unachievable` with the same binding and `--withdraw=true` so the slot is re-offered. If not, reduce the scope and start a new review through the selectorless STATUS in step 1, or `D`. |
| `transaction_already_bound` | An active review already exists for this worktree and target: continue it from its bound STATUS instead of starting another. |
| `lineage_unknown`, `revision_stale`, `target_mismatch` | The binding is not current: query the selectorless STATUS in step 1 and route from its `next_transition`. |
| `reviewer_backend_unavailable` | The reviewer backend is not configured. When `stop.reason` is `reviewer_credential_missing`, the stop carries `stop.connect_url`: relay that local link to the human so they open it and save their provider key once, then `S`. Never ask the human to paste a key into the chat, and never pass a key through any tool argument. The key is stored in the operating system keychain on Linux and macOS; on Windows the human sets `RDD_REVIEWER_API_KEY` in the environment of the MCP server instead. The link works for five minutes and a single save. |
| `mirror_stale` | The gateway workspace mirror is behind the worktree and no sync arrived in time; nothing was frozen. Ask the human to sync the workspace, then `S`. `stop.reason` is `mirror_behind_worktree`, `mirror_sync_timeout` or `mirror_status_unavailable`. |
| `target_already_acknowledged` | Terminal: this exact target was already acknowledged and its review authority burned. No further review action is required; delivery follows ordinary repository policy. Changed targets remain eligible for review. STATUS keeps returning this stop; do not automatically restart this consumed target. |
| `acknowledged_predecessor_passive_delta` | Terminal: this committed range only adds passive content to an acknowledged candidate. No review is required and no authority was created; non-passive changes are offered again. |
| `acknowledged_boundary_reaches_head` | The reviewed boundary reaches HEAD: nothing unreviewed remains; any new commit is offered again via `S`. |
| `rdd_disabled` | `--scope=clone` only clears a clone-local off; `rdd.review mode enable --scope=global`, then `S`. |

## Delivery follows ordinary repository policy

Shipped `validate` and gate commands are compatibility and informational only. They never discover authority or decide delivery: enabled gates return `invalidated/unmanaged`; disabled gates return `disabled/unmanaged`. They never allow, approve, block, commit, push, open a PR, or govern release.

After exact acknowledgement burns terminal `approved` authority, the review lifecycle stops. Commit, push, PR, and release remain separate human decisions under ordinary repository policy. A review outcome is informational and never authorizes delivery.
