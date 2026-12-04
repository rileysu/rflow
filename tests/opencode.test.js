// Tests the OpenCode plugin through the seam a harness sees: `setup` called
// with a fake `ctx` that records what each domain's `transform` receives.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import plugin from "../opencode/plugin.js";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Parses a JSON file named relative to the repo root. */
const readJson = (path) => JSON.parse(readFileSync(join(repoRoot, path), "utf8"));

/** The files `npm pack` would ship, each with its path and mode. */
function packedFiles() {
  const [pack] = JSON.parse(execFileSync("npm", ["pack", "--dry-run", "--json"], { cwd: repoRoot, encoding: "utf8" }));
  return pack.files;
}

/**
 * A fake V2 `ctx` whose `skill.transform`, `agent.transform` and
 * `command.transform` record every skill, agent and command added, and whose
 * `session.prompt` records every prompt. Its agent draft creates an agent on
 * the first `update` of an id, as OpenCode's does.
 */
function fakeContext() {
  /** @type {Array<Record<string, unknown>>} */
  const skills = [];
  /** @type {Array<Record<string, any>>} */
  const commands = [];
  /** @type {Array<Record<string, unknown>>} */
  const prompts = [];
  const skillEditor = {
    list: () => skills,
    get: (id) => skills.find((skill) => skill.id === id),
    add: (skill) => skills.push(skill),
    update: () => {},
    remove: () => {},
  };
  /** @type {Map<string, Record<string, any>>} */
  const agents = new Map();
  const agentEditor = {
    update: (id, update) => {
      if (!agents.has(id)) agents.set(id, { id, mode: "all", hidden: false, request: { headers: {}, body: {} }, permissions: [] });
      update(agents.get(id));
    },
  };
  const commandEditor = { add: (command) => commands.push(command) };
  const transform = (editor) => async (callback) => {
    callback(editor);
    return { dispose: async () => {} };
  };
  const ctx = {
    skill: { transform: transform(skillEditor) },
    agent: { transform: transform(agentEditor) },
    command: { transform: transform(commandEditor) },
    session: {
      prompt: async (input) => {
        prompts.push(input);
      },
    },
  };
  return { ctx, skills, agents, commands, prompts };
}

/** Runs `setup` and returns the recorded agents keyed by id. */
async function registeredAgents() {
  const { ctx, agents } = fakeContext();
  await plugin.setup(ctx);
  return agents;
}

/** Runs `setup` and returns the recorded skills keyed by id. */
async function registeredSkills() {
  const { ctx, skills } = fakeContext();
  await plugin.setup(ctx);
  return new Map(skills.map((skill) => [skill.id, skill]));
}

/** Runs `setup` and returns the recorded commands keyed by name, and the prompts they send. */
async function registeredCommands() {
  const { ctx, commands, prompts } = fakeContext();
  await plugin.setup(ctx);
  return { commands: new Map(commands.map((command) => [command.name, command])), prompts };
}

