// @ts-check
// rflow's OpenCode V2 plugin. It registers every rflow skill in `flows/` and
// `practices/` under its Claude Code id, `rflow:<name>`, with Claude Code's
// wording rewritten for OpenCode through the rewrite table (docs/adr/0001), and
// gives each user-invoked skill a slash command of the same name. It registers
// every agent in `agents/` as an OpenCode subagent with the same id.
import { readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { rewriteTable } from "./rewrite-table.js";
import { toolActions } from "./tool-actions.js";

/** @typedef {import("./rewrite-table.js").RewriteContext} RewriteContext */

/**
 * The fields of OpenCode's `Skill.Info` that rflow sets.
 * @typedef {object} SkillInfo
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {boolean} autoinvoke
 * @property {string} path absolute path of the skill's SKILL.md
 * @property {string} content
 */

/**
 * The frontmatter keys rflow reads from a SKILL.md or an agent file.
 * @typedef {object} Frontmatter
 * @property {string} name
 * @property {string} description
 * @property {boolean} disableModelInvocation
 * @property {string | undefined} argumentHint what a person types after the slash command, or undefined when the file sets none or an empty value
 * @property {string[] | undefined} tools Claude Code tool names, or undefined when the file sets none
 */

/**
 * One rule of OpenCode's `PermissionV2Ruleset`.
 * @typedef {object} PermissionRule
 * @property {string} action
 * @property {string} resource
 * @property {"allow" | "deny" | "ask"} effect
 */

/**
 * The fields of OpenCode's `AgentV2Info` that rflow sets.
 * @typedef {object} AgentInfo
 * @property {string} name
 * @property {string} description
 * @property {string} system
 * @property {"subagent" | "primary" | "all"} mode
 * @property {PermissionRule[]} permissions
 */

// OpenCode installs plugins into a cache path that changes on each update, so
// the package root comes from this module's own location.
const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Each row's OpenCode text, keyed by its exact Claude Code text. */
const opencodeText = new Map(rewriteTable.map((row) => [row.claude, row.opencode]));

// One alternation of every row, longest first so a row never loses to a shorter
// row that is its prefix.
const claudeText = new RegExp(
  [...opencodeText.keys()]
    .sort((a, b) => b.length - a.length)
    .map((text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|"),
  "g",
);

/**
 * Replaces every piece of Claude-only text with its OpenCode text in one pass,
 * so no replacement is rewritten again by a later row.
 * @param {string} content
 * @param {RewriteContext} context
 */
function rewrite(content, context) {
  return content.replace(claudeText, (match) => {
    const opencode = opencodeText.get(match);
    return typeof opencode === "function" ? opencode(context) : opencode;
  });
}

/**
 * Splits a SKILL.md or an agent file into its frontmatter and body. It reads
 * the unindented `key: value` lines, with a value optionally wrapped in double
 * quotes, and skips indented lines, such as the entries of a `metadata:` block.
 * @param {string} text
 * @returns {{ frontmatter: Frontmatter, body: string }}
 */
function parseMarkdownFile(text) {
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  /** @type {Map<string, string>} */
  const fields = new Map();
  for (const line of (match?.[1] ?? "").split("\n")) {
    const field = /^([\w-]+):\s*(.*)$/.exec(line);
    if (field) fields.set(field[1], field[2].replace(/^"(.*)"$/, "$1"));
  }
  return {
    frontmatter: {
      name: fields.get("name") ?? "",
      description: fields.get("description") ?? "",
      disableModelInvocation: fields.get("disable-model-invocation") === "true",
      argumentHint: fields.get("argument-hint") || undefined,
      tools: fields.get("tools")?.split(",").map((tool) => tool.trim()).filter(Boolean),
    },
    body: text.slice(match?.[0].length ?? 0),
  };
}

/**
 * An rflow skill as OpenCode registers it, plus the argument hint its slash
 * command shows, which stays out of the skill since only a person types
 * arguments.
 * @typedef {object} RflowSkill
 * @property {SkillInfo} info
 * @property {string | undefined} argumentHint
 */

/**
 * The OpenCode skill in a directory, with id `rflow:<directory name>` and its
 * content rewritten.
 * @param {string} skillDir absolute skill directory
 * @returns {RflowSkill}
 */
function readSkill(skillDir) {
  const { frontmatter, body } = parseMarkdownFile(readFileSync(join(skillDir, "SKILL.md"), "utf8"));
  const id = `rflow:${basename(skillDir)}`;
  return {
    info: {
      id,
      name: frontmatter.name || id,
      description: frontmatter.description,
      autoinvoke: !frontmatter.disableModelInvocation,
      path: join(skillDir, "SKILL.md"),
      content: rewrite(body, { pluginRoot: packageRoot, skillDir }),
    },
    argumentHint: frontmatter.argumentHint,
  };
}

/**
 * OpenCode permission rules for a Claude Code `tools` list. Without a list an
 * agent keeps every tool, as in Claude Code. With one it is denied everything
 * and allowed each listed tool's actions.
 * @param {string[] | undefined} tools
 * @returns {PermissionRule[]}
 */
function toolPermissions(tools) {
  if (tools === undefined) return [];
  const actions = new Set(tools.flatMap((tool) => toolActions.get(tool) ?? []));
  return [
    { action: "*", resource: "*", effect: "deny" },
    ...[...actions].map((action) => ({ action, resource: "*", effect: /** @type {const} */ ("allow") })),
  ];
}

/**
 * The OpenCode subagent in an agent file, with id `rflow:<file name>` and its
 * system prompt rewritten.
 * @param {string} agentFile absolute path of the agent's markdown file
 * @returns {{ id: string, info: AgentInfo }}
 */
function readAgent(agentFile) {
  const { frontmatter, body } = parseMarkdownFile(readFileSync(agentFile, "utf8"));
  const id = `rflow:${basename(agentFile, ".md")}`;
  return {
    id,
    info: {
      name: frontmatter.name || id,
      description: frontmatter.description,
      system: rewrite(body, { pluginRoot: packageRoot, skillDir: dirname(agentFile) }),
      mode: "subagent",
      permissions: toolPermissions(frontmatter.tools),
    },
  };
}

/** @param {string} root */
function markdownFiles(root) {
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) => join(root, entry.name));
}

/** @param {string} root */
function childDirectories(root) {
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(root, entry.name));
}

