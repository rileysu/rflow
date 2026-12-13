---
name: plan
description: Plan work already decided in a docs worktree by grilling how to build it, recording any lasting glossary terms and ADRs, then publish it as a spec with tickets or as one ticket, or publish nothing when it needs no work, and finish.
argument-hint: <what to build | file path | issue | batch number>
disable-model-invocation: true
---

# Plan

Planning turns work already decided into one unit of work on GitHub, either a spec holding its Implementation tickets or one Implementation ticket with no parent, unless the user agrees the topic needs no work. Using provided information as a basis, plan's grill settles how, so whoever implements the work starts from decisions rather than questions.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md`, `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` and `${CLAUDE_PLUGIN_ROOT}/references/commands.md` if you haven't already.

## Topic

The topic is `$ARGUMENTS`. Ask for one if it is empty. It names what to build and can be a description, a file, a link, an issue, or a Batch's number, so read it in the way its form needs. Read an issue with `gh issue view '<number>' --json title,body,labels`.

Given a Batch's number, call the Skill tool with `rflow:resolve-ticket` to take a Report from it as the topic, passing the label `report:request`, and stop when it closes the Batch or names another command instead. Given a Report that Routing in `tickets.md` sends elsewhere, name that command and stop before claiming it or opening a worktree.

## Reports

Anything worth keeping that falls outside the topic can become a Report. Offer one when it comes up, and publish it with `rflow:write-tickets` once the user agrees.

## Resolving

Resolve every ticket this flow works on through the Skill tool with `rflow:resolve-ticket`, including the topic when it is a Report, from the moment work on it begins.

## Process

1. Call the Skill tool with `rflow:start`, passing the type `docs` and a short topic title.

2. Call the Skill tool three times, for `rflow:grilling`, `rflow:document-domain` and `rflow:document-decisions`, and grill the topic. Commit any glossary term or ADR that passes its practice's bar, as it is written, so a session cut short still keeps its decisions. Plan builds toward an outcome the user has already settled, so when the grill shows the outcome itself is still undecided, tell the user the topic has no settled outcome for plan to build toward, call the Skill tool with `rflow:finish`, then, when the topic is a Report, call the Skill tool with `rflow:resolve-ticket` to leave it waiting on that decision, and stop. Done when the user confirms a shared understanding, or the outcome is undecided, `rflow:finish` has reported, and a Report topic is left waiting.

3. Shape the work as a spec when it needs more than one fresh context, and as one ticket otherwise. Tickets in a spec are tracer bullets, or expand-contract steps for a wide refactor, and test seams sit as high and as few as possible. Manual work that only the user can do, before the code or after the merge, becomes a HITL Task linked by a blocking edge as the Parents section of tickets.md describes, since a spec holds no human work. Done when the user approves the shape, tickets, Tasks and seams, or agrees that the topic needs no work.

4. Call the Skill tool with `rflow:finish` to ship the docs. This comes before publishing so that each issue can name the docs pull request.

5. Call the Skill tool with `rflow:write-tickets` to publish every approved issue. Done when every published issue is listed with its number and title, or when the user agreed that the topic needs no work and nothing is published.

6. Call the Skill tool with `rflow:resolve-ticket` to resolve the topic when it is a Report. Done when `rflow:resolve-ticket` reports the topic resolved, and you have relayed the command it names for the Batch's next Report, or that the Batch closed, telling the user to run the command in a fresh session, or the topic is not a Report.
