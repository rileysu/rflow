---
name: resolve-ticket
description: Resolve one issue that closes by a resolution comment rather than a merge, such as a Research, Prototype, Grilling, Task or Report ticket, a map or a Batch. Use when work on such an issue begins, including taking a Report from a Batch, and again when it resolves, waits on the human or is decided not planned.
---

# Resolve Ticket

A ticket is resolved when its resolution comment holds the answer and the issue is closed. The comment is the only home of the answer, so anything that needs it links the ticket rather than copying it. This covers every issue that closes by comment, being every ticket type except Implementation, which resolves by merging, and every parent that `tickets.md` resolves by a comment.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` and `${CLAUDE_PLUGIN_ROOT}/references/commands.md` if you haven't already.

## Human in the loop

A HITL ticket resolves only through the human speaking for themselves. Never answer a grilling question for them, and never pick a prototype variant or decide a report for them. When they are not present, leave a HITL ticket open and unclaimed.

## Claim

Claim the ticket before any work, as Lifecycle in `tickets.md` describes. Run `claim` with `--take` only when the user said in this session to take over the issue that `claim` refused.

```sh
"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" claim '<number>'
```

## Take from a Batch

Given a Batch and the report label of the calling flow, read its open Reports with `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" graph '<batch number>'`, which prints each one's status, assignees and blockers. Take a Report as the Reports section and Lifecycle of `tickets.md` describe, and claim it as Claim describes. When another session wins the claim, take the next one. When open Reports remain but none with the label is free to take, name the command for the Batch from Routing in `tickets.md`, naming which Reports are held, blocked or not in Todo, and stop. A Batch with no open Report resolves as the Reports section of `tickets.md` says, through Record. Done when a Report is claimed, the command is named, or the Batch is closed.

## Waiting

Leave a Report that waits on something only the human can provide as the Reports section of `tickets.md` describes, writing the comment that names what it waits on to a file first.

```sh
"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" release '<number>' '<comment file>'
```

Done when `rflow release` prints `released=<number>`.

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

## Batch

Resolve a Report with `--parent-label 'type:batch'` and `--parent-body-file` naming the Batch's resolution comment, written first from `batch.md` in the templates, so that `rflow resolve` closes the Batch once no Report under it is open, even when another session closed the one before. Then read the Batch's open Reports with `graph` again and report the command that Routing in `tickets.md` gives the Batch, or that the Batch closed. Done when `rflow resolve` succeeds with both flags and the next command or the closing is reported.

## Docs worktree

A HITL session that records glossary terms or ADRs calls the Skill tool with `rflow:start` before writing the first one, passing the type `docs` and the ticket title. Commit any glossary term or ADR that passes its practice's bar, as it is written, so a session cut short keeps its decisions. A session that opened a docs worktree calls the Skill tool with `rflow:finish` before recording or waiting, so the resolution or waiting comment can link the docs pull request and no worktree is left behind.

## Record

Write the resolution comment to a file, following the template in `${CLAUDE_SKILL_DIR}/templates/` named after the issue's type, eg `grilling.md` or `map.md`, `batch.md` for a Batch, or `not-planned.md` for an issue closed as not planned. Link every asset rather than pasting it, and an AFK session adds any new term or decision it surfaced, since only a HITL session records them in a docs worktree.

```sh
"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" resolve [--not-planned] [--parent-label 'type:batch' --parent-body-file '<Batch comment file>'] '<number>' '<comment file>'
```

Done when the ticket is closed and its one-line answer is reported.
