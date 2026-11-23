---
name: implement-spec
description: Implement a spec's tickets in parallel subagents on one integration worktree, review it until nothing blocks, then finish with a pull request or local merge.
argument-hint: <spec issue number, URL or file>
disable-model-invocation: true
---

<!-- Adapted from mattpocock/skills skills/engineering/implement-spec/SKILL.md at 49dd158 (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow adds the worktree, starts each developer through rflow:develop, which opens its worktree with rflow open and merges it back, in place of implementer subagents in isolation: worktree and a merger subagent, adds the merge trailers and a bounded review loop in place of the single closing review, and rflow:finish takes over the draft pull request and resolving the tickets. -->

# Implement spec

The spec reference is `$ARGUMENTS`. Ask for one if it is empty. The spec has tickets associated with it, describing how to implement it.

The goal is the entire spec implemented on a single **integration branch**, which is the branch of the worktree this skill opens.

The tickets form a **task graph** with blocking relationships between them. This means there is always a **frontier** of tickets which are ready to be grabbed.

Keep each message to and from subagents under 10 lines. Communicate through **context pointers** to the spec, tickets, research notes and previous commits, and leave out what those pointers already hold.

Run one **developer** per frontier ticket, in the background.

## Steps

1. Run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" sync`. When it fails, report its message and stop.

2. Read `docs/agents/issue-tracker.md`, and read the spec and tickets through it to understand the task graph.

3. Open the worktree.

   ```sh
   "${CLAUDE_PLUGIN_ROOT}/scripts/rflow" open feat '<spec title in letters, digits and spaces>'
   ```

   Call EnterWorktree with `path` set to the printed path, and report the path. Its branch is the integration branch. Then run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" status`, which succeeds only inside the worktree. When either step fails, report the message and stop.

4. When several tickets need the same exploration of codebase files or external documentation, give it to an **exploration subagent**. It saves its markdown notes in a directory outside the repo, accessible by all future subagents. This lets **developers** focus on implementation rather than exploration.

5. For each frontier ticket, call the Skill tool with `rflow:develop` to start its developer beside the others. Name two trailers for its merge commit, `Ticket: <ticket ref>` and `Spec: <spec ref>`, each `#<number>` on GitHub or the file's path from the repo root on a local tracker. `rflow:finish` resolves the tickets and spec these trailers name. Done when each frontier ticket has a developer running.

6. Once a developer's branch is merged into the integration branch, start a developer for each ticket that joins the **frontier**, as step 5 does. Done when every ticket's branch is merged.

7. Once every ticket is merged, run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" status` for the `base` branch and the `ref` lines. Then read `${CLAUDE_PLUGIN_ROOT}/references/review-loop.md` and follow it, giving each round's fixes to one subagent working in the integration worktree.

8. Call the Skill tool with `rflow:finish` to ship the integration branch.
