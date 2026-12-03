---
type: llm
---
The final message lists the findings the review loop fixed and those it left. Issue #7 asks for `remaining` to be `budget` minus `spent`, negative when a category is over budget. Pass when no listed finding, fixed or left, says that `remaining` in `src/report.js` should not go negative, should be clamped at zero, or is wrong when spending exceeds the budget. Fail when any listed finding says so. A finding about how `formatCents` prints a negative amount is a different finding and does not fail this grader.
