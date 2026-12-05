// Tests the OpenCode plugin through the seam a harness sees: `setup` called
// with a fake `ctx` that records what each domain's `transform` receives.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";

import plugin from "../opencode/plugin.js";
import { toolActions } from "../opencode/tool-actions.js";
import { agentFiles, childDirectories, packedFiles, repoRoot, splitFrontmatter } from "./repo.js";

/** Parses a JSON file named relative to the repo root. */
const readJson = (path) => JSON.parse(readFileSync(join(repoRoot, path), "utf8"));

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

/** The skill names in one section of the tree. */
const skillNames = (section) => childDirectories(join(repoRoot, section)).map((dir) => basename(dir));

/** Each rflow skill's name mapped to its SKILL.md path, from both sections of the tree. */
const rflowSkillFiles = new Map(
  ["flows", "practices"].flatMap((section) =>
    childDirectories(join(repoRoot, section)).map((dir) => [basename(dir), join(dir, "SKILL.md")]),
  ),
);
const rflowSkillNames = [...rflowSkillFiles.keys()];

/** The `argument-hint` a skill's SKILL.md sets without its surrounding double quotes, or undefined when it sets none or an empty value. */
const argumentHint = (name) =>
  /^argument-hint:\s*(.*)$/m
    .exec(splitFrontmatter(readFileSync(rflowSkillFiles.get(name), "utf8")).frontmatter)?.[1]
    .replace(/^"(.*)"$/, "$1") || undefined;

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
  assert.ok(commands.size > 0);
});

// OpenCode's slash menu shows only a command's description, cut off at the
// popup edge, so the hint leads it.
test("a command's description is its skill's argument-hint and description, or the description alone when the skill sets no hint", async () => {
  const skills = await registeredSkills();
  const { commands } = await registeredCommands();
  let hinted = 0;

  for (const command of commands.values()) {
    const skill = skills.get(command.name);
    const hint = argumentHint(skill.name);
    if (hint !== undefined) hinted += 1;
    assert.equal(command.description, hint === undefined ? skill.description : `${hint} ${skill.description}`, command.name);
  }
  assert.ok(hinted > 0, "found no command whose skill sets argument-hint");
});

// Only a person types arguments, so the hint stays out of what the model reads.
test("no registered skill's description holds its argument-hint", async () => {
  const skills = await registeredSkills();

  for (const name of rflowSkillNames) {
    const hint = argumentHint(name);
    if (hint !== undefined) assert.ok(!skills.get(`rflow:${name}`).description.includes(hint), name);
  }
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
      assert.ok(toolActions.has(tool), `${id} lists ${tool}, which no OpenCode action stands for`);
      return toolActions.get(tool);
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

// A Batch holds the Reports one audit or retro picked under one report label,
// and a Report holds one finding, so setup must create `type:batch`, each Batch
// template must exist with its sections, and a Report's resolution keeps no
// record of numbered findings.
const repoText = (path) => readFileSync(join(repoRoot, path), "utf8");

test("the Parents table of the tickets reference has a Batch row, so the Labels type row gives setup type:batch", () => {
  const text = repoText("references/tickets.md");
  const start = text.indexOf("# Parents\n");
  const parents = text.slice(start, text.indexOf("\n# ", start + 1));
  const labelsStart = text.indexOf("# Labels\n");
  const labels = text.slice(labelsStart, text.indexOf("\n# ", labelsStart + 1));

  assert.match(parents, /^\| Batch \|/m);
  assert.match(labels, /^\| `type:<type>`, one per row of the Types and Parents tables/m);
});

test("write-tickets and resolve-ticket each hold a batch.md template with its sections", () => {
  const sections = {
    "practices/write-tickets/templates/batch.md": ["Found during"],
    "practices/resolve-ticket/templates/batch.md": ["Answer"],
  };

  for (const [path, headings] of Object.entries(sections)) {
    for (const heading of headings) assert.match(repoText(path), new RegExp(`^## ${heading}$`, "m"), path);
  }
});

test("the Report resolution template holds no Split off or Left out section", () => {
  assert.doesNotMatch(repoText("practices/resolve-ticket/templates/report.md"), /^## (Split off|Left out)$/m);
});
