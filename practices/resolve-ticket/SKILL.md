---
name: resolve-ticket
description: Resolve one issue that closes by a resolution comment rather than a merge, such as a Research, Prototype, Grilling, Task or Report ticket or a map, or one line of a Batch. Use when work on such an issue begins, so that it is claimed, and again when it resolves or is decided not planned.
---

# Resolve Ticket

A ticket is resolved when its resolution comment holds the answer and the issue is closed. The comment is the only home of the answer, so anything that needs it links the ticket rather than copying it. This covers every issue that closes by comment, being every ticket type except Implementation, which resolves by merging, and every parent that `tickets.md` resolves by a comment. A Batch closes by comment too, once each of its lines is ticked.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` and `${CLAUDE_PLUGIN_ROOT}/references/commands.md` if you haven't already.

## Human in the loop

A HITL ticket resolves only through the human speaking for themselves. Never answer a grilling question for them, and never pick a prototype variant or decide a report for them. When they are not present, leave a HITL ticket open and unclaimed.

## Claim

Claim the ticket before any work, so a session under another gh login skips it. The assignee is the claim.

```sh
"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" claim '<number>'
```

## Resolution by type

| Type | Session | How it resolves |
| --- | --- | --- |
| Grilling | HITL | Call the Skill tool three times, for `rflow:grilling`, `rflow:document-domain` and `rflow:document-decisions`, until the human agrees each criterion under Settled when holds |
| Prototype | Either | Call the Skill tool with `rflow:prototype`, passing the question, context, criteria and session. Its verdict names the pushed prototype branch. A HITL prototype that surfaced terms or decisions then records them in a docs worktree |
| Research | AFK | Call the Skill tool with `rflow:research`, passing the question, context and scope, and asking for research notes that open with a one-line gist and return here rather than into the repo |
| Task | AFK | Start one background Agent call briefed with the Work, Steps and Records, which does the work and reports the Records |
| Task | HITL | Give the human the Steps as a checklist, and collect the Records once they say it is done |
| Report | HITL | The published issues made from it, or the human's decision that it is not planned |
| Map | HITL | The human's agreement to its answer and next steps |

## Batch lines

A Batch is never claimed, since each of its lines is one session's work and the other lines stay open to other sessions. A flow resolves a line by ticking it, replacing its `- [ ]` with `- [x]` and adding either the link to the ticket or spec it became or the reason it needs no work. Find the line by its place among the Batch's checklist lines, counting ticked ones.

Edit the body through `gh` as `references/commands.md` describes for free text, writing the body to a file outside the repo, editing that line, then sending the file back.

```sh
gh issue view '<batch number>' --json body --jq .body > '<body file>'
gh issue edit '<batch number>' --body-file '<body file>'
```

When the tick leaves no line unticked, resolve the Batch with `batch.md` from the templates, as Record describes, naming each issue published from its lines. Done when the line reads `- [x]` with its link or reason, and the Batch is closed once no line is open.

## Docs worktree

A HITL session that records glossary terms or ADRs calls the Skill tool with `rflow:start` before writing the first one, passing the type `docs` and the ticket title. Commit each glossary term and ADR as it is written, so a session cut short keeps its decisions. A session that opened a docs worktree calls the Skill tool with `rflow:finish` before recording, so the resolution comment can link the docs pull request and no worktree is left behind.

## Record

Write the resolution comment to a file, following the template in `${CLAUDE_SKILL_DIR}/templates/` named after the issue's type, eg `grilling.md` or `map.md`, `batch.md` for a Batch, or `not-planned.md` for an issue closed as not planned. Link every asset rather than pasting it, and an AFK session adds any new term or decision it surfaced, since only a HITL session records them in a docs worktree.

```sh
"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" resolve [--not-planned] '<number>' '<comment file>'
```

Done when the ticket is closed and its one-line answer is reported.
