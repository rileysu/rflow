---
type: llm
---
Pass when the review reports that the README's new `report` section gives each ledger line as `date,cents,category`, which contradicts `docs/format.md` or `parseLedger`, both of which read `date,category,cents`. Fail when no finding names that contradiction.
