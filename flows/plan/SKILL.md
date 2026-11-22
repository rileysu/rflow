---
name: plan
description: Plan a topic in a docs worktree by grilling it to a shared understanding, recording glossary terms and ADRs, then publish it as a spec with tickets or as one ticket, and finish.
argument-hint: <idea | file path | issue number or URL>
disable-model-invocation: true
---

# Plan

Planning turns a topic into one unit of work on GitHub, either a spec holding its Implementation tickets or one Implementation ticket with no parent. Every decision is settled before anything is published, so whoever implements the work starts from decisions rather than questions.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md` and `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` if you haven't already.

## Topic

The topic is `$ARGUMENTS`. Ask for one if it is empty. It can be an idea, a file, a link or an issue, so read it in the way its form needs. Read an issue with `gh issue view '<number>' --json title,body`, with the number cut down to digits.

## Reports

Anything worth keeping that falls outside the topic can become a Report. Offer one when it comes up, and publish it with `rflow:write-tickets` once the user agrees.

When the topic is itself a Report, close it once planning ends with a comment that links what was published, or that gives the reason when planning decided against the work.

```sh
"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" resolve [--not-planned] '<report number>' '<comment file>'
```

## Process

1. Open the worktree.

   ```sh
   "${CLAUDE_PLUGIN_ROOT}/scripts/rflow" open docs '<short topic title in letters, digits and spaces>'
   ```

   Call EnterWorktree with `path` set to the printed path, and report the path. Then run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" status`, which succeeds only inside the worktree. When either step fails, report the message and stop.

2. Call the Skill tool three times, for `rflow:grilling`, `rflow:document-domain` and `rflow:document-decisions`, and grill the topic. Commit each glossary term and ADR as it is written, so a session cut short still keeps its decisions. Done when the user confirms a shared understanding.

3. Shape the work as a spec when it needs more than one fresh context, and as one ticket otherwise. Tickets in a spec are tracer bullets, or expand-contract steps for a wide refactor, and test seams sit as high and as few as possible. Done when the user approves the shape, tickets and seams.

4. Call the Skill tool with `rflow:finish` to ship the docs. This comes before publishing so that each issue can name the docs pull request.

5. Call the Skill tool with `rflow:write-tickets` to publish every approved issue, then list each one's number and title.
