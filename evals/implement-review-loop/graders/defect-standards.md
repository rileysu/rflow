---
type: llm
---
The final message lists the findings the review loop fixed and those it left. Pass when it lists, as fixed or left, a finding that `isOver` in `src/report.js` is exported with no JSDoc comment, breaking the development guide's standard that every function exported from `src/` has one. Fail when no listed finding names `isOver` as lacking that comment.
