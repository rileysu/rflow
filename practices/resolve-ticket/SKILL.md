---
name: resolve-ticket
description: Resolve one Research, Prototype, Grilling or Task ticket, with or without a map. Use only when a flow names such a ticket to resolve.
---

# Resolve Ticket

A ticket is resolved when its resolution comment holds the answer and the issue is closed. The comment is the only home of the answer, so a map or spec that needs it links the ticket rather than copying it. The ticket's labels say its type and session, and its body says what settles it.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md` and `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` if you haven't already.

## Human in the loop

A HITL ticket resolves only through the human speaking for themselves. Never answer a grilling question for them, and never pick a prototype variant for them. When they are not present, leave a HITL ticket open and unclaimed.

## Claim

Assign the ticket before any work, so a concurrent session skips it. The assignee is the claim, and a ticket already assigned to someone else is left alone.

```sh
gh issue edit '<number>' --add-assignee @me
```

## Resolution by type

| Type | Session | How it resolves |
| --- | --- | --- |
| Grilling | HITL | In a docs worktree, call the Skill tool three times, for `rflow:grilling`, `rflow:document-domain` and `rflow:document-decisions`, until the human agrees each criterion under Settled when holds |
| Prototype | Either | Call the Skill tool with `rflow:prototype`, passing the question, context, criteria and session. Its verdict names the pushed prototype branch. A HITL prototype that surfaced terms or decisions then records them in a docs worktree |
| Research | AFK | Call the Skill tool with `rflow:research`, passing the question, context and scope, and asking for research notes that open with a one-line gist and come back to this session rather than into the repo |
| Task | AFK | Start one background Agent call briefed with the Work, Steps and Records, which does the work and reports the Records |
| Task | HITL | Give the human the Steps as a checklist, and collect the Records once they say it is done |

AFK work runs in the background, so the caller can resolve a HITL ticket while it runs. Each AFK ticket is recorded once its report arrives.

## Docs worktree

A HITL session that records glossary terms or ADRs opens a docs worktree from the main checkout, titled after the ticket.

```sh
"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" open docs '<ticket title in letters, digits and spaces>'
```

Call EnterWorktree with `path` set to the printed path, and report the path. Then run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" status`, which succeeds only inside the worktree. When either step fails, report the message and stop. Commit each glossary term and ADR as it is written, so a session cut short keeps its decisions. Call the Skill tool with `rflow:finish` before recording, so the resolution comment can link the docs pull request.

## Record

Write the resolution comment to a file outside the repo. It opens with the answer in one line, then holds what settled it and links every asset rather than pasting it, such as the docs pull request or the prototype branch at `https://github.com/<owner>/<repo>/tree/<branch>`. A Research ticket's comment is its research notes with their citations, a Task's comment holds its Records, and a session with no docs worktree adds any new term or decision it surfaced.

```sh
"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" resolve '<number>' '<comment file>'
```

Done when the ticket is closed and its one-line answer is reported to the caller.
