# Models

The repo's team chose each rflow agent's model in its `models.json`, so starting an agent on that model is the user's explicit request.

Get an agent's model by running this from the repo being worked on, where `<plugin root>` is the directory that holds the `references/` directory this file sits in, `<agent>` is the agent's name without `rflow:`, such as `developer` for `rflow:developer`, and `<harness>` is `claude` in Claude Code and `opencode` in OpenCode.

```bash
"<plugin root>/scripts/rflow" model <agent> <harness>
```

Start the agent with `model` set to the line the script prints, or leave `model` unset when it prints nothing, and read neither the agent's file nor `models.json`.
