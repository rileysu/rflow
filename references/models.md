# Models

Each rflow agent runs on the model the repo's team chose for the agent's tier. Two files hold that choice.

- The agent's file names its `tier`, being `fast`, `standard` or `deep`, in its frontmatter. The file sits in this plugin's `agents/` directory, beside the `references/` directory that holds this file, so `rflow:developer` is `agents/developer.md`.
- `models.json` at the root of the repo being worked on, rather than this plugin, names the model of each tier, as `tiers.<tier>.claude` for Claude Code and `tiers.<tier>.opencode` for OpenCode.

The team wrote `models.json`, so it is the user's explicit request to run each agent on its tier's model. Start each rflow agent with `model` set to that model. Leave `model` unset when the repo has no `models.json` or the file lacks the tier, so the agent runs on the inherited model.
