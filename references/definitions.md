
# Layer

A layer is a technical code boundary. For example, schema, API, UI, tests, etc...

# Horizontal Slice

A horizontal slice is work distributed across the same layer for multiple functionalities. The slice itself lacks the ability to provide direct feedback.

# Vertical Slice

A vertical slice is a thin but complete implementation of some functionality end to end, comprised of all necessary layers, providing direct feedback once complete.

# Work Item

A piece of code work that one fresh context can finish, with acceptance criteria and the seams its tests use, such as an Implementation ticket or an ad hoc request. A work item can be blocked by others, and it is ready once every blocker has merged.

# Context Pointer

A reference that a reader follows in place of a copy of the text, such as an issue number, a file path or a commit.

# Foreground Agent/s

A subagent or subagents that block ongoing foreground work.

# Background Agent/s

A subagent or subagents that continue working in the background while foreground work is ongoing. This is distinct from just a subagent that can be used to split up foreground work, stopping the calling agent from continuing.

# Primary Source

The original, first-party document conveying and owning a specific fact. Eg, official docs, source code, specs, first-party APIs.

# Module

Anything with an interface and a local implementation regardless of scale. Examples include, a function, class, package, or a feature spanning several layers.

# Deep Modules

Modules with rich behaviour (complex algorithms, behaviour, state management or edge cases) coupled with a simple interface (minimal, simply structured parameters, few methods, low cognitive load).

# Interface

Everything a caller must know to use a module correctly. This covers the type signature as well as invariants, ordering constraints, error modes, required configuration and performance characteristics.

# Seam

The place where a consumer receives an implementation through an interface, so the implementation can change without editing the consumer, such as a parameter typed by the interface. It applies at any level whether it be an API or a utility module.

# Implementation

The code behind an interface that produces the behaviour its consumers see. A module has an implementation and is not one.