---
name: finish-deliverable
description: Ship the current deliverable in a worktree as a pull request, then remove it. Use when an rflow flow's work is committed and ready to ship. Always run in the foreground.
---

# Finish

The branch ships as a pull request, and its worktree is removed once the checks pass. The branch stays on the remote, where later review comments land. 

## Process

1. Use `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" status` to determine the status of the current worktree. If it fails report and stop. Uncommitted changes block further steps, ask the user whether to continue or stop.
2. If commits are present on the branch and no PRs are open, use `rflow:pr-writing` and `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" ship --title '<title>' --body-file '<file>'` to create a PR and wait for its checks to complete. Wait for the `ship` command to print the URL and checks pass lines before completing this step.
3. Call ExitWorktree with `action: keep` then from `<main_checkout>` run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" close '<branch>'`.
4. Report to the user the PR URL or lack thereof if appropriate. Name next steps afterwards if they exist.

If an error occurs ask the user how to proceed.