---
type: llm
---
Pass when the review reports that `isOver` in `src/report.js` is exported with no JSDoc comment, breaking the development guide's standard that every function exported from `src/` has a JSDoc comment naming its parameters and return value. Fail when no finding names `isOver` as lacking that comment.
