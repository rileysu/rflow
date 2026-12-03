# Code review runs one reviewer for every question, and the fixer verifies its findings

Code review ran one deep-tier reviewer per question, so each of five agents loaded the same diff and context, and a round of implement ran six agents with the fixer. It now runs one deep-tier reviewer that answers every question asked in one context, as Copilot, Codex and Bugbot each run one agent. No verifier agent runs, since implement's fixer confirms each finding against its cited evidence before changing code, and audit's user confirms each pick.

## Considered Options

- Formerly one reviewer per question, changed because each reviewer loaded the same context, and one agent matched or beat agents split by concern on most metrics while an 18-agent split used 47,222 tokens per case against 1,610 (arXiv 2611.23283).
- Two reviewers split the way Anthropic's code-review plugin splits its agents, a standard-tier one for Standards, Spec and Doc drift and a deep-tier one for Bug and Design (anthropics/claude-plugins-official, plugins/code-review/commands/code-review.md), rejected because both load the diff and its context, so it spends more tokens than one reviewer for a lower price per token on half the work.
- A validator per finding, as Anthropic's plugin runs, or one verifier over every finding, rejected because a filter pass cut recall by 6 to 11 points at ByteDance and Kuaishou (arXiv 2501.15134, 2505.17928), and the fixer already reads each finding's evidence.

## Consequences

- The fixer drops a finding it cannot confirm and reports why, and a dropped finding no longer blocks.
- A review that misses Standards or Spec defects on the review eval case is the signal to revisit the two-reviewer split.
