# Commands

Flows reach worktrees and GitHub through two commands. `rflow` is this plugin's script, at `scripts/rflow`. `gh` is the GitHub CLI to be used for anything not fulfilled by the `rflow` script.

# rflow

Use `rflow` whenever possible to automate complex steps in flows. It refuses where work would be lost. Use `rflow help` to understand how each command works.

When a command fails, its message names the next step. Take that step, or report the message and stop.

# gh

Use `gh` for every other GitHub operation, one call each including reading issues, adding comments, and other similar operations not covered by the `rflow` script.
