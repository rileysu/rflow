# Commands

Flows reach worktrees and GitHub through two commands. `rflow` is this plugin's script at `scripts/rflow`, under the plugin root that holds this `references/` folder, and each skill gives its full path. `gh` is the GitHub CLI.

# rflow

`rflow` bundles each step that takes several git and gh calls with no decision between them, such as opening a worktree, shipping a branch or publishing a ticket. Run `scripts/rflow help` from the plugin root for each command, its arguments and the lines it prints.

# gh

`gh` makes every GitHub call that `rflow help` does not list, such as reading an issue or editing its body, one call per operation.

A look for issues on a topic searches for them rather than listing them, since a listing shows only the 30 newest open issues and fills the context with unrelated ones. The search passes `--state all` and narrows the state by search qualifiers, because a search keeps the open-only default otherwise. A search keeps only the issues that hold every word, so a search by concept tries a few short phrasings.

# Arguments

The shell expands an argument before either command sees it, and an issue title can carry `'` or `$(...)`. So text from a ticket, issue or user reaches a command in single quotes, cut down to letters, digits and spaces, and an issue number reaches it cut down to digits. A path or git ref also keeps `./-_`, starts with a letter, digit, `.` or `_`, and follows `--` where git takes one.

# Files

Free text, such as an issue body, a pull request body or a resolution comment, reaches a command as a file outside the repo, passed by its path. The file keeps the text's formatting away from the shell and out of every commit.

# Failure

A failed command's message names what to do next. Take that step when it settles the failure with no decision of your own, and otherwise ask the user what to do. With no user present, report the message and stop.
