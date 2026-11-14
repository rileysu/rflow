---
name: pr-writing
description: "PR writing. Use when writing or modifying a PR body."
---

<!-- Adapted from mattpocock/skills skills/engineering/pr/SKILL.md and its supporting files at 24fe0ef (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow heavily modifies the file, credits the Summary visuals in CREDITS.md and leaves out agents/openai.yaml. -->

# PR Writing

A PR body lets a reviewer understand and trust a change without reading every line of the diff.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md` if you haven't already.

## Template

Follow `${CLAUDE_SKILL_DIR}/template.md`.

## Level of Detail

Use the size and external impact of a change to decide whether it is mentioned anywhere in the body and in how much detail. Attach context if available. For example

- Changing the layout of a component used everywhere in a repository should show it before and after and describe what changed.
- Changing an external API contract should describe all changes in a clean interpretable format.
- Changing the processing library for OCR should explain why, along with examples before and after if possible and the external impact.
- Changing a function definition, a constant value used internally, or refactoring should have a brief mention.
- Changing a variable or function name, import order or comments should not be mentioned.

## Sections

Each section answers one question, and a fact appears only in the section whose question it answers. Sections of the template without guidance below are straightforward.

### Description

Description answers why the PR exists. State the context (if available), the type of change and the goal in a few sentences. What changed belongs in Summary.

### Summary

Summary answers what changed. Show the changes as one aggregate view using the smallest visual that makes them clear, such as pseudocode, a call tree, a component tree, a file tree, a Mermaid diagram or a diff sketch. Use text only where no visual fits.

### Evidence

Evidence answers how a reviewer knows the change works and fulfils the goal. Show observed behaviour before and after the change, and take the effort to capture it with the tools available, such as running the tests or taking the screenshot. In order of priority if available

- Screenshots and graphs
- Execution output, such as test runs and console output
- Examples of input and output
- Text explanations

### Merge Danger

Merge Danger answers what could go wrong after merging. A two-way door is cheap to roll back, while a one-way door involves destructive actions or hard-to-reverse decisions. The blast radius is the scope of what the change could affect, such as layout shift, breakages for consumers or mobile responsiveness.
