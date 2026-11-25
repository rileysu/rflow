---
name: review-code
description: "Review code. Use when reviewing a branch, a pull request, work in progress or the changes since a fixed point."
---

<!-- Adapted from mattpocock/skills skills/engineering/code-review/SKILL.md at 24fe0ef (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow heavily modifies the file and leaves out agents/openai.yaml. -->

# Review Code

A review asks about the quality of a scope of changes in a codebase. It poses several questions, and a scope can pass one while failing another, so each gets its own subagent and report.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md` if you haven't already.

## Routing

Start one reviewer per question, all as foreground agents in the same turn, through the Agent tool with `subagent_type: "rflow:reviewer"`. Give each reviewer the model `${CLAUDE_PLUGIN_ROOT}/references/models.md` names for it. Each reviewer reads the entire scope itself and answers only its assigned question. The reviewer's definition holds its tools and report format, so its brief names the question as this skill defines it, the scope's bounds as git refs, the worktree to read from, and the files the question rests on.

## Questions

### Standards

Standards asks whether the scope follows the files that document how the repo is written as described in `domain-modelling`. A breach cites the file, location inside the file and the rule, and only a breach can be a hard violation.

### Design

Design asks whether the scope follows the standards described in `design-code`. A finding names the principle or smell it breaks.

A documented standard that allows for exceptions negates a finding if appropriate. Skip anything current tooling actively enforces.

### Spec

Spec asks whether the scope does what was asked in the spec or whatever artifacts were used to implement it. It reports requirements that are missing, partial or wrong, and behaviour nobody asked for, quoting the spec line for each.

This question can be skipped if no source artifact exists.

## Process

1. Resolve the desired scope and determine a clean way to express its bounds to subagents. Gather the artifacts used to design the selected scope if it exists. If there is any ambiguity ask the user for clarifaction but try to resolve it yourself if possible.
2. Brief and start a reviewer for each question available, following `${CLAUDE_SKILL_DIR}/templates/agent-question.md` for each brief. This step is done when every reviewer's report is in.
3. Combine all findings together for a final report with a section like `## Question` for each question and the findings below.
