---
name: implement
description: Implement an Implementation ticket, or every ticket of a spec, on one worktree through rflow:develop, review it until nothing blocks, then finish with a pull request.
argument-hint: <ticket or spec issue number or URL>
disable-model-invocation: true
---

<!-- Adapted from mattpocock/skills skills/engineering/implement/SKILL.md and skills/engineering/implement-spec/SKILL.md at 49dd158 (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow merges the two into one flow, adds the worktree, builds through rflow:develop, which opens each parallel developer's worktree with rflow open and merges it back, in place of implementer subagents with `isolation: worktree` and a merger subagent, drops the exploration subagent, adds the commit and merge trailers and a bounded review loop in place of the single review, and rflow:finish takes over the pull request and resolving the tickets. -->

# Implement

The reference is `$ARGUMENTS`, an issue number or URL. Ask for one if it is empty. It reaches the shell as its number, digits only.

This flow ships one issue as one pull request of code. Read `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` for which issues ship one, what they hold and their kind.

1. Read the issue and its sub-issues with `gh issue view '<number>'`, and state its title. When it ships no pull request of its own, stop and name the issue that ships it, or `/rflow:plan <map>` for a map labelled `type:map`. Done when the issue ships its own pull request.

2. Open the worktree, with the issue's kind cut down to letters as the branch type.

   ```sh
   "${CLAUDE_PLUGIN_ROOT}/scripts/rflow" open '<kind>' '<issue title in letters, digits and spaces>'
   ```

   Call EnterWorktree with `path` set to the printed path, and report the path. Then run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" status`, which succeeds only inside the worktree. When either step fails, report the message and stop.

3. Call the Skill tool with `rflow:develop` to build the work items on this worktree's branch. The work items are the ticket, or the spec's open tickets with the blocking edges between them and the spec as the source of their seams. Each work item carries the trailer `Ticket: #<number>`, and a spec's tickets also carry `Spec: #<number>`, so that `rflow:finish` resolves them. Done when `rflow:develop` reports every work item.

4. Call the Skill tool with `rflow:review-code` to review this worktree's branch since the `base` branch that `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" status` prints, against the issue and its tickets. A hard violation of a documented standard, or a spec line the branch misses, blocks. Give each round's blocking findings to one subagent working in this worktree to fix and commit, then review again. Done when nothing blocks, or when three rounds still block and you have shown the user those findings and asked how to proceed.

5. Call the Skill tool with `rflow:finish` to ship the branch.
