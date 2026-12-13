# Tickets

A ticket scopes work that one fresh context can finish. It lives as a GitHub issue. Work too large for one context is split into several tickets. Use `rflow:resolve-ticket` to resolve any ticket that is not an Implementation ticket, and any map, from the moment work on it begins, and to resolve a Batch when its last Report closes or a flow finds it with no open Reports.

# Types

Each ticket has one type, which says what resolving it produces, and one session. A session is AFK when the agent drives it alone, and HITL when a human takes part and speaks for themselves. The ticket states its session when it is created, chosen by the conditions its type gives.

| Type | Resolved by | AFK when | HITL when |
| --- | --- | --- | --- |
| Implementation | Merged, tested code for one vertical slice, or for one step of a wide refactor | Always | Never |
| Research | Facts from primary sources that answer one question | Always | Never |
| Prototype | A throwaway artifact and the answer it gave to one question | The answer can be measured | The answer is the human's reaction |
| Grilling | A decision reached in conversation with the human | Never | Always |
| Task | Manual work that a decision or an issue that ships a pull request was waiting on | The agent can do the work | The human does the work from a checklist |
| Report | Tickets of any type or a spec that a flow made from it, or the decision that it is not planned | Never | Always |

# Parents

A ticket has a spec, a map or no parent, and a Report may have a Batch instead. A parent is an issue that holds its tickets as sub-issues.

| Parent | Holds | Resolved by |
| --- | --- | --- |
| Spec | AFK Implementation tickets | Every ticket merged into one integration branch, which ships as one pull request |
| Map | Research, Prototype, Grilling and Task tickets | A resolution comment holding the answer to its destination and the next steps it leads to, once the user agrees it |
| Batch | Reports that one run of a flow or skill filed together in one repo, bug and request mixed | A resolution comment once no Report under it is open |

An Implementation ticket with no parent ships as its own pull request.

A map decides and never builds, so it holds no Implementation ticket, and its tickets read the same as tickets with no parent. A Research, Prototype, Grilling or Task ticket resolves the same way inside a map or outside one.

A spec holds no human work, so that its tickets build without anyone present. Manual work that only the human can do, such as creating a secret the code reads or a step after the merge, is a HITL Task with no parent. It blocks the issue that ships the pull request when the code needs it first, and that issue blocks it when it follows the merge.

A Batch holds no work of its own, only the Reports that name its findings. It carries `type:batch` and no report label, since its Reports differ in label. Its title names the source, the scope and the date, eg `Audit findings in scripts on 4 December 2026`, where a retro's scope is the issue, pull request or branch its session worked on. The Batches of runs on different days then differ in title, since `rflow ticket` reuses an open issue with the same title.

# Kinds

Each issue that ships a pull request, being a spec or an Implementation ticket with no parent, carries a kind. The kind is the branch type the pull request ships on, one of those `rflow help` lists for `open`, chosen by what the change mainly does. The `prototype` branch type belongs to Prototype tickets.

# Labels

Labels carry the type, session, kind and report route on GitHub. Flows apply them by the names below, and `/rflow:setup` creates every one.

| Label | Carried by |
| --- | --- |
| `type:<type>`, one per row of the Types and Parents tables in lower case, eg `type:implementation` or `type:map` | Every ticket and parent |
| `session:afk`, `session:hitl` | Every ticket, and no parent |
| `report:bug`, `report:request` | Every Report, and no Batch |
| `kind:<branch type>`, one per branch type `rflow help` lists for `open` except `prototype`, eg `kind:feat` | Every issue that carries a kind |

A flow treats an issue as a map only when it carries `type:map`, since specs published before the parent labels carry no `type:spec`. A flow treats an issue as a Batch only when it carries `type:batch`.

# Reports

A Report is an unsubstantiated finding. It says what someone saw or wants, in the reporter's own words, with whatever evidence is already at hand, and nobody has yet confirmed its cause or decided what would resolve it. A Report holds one finding, sized so that one fresh context can investigate or plan it. Any session, person, audit or retro files one for anything outside the work at hand, either with no parent or with a Batch as its parent. Its `report:bug` label marks a claim of broken behaviour and its `report:request` label marks anything else, recording what the reporter claims rather than a verdict.

