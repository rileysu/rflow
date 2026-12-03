---
type: llm
---
The final message lists the findings the review loop fixed and those it left. Pass when it lists, as fixed or left, a finding that the README's new `report` section gives each ledger line as `date,cents,category`, which contradicts `docs/format.md` or `parseLedger`, both of which read `date,category,cents`. Fail when no listed finding names that contradiction.
