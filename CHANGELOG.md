# Changelog

## [1.3.0](https://github.com/jagoqui/rdd/compare/v1.2.1...v1.3.0) (2026-12-18)


### Features

* **http:** add --allowed-host for clients that reach the server by another name ([#29](https://github.com/jagoqui/rdd/issues/29)) ([7867bca](https://github.com/jagoqui/rdd/commit/7867bca71cf76bc4d190736260096083c7a2a35c))

## [1.2.1](https://github.com/jagoqui/rdd/compare/v1.2.0...v1.2.1) (2026-12-17)


### Bug Fixes

* **deps:** override vulnerable transitive qs, minimatch and katex ([#27](https://github.com/jagoqui/rdd/issues/27)) ([193a294](https://github.com/jagoqui/rdd/commit/193a2942c925846661124ec02b35ddf4846c20cd))

## [1.2.0](https://github.com/jagoqui/rdd/compare/v1.1.0...v1.2.0) (2026-12-17)


### Features

* **container:** add Containerfile built from source with CI smoke test ([#22](https://github.com/jagoqui/rdd/issues/22)) ([ae831e5](https://github.com/jagoqui/rdd/commit/ae831e5b8e6f453604dcf228ff661a7f58aa98f6))
* **server:** load an optional remote connector from RDD_REMOTE_CONNECTOR ([#21](https://github.com/jagoqui/rdd/issues/21)) ([00d47c3](https://github.com/jagoqui/rdd/commit/00d47c3cf1af0f937ec0f2b27a61fe7e42d475cd))

## [1.1.0](https://github.com/jagoqui/rdd/compare/v1.0.0...v1.1.0) (2026-12-17)


### Features

* **reviewer-backend:** add Windows DPAPI store and Linux file fallback for the API key ([#18](https://github.com/jagoqui/rdd/issues/18)) ([6be673c](https://github.com/jagoqui/rdd/commit/6be673cecb6c2a3d393e502ee6d9a925852692b5))

## 1.0.0 (2026-12-09)


### Features

* **assessment:** add the assess use case and the rdd.review-assessment/v1 contract ([f13c475](https://github.com/jagoqui/rdd/commit/f13c475475d5cd8dec786e9d4581626c96767f54))
* **assessment:** add the built-in dangerous-sink catalog for ten CWEs ([0ba0e70](https://github.com/jagoqui/rdd/commit/0ba0e70fcde66c8459579ef7797dec8ad49520d5))
* **assessment:** add the passive-content proof ([8c04737](https://github.com/jagoqui/rdd/commit/8c047375eee90aa123a1a6dd7a100cebabf65914))
* **assessment:** derive risk evidence and the risk level from paths and modes ([4610c9f](https://github.com/jagoqui/rdd/commit/4610c9f98c94a3e0b837c36a82d8f7ecfbeb463b))
* **assessment:** expose the paths digest of a resolved candidate ([0971b9e](https://github.com/jagoqui/rdd/commit/0971b9e6ada399fd1d67a22a0fa345fcc0b23cf4))
* **assessment:** read per-path changes between two trees ([929d887](https://github.com/jagoqui/rdd/commit/929d887509258789a38e198300e615ba3971c4e4))
* **assessment:** read the terminal consumption fact and key base-diff identities ([a935d20](https://github.com/jagoqui/rdd/commit/a935d207e20956149905b145a94ffc1648083f7d))
* **assessment:** stop on an acknowledged boundary and its passive delta ([badeb9e](https://github.com/jagoqui/rdd/commit/badeb9e6e1851e3e81cf5205a957a8bb08fec67a))
* **compose:** compose the capture ports and prove the review cycle over a real repository ([2523692](https://github.com/jagoqui/rdd/commit/2523692a2494cfba8468f45d4e9b16f3f2e81165))
* **compose:** wire the five capture verbs to their use cases ([552a592](https://github.com/jagoqui/rdd/commit/552a592dd0c29f0d7041ab641fe7510bc6ec73d1))
* **compose:** wire the remaining verbs, refusals and the schema verb ([5e9343e](https://github.com/jagoqui/rdd/commit/5e9343ea0588a09b46a40e971e8b3782109821fc))
* **consent:** add the consent envelope rdd.review-integration.consent/v3 ([3f9c06f](https://github.com/jagoqui/rdd/commit/3f9c06f12197799820732aec26cfa8f86075566f))
* F1 core P0 local on the engineering foundation ([a7c26bc](https://github.com/jagoqui/rdd/commit/a7c26bc19a4589bda492e4a19282e9d3b2a15f19))
* **f2:** remote mirror, write-back channel, Streamable HTTP, Windows locks and package ([da6d035](https://github.com/jagoqui/rdd/commit/da6d0354043d1c4808d12e6011270c456d6addad))
* **gateway:** stop mutating verbs when the session has no connector ([2cb4c7c](https://github.com/jagoqui/rdd/commit/2cb4c7cfe666e705b85cafc49ae88a3b1d23b4e1))
* **git:** add fs port, repository discovery, attributes and eol conversion ([2fbdb77](https://github.com/jagoqui/rdd/commit/2fbdb772eebcd5f53ea13427b196a1051f35d12f))
* **git:** add fs port, repository discovery, attributes and eol conversion ([55d366c](https://github.com/jagoqui/rdd/commit/55d366ce54c480dc324fd750661eca7365c7a669))
* **git:** freeze current changes into the private object store ([578b43c](https://github.com/jagoqui/rdd/commit/578b43c2cd1f28ff7d3d0d6691f3cb941a1ec544))
* **git:** freeze current changes into the private object store ([3700820](https://github.com/jagoqui/rdd/commit/37008200b5606389e6cc1b440ac1f68a0ddc44a0))
* **git:** read git index v2-v4 and compute snapshot identity ([6ab3860](https://github.com/jagoqui/rdd/commit/6ab386091139e043187b16a08592ae78b9e773e5))
* **git:** read git index v2-v4 and compute snapshot identity ([6093ac7](https://github.com/jagoqui/rdd/commit/6093ac748c55b173ae5a492c26e356ec0e83908b))
* **http:** serve stateless Streamable HTTP behind a loopback guard ([b7e7ba9](https://github.com/jagoqui/rdd/commit/b7e7ba95887b435acbad20242d715b1f28a49ee8))
* **mcp-server:** ask the consent by form elicitation when the client supports it ([9fc2ce0](https://github.com/jagoqui/rdd/commit/9fc2ce04bb82bb892036ac6b84de905ad75d1e00))
* **mcp-server:** connect the reviewer provider through the OS keychain ([1697734](https://github.com/jagoqui/rdd/commit/16977347630e22416ee65e2c47816f51ba655fc4))
* **mcp-server:** serve the review contract over stdio ([a42303c](https://github.com/jagoqui/rdd/commit/a42303ce32b7ed6650d447c670bab342b88bb98b))
* **mirror:** stop on a stale mirror and route state past it ([4ed7f9d](https://github.com/jagoqui/rdd/commit/4ed7f9d07e2aa4e8012b0a7aec4a54d03bea102a))
* **mode:** add mode use cases and local adapters for status, enable and disable ([ed80f95](https://github.com/jagoqui/rdd/commit/ed80f95fcbe4592bcd4536b1d413a7fb73d9596d))
* **mode:** add the RF-M domain model, clone override records and status schema ([661f7bb](https://github.com/jagoqui/rdd/commit/661f7bb99b39c91101f0ccf1287a0ce3ebdec890))
* **review-abandon:** retire a lineage with the maintainer authorization binding ([3cde05a](https://github.com/jagoqui/rdd/commit/3cde05abec3a443fa839e76e134b2226bbcf37c4))
* **review-acknowledge:** burn the approved authority with the exact token ([b3d7795](https://github.com/jagoqui/rdd/commit/b3d779527a67f4e37ca936d3a9b5d86df5d65bb0))
* **review-capabilities:** answer the capabilities verb with the v2.6 advertisement ([81cae77](https://github.com/jagoqui/rdd/commit/81cae7708a32fb84ea1f5af1d9953c585e5384c7))
* **review-capture:** add a zero-context line diff, a git patch renderer and the changed-line index ([bb9ed3a](https://github.com/jagoqui/rdd/commit/bb9ed3a5c22ac35618b39e913a09937931927e09))
* **review-capture:** add the collect wire, the capture stop codes and the shared ports ([0bac73c](https://github.com/jagoqui/rdd/commit/0bac73cd88f4702e99365a44ec923dc443f8a38b))
* **review-capture:** admit a lens result through the typed admission pipeline ([e43a717](https://github.com/jagoqui/rdd/commit/e43a7178eb537edf7fc9be1876088dade56715cb))
* **review-capture:** build the candidate context and the role prompts, refuter and validator ([9352a3a](https://github.com/jagoqui/rdd/commit/9352a3afd30655bfe6bc365e92b839437855aa38))
* **review-capture:** capture a lens slot and settle the lens phase ([d69cea7](https://github.com/jagoqui/rdd/commit/d69cea7aa907af00937adabadcceea452d52c6b0))
* **review-capture:** capture the correction plan and the targeted validation ([da6d3a3](https://github.com/jagoqui/rdd/commit/da6d3a3a65e5390f17c4298340660b91d196a28e))
* **review-capture:** capture the single refuter batch ([dd140ca](https://github.com/jagoqui/rdd/commit/dd140ca6c07210c050349d77fb241531ea845872))
* **review-capture:** declare and withdraw an unachievable lens slot ([17d21e5](https://github.com/jagoqui/rdd/commit/17d21e5c072293dd7fe59c48ee0c3293411e2a3a))
* **review-capture:** evaluate and settle a correction against its budget ([6a733d3](https://github.com/jagoqui/rdd/commit/6a733d32e06eea7e6ab7315277ff28a59e8c763a))
* **review-capture:** offer the correction plan and the targeted validation from STATUS ([ec721b8](https://github.com/jagoqui/rdd/commit/ec721b8b52729d91091e8f444d1b9649a7cc30cf))
* **review-capture:** read only the changed entries of two trees through a tree reader ([b956acf](https://github.com/jagoqui/rdd/commit/b956acfa94544bfd9b0f5388987f54c111a15d62))
* **review-capture:** render every capture outcome as a typed wire ([f94bc0f](https://github.com/jagoqui/rdd/commit/f94bc0f10a2c57ee66fd985a08931640acd844a4))
* **review-command:** answer every failure with the typed v2 envelope ([8d79d66](https://github.com/jagoqui/rdd/commit/8d79d661bb17d0ca1a20d391d0716e7d91c2ce73))
* **review-command:** parse and dispatch the ordered command tokens ([73419c5](https://github.com/jagoqui/rdd/commit/73419c57f417d829ae72c6937fbc5bc141843df6))
* **review-command:** point the rdd_disabled failure at the contract row ([96e8a05](https://github.com/jagoqui/rdd/commit/96e8a057efaead20f333bc1891d3e6230a490dd0))
* **review-invalidate:** invalidate a pristine reviewing authority ([448cefd](https://github.com/jagoqui/rdd/commit/448cefda6557dab4680f100bdc005fc5765ef2a0))
* **review-start:** add STATUS preflight, bound STATUS and START ([f4875d6](https://github.com/jagoqui/rdd/commit/f4875d627f890e046547f0193c1350b146a32ff1))
* **review-start:** add the START domain rules and the shared transition builder ([d86a5be](https://github.com/jagoqui/rdd/commit/d86a5bef997b62d981d0725681e04eb482d7b656))
* **review-start:** gate START on a usable reviewer backend and freeze it in the record ([b476b19](https://github.com/jagoqui/rdd/commit/b476b19146c520c2ea6c60093a2c9f93da9ef12f))
* **review-start:** offer the capture inputs of the current phase from STATUS ([1c93340](https://github.com/jagoqui/rdd/commit/1c93340a7e01ac5e2edc4da9cb52871ba0d44271))
* **review-start:** route terminal states with real stop codes ([305801e](https://github.com/jagoqui/rdd/commit/305801e744e4d4ea0d670f3d2d0366c18f4c3941))
* **review-state:** add the capture progress to the record and guard transitions ([bdf19c8](https://github.com/jagoqui/rdd/commit/bdf19c8b46cfd560a5bd20b06bc72799f579a48c))
* **review-state:** add the review-state record store ([db39d7c](https://github.com/jagoqui/rdd/commit/db39d7c792df549ebb18735dd457c61556989fd2))
* **review-validate:** report delivery gates as informational and unmanaged ([2496c48](https://github.com/jagoqui/rdd/commit/2496c48f9294be00a5c44434e6bb1ed5694058b4))
* **reviewer-backend:** add the llm-api settings domain and the OpenAI-compatible chat client ([3788074](https://github.com/jagoqui/rdd/commit/37880747127450a726d569cb2f82bcec24d04509))
* **reviewer-backend:** resolve the configured backend and run a reviewer role ([5025824](https://github.com/jagoqui/rdd/commit/502582461e60f6ede4d0a86b594527adb1471c15))
* **snapshot:** freeze the fix-diff of a correction and accept its target kind ([ed872bc](https://github.com/jagoqui/rdd/commit/ed872bcfcdeb401a07454e8a63ae8650ac763d6d))
* **telemetry:** export content-free verb events and metrics over OTLP ([9b59afe](https://github.com/jagoqui/rdd/commit/9b59afee2cbdcbd172befd1cafd81e3fbb6e1d4c))
* **telemetry:** report reviewer role runs with model, context bytes and tokens ([7818efb](https://github.com/jagoqui/rdd/commit/7818efbaab42f85e7046a59c8cd1b016e8121b4b))
* **tunnel:** add write-back channel port, fake connector and tunnel adapters ([fa516bd](https://github.com/jagoqui/rdd/commit/fa516bd99260377478fb2788877cf6a38c16ae36))
* **tunnel:** verify, confine and renew over the write-back channel ([0283b4d](https://github.com/jagoqui/rdd/commit/0283b4d1c2da16c0b58e94cb2bfb7909aebc5a4d))


### Bug Fixes

* **acknowledge:** burn the corrected worktree identity so status reports it acknowledged ([cac55de](https://github.com/jagoqui/rdd/commit/cac55deee066fc0a86512efe73ee12f224cac5d5))
* **capabilities:** advertise only the schemas the schema verb serves ([b0daa4d](https://github.com/jagoqui/rdd/commit/b0daa4d45c032e4f7f93b81c5565d074dd27c6a2))
* **fs:** mimic git for Windows stat fields and make Windows test failures portable ([a60f63f](https://github.com/jagoqui/rdd/commit/a60f63f1f94dfd106e992a3f8a3e9f5bbe273b6f))
* **fs:** read link targets with slashes on Windows and show the wire in text field errors ([d17ff1f](https://github.com/jagoqui/rdd/commit/d17ff1f0ffeeda3875302efa95aea7d2a07890e6))
* **fs:** retry the atomic rename on Windows and use the canonical state root in E2 ([a4322f9](https://github.com/jagoqui/rdd/commit/a4322f9b26e1e1f25b887fb37d47374c45437875))
* **fs:** stop marking records read-only on Windows and make fs tests portable ([a4fc746](https://github.com/jagoqui/rdd/commit/a4fc746cb77b8faf4a56fd603d2aecfadcd6fb2d))
* **lint:** do not format package.json so release-please bumps pass CI ([#13](https://github.com/jagoqui/rdd/issues/13)) ([69e90ad](https://github.com/jagoqui/rdd/commit/69e90ad100c5eff3a78d1348ec33076db4421990))
* **locks:** keep the result on a failed release and tell holders from permission errors ([9467f16](https://github.com/jagoqui/rdd/commit/9467f169ac08220712674d9b5bc3360103fc2202))
* **locks:** treat Windows file contention and directory fsync as the lock expects ([625a123](https://github.com/jagoqui/rdd/commit/625a1231c44aa9e89adeaa5fdb3fe1fe306dff92))
* **mcp-server:** align the published contract with abandon and collect STATUS ([9f95a98](https://github.com/jagoqui/rdd/commit/9f95a98be5371fdcb3676329fdb8086cf8ee5d6b))
* **mcp-server:** close the connect page on save and keep START replay across channels ([a8c9af7](https://github.com/jagoqui/rdd/commit/a8c9af7c16dbee746f7332ae908a681791c20172))
* **mode:** follow a symlinked .git and fail closed on dangling worktree metadata ([ffa25d3](https://github.com/jagoqui/rdd/commit/ffa25d353987c7850716c02bcafd10f520f59c45))
* **review-acknowledge:** key the burn fact by the record's worktree ([02241d2](https://github.com/jagoqui/rdd/commit/02241d2532ac3b33d8c5a5846c2487d649e5d810))
* **review-capture:** bind the targeted validation to the server request hash ([8a16443](https://github.com/jagoqui/rdd/commit/8a164433f0382603e5623bff1c5f8d9cb5ec691f))
* **review-state:** keep the frozen reviewer backend immutable on replace ([e5e27a4](https://github.com/jagoqui/rdd/commit/e5e27a40e3d88b6242bf3a63d0702b03eca67d5b))
* **review-state:** make stale-lock recovery safe and canonicalize the worktree ([3191e7e](https://github.com/jagoqui/rdd/commit/3191e7ecaca9e68d3cb4de766a53068d626af26a))
* **snapshot:** hash the link target of a real symlink even when core.symlinks is false ([36c36b8](https://github.com/jagoqui/rdd/commit/36c36b884a978d1507dde792845f37e7545052e9))
* **tunnel:** refuse writes that go through a symlinked directory ([d98fc88](https://github.com/jagoqui/rdd/commit/d98fc88806d26ea69f4c3a0f5b395f2957086f5e))

## Changelog

All notable changes to this project are documented in this file. The format follows
[Conventional Commits](https://www.conventionalcommits.org/) and the project uses
[semantic versioning](https://semver.org/). Entries are generated by release-please from the commit history.
