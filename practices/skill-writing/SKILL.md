---
name: skill-writing
description: Skill writing. Use when writing, maintaining or improving any skills, for any agents.
---

# Skill Writing

Writing skills is a difficult process since it is not deterministic and feedback is not always directly available for changes.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md` if you haven't already.

## Goals

- Skills should strive to be less than 100 lines long.
- Keep the "Bitter Lesson" in mind always in that describing a detailed process will eventually underperform a skill that outlines goals and uses context to derive a better outcome.
- Keep a consistent style to other skills if they are available.
- Provide concise context around the "why" to a skill so the agent can better accommodate ambiguity.

## Writing the Process

Each section of a process should read like a goal rather than a guide on how to get there. If the entire skill is a single step then this applies to the entire skill. Exceptions are only allowed when testing shows that a model, regardless of its intelligence, consistently wastes context or time asking for or rederiving certain information.

## Testing

Using either a cheap model available (eg, Haiku) or the current model, we must perform at least one smoke run to ensure the skill fulfills the goal at the end but we should aim to sparingly but efficiently use it to confirm assumptions about how the skill should work and justify the choices made during development. Use A/B testing to compare different tactics during testing and aim for some different scenarios to ensure it will perform as expected. Consider cost and usage limits.

## Maintenance and Improvement

Continue the same process outlined prior but only for the scope of the change.