# Skills start each rflow agent on the model `rflow model` prints for it

Orchestrators that read each agent's tier and the `models.json` model themselves paired them wrong in 2 of 34 rflow sessions, since Claude Code's shell runs `grep` as threaded ugrep, which printed a two-file `grep -h` in swapped order in 252 of 500 runs (#125). So `scripts/rflow` pairs them, printing the model of one agent's tier for one harness, and skills pass that one value with no lookup of their own, which works the same in Claude Code and OpenCode and keeps the rule in the script.

## Considered Options

- A Claude Code `PreToolUse` hook on `Agent` that denies a call whose `model` differs from the tier's, with OpenCode setting each agent's model at registration, deferred because it adds a hook to the plugin and a second mechanism per harness, while the script removes the pairing that went wrong.
- A hook that rewrites `model` through `updatedInput`, rejected because auto mode can deny a rewritten `Agent` call and drops the rewrite on a repeated call (code.claude.com/docs/en/hooks).
- A mod's `agent.spawn` hook that sets the model, deferred because admins can turn off user mods while plugin hooks keep running, and its effect in auto mode is undocumented.
- `model` in agent frontmatter, rejected because the `model` an Agent call passes outranks it and the cached plugin copy is shared by every repo, while `models.json` is per repo.
- `CLAUDE_CODE_SUBAGENT_MODEL` or `Agent(model:...)` permission rules, rejected because neither ties a model to one agent.

## Consequences

- The one call to `rflow model` lives in `references/models.md`, which locates the script under the plugin root that holds its `references/` folder, so the practices that start agents keep pointing there. This is the one script call a reference holds, since `${CLAUDE_PLUGIN_ROOT}` is not substituted there.
- The orchestrator still copies the printed value into the Agent call, so a run that starts an agent on a model other than the one `rflow model` printed is the signal to revisit the deny hook.
- In OpenCode, a `model` on the `subagent` call overrides one set at registration, so registration alone would not have fixed the bug there.
