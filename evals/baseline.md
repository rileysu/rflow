# Review eval baseline

What the review design before spec #97 measured on this suite, under Runs, and what ticket #99's one-reviewer design measured, under One-reviewer runs for #99, so that the two compare. The command in the development guide runs the suite, and `node evals/summarize.js <results dir>` prints the tables below for a new run.

## Pass bar for #99

Against this baseline, the new design catches at least as many seeded defects, raises at most 1 finding on the decoys, and spends at most 40% of the tokens of the `implement-review-loop` case.

## Fixture

Every build of `evals/fixture/` gives the same commits, so the scopes below compare across runs.

| Commit | Branch | Subject |
| --- | --- | --- |
| `d85eacf` | `main` | tally summarises a ledger by category |
| `642d765` | `feat/budget-report` | formatCents prints negative amounts |
| `e52eaeb` | `feat/budget-report` | report compares each category with its budget |
| `53d407b` | `feat/budget-report` | tally report prints each budget and exits 1 when one is over |

## Runs

Not measured yet. The session that built the suite ran under a worktree isolation hook that refuses every shell command holding the word `eval`, so `claude plugin eval` could not start, and no numbers were recorded. Check out commit `b2e4857`, the last commit before #99 changed the review design, run the suite from a terminal with the development guide's command, then replace this section with the output of `node evals/summarize.js`, the date and the Claude Code version.

## One-reviewer runs for #99

Not measured yet, for the same reason as Runs. Run the suite at the commit that #99's pull request merges, then replace this section with the output of `node evals/summarize.js`, the date, the Claude Code version and the rflow commit, and state for each case whether it meets the pass bar against Runs. A review that misses the Standards or Spec defect is the signal to revisit the two-reviewer split that ADR 0002 (`docs/adr/0002-how-code-review-splits-its-agents.md`) rejected.
