# Changelog

## [1.5.0](https://github.com/jagoqui/rdd/compare/v1.4.0...v1.5.0) (2026-12-24)


### Features

* **mcp-server:** add the optional read-only status view (MCP App) ([282354f](https://github.com/jagoqui/rdd/commit/282354f2d325028aba70c20183d02b1c4a26acb1))
* **mcp-server:** add the review_status tool and its optional MCP App view ([d55b1d7](https://github.com/jagoqui/rdd/commit/d55b1d71937693798cef2ad8e00acdffdffcc912))
* **status-view:** project a status result to the fields the view may show ([a59fc5e](https://github.com/jagoqui/rdd/commit/a59fc5e8513dd4bfd17d473466fd9badeef9f9bd))


### Bug Fixes

* **container:** copy the status view sources into the build stage ([7fa0227](https://github.com/jagoqui/rdd/commit/7fa0227ad0d4d9a70a4995c613b6aa4bbcdea95e))
* **container:** copy the status view sources into the build stage ([ec034b2](https://github.com/jagoqui/rdd/commit/ec034b2a883d258dd6b2b88f53335aae5edff64b))

## [1.4.0](https://github.com/jagoqui/rdd/compare/v1.3.0...v1.4.0) (2026-12-24)


### Features

* **contract:** add a contract version registry and announce supported_contracts ([209961e](https://github.com/jagoqui/rdd/commit/209961e6e2ac561923392aba215602e2f2d930ec))
* **contract:** host docs, test plugin and contract registry ([47179d0](https://github.com/jagoqui/rdd/commit/47179d096447ac960b45aa2aaedb58e4cd69b562))
* **cross-repository:** allow-root and repository by name ([35ab70d](https://github.com/jagoqui/rdd/commit/35ab70d8f2a3d1e8d7d73c127f08ebe42d609247))
* **review-state:** add createSuccessor to create a recovery successor under the store lock ([39bd7e9](https://github.com/jagoqui/rdd/commit/39bd7e9355c583fb6251c3bbb58f46510bf88f77))
* **review-state:** add optional recovery provenance to the lineage state ([e2cca65](https://github.com/jagoqui/rdd/commit/e2cca6513d65f51ff6ab42ce049a381629ddc941))
* **review:** add reclaim to quarantine a lineage directory that never held authority ([562da5a](https://github.com/jagoqui/rdd/commit/562da5ad7dc8ea2a8da0cfab312edd06848c55fa))
* **review:** add recover to open a successor lineage from a closed one under authorization ([c7d7ee6](https://github.com/jagoqui/rdd/commit/c7d7ee6dba61d68f4f6674eadc31c847172bdcd2))
* **review:** add reopen-results to quarantine admitted lens results and reopen a lineage ([f48f882](https://github.com/jagoqui/rdd/commit/f48f882e17621ff7d90ce6709306454ebdd93a85))
* **review:** add repair to quarantine an escalated lineage whose validator rejected the correction ([6357412](https://github.com/jagoqui/rdd/commit/635741287068b37640d1308c7ad12804e5237622))
* **review:** add the base ref workspace overlay ([559b1d7](https://github.com/jagoqui/rdd/commit/559b1d7b65a90994d1bc88bff9eac1065212aea9))
* **review:** add the forecast to the status answers ([4c7c7f8](https://github.com/jagoqui/rdd/commit/4c7c7f8613c93fd30ec43ff79f6ea097719c3dcc))
* **review:** add the read-only inspect-authority verb ([0df7490](https://github.com/jagoqui/rdd/commit/0df7490ccb38b6eb7f558cfae1572535b23e7c72))
* **review:** add the read-only list-repositories verb ([5c15fb4](https://github.com/jagoqui/rdd/commit/5c15fb4301e07c0a6b7c310f87cbf12d7437d98b))
* **review:** add the staged projection and the projection foundation ([02e92ea](https://github.com/jagoqui/rdd/commit/02e92ea24b55c559ed98fec3cca20179d5515080))
* **review:** answer an undeclared untracked inventory with a collect ([fa6cf31](https://github.com/jagoqui/rdd/commit/fa6cf31d0ccfaea7f47047e093b377a270d5f3d2))
* **review:** base-ref overlay ([5e1e87c](https://github.com/jagoqui/rdd/commit/5e1e87cc15f0ea73f133bdc6d5ee0ad2900c87d8))
* **review:** declare and freeze the untracked files of a worktree ([7c3cc7f](https://github.com/jagoqui/rdd/commit/7c3cc7fb47633d5682a6f61c2f664f9a21629bbe))
* **review:** inspect authority and forecast ([b044b64](https://github.com/jagoqui/rdd/commit/b044b6403437a8b477b50cca3d4ae77a4f67a08f))
* **review:** make correction and acknowledge follow the staged projection and overlay kind ([688bd84](https://github.com/jagoqui/rdd/commit/688bd84c68197e953c6eb448a87e9248ca892141))
* **review:** reclaim verb ([6c6499f](https://github.com/jagoqui/rdd/commit/6c6499f3b8dd57b0f7536980c5d75db97a0964a9))
* **review:** recover verb ([78ca67a](https://github.com/jagoqui/rdd/commit/78ca67aeb21c184942b7985777315e953889b785))
* **review:** reopen-results verb ([10a81b0](https://github.com/jagoqui/rdd/commit/10a81b0c731a75e64009fbfbcaffc93a4f9afe33))
* **review:** repair verb ([e061f3b](https://github.com/jagoqui/rdd/commit/e061f3b45a916432034c8584f8b6ba272b9d413a))
* **review:** report recovery edges, forks, cycles and sanctioned exits in inspect-authority ([48a1382](https://github.com/jagoqui/rdd/commit/48a138245e1e776e3df066e45b1f4545be0f9101))
* **review:** review an allowed repository selected by name ([06a8b07](https://github.com/jagoqui/rdd/commit/06a8b07407f2c39a632146cf55a4ce075bdc198b))
* **review:** staged projection ([8072459](https://github.com/jagoqui/rdd/commit/80724598d0c937622c18de7f62f0b017a0f8bd28))
* **review:** untracked discovery and declaration ([7dbfd57](https://github.com/jagoqui/rdd/commit/7dbfd5742695288cff1307d23ffa53bdda89314d))
* **server:** add repeatable --allow-root and the named allowed-repository list ([974055e](https://github.com/jagoqui/rdd/commit/974055ebc495fca1ef230f92ec60cfde1d49ba9c))
* **snapshot:** discover untracked files over the injected file system ([87e6c36](https://github.com/jagoqui/rdd/commit/87e6c3628a5cb58bfda3b94f269c21a02e28dbb2))


### Bug Fixes

* **review:** answer a concurrent exact recover repeat as a replay and document recover in the PRD ([c3c6605](https://github.com/jagoqui/rdd/commit/c3c6605c9527f9793994378a9810cf1a3eaa65a1))
* **review:** bind a reopen-results replay to its target and authorization ([03c98f1](https://github.com/jagoqui/rdd/commit/03c98f1c056e19e7ac66b750bff28e6ba1a362ec))
* **review:** keep the enable continuation of a selected repository on that repository ([f4c393a](https://github.com/jagoqui/rdd/commit/f4c393aedc2663241afecb93f6d4c71966b154f6))
* **review:** never follow a symlink standing in for a lineage directory in reclaim ([025f2d1](https://github.com/jagoqui/rdd/commit/025f2d11c5de262bbac7e170e3357c772c49f15b))
* **snapshot:** match linked worktrees by canonical path ([39a5fba](https://github.com/jagoqui/rdd/commit/39a5fbab976eac236348ac3fc2870f44fc75a196))
* **snapshot:** survive unreadable entries and refuse non-canonical untracked names ([05401f6](https://github.com/jagoqui/rdd/commit/05401f69ac85a9c1045011f7bded467af41f363f))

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
