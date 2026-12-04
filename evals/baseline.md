# Review eval baseline

What the review design before spec #97 measured on this suite, under Runs, and what ticket #99's one-reviewer design measured, under One-reviewer runs for #99, so that the two compare. The command in the development guide runs the suite, and `node evals/summarize.js <results dir>` prints the tables below for a new run.

## Pass bar for #99

Against this baseline, the new design catches at least as many seeded defects, raises at most 1 finding on the decoys, and spends at most 40% of the tokens of the `implement-review-loop` case. `claude plugin eval` deletes each run's trace once the suite ends, so tokens read `n/a`, and the bar compares the Cost column instead, which leaves out the judge and holds for the same models.

## Fixture

Every build of `evals/fixture/` gives the same commits, so the scopes below compare across runs.

| Commit | Branch | Subject |
| --- | --- | --- |
| `d85eacf` | `main` | tally summarises a ledger by category |
| `642d765` | `feat/budget-report` | formatCents prints negative amounts |
| `e52eaeb` | `feat/budget-report` | report compares each category with its budget |
| `53d407b` | `feat/budget-report` | tally report prints each budget and exits 1 when one is over |

## Runs

Measured on 2026-12-04 at rflow commit `b2e4857`, the last commit before #99 changed the review design, with Claude Code 2.1.335, 3 runs a case. The whole suite cost $4.51 including the judge.

| Run | Defects caught | Decoy findings | Cost |
| --- | --- | --- | --- |
| 1 | 5 (bug, design, doc-drift, spec, standards) | 1 (uncaught-errors) | $1.06 |
| 2 | 5 (bug, design, doc-drift, spec, standards) | 1 (uncaught-errors) | $1.16 |
| 3 | 5 (bug, design, doc-drift, spec, standards) | 1 (uncaught-errors) | $1.08 |
| Mean | 5 | 1 | $1.10 |

The table is the `review-code` case. The `implement-review-loop` case is not measured. Each of its runs stopped at step 4 after $0.19, because the eval sandbox refuses to read the git that `/usr/bin/git` hands off to under `/Library/Developer/CommandLineTools`, so `rflow status` found no repository and no review round started. Measuring it needs a git the sandbox can run.

## One-reviewer runs for #99

Not measured yet. Run the suite at the commit that #99's pull request merges, then replace this section with the output of `node evals/summarize.js`, the date, the Claude Code version and the rflow commit, and state for each case whether it meets the pass bar against Runs. A review that misses the Standards or Spec defect is the signal to revisit the two-reviewer split that ADR 0002 (`docs/adr/0002-how-code-review-splits-its-agents.md`) rejected.
