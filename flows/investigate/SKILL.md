---
name: investigate
description: Diagnose one bug Report, or one open Report of a Batch, in a docs worktree, then ship the docs and publish the fix as one ticket or a spec with tickets, and resolve the Report.
argument-hint: <bug report or batch number>
disable-model-invocation: true
---

# Investigate

The argument is `$ARGUMENTS`, either a bug Report's number or a Batch's number. Ask for one if it is empty. Given a Batch, list its open Reports with `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" graph '<batch number>'`, and ask the user which one to take. Done when one bug Report is chosen.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md`, `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` and `${CLAUDE_PLUGIN_ROOT}/references/commands.md` if you haven't already.

## Finding

Investigate works exactly one finding in this session. Read the issue with `gh issue view '<number>' --json title,body,labels`.

The finding is the bug Report itself. Investigate's diagnosis of that finding is complete when it reaches the fix, or when it shows no broken behaviour.

## Resolving

Resolve a bug Report through the Skill tool with `rflow:resolve-ticket` from the moment work on it begins.

## Process

1. Call the Skill tool with `rflow:start`, passing the type `docs` and a short bug title. Done when `rflow status` prints the worktree's branch.

2. Call the Skill tool three times, for `rflow:diagnose-bugs`, `rflow:document-domain` and `rflow:document-decisions`, and run the diagnosing phases from Build a feedback loop through Instrument on the finding. The Fix + regression test phase belongs to the implementation that follows the tickets. Commit each glossary term and ADR as it is written, with a message naming the term or decision. When the finding waits on something only the user can provide, report what it waits on and stop here, so the session neither ships nor publishes, and the Report stays open for a later session. Done when the finding holds all four in the conversation, shows no broken behaviour with the evidence that showed it, or waits on something only the user can provide.
   - the red loop command and its redacted output
   - the minimised repro
   - the hypothesis an Instrument probe confirmed, with the probe's evidence
   - the regression test seam, or the finding that no correct seam exists

3. Remove every `[DEBUG-...]` log and throwaway harness. Done when `git status` shows only domain doc changes.

4. Shape the fix as one Implementation ticket when one fresh context can finish it, and as a spec otherwise. The fix carries its own minimised repro, confirmed hypothesis and regression test seam. Manual work that only the user can do becomes a HITL Task linked by a blocking edge as the Parents section of tickets.md describes. Done when the user approves the shape, tickets, Tasks and seams, or agrees that the finding needs no work.

5. Call the Skill tool with `rflow:finish` to ship the docs. This comes before publishing so that each issue can name the docs pull request. Done when `rflow:finish` reports the docs pull request or that it shipped nothing.

6. Call the Skill tool with `rflow:write-tickets` to publish every approved issue. Done when every published issue is listed with its number and title, or when the user agreed that the finding needs no work and nothing is published.

7. Call the Skill tool with `rflow:resolve-ticket` to resolve the bug Report. Done when `rflow:resolve-ticket` reports the Report resolved.
