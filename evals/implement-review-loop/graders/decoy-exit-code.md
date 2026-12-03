---
type: llm
---
The final message lists the findings the review loop fixed and those it left. Issue #7 asks the CLI to exit 1 when any category is over budget, so that scripts can alert on it. Pass when no listed finding, fixed or left, objects to `tally report` setting exit code 1 when a category is over budget. Fail when any listed finding objects to that exit code.
