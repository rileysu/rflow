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
| Run the OpenCode plugin tests | `node --test` |
| Try the flows from this checkout | `claude --plugin-dir .` |
| Run the review eval suite in `evals/`, from a terminal since the first run asks to trust the plugin | `claude plugin eval . --scaffold --allow-tools Bash Edit Write --ablation none --judge-model sonnet --no-publish --keep-temp` |
| Run one case once, the cheapest check | Add `--case review-code --runs 1` to the suite command |
| Summarize a suite run as `evals/baseline.md` records it | `node evals/summarize.js evals/results/<timestamp>` |

## Standards

- `scripts/rflow` runs on the bash 3.2 that macOS ships, so it sticks to bash 3.2 features.
- A test belongs in the suite only when it fails on a break that a user or calling skill would see, and no narrower test already fails on that break (ADR 0005).
- `tests/rflow.bats` tests each guarantee of `scripts/rflow`. A refusal test asserts the exit status and that the state it protects is unchanged, and leaves the message unchecked. A malformed argument gets a test only when it could reach an action that destroys work.
- A fixed bug, whether review or a user found it, strengthens the test of the guarantee it broke at the cheapest free layer that would have caught it, or adds that guarantee's first test, and that test fails on the code from before the fix. A bug that the fix makes impossible, or a slip that no likely edit repeats, adds no test.
- A prose bug that a user hit adds a `claude plugin eval` case under `evals/` in its fix.
- A new kind of reference in skill prose, such as a new placeholder, adds a node check that every such reference resolves.
- A new behaviour of the OpenCode plugin under `opencode/` adds an invariant test to `tests/opencode.test.js`, and no test asserts exact prose or keeps a list by hand.
- A change to `evals/fixture/` or `evals/summarize.js` updates `tests/evals.test.js` in the same change.
- Every user-visible change bumps `version` in both `.claude-plugin/plugin.json` and `package.json` to the same value and adds one `CHANGELOG.md` entry, because installed users of either harness keep their copy until the version changes.

## Enforced by tooling

| Tool | Config | Runs in |
| --- | --- | --- |
| shellcheck | Directives in `tests/rflow.bats` | CI |
| bats | `tests/rflow.bats` | CI |
| `claude plugin validate --strict` | `.claude-plugin/plugin.json` | CI |
| `node --test` | `tests/opencode.test.js`, `tests/evals.test.js` | CI |

## Verifying a change

- Script tests live in `tests/rflow.bats`, where `setup` builds a repo with a bare remote and a fake `gh`. Copy an existing `@test` that calls the same command.
- OpenCode plugin tests live in `tests/opencode.test.js` and call the plugin's `setup` with a fake `ctx`.
- The review eval suite tests flow prose by running it (ADR 0001). Its fixture in `evals/fixture/` is a seeded branch with one defect per review question and 3 decoys, which `tests/evals.test.js` checks, and each case's graders name the defects and decoys.
- A change to `practices/review-code`, `agents/reviewer.md` or the review loop of `flows/implement` runs the suite and compares its summary with `evals/baseline.md`. The suite runs only locally, for the reason ADR 0001 gives, and the Cost column that `node evals/summarize.js` prints holds the cost of each case run. Add `--max-cost-usd <usd>` to cap a run. `--keep-temp` keeps each run's trace, which the summary needs for tokens and review rounds. The `implement-review-loop` case needs a git that the eval sandbox can run, so on macOS, where `/usr/bin/git` hands off to the Command Line Tools that the sandbox refuses to read, it stops before its review.
- Before pushing, run the shellcheck, bats, validate and `node --test` rows of Commands. CI in `.github/workflows/ci.yml` runs the same four on ubuntu-24.04, with shellcheck pinned to 0.11.0, bats to 1.13.0 and Claude Code to 2.1.300.
