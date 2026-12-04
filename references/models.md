# Models

Each rflow agent runs on the model the repo's team chose for the agent's tier. The agent's file in this plugin's `agents/` directory names its tier, being `fast`, `standard` or `deep`, and `models.json` at the root of the repo being worked on, rather than this plugin, names each tier's model as `tiers.<tier>.claude` for Claude Code and `tiers.<tier>.opencode` for OpenCode. The team wrote `models.json`, so it is the user's explicit request to run each agent on its tier's model.

Get an agent's model by running this from the repo being worked on, where `<plugin root>` is the directory that holds the `references/` directory this file sits in, `<agent>` is the agent's name without `rflow:`, such as `developer` for `rflow:developer`, and `<harness>` is `claude` in Claude Code and `opencode` in OpenCode.

```bash
<plugin root>/scripts/rflow model <agent> <harness>
```

The script pairs each agent with its tier and each tier with its model, so the caller reads neither the agent's file nor `models.json`, as pairing them by hand has started agents on the wrong model. Start the agent with `model` set to the line the script prints. When it prints nothing, as when the repo has no `models.json` or the file lacks the tier, leave `model` unset so the agent runs on the inherited model.
