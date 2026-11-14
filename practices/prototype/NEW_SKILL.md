---
name: prototype
description: Build a throwaway prototype to answer a question that needs an implementation to be answered quickly or easily. Use for things like UI mocks, testing integrations with bad documentation, ensuring complex logic functions correctly.
---

<!-- Adapted from mattpocock/skills skills/engineering/prototype/SKILL.md and its supporting files at 24fe0ef (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow rewrites the process to run in a subagent inside a prototype worktree, drops LOGIC.md and UI.md, and leaves out agents/openai.yaml. -->

# Prototype

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md` if you haven't already.

## Routing

Use a background agent or agents when possible but if the outcome is blocking foreground work then a foreground agent is permissible. Always use a subagent.

## Process

Start a subagent to complete the following process. 

1. Run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" open prototype '<title in letters, digits and spaces>'` from the main checkout and work in the path it prints.
2. Build the prototype. Leave out all aspects for long term maintenance, readability and similar concepts. It needs to function and answer the question only.
3. Gather answers to the question and save or send them to the desired location. Images are preferred if applicable to the implementation. Diagrams should always be preferred over text when explaining something qunatifiable. Success or failure should be quantified.
4. Clean up everything locally with `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" close prototype '<branch>'`, which commits and pushes the prototype before removing its worktree and branch. Ensure other artifacts aren't left behind if stored outside the worktree.