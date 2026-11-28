# A map aims at a question and closes with its answer

A map's destination is one question whose answer is a set of decisions, such as how many specs an outcome needs or what common base they share, rather than an outcome to build. `wayfinder` closes the map once the user agrees the answer, with a resolution comment holding the answer, its next steps and a link per decision, so one map can feed one `plan`, several or none.

## Considered Options

- Formerly the destination was the topic `plan` would turn into a spec or a ticket, and `plan` closed the map, changed because a map whose answer is several specs, a structure or no work at all has no single topic to hand off.
- A decision area with no single question, rejected because it has no checkable end and so leaves fog and out of scope without a boundary.
- Renaming the destination to a map question, rejected because the term already runs through the glossary, the template and the ADRs, and its new definition carries the meaning.
- The answer in a section of the map body, rejected because every other ticket keeps its answer in its resolution comment (ADR 0004).
- Outcome-shaped ideas as Reports or in a map section, rejected because decisions about the map's own concerns belong in its answer, and Reports stay for matters outside the map.

## Consequences

- The map is done only when the user agrees the destination is reached. An empty frontier and fog can come before that, which calls for grilling the gap, or after it, which closes the open tickets as not planned.
- Charting always publishes the map, even when the charting grill answers the question, so every answer has a resolution comment for `plan` to read.
- `plan` reads a map through its resolution comment and never closes it.
