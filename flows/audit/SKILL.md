---
name: audit
description: Sweep a scope of the repo for bugs, deepening opportunities and doc drift, then publish the findings the user picks as Report tickets.
argument-hint: "[path, area or git ref]"
disable-model-invocation: true
---

<!-- Adapted from mattpocock/skills skills/engineering/improve-codebase-architecture/SKILL.md (the Explore questions and the deletion test) and skills/engineering/triage/SKILL.md (the check against known issues) at 49dd158 (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow scopes the audit with `rflow hotspots`, asks the Explore questions as one of three rflow:reviewer questions, replaces the HTML report and grilling loop with a pick list in chat, marks known issues rather than holding them back, and publishes the picks as Report tickets. -->

# Audit

An audit sweeps a scope of the repo for findings in three categories, bug, deepening opportunity and doc drift, and publishes the findings the user picks as Report tickets. A finding is a lead rather than a diagnosis, so the audit stops at evidence already at hand and leaves substantiating it to the flow that takes up the report. The audit writes no tracked files, so it runs in the current checkout with no worktree.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md`, `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` and `${CLAUDE_PLUGIN_ROOT}/references/commands.md` if you haven't already.

## Scope

The scope is `$ARGUMENTS`, a path, an area in words or a git ref, and with no scope it is the files `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" hotspots` prints. A scope is a path or git ref only when it passes the rule for one in the Arguments section of `commands.md`, and any other scope counts as an area, covering the files that implement it.

Reviewers read the current checkout. A reader takes a finding's file and line to be on the default branch, so when the checkout differs from it or the scope is a git ref, each finding names the ref it was read at beside its line.

## Questions

Each question goes to one reviewer, which starts from the scope's files and follows them into the code they call and the docs that describe them.

### Bug

A bug is behaviour that differs from what the tests, docs, types or callers intend. The evidence is the line plus a quote of the intent it breaks, or the output of a command that already exists, such as a failing test.

### Design

A deepening opportunity is a shallow module, a leaking seam or a missing seam that a refactor could turn into a deep module, judged by `${CLAUDE_PLUGIN_ROOT}/practices/design-code/SKILL.md`. These questions find suspects.
- Where does understanding one concept require bouncing between many small modules?
- Where is a module's interface nearly as complex as its implementation?
- Where have pure functions been extracted for testability while the bugs hide in how they are called?
- Where do tightly coupled modules leak across their seams?
- Which parts are untested, or hard to test through their current interface?

The evidence names the module, its interface and the seam, and the deletion test result, being whether deleting the module would scatter its complexity across its callers.

### Doc drift

Doc drift is a doc that contradicts the code or another doc, or holds a fact `${CLAUDE_PLUGIN_ROOT}/references/docs.md` places elsewhere. The docs are `CLAUDE.md`, `AGENTS.md`, every `SKILL.md` and the files they point to, the README and `docs/`. The evidence quotes both sides, each with its file and line.

## Process

1. Resolve the scope to its files. Done when the chat lists them.

2. Start one reviewer per question, all as foreground agents in the same turn, through the Agent tool with `subagent_type: "rflow:reviewer"`. Give each reviewer the model `${CLAUDE_PLUGIN_ROOT}/references/models.md` names for it, and a brief following `${CLAUDE_PLUGIN_ROOT}/practices/review-code/templates/agent-question.md`, with the scope's files under Scope and its section under Questions as the question and guidelines. Done when every reviewer's report is in.

3. Match each finding by concept, beyond its wording, against the repo's open issues and its issues closed as not planned. Done when each finding has its matching issue number or none.

4. Show the pick list in chat, with each finding that two reviewers share listed once, numbered by question in severity order, each line giving the title, the file and line, the evidence in one line and any matching issue. Ask the user which numbers to publish. Done when the user has named their picks, and when they pick none, report that the audit published nothing and stop.

5. Call the Skill tool with `rflow:write-tickets` to publish the picks as Reports in the current repo, found during an audit of the scope. The picks split into Reports by the rule in the Reports section of `tickets.md`, where a bug pick claims broken behaviour and a design or doc drift pick does not, with each finding's evidence as its pick's evidence. Done when each Report has printed its issue number.

6. Report each issue's number and title beside the command its label routes to, `/rflow:investigate <number>` or `/rflow:plan <number>`.
