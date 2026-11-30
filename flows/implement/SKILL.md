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

1. Read the issue with `gh issue view '<number>'` and its open tickets with `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" graph '<number>'`, and state its title. When it ships no pull request of its own, stop and name the issue that ships it, or `/rflow:plan <map>` for a map labelled `type:map`. Done when the issue ships its own pull request.

2. Call the Skill tool with `rflow:start`, passing the issue's kind cut down to letters as the type and the issue title.

3. Call the Skill tool with `rflow:develop` to build the work items on this worktree's branch. The work items are the ticket, or the spec's open tickets that `graph` printed, with their open blockers as the blocking edges between them and the spec as the source of their seams. Each work item carries the trailer `Ticket: #<number>`, and a spec's tickets also carry `Spec: #<number>`, so that `rflow:finish` resolves them. Done when `rflow:develop` reports every work item.

4. Call the Skill tool with `rflow:review-code` to review this worktree's branch since the `base` branch that `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" status` prints, against the issue and its tickets. A finding blocks when it is a hard violation of a documented standard, a spec line the branch misses, rated Blocker, or picked by the user in step 5. A finding that does not block and has a `Fix` is fixable, since its one obvious change needs no one's judgement. Fix the blocking and fixable findings in rounds, at most three in all. Each round gives them to one subagent working in this worktree, which fixes and commits them, and skips any `Fix` that would undo a spec line so that its finding stays unfixed. Review again after every round that applied a fix. Done when nothing blocks and no fixable finding is left but those whose `Fix` was skipped, when the last round allowed leaves nothing blocking but some fixable findings unfixed, which then count as neither fixed nor blocking, or when the last round allowed still blocks and you have shown the user those findings and the findings neither fixed nor blocking, and asked how to proceed.

5. Before shipping, show the user each finding the rounds fixed on one line, so they see what changed without them. Then number each finding of the latest review that was neither fixed nor blocking and ask which numbers to fix. Return to step 4 with the picked findings for the rounds that remain, or for exactly one more round when none remain. That one more round runs at most once, so after it this step shows both lists without asking. Done when the user picks no numbers, when no finding is left that was neither fixed nor blocking, or when you have shown both lists after the one more round.

6. Call the Skill tool with `rflow:finish` to ship the branch.
