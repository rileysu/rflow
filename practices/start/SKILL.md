---
name: start
description: Open an rflow worktree on its own branch from the default branch, then move the session into it. Use when an rflow flow's work begins. Always run in the foreground.
---

# Start

The session moves into a worktree on its own branch, cut from the default branch, so the default branch stays clean. The caller passes the branch type and a title.

## Failure

If any step fails and there is no obvious and correct solution ask the user what to do next and if there is no user then stop and report the error.

## Process

1. Run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" open '<type>' '<title in letters, digits and spaces>'`. Done when it prints the worktree path.

2. Call EnterWorktree with `path` set to the printed path, and report the path. Done when the session works in the worktree.

3. Run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" status`, which succeeds only inside the worktree. Done when you hold the `branch` and `base` lines it printed.
