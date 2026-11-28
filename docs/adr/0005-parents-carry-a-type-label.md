# Parents carry a type label

A spec carries `type:spec` and a map carries `type:map`, from the same `type:` prefix that tickets use, so every issue carries exactly one `type:` label naming what it is. A flow treats an issue as a map only when `type:map` is present, so specs published before the label still work.

## Considered Options

- Telling a spec by its `kind:` label and a map by having sub-issues, rejected because a parent has no sub-issues until its first ticket is attached and an Implementation ticket with no parent also carries `kind:`.
- A `parent:spec` and `parent:map` prefix, rejected because it reads as naming the issue's parent, which describes the tickets, and adds a fifth prefix.
- GitHub's native issue types, rejected because they are set per account, their defaults clash with rflow's types and `rflow labels` cannot create them.
- A heading in the body, rejected because bodies are prose anyone can edit.

## Consequences

- `setup` creates the two labels from the Labels table, and the script needs no change.
- Maps from the earlier wayfinder carry `wayfinder:map` and are not recognised until relabelled.
