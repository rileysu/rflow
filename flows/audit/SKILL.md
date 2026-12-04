---
name: audit
description: Sweep a scope of the repo for bugs, deepening opportunities and doc drift, then publish the findings the user picks as one Batch per report label, or as a Report when a label has one pick.
argument-hint: "[path, area or git ref]"
disable-model-invocation: true
---

<!-- Adapted from mattpocock/skills skills/engineering/improve-codebase-architecture/SKILL.md (the Explore questions and the deletion test) and skills/engineering/triage/SKILL.md (the check against known issues) at 49dd158 (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow scopes the audit with `rflow hotspots`, moves the Explore questions and the deletion test to rflow:design-code, asks them through the Design question of rflow:review-code, replaces the HTML report and grilling loop with a pick list in chat, marks known issues rather than holding them back, and publishes the picks as Batch tickets, or as a Report for a lone pick. -->

# Audit

Bugs no test catches, shallow modules and docs that drifted from the code stay unseen until a session trips on them, and work that nobody tracks never gets done. An audit looks for them on purpose. It sweeps a scope of the repo for bugs, deepening opportunities and doc drift, and publishes the findings the user picks, so they become tracked findings that a later flow takes up one at a time. A finding is a claim rather than a diagnosis, so the audit stops at evidence already at hand and leaves substantiating it to the flow that takes up the finding. The audit writes no tracked files, so it runs in the current checkout with no worktree.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md`, `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` and `${CLAUDE_PLUGIN_ROOT}/references/commands.md` if you haven't already.

## Scope

The scope is `$ARGUMENTS`, a path, an area in words or a git ref, and with no scope it is the files `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" hotspots` prints. A scope is a path or git ref only when it passes the rule for one in the Arguments section of `commands.md`, and any other scope counts as an area, covering the files that implement it.

Reviewers read the scope's files as they stand in the current checkout, while a Batch outlives it, so every finding's evidence names the ref it was read at. The ref is the commit the checkout is at, named as the working tree on top of that commit when any of the scope's files has uncommitted changes, so a finding's file and line still say what they were read at.

## Questions

The audit asks the Bug, Design and Doc drift review questions, one per category, only through `rflow:review-code`, which owns what each question means and the evidence it demands.

## Known findings

The audit files no finding the tracker already holds, being one that matches, by concept beyond its wording, an open issue, an issue closed as not planned, or an unticked line of an open Batch in the current repo. The pick list still shows such a finding, marked with that issue's number or with that Batch and line, so the user sees the audit found it.

## Batches

The audit publishes the picks in the current repo by the rule in the Reports section of `tickets.md`: one Batch per report label, or a Report for a label that has one pick. A pick claims broken behaviour when Bug is among the questions that raised it, and any other pick does not.

Each finding carries the finding as the reviewer wrote it, so that the session that takes it up only has to re-read the cited files. Its line gives its severity, its file and line at the ref Scope names, and its sources.

## Process

1. Resolve the scope to its files, and record the ref as Scope describes. Done when the chat lists the files and the ref.

2. Call the Skill tool with `rflow:review-code` to ask the questions that Questions names over the scope's files in the current checkout. Done when its report holds a section for each question.

3. Match each finding against the tracker as Known findings describes. Done when each finding has its matching issue number, Batch line or none.

4. Show the pick list in chat, numbered by question in severity order, each line giving the title, the file and line, the evidence in one line and any match. Ask the user which numbers to publish. Done when the user has named their picks, and when they pick none or only known findings, report that the audit published nothing and stop.

5. Call the Skill tool with `rflow:write-tickets` to publish the picks as the Batches and Reports that Batches describes, with each finding as a line of its Batch or as its own Report. Done when each Batch and Report has printed its issue number.

6. Report each published issue's number and title, and the command for each finding. A Batch line runs as `/rflow:investigate <batch> <n>` for `report:bug` and `/rflow:plan <batch> <n>` for `report:request`, where `<batch>` is the Batch's issue number and `<n>` the line's place in its list. A Report runs as `/rflow:investigate <report>` for `report:bug` and `/rflow:plan <report>` for `report:request`. Tell the user that running each command in this session keeps the reviewers' reports in context, so that flow starts from them. Done when every published finding is listed with its command and the user has been told to run each in this session.
