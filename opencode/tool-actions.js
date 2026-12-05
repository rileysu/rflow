// @ts-check
// The tool table pairs each Claude Code tool an agent's `tools` list can name
// with the OpenCode permission actions that let an agent use it. Add a row per
// tool an agent in `agents/` lists.

/**
 * The OpenCode permission actions each Claude Code tool name stands for.
 * Claude Code's Read reaches any path, so it also allows OpenCode's
 * `external_directory`, which an agent needs to read a sibling worktree.
 * @type {ReadonlyMap<string, readonly string[]>}
 */
export const toolActions = new Map([
  ["Read", ["read", "external_directory"]],
  ["Grep", ["grep"]],
  ["Glob", ["glob"]],
  ["Bash", ["shell"]],
  ["Edit", ["edit"]],
  ["Write", ["edit"]],
  ["WebFetch", ["webfetch"]],
  ["WebSearch", ["websearch"]],
  ["Agent", ["subagent"]],
  ["Skill", ["skill"]],
]);
