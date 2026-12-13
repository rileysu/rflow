---
name: write-tickets
description: Write tickets. Use when publishing any type of tickets as a GitHub issue.
---

# Write Tickets

A ticket holds everything its reader needs to act on it, so that they never need the conversation that produced it.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md`, `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` and `${CLAUDE_PLUGIN_ROOT}/references/commands.md` if you haven't already.

## Body

Follow the template in `${CLAUDE_SKILL_DIR}/templates/` named after the issue's type or parent, eg `implementation.md` or `spec.md`, or `batch.md` for a Batch.

The body records the decisions it is given and adds none of its own, so a reader never acts on something no one decided. It names behaviour and decisions rather than file paths or code, which go stale. The exception is a snippet from a prototype that states a decision more precisely than prose can, such as a schema or type shape, noted as coming from the prototype. A Report's evidence also keeps a file and line pinned to the ref it was read at, since a pinned location does not go stale. A Report carries the finding as the reporter or reviewer wrote it, so that the session that takes the Report up only has to re-read the cited files. The parent and blockers stay out of the body, since GitHub holds them as links.

## Publishing

Every issue goes through one command, with its labels following the Labels section of tickets.md.

```sh
"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" ticket [--repo '<owner/name>'] [--parent '<spec, map or Batch number>'] [--blocked-by '<issue number>']... --label '<label>'... --title '<title in letters, digits and spaces>' --body-file '<file>'
```

It prints `issue=<number>`. `--repo '<owner/name>'` publishes to another repo, such as the one that owns a Report's fix, and then `--parent` names an issue in that repo. It prints `unlabelled=<label>` for each label that repo refused, which you report beside the number. When the run publishes more than one Report in one repo at once, it publishes that repo's Batch first, as the Reports section of `tickets.md` describes, and then each Report with the Batch as its parent. The caller passes the source that the Batch's Found during section names. A parent and each blocker need their numbers before the issues that point at them can be published. A run again after a failure reuses the open issue with the same title and adds only what is missing.

## Process

1. Write each issue's body to its own file. Done when every body matches its template and holds no decision beyond those it was given.
2. Publish every issue. Done when each one has printed its number, which you report beside its title.
