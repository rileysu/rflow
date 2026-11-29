---
name: prototype
description: Build a throwaway prototype to answer a question that needs an implementation to be answered quickly or easily. Use for things like UI mocks, testing integrations with bad documentation, ensuring complex logic functions correctly.
---

<!-- Adapted from mattpocock/skills skills/engineering/prototype/SKILL.md and its supporting files at 24fe0ef (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow rewrites the process to run inside a prototype worktree whose branch is pushed and never merged, in a subagent for an AFK prototype and in the calling session for a HITL one, drops LOGIC.md and UI.md, and leaves out agents/openai.yaml. -->

# Prototype

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md` and `${CLAUDE_PLUGIN_ROOT}/references/commands.md` if you haven't already.

## Routing

An AFK prototype, whose answer can be measured, runs in a subagent, as a background agent when possible and a foreground agent when its outcome blocks foreground work. A HITL prototype, whose answer is the human's reaction, runs in the calling session, since a subagent cannot ask the human and the human picks the verdict, never the agent.

## Process

1. Run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" open prototype '<title in letters, digits and spaces>'` from the main checkout. A subagent works in the path it prints. The calling session instead calls EnterWorktree with `path` set to the printed path.
2. Build the prototype. Leave out all aspects for long term maintenance, readability and similar concepts. It needs to function and answer the question only.
3. Gather answers to the question and save or send them to the desired location. Images are preferred if applicable to the implementation. Diagrams should always be preferred over text when explaining something quantifiable. Success or failure should be quantified. A HITL prototype is shown to the human, whose pick and reason are the verdict.
4. Commit the prototype and push its branch with `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" ship --no-pr` from the worktree, which opens no pull request, since it is never merged. The calling session then calls ExitWorktree with `action: "keep"`. Run `"${CLAUDE_PLUGIN_ROOT}/scripts/rflow" close '<branch>'` from the main checkout to remove the local worktree and branch, and ensure other artifacts aren't left behind if stored outside the worktree. Done when the verdict and the pushed branch are reported.
