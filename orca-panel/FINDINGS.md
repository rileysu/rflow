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
