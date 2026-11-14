---
name: research
description: Investigate a single question against primary sources and report findings. Use when the user wants a topic researched, docs or API facts gathered, or reading legwork delegated to a background agent.
---

<!-- Adapted from mattpocock/skills skills/engineering/research/SKILL.md at 24fe0ef (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow heavily modifies the file and leaves out agents/openai.yaml. -->

# Research

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md` if you haven't already.

## When to Research

Researching is better than assuming when either cost of failure, complexity, or time based inconsistencies are high. 

## Routing

Use a background agent or agents when possible but if the outcome is blocking foreground work then a foreground agent is permissible. Always use a subagent.

Always split invocations into separable contexts for each background agent to explore. Use the intuition of whether a single document would contain information to handle both questions to decide how to split effectively.

## Process

1. Investigate the question against primary sources, never otherwise. Once all claims needed to derive the question are found and have a primary source then move to the next step.
2. Pass information back and if applicable store it where requested following `${CLAUDE_SKILL_DIR}/template.md`. Always include citations.