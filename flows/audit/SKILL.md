---
name: audit
description: Sweep a scope of the repo for bugs, deepening opportunities and doc drift, then publish the findings the user picks as at most one bug Report and one request Report.
argument-hint: "[path, area or git ref]"
disable-model-invocation: true
---

<!-- Adapted from mattpocock/skills skills/engineering/improve-codebase-architecture/SKILL.md (the Explore questions and the deletion test) and skills/engineering/triage/SKILL.md (the check against known issues) at 49dd158 (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow scopes the audit with `rflow hotspots`, moves the Explore questions and the deletion test to rflow:design-code, asks them through the Design question of rflow:review-code, replaces the HTML report and grilling loop with a pick list in chat, marks known issues rather than holding them back, and publishes the picks as at most two Report tickets. -->

# Audit

Bugs no test catches, shallow modules and docs that drifted from the code stay unseen until a session trips on them, and work that nobody tracks never gets done. An audit looks for them on purpose. It sweeps a scope of the repo for bugs, deepening opportunities and doc drift, and publishes the findings the user picks as Reports, so they become tracked leads that a later flow turns into work. A finding is a lead rather than a diagnosis, so the audit stops at evidence already at hand and leaves substantiating it to the flow that takes up the Report. The audit writes no tracked files, so it runs in the current checkout with no worktree.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md`, `${CLAUDE_PLUGIN_ROOT}/references/tickets.md` and `${CLAUDE_PLUGIN_ROOT}/references/commands.md` if you haven't already.

## Scope

The scope is `$ARGUMENTS`, a path, an area in words or a git ref, and with no scope it is the files `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" hotspots` prints. A scope is a path or git ref only when it passes the rule for one in the Arguments section of `commands.md`, and any other scope counts as an area, covering the files that implement it.

Reviewers read the current checkout, while a Report outlives it, so every finding cites its evidence at the file, line and ref it was read at, being the commit the checkout is at.

## Questions

The audit asks the Bug, Design and Doc drift review questions, one per category, only through `rflow:review-code`, which owns what each question means and the evidence it demands.

## Known leads

The audit files no lead the tracker already holds, being one that matches, by concept beyond its wording, an open issue or an issue closed as not planned in the current repo. The pick list still shows such a lead, marked with that issue's number, so the user sees the audit found it.

## Reports

The audit publishes the picks as at most two Reports in the current repo, a `report:bug` Report holding every picked bug lead and a `report:request` Report holding every other picked lead, in place of one bug Report per pick, since `investigate` diagnoses each lead of a bug Report in one session and `plan` shapes a request Report into one spec. Each Report numbers its leads in pick list order as the Reports section of `tickets.md` describes.

Each lead carries the finding as the reviewer wrote it, with its severity, its evidence at file, line and ref, and its sources, so that the session that takes the Report up only has to re-read the cited files.

## Process

1. Resolve the scope to its files. Done when the chat lists them.

2. Call the Skill tool with `rflow:review-code` to ask the Bug, Design and Doc drift questions over the scope's files in the current checkout, naming the ref each finding cites. Done when its report holds a section for each question.

3. Match each finding against the tracker as Known leads describes. Done when each finding has its matching issue number or none.

4. Show the pick list in chat, with each finding that two reviewers share listed once, numbered by question in severity order, each line giving the title, the file and line, the evidence in one line and any matching issue. Ask the user which numbers to publish. Done when the user has named their picks, and when they pick none or only known leads, report that the audit published nothing and stop.

5. Call the Skill tool with `rflow:write-tickets` to publish the picks as Reports found during an audit of the scope, as Reports describes. Done when each Report has printed its issue number.

6. Report each Report's number and title beside the command its label routes to, `/rflow:investigate <number>` for the bug Report and `/rflow:plan <number>` for the request Report. Tell the user that running each command in this session keeps the reviewers' reports in context, so that flow starts from them. Done when every published Report is listed with its command.
