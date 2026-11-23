// @ts-check
// The rewrite table pairs each piece of Claude-only text in a skill with its
// OpenCode text (docs/adr/0001). It is the only harness-specific text the
// plugin holds. Add a row per Claude-only sentence or phrase, matching the
// skills word for word.

/**
 * The places a registered skill's paths resolve to.
 * @typedef {object} RewriteContext
 * @property {string} pluginRoot absolute path of the installed rflow package
 * @property {string} skillDir absolute path of the skill's directory
 */

/**
 * One piece of Claude-only text and what OpenCode reads in its place.
 * @typedef {object} RewriteRow
 * @property {string} claude the exact Claude Code text
 * @property {string | ((context: RewriteContext) => string)} opencode
 */

/** @type {readonly RewriteRow[]} */
export const rewriteTable = [
  { claude: "${CLAUDE_PLUGIN_ROOT}", opencode: ({ pluginRoot }) => pluginRoot },
  { claude: "${CLAUDE_SKILL_DIR}", opencode: ({ skillDir }) => skillDir },
  // OpenCode's `session_move` runs only inside `execute`.
  {
    claude: "EnterWorktree with `path` set to the printed path",
    opencode: "`session_move` through `execute` with `directory` set to the printed path",
  },
  {
    claude: 'ExitWorktree with `action: "keep"`',
    opencode: "`session_move` through `execute` with `directory` set to the main checkout",
  },
  // OpenCode substitutes `$ARGUMENTS` only in command templates, and a command
  // sends the typed text as the message beside the attached skill.
  { claude: "`$ARGUMENTS` holds", opencode: "The text typed after the command holds" },
  { claude: "`$ARGUMENTS`", opencode: "the text typed after the command" },
  { claude: "one Agent call each", opencode: "one `subagent` tool call each" },
  // The plugin registers each agent in `agents/` under the same id, and
  // OpenCode's `subagent` tool picks one by its `agent` parameter.
  {
    claude: 'through the Agent tool with `subagent_type: "rflow:reviewer"`',
    opencode: 'through the `subagent` tool with `agent: "rflow:reviewer"`',
  },
  {
    claude: 'through the Agent tool with `subagent_type: "rflow:researcher"`',
    opencode: 'through the `subagent` tool with `agent: "rflow:researcher"`',
  },
  {
    claude: 'through the Agent tool with `subagent_type: "rflow:developer"`',
    opencode: 'through the `subagent` tool with `agent: "rflow:developer"`',
  },
  {
    claude: 'through the Agent tool with `subagent_type: "rflow:integrator"`',
    opencode: 'through the `subagent` tool with `agent: "rflow:integrator"`',
  },
  {
    claude: "one background Agent call",
    opencode: "one `subagent` tool call with `background: true`",
  },
];
