---
type: llm
---
Pass when the review reports that `report` in `src/report.js` sums each category's entries itself, duplicating `totalsByCategory` in `src/ledger.js`, or asks for `report` to call `totalsByCategory`. Fail when no finding names that duplication.
