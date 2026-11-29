---
name: setup
description: Prepare a repo for rflow in a chore worktree, with Claude Code and OpenCode settings, agent models, the development guide, pointers in CLAUDE.md and the ticket labels, then finish.
disable-model-invocation: true
---

# Setup

Setup prepares a repo so that every other flow runs in it, for teammates on Claude Code and OpenCode alike. Each step has one sensible outcome, so setup asks the user nothing, and the pull request states what it did for the user to review. A re-run brings the repo up to date with this version of rflow. It keeps the models the team chose in `models.json` and every setting and section that rflow's templates leave out, and resets each setting a template names to the template's value.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/docs.md`, `${CLAUDE_PLUGIN_ROOT}/references/models.md` and `${CLAUDE_PLUGIN_ROOT}/references/commands.md` if you haven't already.

## Process

1. Call the Skill tool with `rflow:start`, passing the type `chore` and the title `rflow setup`.

2. Merge `${CLAUDE_SKILL_DIR}/settings.json` into the worktree's `.claude/settings.json` and `${CLAUDE_SKILL_DIR}/opencode.json` into its OpenCode config, which is `opencode.jsonc` when the repo has one and `opencode.json` otherwise, creating either file when it is missing. The first enables rflow in Claude Code, and the second enables it in OpenCode and loads the development guide into every OpenCode session. Done when each file holds every key and value of its template, keeps every other key and comment it had, and holds each array entry from either side once.

3. Copy `${CLAUDE_SKILL_DIR}/models.json` to `models.json` at the worktree root, or add each tier it lacks when the repo already has one. Done when `models.json` names a `claude` and an `opencode` model for every tier in the template, and keeps each model the team already chose.

4. Call the Skill tool with `rflow:document-development` and write the development guide from the repo. The `developer` and `integrator` agents verify their work with the checks it lists. Done when `docs/development.md` meets the skill's goal.

5. Write the section below into `AGENTS.md` at the worktree root when the repo has one, since OpenCode then reads it in place of `CLAUDE.md`, and into `CLAUDE.md` otherwise, creating the file when it is missing. Replace an existing `## rflow` section in place, and otherwise append the section, leaving every other section as it is. Claude Code reads `AGENTS.md` on its own only when no `CLAUDE.md` is present, so when the repo has a `CLAUDE.md` it needs an `@AGENTS.md` line. Done when exactly one `## rflow` section exists across `AGENTS.md` and `CLAUDE.md`, and both harnesses read the file that holds it.

   ```markdown
   ## rflow

   - @docs/development.md is how to develop this repo.
   - `docs/glossary.md` holds what this project's terms mean.
   - `docs/adr/` holds why each hard decision went the way it did.
   ```

6. Create every label that the Labels section of `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` names. The command creates only the labels the repo lacks and prints `created=<label>` for each, which you report. Done when every label that section names exists in the repo and you have reported each `created=` line.

   ```sh
   "${CLAUDE_PLUGIN_ROOT}/scripts/rflow" labels '<label>' '<label>' ...
   ```

7. Commit every file the steps above wrote with the message `chore: set up rflow`. A re-run that changed no file has nothing to commit. Done when `git status --short` prints nothing.

8. Call the Skill tool with `rflow:finish` to ship the branch.
