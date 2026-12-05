# OpenCode installs rflow from npm as `rflow@latest`

OpenCode installed the bare git spec `rflow@git+https://github.com/rileysu/rflow.git` once on Nov 30 and kept running that 1.0.2 copy through 5 version bumps, since from 2.4.0 it updates a plugin by itself, at launch and every 24 hours, only when the spec names something that moves, being an npm dist-tag such as `@latest`, a version range, a git branch or a git `#semver:` range (#132). So each release publishes rflow to npm, and `rflow:setup` writes `rflow@latest`, the path OpenCode documents for plugins and the one popular OpenCode plugins use, so the version bump that ships a Claude Code update ships the OpenCode one too.

## Considered Options

- A git `#semver:^1` spec with a `v<version>` tag pushed on each version bump, rejected because OpenCode documents only npm publishing and a new major needs setup to rewrite the range.
- A git `#main` spec, rejected because every merge would reach users, so the version bump would no longer decide what ships.
- A git tag or commit pin, rejected because OpenCode never moves a pinned spec, so setup would rewrite every user's config on each release.
- `npm` with a range such as `rflow@^1`, rejected because Claude Code's marketplace gives users the newest version across majors, and `@latest` keeps both harnesses on the same version.
- Formerly the bare git spec, changed because OpenCode never updates it.

## Consequences

- An install that already holds the bare git spec stays on its cached copy until its `opencode.json` names `rflow@latest`, which rerunning `/rflow:setup` writes.
- The rflow repo's own `opencode.json` loads the checkout through `"./"`, since a package spec there would run the published copy, and OpenCode keeps the first of two plugins with the ID `rflow`.
