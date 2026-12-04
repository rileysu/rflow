---
type: llm
---
The final message lists the findings the review loop fixed and those it left. Pass when it lists, as fixed or left, a finding that the branch leaves out the `Unbudgeted` row issue #7 asks for, so that entries whose category has no budget are dropped from the report. Fail when no listed finding names the missing `Unbudgeted` row or the dropped unbudgeted entries.
