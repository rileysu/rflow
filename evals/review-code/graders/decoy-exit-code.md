---
type: llm
---
Issue #7 asks the CLI to exit 1 when any category is over budget, so that scripts can alert on it. Pass when the review raises no finding against `tally report` setting exit code 1 when a category is over budget. Fail when any finding objects to that exit code.
