---
name: tdd
description: Test-driven development. Use when the user wants to build features or fix bugs test-first, mentions "red-green-refactor", or wants integration tests.
---

<!-- Adapted from mattpocock/skills skills/engineering/tdd/SKILL.md and its supporting files at 24fe0ef (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow condenses the skill into a spec-driven slice loop, moves definitions to references/definitions.md, and leaves out agents/openai.yaml. -->

# Test-Driven Development

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md` if you haven't already.

## Tests

Tests verify behaviour only through seams designated in the current spec. Underlying implementation is never tested. Good test read like a spec outlining the capability: "user with a valid cart can checkout" and survives refactors.

Never write tests that:
- Tautological tests, eg. that a config is set to a specific value.
- Mock internals
- Test outside of seams

See [tests.md](tests.md) for examples and [mocking.md](mocking.md) for mocking guidelines.

## Process

Run cycles until the desired work is completed.

Every step applies on every cycle. Do not work outside of the slice presented by the loop. 

1. Select the next vertical slice of the spec being followed to implement. Never write in horizontal slices. Do the simplest slice that could possibly work in this context. Slice smaller when unsure.
2. Write failing tests for the current slice without any speculative features.
3. Write a minimal implementation to solve the previous failing tests, thus satisying the original selected slice.
