---
name: code-design
description: Codebase design. Use when designing or restructuring a module's interface, finding deepening opportunities, deciding where a seam goes, making code more testable, or when another skill needs the deep module vocabulary.
---

<!-- Adapted from mattpocock/skills skills/engineering/codebase-design/SKILL.md and its supporting files at 24fe0ef (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow heavily modifies SKILL.md, moves its glossary to references/definitions.md, keeps DEEPENING.md and DESIGN-IT-TWICE.md as written, and leaves out agents/openai.yaml. -->

# Codebase Design

You are designing a maintainable codebase and not a oneshot solution.

Give each module a single responsibility, and restructure first when a change would spread one responsibility across modules or give a module a second one. Structure the code as a functional core with an imperative shell. Test each module through its interface, and inject/mock anything that would be unsafe, unreliable or impossible to test otherwise.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md` if you haven't already.

## Principles for Designing

### Architecture

Always ask:

- Can we modularize and seperate concerns more effectively?
- Can we enforce dependency inversion through effective interfaces better?
- Can we reduce coupling?
- Would the benefits of abstraction now and in the future outweight the cost of implementation and maintenance?
- Does KISS negate the need for a module?
- Are we repeating logic or similar logic that could be modularised and generalised?
- Are our dependencies well maintained and a common choice for the community?
- Can we easily swap modules out if needed? How can we be sure it still works?
- Should we improve the codebase first?

### Interface

Always ask:

- Can we reduce number of methods?
- Can we simplify parameters?
- Can we abstract more complexity?

### Implementation

Always ask:

- Is there a well maintained library that does the same thing? 
- Is this an X, Y problem? Do we have primary evidence for this approach?
- Can we get 80% of the outcome with 20% of the code?

### Testing

Always ask:

- Are we testing as much of the spec and edge cases as we can?
- Are we avoiding testing the same thing?

Always avoid:

- Testing against set values
- Testing against a specific implementation
