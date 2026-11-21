---
name: finish
description: Ship the current worktree's branch as a pull request, then remove the worktree. Use when an rflow flow's work is committed and ready to ship, or when the user asks to finish again after fixing a failed check. Always run in the foreground.
---

# Finish

The branch ships as a pull request, and its worktree is removed once the checks pass. The branch stays on the remote, where later review comments land. A failed check keeps the worktree and this session inside it, so that the fix lands on the same branch and the user asks to finish again here.

## Process

1. Run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" status`. It succeeds only inside a worktree, so when it fails, relay its message and stop. Done when you hold the `main_checkout`, `branch`, `uncommitted` and every `ref` it printed.

2. When `uncommitted` is above zero, show the changes and ask the user whether to commit them. Commit them when the user agrees, and stop when they decline. Done when the worktree has no uncommitted changes.

3. Run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" ship`. When it reports that the branch has no open pull request, call the Skill tool with `rflow:pr-writing` to write the body, closing every `ref`, and save it to a file outside the repo, since `ship` refuses a worktree with untracked files. Then run `ship` again with `--title '<title in letters, digits and spaces>' --body-file '<file>'`. Done when `ship` prints its `pr=` and `checks=` lines.

4. Call ExitWorktree with `action: "keep"`, then run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" close '<branch>'` from `main_checkout`. Done when you have reported the pull request URL, or that the branch had nothing to ship.

When any command fails, relay its message and stop with the worktree kept, so that the fix lands on the same branch.
