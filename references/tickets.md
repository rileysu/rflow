# Tickets

A ticket scopes work that one fresh context can finish. It lives as a GitHub issue. Work too large for one context is split into several tickets. Use `rflow:resolve-ticket` when resolving any ticket that is not an Implementation ticket, or a map, from the moment work on it begins.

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

A ticket has a spec, a map or no parent. A parent is an issue that holds its tickets as sub-issues.

| Parent | Holds | Resolved by |
| --- | --- | --- |
| Spec | AFK Implementation tickets | Every ticket merged into one integration branch, which ships as one pull request |
| Map | Research, Prototype, Grilling and Task tickets | A resolution comment holding the answer to its destination and the next steps it leads to, once the user agrees it |

An Implementation ticket with no parent ships as its own pull request.

A map decides and never builds, so it holds no Implementation ticket, and its tickets read the same as tickets with no parent. A Research, Prototype, Grilling or Task ticket resolves the same way inside a map or outside one.

A spec holds no human work, so that its tickets build without anyone present. Manual work that only the human can do, such as creating a secret the code reads or a step after the merge, is a HITL Task with no parent. It blocks the issue that ships the pull request when the code needs it first, and that issue blocks it when it follows the merge.

# Kinds

Each issue that ships a pull request, being a spec or an Implementation ticket with no parent, carries a kind. The kind is the branch type the pull request ships on, one of those `rflow help` lists for `open`, chosen by what the change mainly does. The `prototype` branch type belongs to Prototype tickets.

# Labels

Labels carry the type, session, kind and report route on GitHub. Flows apply them by the names below, and `/rflow:setup` creates every one.

| Label | Carried by |
| --- | --- |
| `type:<type>`, one per row of the Types and Parents tables in lower case, eg `type:implementation` or `type:map` | Every ticket and parent |
| `session:afk`, `session:hitl` | Every ticket |
| `report:bug`, `report:request` | Every Report |
| `kind:<branch type>`, one per branch type `rflow help` lists for `open` except `prototype`, eg `kind:feat` | Every issue that carries a kind |

A flow treats an issue as a map only when it carries `type:map`, since specs published before the parent labels carry no `type:spec`.

# Reports

A Report ticket is an unsubstantiated lead. It says what someone saw or wants, in the reporter's own words, with whatever evidence is already at hand, and nobody has yet confirmed its cause or decided what would resolve it. Any session, person, audit or retro files one for anything outside the work at hand, with no parent. Its `report:bug` label marks a claim of broken behaviour and its `report:request` label marks anything else, recording what the reporter claims rather than a verdict.

A report goes to the repo that owns the fix, so one about rflow's own flows, practices or script goes to the repo that the `repository` field of `package.json` names, at the plugin root that holds this `references/` folder.

A report can hold several leads that the reporter wants decided together, numbered in its body, and every lead in it carries the same report label.

A flow that publishes several picks as Reports splits them by the rule for that flow below. In every Report that holds several picks, each pick is a numbered lead in pick list order, with its evidence under the same number.

- The audit files every pick that claims broken behaviour in one `report:bug` Report and every other pick in one `report:request` Report, since `investigate` diagnoses every lead of a bug Report in one session and `plan` shapes a report with several leads into one spec, so an audit costs at most two sessions.
- The retro files each pick that claims broken behaviour as its own `report:bug` Report, keeping the rule that held before `investigate` took several leads in one session, since only the audit moved to one bug Report. It files the other picks as one `report:request` Report per owning repo, since `plan` shapes a report with several leads into one spec.

The human turns a report into work by naming it to the flow its label routes to, `investigate` for `report:bug` and `plan` for `report:request`. That flow substantiates the report, then either closes it with a comment linking the tickets or spec that resolve it, or closes it as not planned. A report holding several leads closes with its comment once any lead becomes work, naming each lead split off as its own Report and each lead left out and why.
