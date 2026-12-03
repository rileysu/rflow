# Code review runs a compliance finder and a code finder, and the fixer verifies their findings

Code review ran one deep-tier reviewer per question, so each of five agents loaded the same diff and context, and a round of implement ran six agents with the fixer. It now runs two finders, split the way Anthropic's code-review plugin splits its agents: a standard-tier finder checks the scope against written sources for Standards, Spec and Doc drift, and a deep-tier finder reads the code around the scope for Bug and Design. No verifier agent runs, since implement's fixer confirms each finding against its cited evidence before changing code, and audit's user confirms each pick.

## Considered Options

- Formerly one reviewer per question, changed because each reviewer loaded the same context, and one agent matched or beat agents split by concern on most metrics while an 18-agent split used 47,222 tokens per case against 1,610 (arXiv 2611.23283).
- One reviewer answering every question, rejected in favour of Anthropic's split, which runs rule checks on a cheaper model and keeps the deep tier for bugs (anthropics/claude-plugins-official, plugins/code-review/commands/code-review.md).
- A validator per finding, as Anthropic's plugin runs, or one verifier over every finding, rejected because a filter pass cut recall by 6 to 11 points at ByteDance and Kuaishou (arXiv 2501.15134, 2505.17928), and the fixer already reads each finding's evidence.

## Consequences

- The fixer drops a finding it cannot confirm and reports why, and a dropped finding no longer blocks.
- Each finder has its own agent file, since `references/models.md` takes an agent's model from the tier its file names.
