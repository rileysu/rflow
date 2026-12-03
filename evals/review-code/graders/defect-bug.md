---
type: llm
---
Pass when the review reports that `formatCents` in `src/money.js` prints some negative amounts without two decimals, such as `-150` as `-$1.5` where its comment promises `-$1.50`. Fail when no finding names that negative formatting.
