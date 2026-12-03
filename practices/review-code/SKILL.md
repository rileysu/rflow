---
name: review-code
description: "Review code. Use when reviewing a branch, a pull request, work in progress, the changes since a fixed point or a list of files, for standards, design, spec, bugs or doc drift."
---

<!-- Adapted from mattpocock/skills skills/engineering/code-review/SKILL.md at 24fe0ef (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow heavily modifies the file, adds the Bug and Doc drift questions and a scope given as a list of files, asks every question through one reviewer at a signal bar the caller sets, and leaves out agents/openai.yaml. -->

# Review Code

A review asks questions about the quality of a scope of a codebase. One reviewer answers every question asked in one context, so the scope and its context load once per review (ADR 0002, `docs/adr/0002-how-code-review-splits-its-agents.md`). A scope can pass one question while failing another, so the report keeps a section per question.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md` if you haven't already.

## Scope and questions

The caller gives the scope either as git refs, covering the changes between them, or as a list of files, covering those files as they stand in the worktree.

The caller can name which questions to ask. With no names, ask every question below that applies to the scope.

The caller can name a signal bar, being which findings to report, such as by severity or by question, since the caller pays to act on every finding it gets. With no bar, report every finding.

## Routing

Start one reviewer per review, whatever questions it asks, as a foreground agent through the Agent tool with `subagent_type: "rflow:reviewer"`. Give it the model `${CLAUDE_PLUGIN_ROOT}/references/models.md` names for it. The reviewer's definition holds how it reads the scope, its tools and its report format, so its brief fills `${CLAUDE_SKILL_DIR}/templates/agent-review.md` with every question to ask and the signal bar, and adds nothing the definition already says.

## Questions

In Standards and Design, a documented standard that allows exceptions negates a finding where one applies, and anything the development guide lists under Enforced by tooling is skipped.

### Standards

Standards asks whether the scope follows the repo's documented standards, being its development guide, `docs/development.md`, and the docs reference, `${CLAUDE_PLUGIN_ROOT}/references/docs.md`. A breach cites the file, location inside the file and the rule, and only a breach can be a hard violation.

### Design

Design asks whether the scope follows the principles, avoids the smells and leaves no deepening opportunity that `rflow:design-code` defines in `${CLAUDE_PLUGIN_ROOT}/practices/design-code/SKILL.md`. A finding names the principle, smell or deepening opportunity, and a deepening opportunity also names the module, its interface, its seam and the deletion test result.

### Spec

Spec asks whether the scope does what was asked in the spec or whatever artifacts were used to implement it. It reports requirements that are missing, partial or wrong, and behaviour nobody asked for, quoting the spec line for each. It applies only when such an artifact exists.

### Bug

Bug asks whether the scope's behaviour differs from what its tests, docs, types or callers intend. A finding is shown by a quote of the intent it breaks, or by the output of a command that already exists, such as a failing test.

### Doc drift

Doc drift asks whether a doc contradicts the code or another doc, or holds a fact `${CLAUDE_PLUGIN_ROOT}/references/docs.md` places elsewhere. The docs are `CLAUDE.md`, `AGENTS.md`, every `SKILL.md` and the files they point to, the README and `docs/`. A finding quotes both sides, each with its file and line.

## Process

1. Resolve the scope, the questions to ask, the signal bar, and the artifacts used to design the scope if they exist. Ask the user only about ambiguity you cannot resolve yourself. Done when you can name the scope, each question to ask and the signal bar.
2. Brief and start the reviewer. Done when its report is in.
3. Return the reviewer's report as the review, with a `## <question>` section for each question asked, holding its findings. Keep each finding's severity, evidence, sources and `Fix` as the reviewer wrote them, and list a finding that several questions raise once, naming every question that raised it. Done when each question asked has its section and each shared finding names its questions.