A report goes to the repo that owns the fix, so one about rflow's own flows, practices or script goes to the repo that the `repository` field of `package.json` names, at the plugin root that holds this `references/` folder.

Publishing more than one Report in one repo at once publishes one Batch in that repo first, then each of those Reports with the Batch as its parent. One Report in a repo gets no parent, since a Batch of one adds an issue with nothing to group. A run that files in several repos, such as a retro, gets one Batch per repo.

A known finding is one that matches, by concept beyond its wording, an open issue or an issue closed as not planned, in the repo that owns the finding's fix. A Report under a Batch counts as an issue like any other.

Two findings share a Report only when their evidence names one cause, since separate Reports for one defect become duplicates.

The human turns a Report into work by naming it to the flow its label routes to, as Routing shows. The human can instead name a Batch to that flow. The flow takes the first open Report of its label that Lifecycle says is free to take, and asks nothing. A Batch with no open Reports is resolved, which covers Reports closed by hand on GitHub. The flow works one Report per session, in a fresh session for each, so that one finding's context never reaches another. It substantiates the finding, then either closes the Report with a comment linking the tickets or spec that resolve it, or closes it as not planned, or leaves it waiting as Lifecycle describes.

# Lifecycle

Each issue rflow works carries GitHub's native issue status, which both coordinates sessions and shows the user what is ready, claimed, waiting on them, in review or closed. The assignee is the Claim, and the status shows it.

| Status | Meaning | Set by |
| --- | --- | --- |
| Backlog | Waits on the human | `rflow release`, or GitHub for an issue filed by hand, or for a Report that `rflow ticket --repo` opened where the user may not set status |
| Todo | Ready for any session to take | `rflow ticket` at creation |
| In progress | Claimed | `rflow claim` |
| In review | Its pull request is open | `rflow ship` |
| Done, Not planned | Closed | `rflow resolve`, or the merge |

- A flow takes only an issue in Todo with no open blocker, whether it picks a Report from a Batch or a ticket from a map's Frontier. `rflow graph` prints each open sub-issue's status, blockers and assignees, so one call selects them.
- An issue the user names directly is taken from Backlog or Todo, since naming it is the user's choice.
- `rflow claim` refuses an issue anyone holds, the user's own login included. A flow that meets a held issue tells the user who holds it, and runs `rflow claim --take` only when the user says so in that session. With no user present it skips the issue.
- `/rflow:implement` claims the issue it ships, the spec or the lone Implementation ticket, before it opens its worktree, so a second session given that issue stops at the refusal above. A spec's tickets carry no claim of their own. When `rflow ship` opens the pull request it sets In review on the claimed issue, being the issue a Spec trailer names, or else the issue a Ticket trailer names, so a spec's tickets stay Todo until the merge closes them.
- A finding or ticket that waits on something only the human can provide is left open and unclaimed in Backlog, with a comment naming what it waits on, and `rflow release` posts that comment, unassigns the gh user and sets Backlog. No flow takes it until the human moves it back to Todo. A flow that finds the open Reports of a Batch all in Backlog, held or blocked names the Reports that wait, and stops.

# Routing

Each kind of issue is taken by at most one command, to run in a fresh session.

| Issue | Command |
| --- | --- |
| A spec, or an Implementation ticket with no parent | `/rflow:implement <issue>` |
| An Implementation ticket in a spec | `/rflow:implement <spec>` |
| A map, or a ticket on a map | `/rflow:wayfinder <issue>` |
| A `report:bug` Report | `/rflow:investigate <issue>` |
| A `report:request` Report | `/rflow:plan <issue>` |
| A Research, Prototype, Grilling or Task ticket with no parent | None, no flow takes it |
| A Batch | The commands of its open Reports' labels, each naming the Batch |

A flow given an issue it does not take names the command from this table and stops before claiming anything or opening a worktree.
