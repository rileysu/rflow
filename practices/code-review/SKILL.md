---
name: code-review
description: "Code review. Use when reviewing a branch, a pull request, work in progress or the changes since a fixed point."
---

<!-- Adapted from mattpocock/skills skills/engineering/code-review/SKILL.md at 24fe0ef (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow heavily modifies the file and leaves out agents/openai.yaml. -->

# Code Review

A review asks about the quality of a scope of changes in a codebase. It poses several questions, and a scope can pass one while failing another, so each gets its own subagent and report.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md` if you haven't already.

## Routing

Use foreground agents started in the same turn for each question. Each reviews the entirety of the selected scope itself to answer its assigned question.

## Questions

### Standards

Standards asks whether the scope follows the files that document how the repo is written as described in `domain-modelling`. A breach cites the file, location inside the file and the rule, and only a breach can be a hard violation.

### Smells

Smells asks whether the scope contains any smells. Use twelve of Fowler's code smells (_Refactoring_, ch. 3). A smell finding names the smell and quotes the part of the scope that shows it.

Read `${CLAUDE_PLUGIN_ROOT}/practices/code-design/SKILL.md` for the definition of each of the twelve.

A documented standard that allows for exceptions negates a finding. Every finding is marked a hard violation or a judgement call depending on reasonable judgement of severity. Skip anything tooling enforces.

### Spec

Spec asks whether the scope does what was asked in the spec or whatever artifacts were used to implement it. It reports requirements that are missing, partial or wrong, and behaviour nobody asked for, quoting the spec line for each.

This question can be skipped if no source artifact exists.

## Process

1. Resolve the desired scope and determine a clean way to express its bounds to subagents. Gather the artifacts used to design the selected scope if it exists. If there is any ambiguity ask the user for clarifaction but try to resolve it yourself if possible.
2. Brief and start a foreground agent for each question available.
3. Combine all findings together for a final report with a section like `## Question` for each question and the findings below.
