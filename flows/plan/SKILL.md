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

The topic is `$ARGUMENTS`. Ask for one if it is empty. It can be an idea, a file, a link or an issue, so read it in the way its form needs. Read an issue with `gh issue view '<number>' --json title,body,labels`, with the number cut down to digits. Read a map, labelled `type:map`, through its body and the resolution comments its Decisions so far links, so the grilling asks only what those decisions leave open.

## Reports

Anything worth keeping that falls outside the topic can become a Report. Offer one when it comes up, and publish it with `rflow:write-tickets` once the user agrees.

## Closing the topic

When the topic is itself a Report or a map, close it once planning ends with a comment that links what was published, or that gives the reason when planning decided against the work.

```sh
"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" resolve [--not-planned] '<topic number>' '<comment file>'
```

## Process

1. Open the worktree.

   ```sh
   "${CLAUDE_PLUGIN_ROOT}/scripts/rflow" open docs '<short topic title in letters, digits and spaces>'
   ```

   Call EnterWorktree with `path` set to the printed path, and report the path. Then run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" status`, which succeeds only inside the worktree. When either step fails, report the message and stop.

2. Call the Skill tool three times, for `rflow:grilling`, `rflow:document-domain` and `rflow:document-decisions`, and grill the topic. Commit each glossary term and ADR as it is written, so a session cut short still keeps its decisions. When the grilling shows the topic needs more than one session of deciding, call the Skill tool with `rflow:finish` and tell the user to type `/rflow:wayfinder <topic>`. Done when the user confirms a shared understanding.

3. Shape the work as a spec when it needs more than one fresh context, and as one ticket otherwise. Tickets in a spec are tracer bullets, or expand-contract steps for a wide refactor, and test seams sit as high and as few as possible. Manual work that only the user can do, before the code or after the merge, becomes a HITL Task linked by a blocking edge as the Parents section of tickets.md describes, since a spec holds no human work. Done when the user approves the shape, tickets, Tasks and seams.

4. Call the Skill tool with `rflow:finish` to ship the docs. This comes before publishing so that each issue can name the docs pull request.

5. Call the Skill tool with `rflow:write-tickets` to publish every approved issue, then list each one's number and title.
