---
name: investigate
description: Diagnose a bug's cause in a docs worktree, then ship the docs and publish the fix as one ticket or a spec with tickets.
argument-hint: <bug report>
disable-model-invocation: true
---

# Investigate

The bug report is `$ARGUMENTS`. Ask for one if it is empty.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md` and `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` if you haven't already.

## Resolving

Resolve every ticket this flow works on through the Skill tool with `rflow:resolve-ticket`, including the bug report when it is a Report, from the moment work on it begins.

## Process

1. Call the Skill tool with `rflow:start`, passing the type `docs` and a short bug title.

2. Call the Skill tool three times, for `rflow:diagnose-bugs`, `rflow:document-domain` and `rflow:document-decisions`, and run the diagnosing phases from Build a feedback loop through Instrument on the bug. The Fix + regression test phase belongs to the implementation that follows the tickets. Commit each glossary term and ADR as it is written, with a message naming the term or decision. Done when the conversation holds all four.
   - the red loop command and its redacted output
   - the minimised repro
   - the hypothesis an Instrument probe confirmed, with the probe's evidence
   - the regression test seam, or the finding that no correct seam exists

3. Remove every `[DEBUG-...]` log and throwaway harness, leaving only domain doc changes in `git status`.

4. Shape the fix as one Implementation ticket when one fresh context can finish it, and as a spec otherwise, carrying the minimised repro, the confirmed hypothesis and the regression test seam. Manual work that only the user can do becomes a HITL Task linked by a blocking edge as the Parents section of tickets.md describes. Done when the user approves the shape, tickets, Tasks and seams.

5. Call the Skill tool with `rflow:finish` to ship the docs. This comes before publishing so that each issue can name the docs pull request.

6. Call the Skill tool with `rflow:write-tickets` to publish every approved issue, then list each one's number and title.
