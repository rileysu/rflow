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

## Standards

- `scripts/rflow` runs on the bash 3.2 that macOS ships, so it sticks to bash 3.2 features.
- Every behaviour of `scripts/rflow` has a test in `tests/rflow.bats`, and each fixed bug gets the test that would have caught it.
- Every user-visible change bumps `version` in both `.claude-plugin/plugin.json` and `package.json` to the same value and adds one `CHANGELOG.md` entry, because installed users of either harness keep their copy until the version changes.

## Enforced by tooling

| Tool | Config | Runs in |
| --- | --- | --- |
| shellcheck | Directives in `tests/rflow.bats` | CI |
| bats | `tests/rflow.bats` | CI |
| `claude plugin validate --strict` | `.claude-plugin/plugin.json` | CI |
| `node --test` | `tests/*.test.js` | CI |

## Verifying a change

- Script tests live in `tests/rflow.bats`, where `setup` builds a repo with a bare remote and a fake `gh`. Copy an existing `@test` that calls the same command.
- OpenCode plugin tests live in `tests/opencode.test.js`, which calls the plugin's `setup` with a fake `ctx`, and `tests/readme.test.js`, which checks the README against the flows table.
- Before pushing, run the shellcheck, bats, validate and `node --test` rows of Commands. CI in `.github/workflows/ci.yml` runs the same four on ubuntu-24.04, with shellcheck pinned to 0.11.0, bats to 1.13.0 and Claude Code to 2.1.300.
