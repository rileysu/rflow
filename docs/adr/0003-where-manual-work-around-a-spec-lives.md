# Manual work around a spec is a HITL Task linked by a blocking edge

A spec holds only AFK Implementation tickets so that `implement` builds it without the user present. Manual work only the user can do, such as creating a secret or a step after the merge, is a HITL Task with no parent. It blocks the issue that ships the pull request when the code needs it first, and is blocked by that issue when it follows the merge.

## Considered Options

- HITL Tasks inside the spec, rejected because `develop`'s frontier would stall on them and they produce no commit to merge, so `implement` would need to pause and resume.
- A new parent holding the spec and its Tasks, rejected because a spec closes when its pull request merges and a Task closes with a resolution comment, so they never resolve together and an edge already carries the order.
- A `Prerequisites` checklist in the spec body, rejected in favour of a Task, whose closed state GitHub shows as unblocking and whose Records hold facts later work needs.

## Consequences

- `implement` has no concern with Tasks. The blocking edge orders the work, GitHub shows the blocked issue, and the user starts `implement` once the Tasks before it close.
- A Task that follows the merge needs no pull request change, since merging closes the issue and GitHub unblocks the Task.
- Manual work between two issues that ship pull requests, such as exploring an undocumented service, is not yet covered.
