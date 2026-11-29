---
name: develop
description: Develop work items test-first through developer agents. Use when code needs writing for one or more work items, such as tickets or an ad hoc request.
---

<!-- Adapted from mattpocock/skills skills/engineering/tdd/SKILL.md and its supporting files at 24fe0ef (v1.3.1), and skills/engineering/implement-spec/SKILL.md at 49dd158. MIT License, Copyright (c) 2026 Matt Pocock. rflow moves the test-first build into agents/developer.md, one developer per work item, moves tests.md and mocking.md to practices/design-code, moves definitions to references/definitions.md, takes the task graph, frontier, context pointers and merger subagent from implement-spec as agents/integrator.md, and leaves out agents/openai.yaml. -->

# Develop

Develop turns work items into tested code on the current branch. Each work item gets its own developer, so a developer's context holds only its own work item, and work items that do not block each other can be built at the same time.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md` and `${CLAUDE_PLUGIN_ROOT}/references/commands.md` if you haven't already.

## Routing

Start one developer per work item through the Agent tool with `subagent_type: "rflow:developer"`, briefed following `${CLAUDE_SKILL_DIR}/templates/agent-work-item.md`. Start one integrator per developer branch through the Agent tool with `subagent_type: "rflow:integrator"`, briefed following `${CLAUDE_SKILL_DIR}/templates/agent-branch.md`, as a foreground agent and one at a time, so the current worktree holds one merge at once and merge and test output stays out of this context. Give each agent the model `${CLAUDE_PLUGIN_ROOT}/references/models.md` names for it. Each agent's definition holds its tools and its goal, so a brief fills its template and adds nothing the definition already says. Keep briefs and reports short with context pointers.

The caller passes the work items, the blocking edges between them and each work item's trailers, which its commits and its merge carry. When the caller passes one work item, it builds in the current worktree as a foreground agent. When the caller passes several, they build as background agents, each in its own worktree so their edits never collide. Their blocking edges form a task graph, so there is always a frontier of work items whose blockers have all merged.

## Process

Keep every work item on the frontier building until each work item is on the current branch or waits on a blocker that never will be.

1. Brief and start a developer for each work item on the frontier that has none. When the caller passed several work items, first open its worktree from the current branch, one at a time, as `fix` when the work item repairs broken behaviour and `feat` otherwise.

   ```sh
   "${CLAUDE_PLUGIN_ROOT}/scripts/rflow" open --base '<current branch>' <fix|feat> '<work item title in letters, digits and spaces>'
   ```

   This step is done when every work item on the frontier has a developer.
2. Wait for the next developer to report. When it built in its own worktree, brief and start an integrator for its branch. This step is done when its work is on the current branch. Its merge can bring new work items onto the frontier, so return to step 1.

Once the loop ends, pass each developer's and integrator's report back to the caller, naming any work item left unbuilt and why.
