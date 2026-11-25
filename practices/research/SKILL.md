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

Start one researcher per question through the Agent tool with `subagent_type: "rflow:researcher"`. Give each researcher the model `${CLAUDE_PLUGIN_ROOT}/references/models.md` names for it. Use background agents when possible, and foreground agents when the outcome blocks foreground work. The researcher's definition holds its tools and its use of primary sources, so its brief names the question, its scope and the report's shape.

Always split invocations into separable contexts for each researcher to explore. Use the intuition of whether a single document would contain information to handle both questions to decide how to split effectively.

## Process

1. Split the request into its questions, then brief and start a researcher for each, following `${CLAUDE_SKILL_DIR}/templates/agent-question.md` for each brief. This step is done when every researcher's report is in.
2. Pass information back and if applicable store each report where requested. Always include citations.