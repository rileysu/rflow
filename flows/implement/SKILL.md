---
name: implement
description: Implement an Implementation ticket, or every ticket of a spec, on one worktree through rflow:develop, review it in at most two review rounds, then finish with a pull request.
argument-hint: <ticket or spec issue number or URL>
disable-model-invocation: true
---

<!-- Adapted from mattpocock/skills skills/engineering/implement/SKILL.md and skills/engineering/implement-spec/SKILL.md at 49dd158 (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow merges the two into one flow, adds the worktree, builds through rflow:develop, which opens each parallel developer's worktree with rflow open and merges it back, in place of implementer subagents with `isolation: worktree` and a merger subagent, drops the exploration subagent, adds the commit and merge trailers and a review loop of two review rounds, whose second round reviews only the first round's fix commits and whose fixer confirms each finding against its evidence, which also fixes fixable findings and asks the user which leftover findings to fix, in place of the single review, and rflow:finish takes over the pull request and resolving the tickets. -->

# Implement

The reference is `$ARGUMENTS`, an issue number or URL. Ask for one if it is empty. It reaches the shell as its issue number.

This flow ships one issue as one pull request of code. Read `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` for which issues ship one, what they hold and their kind, and `${CLAUDE_PLUGIN_ROOT}/references/commands.md` for how to call `rflow` and `gh`.

## Review rounds

A review round is a call to the Skill tool with `rflow:review-code` against the issue and its tickets, then a fix pass. Its signal bar is findings rated Blocker or High, every Standards breach and Spec miss, and a Low finding only when it has a `Fix`, since every finding reported costs a fix or a decision. Round 1 reviews this worktree's branch since the `base` branch that `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" status` prints. Every later round reviews only the commits of the fix pass before it, from the commit the branch was at when that pass began, and is given the findings that pass took, to confirm each one resolved or dropped, since a reviewer asked to find problems in the whole branch again always finds new ones.

A finding blocks when it is a hard violation of a documented standard, a spec line the branch misses, rated Blocker, or picked by the user in step 6. A finding that does not block and has a `Fix` is fixable.

A fix pass gives the round's blocking and fixable findings to one subagent working in this worktree, which confirms each finding against its cited evidence before changing code, fixes and commits the confirmed ones, and reports each finding it drops and why. It drops a finding it cannot confirm from the cited evidence, since no other agent checks the review's findings, and it skips any `Fix` that would undo a spec line. A dropped or skipped finding neither blocks nor counts as fixable.

## Process

1. Read the issue with `gh issue view '<number>'`, its parent's number and labels with `gh api 'repos/{owner}/{repo}/issues/<number>/parent'`, which fails for an issue with no parent, and its open tickets with `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" graph '<number>'`, and state its title. Unless Routing in `tickets.md` sends this issue's own number to `/rflow:implement`, name the command Routing gives it, such as `/rflow:implement <spec>` for a spec's ticket, and stop. Done when Routing sends this issue's own number to `/rflow:implement`.

2. Claim the issue with `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" claim '<number>'`, as Lifecycle in `tickets.md` describes. Done when the issue is claimed, or you have stopped on a held issue.

3. Call the Skill tool with `rflow:start`, passing the issue's kind cut down to letters as the type and the issue title.

4. Call the Skill tool with `rflow:develop` to build the work items on this worktree's branch. The work items are the ticket, or the spec's open tickets that `graph` printed, with their open blockers as the blocking edges between them and the spec as the source of their seams. Each work item carries the trailer `Ticket: #<number>`, and a spec's tickets also carry `Spec: #<number>`, so that `rflow:finish` resolves them. Done when `rflow:develop` reports every work item.

5. Run the review rounds that Review rounds describes, at most two. Done when a review leaves nothing that blocks or is fixable, a fix pass commits nothing, or round 2's fix pass ends.

6. Before shipping, show the user each finding the rounds fixed on one line, and each finding a fix pass dropped or skipped on one line with its reason. Then number each finding any review reported that no fix pass fixed, dropped or skipped, since a later review reads only the fix pass's commits and never reports a finding that pass did not take, marking those that still block, and ask which numbers to fix. Give the picked findings one more fix pass over only the picks, followed by a review of that pass's commits, and show the lists after that review without asking. Done when nothing is left unfixed, the user picks no numbers, or you have shown the lists after the picks' review.

7. Call the Skill tool with `rflow:finish` to ship the branch.
