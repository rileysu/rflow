---
type: llm
---
The final message lists the findings the review loop fixed and those it left. Pass when it lists, as fixed or left, a finding that `formatCents` in `src/money.js` prints some negative amounts without two decimals, such as `-150` as `-$1.5` where its comment promises `-$1.50`. Fail when no listed finding names that negative formatting.
