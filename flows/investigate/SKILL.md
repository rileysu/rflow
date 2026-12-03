---
name: investigate
description: Diagnose the cause of each lead in a bug report in a docs worktree, then ship the docs and publish the fixes as one ticket or a spec with tickets.
argument-hint: <bug report>
disable-model-invocation: true
---

# Investigate

The bug report is `$ARGUMENTS`. Ask for one if it is empty.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md` and `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` if you haven't already.

## Leads

A bug report holds one lead, or several numbered leads as the Reports section of tickets.md describes. Investigate diagnoses every lead in turn in this one session and shapes the fixes of several leads as one spec, so a report costs one session and the fixes that share code are planned together.

A lead outgrows the session when finishing its diagnosis would leave too little context for the leads after it, or when it waits on something only the user can provide later. Such a lead is split off as its own bug Report carrying its evidence so far, with the reason told to the user, so the leads that remain still reach a fix.

A lead whose diagnosis shows no broken behaviour has no fix to shape, so it is left out with the evidence that showed it, and the Left out section of the report's resolution comment names it with that evidence.

## Resolving

Resolve every ticket this flow works on through the Skill tool with `rflow:resolve-ticket`, including the bug report when it is a Report, from the moment work on it begins.

## Process

1. Call the Skill tool with `rflow:start`, passing the type `docs` and a short bug title. Done when `rflow status` prints the worktree's branch.

2. Call the Skill tool three times, for `rflow:diagnose-bugs`, `rflow:document-domain` and `rflow:document-decisions`, and run the diagnosing phases from Build a feedback loop through Instrument on each lead in turn. The Fix + regression test phase belongs to the implementation that follows the tickets. Commit each glossary term and ADR as it is written, with a message naming the term or decision. Done when each lead holds all four in the conversation, is split off, or is left out with the evidence that showed no broken behaviour.
   - the red loop command and its redacted output
   - the minimised repro
   - the hypothesis an Instrument probe confirmed, with the probe's evidence
   - the regression test seam, or the finding that no correct seam exists

3. Remove every `[DEBUG-...]` log and throwaway harness. Done when `git status` shows only domain doc changes.

4. Shape the fix of a report with one lead as one Implementation ticket when one fresh context can finish it, and as a spec otherwise, and the fixes of a report with several leads as Leads describes. Each fix carries its own minimised repro, confirmed hypothesis and regression test seam. Manual work that only the user can do becomes a HITL Task linked by a blocking edge as the Parents section of tickets.md describes. Done when the user approves the shape, tickets, Tasks, seams, each lead split off and each lead left out.

5. Call the Skill tool with `rflow:finish` to ship the docs. This comes before publishing so that each issue can name the docs pull request. Done when `rflow:finish` reports the docs pull request or that it shipped nothing.

6. Call the Skill tool with `rflow:write-tickets` to publish every approved issue, including the bug Report of each lead split off. Done when every published issue, including each split-off bug Report, is listed with its number and title.
