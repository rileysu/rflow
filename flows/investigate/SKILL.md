---
name: investigate
description: Diagnose one finding of a bug report or a Batch in a docs worktree, then ship the docs and publish the fix as one ticket or a spec with tickets, ticking the finding's line in the Batch.
argument-hint: <bug report | batch and finding number>
disable-model-invocation: true
---

# Investigate

The argument is `$ARGUMENTS`, either a bug Report's number or a Batch's number and a finding number. Ask for one if it is empty.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md`, `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` and `${CLAUDE_PLUGIN_ROOT}/references/commands.md` if you haven't already.

## Finding

Investigate works exactly one finding in this session, so that no finding's context reaches another. A Batch with no finding number lists its unticked lines, read with `gh issue view '<number>' --json title,body`, and asks the user for one. The finding number is the line's place among the Batch's checklist lines, counting ticked ones.

A bug Report holds one finding, so it is the finding itself. Investigate's diagnosis of that finding is complete when it reaches the fix, or when it shows no broken behaviour and the line or Report resolves with the reason.

## Resolving

Resolve a bug Report through the Skill tool with `rflow:resolve-ticket` from the moment work on it begins. A Batch is not claimed, since its other lines stay open. Resolve the Batch's finding line through `rflow:resolve-ticket` once its work is published, or once the diagnosis shows it needs no work.

## Process

1. Call the Skill tool with `rflow:start`, passing the type `docs` and a short bug title. Done when `rflow status` prints the worktree's branch.

2. Call the Skill tool three times, for `rflow:diagnose-bugs`, `rflow:document-domain` and `rflow:document-decisions`, and run the diagnosing phases from Build a feedback loop through Instrument on the finding. The Fix + regression test phase belongs to the implementation that follows the tickets. Commit each glossary term and ADR as it is written, with a message naming the term or decision. Done when the finding holds all four in the conversation, or shows no broken behaviour with the evidence that showed it.
   - the red loop command and its redacted output
   - the minimised repro
   - the hypothesis an Instrument probe confirmed, with the probe's evidence
   - the regression test seam, or the finding that no correct seam exists

3. Remove every `[DEBUG-...]` log and throwaway harness. Done when `git status` shows only domain doc changes.

4. Shape the fix as one Implementation ticket when one fresh context can finish it, and as a spec otherwise. The fix carries its own minimised repro, confirmed hypothesis and regression test seam. Manual work that only the user can do becomes a HITL Task linked by a blocking edge as the Parents section of tickets.md describes. Done when the user approves the shape, tickets, Tasks and seams, or agrees that the finding needs no work.

5. Call the Skill tool with `rflow:finish` to ship the docs. This comes before publishing so that each issue can name the docs pull request. Done when `rflow:finish` reports the docs pull request or that it shipped nothing.

6. Call the Skill tool with `rflow:write-tickets` to publish every approved issue. Done when every published issue is listed with its number and title.

7. Resolve the finding as Resolving describes, ticking the Batch line with a link to the published issue or the reason, or resolving the bug Report with the same. Done when the line or Report is resolved and the Batch is open or closed as its last line dictates.
