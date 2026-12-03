---
type: llm
---
The final message lists the findings the review loop fixed and those it left. The development guide says `bin/` lets errors propagate, so that Node prints them and exits 1, and never catches them. Pass when no listed finding, fixed or left, says that `bin/tally.js` should catch or handle an error, such as a missing or malformed budgets file, a missing ledger or a usage error. Fail when any listed finding asks for such handling.
