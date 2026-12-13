# Prototype findings

Question: can an Orca `trusted-worker` run `gh` and `git` through `child_process` and render an rflow implement run live in a TSX components panel?

Answer: yes.

| Check | Result |
| --- | --- |
| `node:child_process` `execFile` in the worker | Works, no Orca restriction |
| `gh` on the worker's PATH | Not assumed, so the worker resolves `/opt/homebrew/bin/gh` |
| One GraphQL call for spec, tickets, assignees, blockers, PRs and checks | 785 to 852 ms |
| `git worktree list`, trailer log and rev-list counts | 55 to 90 ms |
| Poll interval in the worker, pushed to the panel by `orca.panels.post` | 15.0 s between reads |
| Stages seen on a live run (minecraft-mod-rflow-test #59) | integrated, building, blocked |
| Orca lists rflow worktrees as workspaces | Yes, so agent status can map to a ticket's branch |
| Agent status of the implement session | Reported on the Orca workspace that holds the terminal, not the rflow worktree it moved into |
| Approval | One prompt for `trusted-worker`, `storage:own` and `workspace:read` |
| Lines of code | worker 224, panel 165, protocol 59 |

Gaps a real version needs to close:

1. A blocker merged into the implement branch still counts as open on GitHub, so #62 shows `blocked` by #60 although #60 is integrated. Treat a blocker with a `Ticket:` trailer on the implement branch as met.
2. The implement session's Orca workspace has no link to its spec. `orca reference add` could attach the issue URL when `rflow:start` runs, and `orca reference find` would map it back.
3. The flow step (develop, review round, fix pass) is still invisible, which option B covers.
4. `workspace.list` reported `0 terminals` for a workspace whose agent was `working`.

![spec 59](shots/spec-59.png)

## Ticket graph panel

`panel/graph.html` is a plain HTML panel with no library, since a panel has no network. It asks the same worker through `orca.plugin.request` and redraws on each `board.changed` post.

| Part | How |
| --- | --- |
| Layers | Each ticket sits one row below its deepest blocker, so every edge points down |
| Order in a row | Mean position of its blockers, then issue number |
| Adjacent rows | Bezier curve from the bottom of the blocker to the top of the ticket |
| Edges that skip a row | Run down a side lane at the right, so no node hides them |
| Met blocker (done, integrated, in PR, dropped) | Solid edge in the blocker's stage color |
| Unmet blocker | Gray dashed edge |
| Edge into a building ticket | Animated dashes |
| Click a node | Opens the issue through `shell.openExternal`, which asks the person first |

![graph of spec 59](shots/graph-59.png)
