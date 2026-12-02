---
name: design-code
description: Design code. Use when designing or restructuring a module's interface, finding deepening opportunities, deciding where a seam goes, making code more testable, or when another skill needs the deep module vocabulary.
---

<!-- Adapted from mattpocock/skills skills/engineering/codebase-design/SKILL.md and its supporting files at 24fe0ef (v1.3.1). MIT License, Copyright (c) 2026 Matt Pocock. rflow heavily modifies SKILL.md, moves its glossary to references/definitions.md, keeps DEEPENING.md and DESIGN-IT-TWICE.md as written, holds tests.md and mocking.md from skills/engineering/tdd at the same commit, holds the Explore questions and the deletion test from skills/engineering/improve-codebase-architecture/SKILL.md at 49dd158 (v1.3.1) as Deepening Opportunities, and leaves out agents/openai.yaml. -->

# Design Code

You are designing a maintainable codebase and not a one-shot solution.

Give each module a single responsibility, and restructure first when a change would spread one responsibility across modules or give a module a second one. Structure the code as a functional core with an imperative shell. Test each module through its interface, and inject/mock anything that would be unsafe, unreliable or impossible to test otherwise.

## Definitions

Read `${CLAUDE_PLUGIN_ROOT}/references/definitions.md` if you haven't already.

## Principles for Designing

### Boundaries

Always ask:

- Can we separate concerns so each module has one responsibility?
- Do modules depend on each other's interfaces rather than internals?
- Can we reduce coupling so a module can be swapped out?

### Abstraction

Always ask:

- Does a need we have today justify the abstraction's cost to build and maintain?
- Is the same piece of knowledge held in more than one place?

### Interface

Always ask:

- Does the interface make common cases simple?
- Can we simplify parameters?
- Can we abstract more complexity?
- Can the types make invalid states impossible, with input parsed once at the edge?

### Implementation

Always ask:

- Is there a well maintained, widely used library that does this?
- Is this an X, Y problem? Do we have primary evidence for this approach?
- Can we get 80% of the outcome with 20% of the code?

### Testing

Always ask:

- Are we testing as much of the spec and edge cases as we can?
- Are we avoiding testing the same thing?
- How can we be sure a module still works after a swap?

Always avoid:

- Tests that restate the code, such as checking a constant equals the value it was set to
- Testing against a specific implementation

See [tests.md](tests.md) for examples and [mocking.md](mocking.md) for when and how to mock.

## Smells

- **Mysterious Name** is a function, variable or type whose name does not reveal what it does or holds.
- **Duplicated Code** is the same logic shape appearing in more than one place in the scope.
- **Feature Envy** is a method that reaches into another object's data more than its own.
- **Data Clumps** are the same few fields or parameters that keep travelling together.
- **Primitive Obsession** is a primitive or string standing in for a domain concept that deserves its own type.
- **Repeated Switches** are the same `switch` or `if` cascade on the same type recurring across the scope.
- **Shotgun Surgery** is one logical change forcing scattered edits across many files in the scope.
- **Divergent Change** is one file or module edited for several unrelated reasons.
- **Speculative Generality** is abstraction, parameters or hooks added for needs the spec does not have.
- **Message Chains** are long `a.b().c().d()` navigation that the caller should not depend on.
- **Middle Man** is a class or function that mostly delegates onward.
- **Refused Bequest** is a subclass or implementer that ignores or overrides most of what it inherits.

## Deepening Opportunities

A deepening opportunity is a shallow module, a leaking seam or a missing seam that a refactor could turn into a deep module. These questions find suspects:

- Where does understanding one concept require bouncing between many small modules?
- Where is a module's interface nearly as complex as its implementation?
- Where have pure functions been extracted for testability while the bugs hide in how they are called?
- Where do tightly coupled modules leak across their seams?
- Which parts are untested, or hard to test through their current interface?

The deletion test settles a suspect by imagining the module deleted. When its complexity would vanish, the module was a pass-through and the suspect is a deepening opportunity, and when the complexity would scatter across its callers, the module is earning its keep.
