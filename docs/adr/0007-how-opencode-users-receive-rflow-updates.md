# OpenCode installs rflow from git by a `#semver:*` range over release tags

OpenCode installed the bare git spec `rflow@git+https://github.com/rileysu/rflow.git` once on Nov 30 and kept running that 1.0.2 copy through 5 version bumps, since from 2.4.0 it updates a plugin by itself, at launch and every 24 hours, only when the spec names something that moves, being an npm dist-tag such as `@latest`, a version range, a git branch or a git `#semver:` range (#132). So each version bump on `main` pushes the tag `v<version>`, and `rflow:setup` writes `rflow@git+https://github.com/rileysu/rflow.git#semver:*`, which keeps the GitHub repo as rflow's only channel and lets the version bump that ships a Claude Code update ship the OpenCode one too.

## Considered Options

- npm publishing with `rflow@latest`, the only path OpenCode documents and the one popular OpenCode plugins use, rejected to keep the GitHub repo as the only channel, with no registry account or publish token to keep.
- A git `#main` spec, rejected because every merge would reach users, so the version bump would no longer decide what ships.
- A git tag or commit pin, rejected because OpenCode never moves a pinned spec, so setup would rewrite every user's config on each release.
- A `#semver:^1` range, rejected because Claude Code's marketplace gives users the newest version across majors, and `*` keeps both harnesses on the same version.
- Formerly the bare git spec, changed because OpenCode never updates it.

## Consequences

- An install that already holds the bare git spec stays on its cached copy until its `opencode.json` names the `#semver:*` spec, which rerunning `/rflow:setup` writes.
- A version with no `v<version>` tag never reaches OpenCode users, so tagging is part of the release rather than a step someone remembers.
- The rflow repo's own `opencode.json` loads the checkout through `"./"`, since a git spec there would run the cached release, and OpenCode keeps the first of two plugins with the ID `rflow`.
