# Flow prose gets a paid eval case only where agent review has already failed

A bug in the prose of a flow or practice shows only when an agent runs it, which `bats tests/` and `node --test` never do. Agent review already caught 40 of 74 past bugs at no extra cost while the eval suite has caught none (#108), so a `claude plugin eval` case under `evals/` covers only a prose bug that got past review and reached a user, such as #86, plus the `review-code-seeded-branch` case that measures review itself. The suite runs locally with `--scaffold` before a pull request opens, and only when the change touches prose a case covers, since prose left unchanged is taken to still pass.

## Considered Options

- No behaviour tests, relying on agent review, static checks and moving shell out of prose into `scripts/rflow`, rejected because a regression like #86, which failed 8 of 8 runs, would then have no check that can catch it.
- Moving each rule into `scripts/rflow` so that bats covers it, rejected as the only answer because the flow still has to call the script and act on its answer, and only an agent run tests that.
- Running the eval suite in CI, rejected because each case is a paid run against the maintainer's usage limit per push and needs a Claude credential stored in GitHub Actions, which is also why every comparable repo that runs agent evals keeps them out of CI (#111).
- A step that picks which cases a change touches, deferred because the suite holds one case at $0.66 to $1.10 a run, so running the whole suite costs less than keeping that step.
- Formerly each prose bug got an eval case, changed because the suite would grow its paid runs with every fix while agent review already catches most prose bugs for free.
- Formerly a case ran several times and graded every run, changed because a regression worth a case fails most runs, as #86 did, so one run catches it at a third of the cost of the 3 runs `claude plugin eval` defaults to.
- Formerly the `implement-review-loop` case covered the review loop, dropped because its bug never reached a user and the case never got past step 4 on macOS, where the eval sandbox refuses the Command Line Tools git.

## Consequences

- A case runs once. A failure is read from its transcript and rerun at most twice to tell a flake from a regression.
- A case grades with deterministic transcript and outcome graders, and uses an `llm` grader only where it measures judgement, such as whether a review found a seeded defect, since each `llm` grader adds 3 judge calls a run.
- Every suite run passes `--max-cost-usd 3`, and a case picker is revisited once the suite holds more than one case or a whole run nears that cap.
- The fixture in `evals/fixture/` stays as it is, since `review-code-seeded-branch` needs its seeded defects and decoys and `tests/evals.test.js` checks it for free.
- A case's scaffold installs a fake `gh` that serves fixture issues, as `tests/rflow.bats` does, so no run reaches GitHub.
