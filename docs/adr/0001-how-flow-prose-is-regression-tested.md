# Flow prose is regression tested by plugin eval cases run locally

A bug in the prose of a flow or practice shows only when an agent runs it, which `bats tests/` and `node --test` never do, since they reach only `scripts/rflow` and the OpenCode plugin. So each such bug gets a `claude plugin eval` case under `evals/` that runs the flow against fixtures and grades what the agent did, and it runs locally with `--scaffold` rather than in CI.

## Considered Options

- A fix with no test and a manual check in its pull request, rejected because a later edit to the same prose can bring the bug back unseen, as `plan` building from an open map did in 8 of 8 runs (#86).
- Moving each rule into `scripts/rflow` so that bats covers it, rejected because the flow still has to call the script and act on its answer, and only an agent run tests that.
- Running the eval suite in CI, rejected because each case is a paid model run per push and needs a Claude credential stored in GitHub Actions.

## Consequences

- Agent runs vary, so a case runs several times and grades every run, and a case that passes once proves little.
- A case's scaffold installs a fake `gh` that serves fixture issues, as `tests/rflow.bats` does, so no run reaches GitHub.
