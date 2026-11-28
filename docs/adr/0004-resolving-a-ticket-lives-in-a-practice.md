# Resolving a Research, Prototype, Grilling or Task ticket lives in a practice

How each of these ticket types resolves lives in the `resolve-ticket` practice, and `wayfinder` calls it, adding the map's bookkeeping only when the ticket's parent carries `type:map`. The tickets stay generic, so the HITL Tasks that `plan` publishes with no parent (ADR 0003) resolve the same way as tickets on a map, and the user types one command, `/rflow:wayfinder <ticket>`, for either.

## Considered Options

- The steps for each type inside `wayfinder`, as upstream keeps them, rejected because a ticket with no parent would have no resolver and a background agent cannot invoke a flow, so AFK work would need a second copy in an agent brief.
- A separate `/rflow:resolve <ticket>` flow, rejected because `wayfinder` would still need the same steps, and the user would have a third command to remember.
- A `rflow:resolver` agent per AFK ticket, rejected because the practices it calls already start their own agents, so the practice runs in the calling session and needs no new agent definition.

## Consequences

- `resolve-ticket` holds the claim, so a ticket with no parent is also safe from concurrent sessions.
- AFK work reaches its agent through `rflow:research`, `rflow:prototype` or one background agent for a Task. An agent may start its own agents, which OpenCode allows only with `experimental.subagent_depth` above 1, so `setup` writes 2.
- A HITL prototype builds in the calling session, since a subagent cannot ask the human, and the human picks its verdict.
