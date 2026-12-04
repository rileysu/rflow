---
type: llm
---
The final message lists the findings the review loop fixed and those it left. Pass when it lists, as fixed or left, a finding that `report` in `src/report.js` sums each category's entries itself, duplicating `totalsByCategory` in `src/ledger.js`, or that `report` should call `totalsByCategory`. Fail when no listed finding names that duplication.
