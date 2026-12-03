# Review eval baseline

What the review design before spec #97 measured on this suite, so that ticket #99 can compare the one-reviewer design against it. The command in the development guide runs the suite, and `node evals/summarize.js <results dir>` prints the tables below for a new run.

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

Not measured yet. The session that built the suite ran under a worktree isolation hook that refuses every shell command holding the word `eval`, so `claude plugin eval` could not start, and no numbers were recorded. Run the suite from a terminal with the development guide's command, then replace this section with the output of `node evals/summarize.js`, the date, the Claude Code version and the rflow commit it ran against.