/**
 * The fields of OpenCode's `CommandInvocation` that rflow reads.
 * @typedef {object} CommandInvocation
 * @property {string} sessionID
 * @property {{ text: string, skills?: { id: string }[] }} prompt holds the text typed after the command
 * @property {"steer" | "queue"} delivery
 */

/**
 * The fields of OpenCode's `Command.Info` that rflow sets.
 * @typedef {object} CommandInfo
 * @property {string} name
 * @property {string} description
 * @property {(input: CommandInvocation) => Promise<unknown>} execute
 */

/**
 * The input of OpenCode's `session.prompt` that rflow sends.
 * @typedef {object} PromptInput
 * @property {string} sessionID
 * @property {"steer" | "queue"} delivery
 * @property {string} text
 * @property {{ id: string }[]} skills
 */

/**
 * @typedef {object} SkillEditor
 * @property {(skill: SkillInfo) => void} add
 */

/**
 * @typedef {object} CommandEditor
 * @property {(command: CommandInfo) => void} add
 */

/**
 * OpenCode's agent draft. `update` creates the agent when the id is new.
 * @typedef {object} AgentEditor
 * @property {(id: string, update: (agent: AgentInfo) => void) => void} update
 */

/**
 * The parts of OpenCode's V2 plugin context rflow uses. An OpenCode older than
 * 2.1 lacks the `skill`, `agent` or `command` domain.
 * @typedef {object} PluginContext
 * @property {{ transform: (edit: (editor: SkillEditor) => void) => Promise<void> | void }} [skill]
 * @property {{ transform: (edit: (editor: AgentEditor) => void) => Promise<void> | void }} [agent]
 * @property {{ transform: (edit: (editor: CommandEditor) => void) => Promise<void> | void }} [command]
 * @property {{ prompt: (input: PromptInput) => Promise<unknown> }} session
 */

const versionNote = "rflow needs OpenCode 2.1 or later.";

/**
 * A slash command that prompts the session with the skill attached by id and
 * the typed text as the message, as Claude Code starts a user-invoked skill.
 * OpenCode's command has no hint field and its slash menu cuts a description
 * off at the popup edge, so the argument hint leads the description.
 * @param {PluginContext} ctx
 * @param {RflowSkill} rflowSkill
 * @returns {CommandInfo}
 */
function skillCommand(ctx, { info: skill, argumentHint }) {
  return {
    name: skill.id,
    description: argumentHint === undefined ? skill.description : `${argumentHint} ${skill.description}`,
    /** @param {CommandInvocation} input */
    execute: ({ sessionID, prompt, delivery }) =>
      ctx.session.prompt({
        ...prompt,
        sessionID,
        delivery,
        skills: [...(prompt.skills ?? []), { id: skill.id }],
      }),
  };
}

export default {
  id: "rflow",
  /** @param {PluginContext} ctx */
  async setup(ctx) {
    if (typeof ctx?.skill?.transform !== "function") {
      console.warn(`rflow: this OpenCode has no V2 skill domain, so rflow stays inert. ${versionNote}`);
      return;
    }
    const skills = ["flows", "practices"]
      .flatMap((section) => childDirectories(join(packageRoot, section)))
      .map(readSkill);
    await ctx.skill.transform((editor) => {
      for (const { info } of skills) editor.add(info);
    });
    if (typeof ctx.agent?.transform === "function") {
      const agents = markdownFiles(join(packageRoot, "agents")).map(readAgent);
      await ctx.agent.transform((editor) => {
        for (const { id, info } of agents) {
          editor.update(id, (agent) => {
            const { permissions, ...fields } = info;
            Object.assign(agent, fields);
            agent.permissions.push(...permissions);
          });
        }
      });
    } else {
      console.warn(`rflow: this OpenCode has no V2 agent domain, so its subagents, such as rflow:reviewer, are unregistered. ${versionNote}`);
    }
    if (typeof ctx.command?.transform !== "function") {
      console.warn(`rflow: this OpenCode has no V2 command domain, so the flows have no slash commands. ${versionNote}`);
      return;
    }
    await ctx.command.transform((editor) => {
      for (const skill of skills) {
        if (!skill.info.autoinvoke) editor.add(skillCommand(ctx, skill));
      }
    });
  },
};
