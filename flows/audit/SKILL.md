---
name: audit
description: Sweep a scope of the repo for bugs, deepening opportunities and doc drift, then publish the findings the user picks as Report tickets.
argument-hint: "[path, area or git ref]"
disable-model-invocation: true
---

<!-- Adapted from mattpocock/skills skills/engineering/improve-codebase-architecture/SKILL.md (the Explore questions and the deletion test) and skills/engineering/triage/SKILL.md (the check against known issues) at 49dd158 (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow scopes the audit with `rflow hotspots`, moves the Explore questions and the deletion test to rflow:design-code, asks them through the Design question of rflow:review-code, replaces the HTML report and grilling loop with a pick list in chat, marks known issues rather than holding them back, and publishes the picks as Report tickets. -->

# Audit

An audit sweeps a scope of the repo for findings in three categories, bug, deepening opportunity and doc drift, and publishes the findings the user picks as Report tickets. A finding is a lead rather than a diagnosis, so the audit stops at evidence already at hand and leaves substantiating it to the flow that takes up the report. The audit writes no tracked files, so it runs in the current checkout with no worktree.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md`, `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` and `${CLAUDE_PLUGIN_ROOT}/references/commands.md` if you haven't already.

## Scope

The scope is `$ARGUMENTS`, a path, an area in words or a git ref, and with no scope it is the files `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" hotspots` prints. A scope is a path or git ref only when it passes the rule for one in the Arguments section of `commands.md`, and any other scope counts as an area, covering the files that implement it.

Reviewers read the current checkout. A reader takes a finding's file and line to be on the default branch, so when the checkout differs from it or the scope is a git ref, each finding names the ref it was read at beside its line.

## Questions

The audit asks the Bug, Design and Doc drift review questions that `rflow:review-code` defines, one per category.

## Process

1. Resolve the scope to its files. Done when the chat lists them.

2. Call the Skill tool with `rflow:review-code` to ask the Bug, Design and Doc drift questions over the scope's files in the current checkout, passing on when each finding names the ref it was read at. Done when its report holds a section for each question.

3. Match each finding by concept, beyond its wording, against the repo's open issues and its issues closed as not planned. Done when each finding has its matching issue number or none.

4. Show the pick list in chat, with each finding that two reviewers share listed once, numbered by question in severity order, each line giving the title, the file and line, the evidence in one line and any matching issue. Ask the user which numbers to publish. Done when the user has named their picks, and when they pick none, report that the audit published nothing and stop.

5. Call the Skill tool with `rflow:write-tickets` to publish the picks as Reports in the current repo, found during an audit of the scope. The picks split into Reports by the rule in the Reports section of `tickets.md`, where a bug pick claims broken behaviour and a design or doc drift pick does not, with each finding's evidence as its pick's evidence. Done when each Report has printed its issue number.

6. Report each issue's number and title beside the command its label routes to, `/rflow:investigate <number>` or `/rflow:plan <number>`.
