---
name: finish
description: Ship the current rflow worktree's branch as a pull request, then remove the worktree. Use when an rflow flow's work is done, or the user says finish. Always run in the foreground.
---

# Finish

The branch ships as a pull request and its worktree is removed. The branch stays on the remote, where later review comments land.

## Process

1. Run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" status`. Done when you hold the `main_checkout`, `branch` and `uncommitted` lines and every `ref` line it printed.

2. When `uncommitted` is above zero, ask the user whether to commit the changes, and commit them when they agree. Done when the worktree has no uncommitted changes.

3. Call the Skill tool with `rflow:document-development` and update the guide for the branch's diff, committing any edit. Done when every command and rule the diff changes reads true in `docs/development.md`.

4. Run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" ship`. When the branch has no open pull request, call the Skill tool with `rflow:write-pr` to write the body, closing every `ref`, save it to a file outside the repo, and run `ship` again with `--title '<title in letters, digits and spaces>' --body-file '<file>'`. Done when `ship` prints its `pr=` and `checks=` lines.

5. Call ExitWorktree with `action: "keep"`, then run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" close '<branch>'` from `main_checkout`. Done when you have reported the pull request URL.
