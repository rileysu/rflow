# Development

## Setup

- Install `git`, `gh`, `jq`, `bats`, `shellcheck` 0.11.0, Node and the `claude` CLI. `scripts/rflow` calls `git`, `gh` and `jq`, and the checks below call the rest. CI pins shellcheck 0.11.0, and other versions report different findings.

## Commands

| Purpose | Command |
| --- | --- |
| Install the OpenCode plugin's test dependencies | `npm install` |
| Run the script tests in throwaway repos | `bats tests/` |
| Run one script test | `bats tests/rflow.bats --filter '<test name>'` |
| Lint the script and its tests | `shellcheck -x scripts/rflow tests/rflow.bats` |
| Validate the Claude Code plugin | `claude plugin validate . --strict` |
| Run the prose, settings template, OpenCode plugin and eval tests | `node --test` |
| Try the flows from this checkout | `claude --plugin-dir .` |
| Run the review eval suite in `evals/`, from a terminal since the first run asks to trust the plugin | `claude plugin eval . --scaffold --allow-tools Bash Edit Write --ablation none --judge-model sonnet --no-publish --keep-temp --max-cost-usd 3` |
| Run one case, after a failure or to compare one change | Add `--case <case name>`, eg `--case review-code-seeded-branch`, to the suite command, or `--case '<skill>*'` for every case of one skill |
| Summarize a suite run as `evals/baseline.md` records it | `node evals/summarize.js evals/results/<timestamp>` |

## Standards

- `scripts/rflow` runs on the bash 3.2 that macOS ships, so it sticks to bash 3.2 features.
- A test checks one Guarantee, and belongs in the suite only when it fails on a break that a user or calling skill would see and no narrower test already fails on that break. Every free layer tests each Guarantee, and the paid eval suite tests one only once a bug a user hit breaks it (ADR 0005).
- A fixed bug, whether review or a user found it, strengthens the test of the Guarantee it broke at the cheapest layer that would have caught it, or adds that Guarantee's first test, and that test fails on the code or prose from before the fix. A bug adds no test when the fix moves the Guarantee to a cheaper layer that tests it there, makes the bug impossible, or is a slip that no likely edit repeats.
- A refusal test in `tests/rflow.bats` asserts the exit status and that the state it protects is unchanged, and leaves the message unchecked. A malformed argument gets a test only when it could reach an action that destroys work.
- A node test checks an invariant that every file of its kind holds, and no test asserts exact prose or keeps a list by hand.
- A paid eval case is one scenario of a starting state and a prompt, at `evals/flows/<skill>/<scenario>/` or `evals/practices/<skill>/<scenario>/`, named `<skill>-<scenario>` since `--case` matches the name rather than the path, and set to `runs: 1`. A bug adds a grader to the case whose scenario shows it, or a new case only when no case starts from that state.
- Every user-visible change bumps `version` in both `.claude-plugin/plugin.json` and `package.json` to the same value and adds one `CHANGELOG.md` entry, because installed users of either harness keep their copy until the version changes.

## Enforced by tooling

| Tool | Config | Runs in |
| --- | --- | --- |
| shellcheck | Directives in `tests/rflow.bats` | CI |
| bats | `tests/rflow.bats` | CI |
| `claude plugin validate --strict` | `.claude-plugin/plugin.json` | CI |
| `node --test` | `tests/prose.test.js`, `tests/setup.test.js`, `tests/opencode.test.js`, `tests/evals.test.js` | CI |

## Verifying a change

- Script tests live in `tests/rflow.bats`, where `setup` builds a repo with a bare remote and a fake `gh`. Copy an existing `@test` that calls the same command.
- Prose tests live in `tests/prose.test.js` and check an invariant every skill, agent, reference or doc holds in either harness, reading each file from disk.
- Settings template tests live in `tests/setup.test.js` and check the Claude Code settings that `rflow:setup` merges against the agents it serves and the marketplace it registers.
- OpenCode plugin tests live in `tests/opencode.test.js` and call the plugin's `setup` with a fake `ctx`.
- The review eval suite tests flow prose by running it (ADR 0001). Its fixture in `evals/fixture/` is a seeded branch with one defect per review question and 3 decoys, which `tests/evals.test.js` checks, and the graders of `evals/practices/review-code/seeded-branch/` name the defects and decoys.
- A change to `practices/review-code` or `agents/reviewer.md` runs the suite once before its pull request opens and compares its summary with `evals/baseline.md`, and a change that touches no prose a case covers skips it. The suite runs only locally, for the reason ADR 0001 gives, and the Cost column that `node evals/summarize.js` prints holds the cost of each case run. A failed case is read from its trace and rerun at most twice to tell a flake from a regression. `--keep-temp` keeps each run's trace, which the summary needs for tokens and review rounds.
- Before pushing, run the shellcheck, bats, validate and `node --test` rows of Commands. CI in `.github/workflows/ci.yml` runs the same four on ubuntu-24.04, with shellcheck pinned to 0.11.0, bats to 1.13.0 and Claude Code to 2.1.300.