/** The skill directories in one section of the tree, leaving out files such as a Finder .DS_Store. */
const skillNames = (section) =>
  readdirSync(join(repoRoot, section), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

/** Each rflow skill's name mapped to its SKILL.md path, from both sections of the tree. */
const rflowSkillFiles = new Map(
  ["flows", "practices"].flatMap((section) =>
    skillNames(section).map((name) => [name, join(repoRoot, section, name, "SKILL.md")]),
  ),
);
const rflowSkillNames = [...rflowSkillFiles.keys()];

/**
 * One agent file as it sits in `agents/`.
 * @typedef {object} AgentFile
 * @property {string} id `rflow:<file name>`
 * @property {string} name
 * @property {string} description
 * @property {string[] | undefined} tools the Claude Code tools its frontmatter lists, or undefined when it lists none
 * @property {string} body the text after its frontmatter
 */

/** @type {readonly AgentFile[]} */
const agentFiles = readdirSync(join(repoRoot, "agents"))
  .filter((name) => name.endsWith(".md"))
  .map((name) => {
    const [, frontmatter, body] = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(readFileSync(join(repoRoot, "agents", name), "utf8"));
    const field = (key) => new RegExp(`^${key}: (.*)$`, "m").exec(frontmatter)?.[1];
    return {
      id: `rflow:${basename(name, ".md")}`,
      name: field("name"),
      description: field("description"),
      tools: field("tools")?.split(",").map((tool) => tool.trim()),
      body,
    };
  });

before(() => {
  // OpenCode starts plugins from the user's project, never the plugin root.
  process.chdir(tmpdir());
});

test("the default export is the V2 plugin shape with id rflow", () => {
  assert.equal(plugin.id, "rflow");
  assert.equal(typeof plugin.setup, "function");
});

// OpenCode loads a plugin directory by its package name only when package.json
// has `exports`, and otherwise loads the directory's own index.js.
test("the package name resolves to the plugin, as OpenCode loads a plugin directory", () => {
  assert.equal(import.meta.resolve(readJson("package.json").name), new URL("../opencode/plugin.js", import.meta.url).href);
});

test("every rflow skill registers as rflow:<directory name> with its description and real SKILL.md path", async () => {
  const skills = await registeredSkills();

  assert.deepEqual(
    [...skills.keys()].sort(),
    rflowSkillNames.map((name) => `rflow:${name}`).sort(),
  );
  for (const name of rflowSkillNames) {
    const skill = skills.get(`rflow:${name}`);
    assert.equal(skill.name, name);
    assert.equal(skill.path, rflowSkillFiles.get(name));
    assert.ok(typeof skill.description === "string" && skill.description.length > 0);
  }
});

test("a skill is autoinvoked unless its SKILL.md sets disable-model-invocation: true", async () => {
  const skills = await registeredSkills();

  for (const name of rflowSkillNames) {
    const skillFile = readFileSync(rflowSkillFiles.get(name), "utf8");
    const userInvoked = /^disable-model-invocation: true$/m.test(skillFile);
    assert.equal(skills.get(`rflow:${name}`).autoinvoke === false, userInvoked, `rflow:${name}`);
  }
});

test("a ctx without skill.transform makes setup log one line and return", async (t) => {
  const warn = t.mock.method(console, "warn", () => {});
  const log = t.mock.method(console, "log", () => {});
  const error = t.mock.method(console, "error", () => {});

  for (const ctx of [{}, { skill: {} }]) {
    await plugin.setup(ctx);
  }

  const lines = [...warn.mock.calls, ...log.mock.calls, ...error.mock.calls];
  assert.equal(lines.length, 2);
  for (const call of lines) {
    assert.equal(call.arguments.length, 1);
    assert.doesNotMatch(String(call.arguments[0]), /\n/);
  }
});

test("each user-invoked skill has a command of the same name and model-invoked skills have none", async () => {
  const skills = await registeredSkills();
  const { commands } = await registeredCommands();

  const userInvoked = [...skills.values()].filter((skill) => skill.autoinvoke === false);
  assert.deepEqual(
    [...commands.keys()].sort(),
    userInvoked.map((skill) => skill.id).sort(),
  );
  for (const skill of userInvoked) {
    assert.equal(commands.get(skill.id).description, skill.description, skill.id);
  }
  assert.ok(commands.size > 0);
});

const leftoverText = /\$\{CLAUDE_|\$ARGUMENTS|EnterWorktree|ExitWorktree|isolation: "worktree"|Agent call|mattpocock-skills|setup-matt-pocock-skills/;

// The plugin rewrites only SKILL.md and an agent's body, so a reference or a
// skill's supporting file reaches OpenCode as written.
test("every file OpenCode reads from a skill, an agent or references/ is free of Claude-only text and Pocock ids", async () => {
  const skills = await registeredSkills();
  const agents = await registeredAgents();

  for (const [name, skillFile] of rflowSkillFiles) {
    const dir = dirname(skillFile);
    for (const file of readdirSync(dir, { recursive: true })) {
      if (!statSync(join(dir, file)).isFile()) continue;
      const text = file === "SKILL.md" ? skills.get(`rflow:${name}`).content : readFileSync(join(dir, file), "utf8");
      assert.doesNotMatch(text, leftoverText, `${name}/${file}`);
    }
  }
  for (const [id, agent] of agents) assert.doesNotMatch(agent.system, leftoverText, id);
  for (const name of readdirSync(join(repoRoot, "references"))) {
    assert.doesNotMatch(readFileSync(join(repoRoot, "references", name), "utf8"), leftoverText, name);
  }
});

test("every agent names a tier that setup's models.json maps for both harnesses", () => {
  const { tiers } = readJson("flows/setup/models.json");
  for (const name of readdirSync(join(repoRoot, "agents"))) {
    const tier = /^tier: (\w+)$/m.exec(readFileSync(join(repoRoot, "agents", name), "utf8"))?.[1];
    assert.ok(tier, `${name} names no tier`);
    assert.ok(tiers[tier]?.claude && tiers[tier]?.opencode, `${name} names unmapped tier ${tier}`);
  }
});

// Flows call practices through the Skill tool, which reaches only a skill the
// model may invoke.
test("every practice registers as an autoinvoked skill with no slash command", async () => {
  const skills = await registeredSkills();
  const { commands } = await registeredCommands();

  for (const name of skillNames("practices")) {
    assert.equal(skills.get(`rflow:${name}`).autoinvoke, true, name);
    assert.ok(!commands.has(`rflow:${name}`), name);
  }
});

test("a command's execute prompts the session with its skill attached and the typed text as the message", async () => {
  const { commands, prompts } = await registeredCommands();
  const [command] = commands.values();

  await command.execute({
    sessionID: "ses_1",
    prompt: { text: "42 rename the flag", skills: [{ id: "rflow:finish" }] },
    delivery: "steer",
  });

  assert.deepEqual(prompts, [
    {
      sessionID: "ses_1",
      text: "42 rename the flag",
      skills: [{ id: "rflow:finish" }, { id: command.name }],
      delivery: "steer",
    },
  ]);
});

test("a ctx without command.transform registers the skills and skips the commands with one logged line", async (t) => {
  const warn = t.mock.method(console, "warn", () => {});
  const log = t.mock.method(console, "log", () => {});
  const error = t.mock.method(console, "error", () => {});

  for (const command of [undefined, {}]) {
    const { ctx, skills } = fakeContext();
    await plugin.setup({ ...ctx, command });
    assert.ok(skills.some((skill) => skill.autoinvoke === false));
  }

  const lines = [...warn.mock.calls, ...log.mock.calls, ...error.mock.calls];
  assert.equal(lines.length, 2);
  for (const call of lines) {
    assert.equal(call.arguments.length, 1);
    assert.doesNotMatch(String(call.arguments[0]), /\n/);
  }
});

test("package.json and .claude-plugin/plugin.json agree on version", () => {
  assert.equal(readJson("package.json").version, readJson(".claude-plugin/plugin.json").version);
});

test("the packed package declares no mattpocock-skills dependency", () => {
  const lockfile = readJson("package-lock.json");

  assert.ok(packedFiles().some((file) => file.path === "package.json"));
  assert.equal(readJson("package.json").dependencies, undefined);
  assert.deepEqual(Object.keys(lockfile.packages), [""]);
  assert.equal(lockfile.packages[""].dependencies, undefined);
});

test("no Claude Code manifest or repo setting names the mattpocock marketplace", () => {
  const plugin = readJson(".claude-plugin/plugin.json");
  const marketplace = readJson(".claude-plugin/marketplace.json");

  assert.equal(plugin.dependencies, undefined);
  assert.equal(marketplace.allowCrossMarketplaceDependenciesOn, undefined);
  assert.deepEqual(Object.keys(readJson(".claude/settings.json").extraKnownMarketplaces), ["rflow"]);
  for (const { keywords } of [plugin, readJson("package.json")]) {
    assert.ok(!keywords.includes("mattpocock"));
  }
});

test("the packed plugin holds flows/, practices/, references/ and an executable scripts/rflow", () => {
  const modes = new Map(packedFiles().map((file) => [file.path, file.mode]));

  for (const path of rflowSkillFiles.values()) assert.ok(modes.has(path.slice(repoRoot.length + 1)), path);
  for (const name of readdirSync(join(repoRoot, "references"))) assert.ok(modes.has(`references/${name}`), name);
  assert.ok(modes.has("opencode/plugin.js"));
  assert.equal(modes.get("scripts/rflow") & 0o111, 0o111, "scripts/rflow is executable");
});

test("the packed plugin holds no agents/openai.yaml", () => {
  assert.deepEqual(packedFiles().map((file) => file.path).filter((path) => path.endsWith("openai.yaml")), []);
});

test("every agent in agents/ registers as an rflow:<file name> subagent with its frontmatter and its body as the system prompt", async () => {
  const agents = await registeredAgents();

  assert.deepEqual([...agents.keys()].sort(), agentFiles.map(({ id }) => id).sort());
  for (const { id, name, description, body } of agentFiles) {
    const agent = agents.get(id);
    assert.equal(agent.name, name, id);
    assert.equal(agent.description, description, id);
    assert.equal(agent.mode, "subagent", id);
    assert.equal(agent.system.trimStart().split("\n")[0], body.trimStart().split("\n")[0], id);
    assert.doesNotMatch(agent.system, /^---$/m, id);
  }
});

/**
 * The OpenCode permission actions that let an agent use each Claude Code tool.
 * Claude Code's Read reaches any path, which in OpenCode also takes
 * `external_directory`.
 * @type {ReadonlyMap<string, readonly string[]>}
 */
const opencodeActions = new Map([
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

// An agent reaches in OpenCode only what its Claude Code tools list allows it, so
// the reviewer cannot edit and no agent delegates unless it lists Agent.
test("an agent's tools list becomes deny-all plus an allow for each action of each listed tool", async () => {
  const agents = await registeredAgents();

  for (const { id, tools } of agentFiles) {
    const [deny, ...allows] = agents.get(id).permissions;
    if (tools === undefined) {
      assert.equal(deny, undefined, id);
      continue;
    }
    const expected = new Set(tools.flatMap((tool) => {
      assert.ok(opencodeActions.has(tool), `${id} lists ${tool}, which no OpenCode action stands for`);
      return opencodeActions.get(tool);
    }));
    assert.deepEqual(deny, { action: "*", resource: "*", effect: "deny" }, id);
    for (const rule of allows) assert.deepEqual({ ...rule, action: "" }, { action: "", resource: "*", effect: "allow" }, id);
    assert.deepEqual(allows.map((rule) => rule.action).sort(), [...expected].sort(), id);
  }
});

// Claude Code starts an agent by `subagent_type` and OpenCode by the subagent
// tool's `agent` parameter, which must name an agent the plugin registered.
test("every agent a registered skill starts is a registered agent id, and no skill holds subagent_type", async () => {
  const { ctx, skills, agents } = fakeContext();
  await plugin.setup(ctx);
  let starts = 0;

  for (const skill of skills) {
    assert.doesNotMatch(skill.content, /subagent_type/, skill.id);
    for (const [, id] of skill.content.matchAll(/agent: "([^"]+)"/g)) {
      assert.ok(agents.has(id), `${skill.id} starts unregistered agent ${id}`);
      starts += 1;
    }
  }
  assert.ok(starts > 0, "found no agent starts");
});

test("a ctx without agent.transform logs one line and still registers skills and commands", async (t) => {
  const warn = t.mock.method(console, "warn", () => {});
  const { ctx, skills, commands } = fakeContext();
  delete ctx.agent;

  await plugin.setup(ctx);

  assert.equal(warn.mock.calls.length, 1);
  assert.match(String(warn.mock.calls[0].arguments[0]), /no V2 agent domain/);
  assert.ok(skills.length > 0);
  assert.ok(commands.length > 0);
});

test("the packed plugin holds every agent file", () => {
  const packed = new Set(packedFiles().map((file) => file.path));

  for (const name of readdirSync(join(repoRoot, "agents"))) assert.ok(packed.has(`agents/${name}`), name);
});
