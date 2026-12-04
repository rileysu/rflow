---
name: implement
description: Implement an Implementation ticket, or every ticket of a spec, on one worktree through rflow:develop, review it until nothing blocks, then finish with a pull request.
argument-hint: <ticket or spec issue number or URL>
disable-model-invocation: true
---

<!-- Adapted from mattpocock/skills skills/engineering/implement/SKILL.md and skills/engineering/implement-spec/SKILL.md at 49dd158 (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow merges the two into one flow, adds the worktree, builds through rflow:develop, which opens each parallel developer's worktree with rflow open and merges it back, in place of implementer subagents with `isolation: worktree` and a merger subagent, drops the exploration subagent, adds the commit and merge trailers and a bounded review loop, which also fixes fixable findings and asks the user which leftover findings to fix, in place of the single review, and rflow:finish takes over the pull request and resolving the tickets. -->

# Implement

The reference is `$ARGUMENTS`, an issue number or URL. Ask for one if it is empty. It reaches the shell as its issue number.

This flow ships one issue as one pull request of code. Read `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` for which issues ship one, what they hold and their kind, and `${CLAUDE_PLUGIN_ROOT}/references/commands.md` for how to call `rflow` and `gh`.

1. Read the issue with `gh issue view '<number>'` and its open tickets with `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" graph '<number>'`, and state its title. When it ships no pull request of its own, stop and name the issue that ships it, or `/rflow:plan <map>` for a map labelled `type:map`. For a Batch labelled `type:batch`, stop and name the command for each of its open Reports from `graph`, being `/rflow:investigate <report>` for `report:bug` and `/rflow:plan <report>` for `report:request`, each to run in a fresh session. Done when the issue ships its own pull request.

2. Call the Skill tool with `rflow:start`, passing the issue's kind cut down to letters as the type and the issue title.

3. Call the Skill tool with `rflow:develop` to build the work items on this worktree's branch. The work items are the ticket, or the spec's open tickets that `graph` printed, with their open blockers as the blocking edges between them and the spec as the source of their seams. Each work item carries the trailer `Ticket: #<number>`, and a spec's tickets also carry `Spec: #<number>`, so that `rflow:finish` resolves them. Done when `rflow:develop` reports every work item.

4. Call the Skill tool with `rflow:review-code` to review this worktree's branch since the `base` branch that `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" status` prints, against the issue and its tickets. A finding blocks when it is a hard violation of a documented standard, a spec line the branch misses, rated Blocker, or picked by the user in step 5. A finding that does not block and has a `Fix` is fixable. Give each round's blocking and fixable findings to one subagent working in this worktree to fix and commit, then review again. The subagent skips any `Fix` that would undo a spec line, and a finding it skipped no longer counts as fixable. Done when a review leaves nothing that blocks or is fixable, or after three rounds.

5. Before shipping, show the user each finding the rounds fixed on one line. Then number each finding the latest review left unfixed, marking those that still block, and ask which numbers to fix. Take the picked findings back to step 4 for the rounds that remain, or for one round beyond three when none remain. After that round, show the lists without asking. Done when nothing is left unfixed, the user picks no numbers, or you have shown the lists after the round beyond three.

6. Call the Skill tool with `rflow:finish` to ship the branch.
