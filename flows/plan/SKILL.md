---
name: plan
description: Plan work already decided in a docs worktree by grilling how to build it, recording glossary terms and ADRs, then publish it as a spec with tickets or as one ticket, and finish.
argument-hint: <what to build | file path | issue | batch and finding number>
disable-model-invocation: true
---

# Plan

Planning turns work already decided into one unit of work on GitHub, either a spec holding its Implementation tickets or one Implementation ticket with no parent. Using provided information as a basis, plan's grill settles how, so whoever implements the work starts from decisions rather than questions.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md`, `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` and `${CLAUDE_PLUGIN_ROOT}/references/commands.md` if you haven't already.

## Topic

The topic is `$ARGUMENTS`. Ask for one if it is empty. It names what to build and can be a description, a file, a link, an issue, or a Batch and a finding number, so read it in the way its form needs. Read an issue with `gh issue view '<number>' --json title,body,labels`.

A Batch and a finding number plan that one finding and nothing else, so that no finding's context reaches another. A Batch with no finding number lists its unticked lines and asks the user for one. The finding number is the line's place among the Batch's checklist lines, counting ticked ones.

## Reports

Anything worth keeping that falls outside the topic can become a Report. Offer one when it comes up, and publish it with `rflow:write-tickets` once the user agrees.

## Resolving

Resolve every ticket this flow works on through the Skill tool with `rflow:resolve-ticket`, including the topic when it is a Report, from the moment work on it begins. A Batch is not claimed, since its other lines stay open. The topic's Batch line is resolved through `rflow:resolve-ticket` once its work is published, or once the grill shows it needs no work.

## Process

1. Call the Skill tool with `rflow:start`, passing the type `docs` and a short topic title.

2. Call the Skill tool three times, for `rflow:grilling`, `rflow:document-domain` and `rflow:document-decisions`, and grill the topic. Commit each glossary term and ADR as it is written, so a session cut short still keeps its decisions. Plan builds toward an outcome the user has already settled, so when the grill shows the outcome itself is still undecided, tell the user the topic has no settled outcome for plan to build toward, call the Skill tool with `rflow:finish` and stop. Done when the user confirms a shared understanding.

3. Shape the work as a spec when it needs more than one fresh context, and as one ticket otherwise. Tickets in a spec are tracer bullets, or expand-contract steps for a wide refactor, and test seams sit as high and as few as possible. Manual work that only the user can do, before the code or after the merge, becomes a HITL Task linked by a blocking edge as the Parents section of tickets.md describes, since a spec holds no human work. Done when the user approves the shape, tickets, Tasks and seams.

4. Call the Skill tool with `rflow:finish` to ship the docs. This comes before publishing so that each issue can name the docs pull request.

5. Call the Skill tool with `rflow:write-tickets` to publish every approved issue, then list each one's number and title.

6. Resolve the topic when it is a Batch line, as Resolving describes, ticking the line with a link to the spec or ticket that resolves it or with the reason it needs no work. Done when the line reads `- [x]`, and the Batch is closed once no line is open.
