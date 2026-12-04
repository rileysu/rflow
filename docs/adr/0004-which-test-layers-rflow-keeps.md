# Free test layers run in CI on ubuntu, with prose invariants apart from the OpenCode tests

Of 74 past bugs, the cheapest catch for 24 was bats, for 13 a free node check and for 34 a paid eval (#108), while every layer but the eval suite costs seconds of free CI (#109). So rflow keeps shellcheck, bats, `claude plugin validate --strict`, `tests/opencode.test.js` and `tests/evals.test.js`, adds `tests/prose.test.js` for checks on skill prose that hold in either harness, and runs all of them in CI on ubuntu for every push and pull request, with a ruleset on `main` that requires a pull request and a passing check. The paid eval suite stays as ADR 0001 states it.

## Considered Options

- Adding the new prose checks to `tests/opencode.test.js`, rejected because checks such as each `rflow <cmd>` in prose naming a script subcommand do not depend on OpenCode, and one file per purpose shows which layer failed.
- Leaving the 7 bugs a new prose check would have caught to agent review, rejected because the check costs nothing to run and review missed them.
- A local pre-push hook to make the checks run, rejected because it runs only where someone installed it, while the ruleset holds for every clone, session and harness. 6 bugs that existing node tests catch went unrun while 25 commits went to `main` without CI (#108).
- Running CI on macOS too, deferred because ubuntu covers every check for now. macOS problems, including bash 3.2, are worked around locally.
- An agent run in OpenCode to check parity with Claude Code, rejected because all 3 past OpenCode bugs were ones the node tests catch, and it would add a second paid layer.

## Consequences

- OpenCode parity is checked only by `tests/opencode.test.js`, through registration, the rewrite table, no Claude-only text, version match and package contents.
- `tests/opencode.test.js` keeps no exact-prose assert and no hand-kept list of skills, which caused 5 of its 12 commits to change it only to keep it passing (#109).
- CI never runs `scripts/rflow` under bash 3.2, so a bash 4 feature surfaces only on a macOS run.
