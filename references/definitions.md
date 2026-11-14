# Seam

A seam is the location of an interface, between an implementation and its consumers, such as tests and callers, who never reach inside. It applies at any level whether it be an API or a utility module.

# Layer

A layer is a technical code boundary. For example, schema, API, UI, tests, etc...

# Horizontal Slice

A horizontal slice is work distributed across the same layer for multiple functionalities. The slice itself lacks the ability to provide direct feedback.

# Vertical Slice

A vertical slice is a thin but complete implementation of some functionality end to end, comprised of all necessary layers, providing direct feedback once complete.

# Foreground Agent/s

A subagent or subagents that block ongoing foreground work.

# Background Agent/s

A subagent or subagents that continue working in the background while foreground work is ongoing. This is distinct from just a subagent that can be used to split up foreground work, stopping the calling agent from continuing.

# Primary Source

The original, first-party document conveying and owning a specific fact. Eg, official docs, source code, specs, first-party APIs.