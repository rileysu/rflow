---
name: audit
description: Sweep a scope of the repo for bugs, deepening opportunities and doc drift, then publish the findings the user picks as Reports under one Batch per report label, or as a lone Report when a label has one Report.
argument-hint: "[path, area or git ref]"
disable-model-invocation: true
---

<!-- Adapted from mattpocock/skills skills/engineering/improve-codebase-architecture/SKILL.md (the Explore questions and the deletion test) and skills/engineering/triage/SKILL.md (the check against known issues) at 49dd158 (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow scopes the audit with `rflow hotspots`, moves the Explore questions and the deletion test to rflow:design-code, asks them through the Design question of rflow:review-code, replaces the HTML report and grilling loop with a pick list in chat, marks known issues rather than holding them back, and publishes the picks as Reports under a Batch per report label, or as a lone Report when a label has one Report. -->

# Audit

Bugs no test catches, shallow modules and docs that drifted from the code stay unseen until a session trips on them, and work that nobody tracks never gets done. An audit looks for them on purpose. It sweeps a scope of the repo for bugs, deepening opportunities and doc drift, and publishes the findings the user picks, so they become tracked findings that a later flow takes up one at a time. A finding is a claim rather than a diagnosis, so the audit stops at evidence already at hand and leaves substantiating it to the flow that takes up the finding. The audit writes no tracked files, so it runs in the current checkout with no worktree.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md`, `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` and `${CLAUDE_PLUGIN_ROOT}/references/commands.md` if you haven't already.

## Scope

The scope is `$ARGUMENTS`, a path, an area in words or a git ref, and with no scope it is the files `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" hotspots` prints. A scope is a path or git ref only when it passes the rule for one in the Arguments section of `commands.md`, and any other scope counts as an area, covering the files that implement it.

A single git ref covers the files changed between it and `HEAD`, and a range `A..B` covers the files changed between `A` and `B`. The reviewer reads those files as they stand in the current checkout, so the audit drops any file deleted since, and it adapts to an ambiguous argument by judgement.

The audit records the scope as the user gave it, and the commit the files were read at, being the commit the checkout is at, named as the working tree on top of that commit when any of the scope's files has uncommitted changes.

## Questions

The audit asks the Bug, Design and Doc drift review questions, one per category, only through `rflow:review-code`, which owns what each question means and the evidence it demands. Its signal bar is every severity, since the user picks which findings to publish, and runs no fixer, so the review is the only agent it starts.

## Known findings

The audit files no finding the tracker already holds, being a known finding as the Reports section of `tickets.md` defines it, matched against the output of `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" issues` for the current repo. The pick list still shows such a finding, marked with that issue's number, so the user sees the audit found it.

## Reports

The audit publishes the picks in the current repo by the rule in the Reports section of `tickets.md`. A pick claims broken behaviour when Bug is among the questions that raised it, and any other pick does not.

## Process

1. Resolve the scope to its files, and record the scope and the commit as Scope describes. Done when the chat lists the files, the scope and the commit.

2. Call the Skill tool with `rflow:review-code` to ask the questions that Questions names over the scope's files in the current checkout, at the signal bar Questions names. Done when its report holds a section for each question.

3. Match each finding against the tracker as Known findings describes. Done when each finding has its matching issue number or none.

4. Show the pick list in chat, numbered by question in severity order, each line giving the title, the file and line, the evidence in one line and any match. Ask the user which numbers to publish. Done when the user has named their picks, and when they pick none or only known findings, report that the audit published nothing and stop.

5. Call the Skill tool with `rflow:write-tickets` to publish the picks as the Reports section of `tickets.md` describes. Done when each Batch and Report has printed its issue number.

6. Report each published issue's number and title, and the command for each published Report, being `/rflow:investigate <report>` for `report:bug` and `/rflow:plan <report>` for `report:request`. Tell the user to run each command in a fresh session. Done when every published Report is listed with its command and the user has been told to run each in a fresh session.
