---
name: investigate
description: Diagnose one bug Report, or the next open bug Report of a Batch, in a docs worktree, then ship the docs and publish the fix as one ticket or a spec with tickets, and resolve the Report.
argument-hint: <bug report or batch number>
disable-model-invocation: true
---

# Investigate

The argument is `$ARGUMENTS`, either a bug Report's number or a Batch's number. Ask for one if it is empty. Given a Batch, call the Skill tool with `rflow:resolve-ticket` to take a Report from it, passing the label `report:bug`, and stop when it closes the Batch or names another command instead. Given a Report that Routing in `tickets.md` sends elsewhere, name that command and stop before claiming it or opening a worktree. Done when one bug Report is claimed, or you have stopped with the Batch closed or a command named.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md`, `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` and `${CLAUDE_PLUGIN_ROOT}/references/commands.md` if you haven't already.

## Finding

The finding is the chosen bug Report. Read it with `gh issue view '<number>' --json title,body,labels`.

## Resolving

Resolve a bug Report through the Skill tool with `rflow:resolve-ticket` from the moment work on it begins.

## Process

1. Call the Skill tool with `rflow:start`, passing the type `docs` and a short bug title. Done when `rflow status` prints the worktree's branch.

2. Call the Skill tool three times, for `rflow:diagnose-bugs`, `rflow:document-domain` and `rflow:document-decisions`, and run the diagnosing phases from Build a feedback loop through Instrument on the finding. The Fix + regression test phase belongs to the implementation that follows the tickets. Commit any glossary term or ADR that passes its practice's bar, as it is written, with a message naming the term or decision. When the finding waits on something only the user can provide, call the Skill tool with `rflow:finish` to ship the terms and decisions already committed, then call the Skill tool with `rflow:resolve-ticket` to leave the Report waiting, and stop. Done when the finding holds all four in the conversation, shows no broken behaviour with the evidence that showed it, or waits on something only the user can provide and `rflow:resolve-ticket` has left the Report waiting.
   - the red loop command and its redacted output
   - the minimised repro
   - the hypothesis an Instrument probe confirmed, with the probe's evidence
   - the regression test seam, or the finding that no correct seam exists

3. Remove every `[DEBUG-...]` log and throwaway harness. Done when `git status` shows only domain doc changes.

4. Shape the fix as one Implementation ticket when one fresh context can finish it, and as a spec otherwise. The fix carries its own minimised repro, confirmed hypothesis and regression test seam. Manual work that only the user can do becomes a HITL Task linked by a blocking edge as the Parents section of tickets.md describes. Done when the user approves the shape, tickets, Tasks and seams, or agrees that the finding needs no work.

5. Call the Skill tool with `rflow:finish` to ship the docs. This comes before publishing so that each issue can name the docs pull request. Done when `rflow:finish` reports the docs pull request or that it shipped nothing.

6. Call the Skill tool with `rflow:write-tickets` to publish every approved issue. Done when every published issue is listed with its number and title, or when the user agreed that the finding needs no work and nothing is published.

7. Call the Skill tool with `rflow:resolve-ticket` to resolve the bug Report. Done when `rflow:resolve-ticket` reports the Report resolved, and you have relayed the command it names for the Batch's next Report, or that the Batch closed, telling the user to run the command in a fresh session.
