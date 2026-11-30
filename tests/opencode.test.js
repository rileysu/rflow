// Tests the OpenCode plugin through the seam a harness sees: `setup` called
// with a fake `ctx` that records what each domain's `transform` receives.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { accessSync, constants, existsSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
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

test("user-invoked rflow skills carry autoinvoke false and rflow:finish does not", async () => {
  const skills = await registeredSkills();

  for (const name of rflowSkillNames) {
    const skillFile = readFileSync(rflowSkillFiles.get(name), "utf8");
    const userInvoked = /^disable-model-invocation: true$/m.test(skillFile);
    assert.equal(skills.get(`rflow:${name}`).autoinvoke === false, userInvoked, `rflow:${name}`);
  }
  assert.notEqual(skills.get("rflow:finish").autoinvoke, false);
});

test("every skill named in a Skill tool call is a registered id", async () => {
  const skills = await registeredSkills();
  const skillToolCall = /Skill tool (?:with|twice, for|three times, for) ((?:["`][^"`]+["`](?:, | and )?)+)/g;
  let calls = 0;

  for (const skill of skills.values()) {
    for (const call of skill.content.matchAll(skillToolCall)) {
      for (const [, id] of call[1].matchAll(/["`]([^"`]+)["`]/g)) {
        assert.ok(skills.has(id), `${skill.id} calls the Skill tool with unregistered ${id}`);
        calls += 1;
      }
    }
  }
  assert.ok(calls > 0, "found no Skill tool calls");
});

test("no registered skill or shared reference holds a mattpocock-skills id", async () => {
  const skills = await registeredSkills();
  const pocockId = /mattpocock-skills/;

  for (const skill of skills.values()) {
    assert.doesNotMatch(skill.id, pocockId);
    assert.doesNotMatch(skill.content, pocockId, skill.id);
  }
  for (const name of readdirSync(join(repoRoot, "references"))) {
    assert.doesNotMatch(readFileSync(join(repoRoot, "references", name), "utf8"), pocockId, name);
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

test("no registered content contains ${CLAUDE_, and every substituted path exists", async () => {
  const skills = await registeredSkills();
  const pluginPath = new RegExp(`${repoRoot.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/[\\w./-]+`, "g");
  let scriptCalls = 0;

  for (const skill of skills.values()) {
    assert.doesNotMatch(skill.content, /\$\{CLAUDE_/, skill.id);
    for (const [path] of skill.content.matchAll(pluginPath)) {
      assert.ok(existsSync(path), `${skill.id} names missing ${path}`);
      if (path.endsWith("/scripts/rflow")) {
        accessSync(path, constants.X_OK);
        scriptCalls += 1;
      }
    }
  }
  assert.ok(scriptCalls > 0, "found no script calls");
});

test("the integrator removes each developer's worktree with rflow close", async () => {
  const integrator = (await registeredAgents()).get("rflow:integrator");

  assert.match(integrator.system, /scripts\/rflow" close '<developer branch>'/);
  assert.doesNotMatch(integrator.system, /\$\{CLAUDE_/);
});

test("no registered skill holds Claude-only worktree or subagent text", async () => {
  const skills = await registeredSkills();

  for (const skill of skills.values()) {
    assert.doesNotMatch(skill.content, /isolation: "worktree"|Agent call|EnterWorktree|ExitWorktree/, skill.id);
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
  assert.ok(!commands.has("rflow:finish"));
});

/**
 * One practice copied from Pocock's package, marked by the adapted header its SKILL.md opens with.
 * @typedef {object} PracticeCopy
 * @property {string} name
 * @property {string[]} files every file the copy ships, relative to its directory
 */

/** @type {readonly PracticeCopy[]} */
const practiceCopies = [
  { name: "grilling", files: ["SKILL.md", "templates/round.md"] },
  { name: "document-domain", files: ["SKILL.md", "templates/glossary.md"] },
  { name: "document-decisions", files: ["SKILL.md", "templates/adr.md"] },
  { name: "diagnose-bugs", files: ["SKILL.md", "templates/hitl-loop.sh"] },
  { name: "design-code", files: ["SKILL.md", "mocking.md", "tests.md"] },
  { name: "review-code", files: ["SKILL.md"] },
  { name: "develop", files: ["SKILL.md", "templates/agent-branch.md", "templates/agent-work-item.md"] },
  { name: "write-pr", files: ["SKILL.md", "templates/pr.md"] },
  { name: "research", files: ["SKILL.md", "templates/agent-question.md"] },
  { name: "prototype", files: ["SKILL.md"] },
];

// The plugin rewrites only SKILL.md, so a supporting file reaches OpenCode as written.
const leftoverText = /\$\{CLAUDE_|\$ARGUMENTS|EnterWorktree|ExitWorktree|isolation: "worktree"|Agent call|mattpocock-skills|setup-matt-pocock-skills/;

test("review-code and audit both cite the shared reviewer dispatch reference", async () => {
  const skills = await registeredSkills();
  const reference = join(repoRoot, "references", "reviewer-dispatch.md");

  assert.ok(existsSync(reference));
  for (const name of ["review-code", "audit"]) {
    assert.ok(skills.get(`rflow:${name}`).content.includes(reference), name);
  }
});

test("no skill reaches another skill's private templates directory", async () => {
  const skills = await registeredSkills();
  const privateTemplate = /\$\{CLAUDE_PLUGIN_ROOT\}\/practices\/[^`]+\/templates\//;

  for (const skill of skills.values()) {
    assert.doesNotMatch(skill.content, privateTemplate, skill.id);
  }
});

test("references are free of Claude-only text and Pocock ids", () => {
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

test("the 10 copied practices register as autoinvoked rflow skills from practices/, with no slash command", async () => {
  const skills = await registeredSkills();
  const { commands } = await registeredCommands();
  const adapted = skillNames("practices").filter((name) =>
    /^<!-- Adapted from mattpocock\/skills /m.test(readFileSync(join(repoRoot, "practices", name, "SKILL.md"), "utf8")),
  );

  assert.deepEqual(practiceCopies.map(({ name }) => name).sort(), adapted.sort());
  for (const { name } of practiceCopies) {
    const skill = skills.get(`rflow:${name}`);
    assert.ok(skill, name);
    assert.equal(skill.path, join(repoRoot, "practices", name, "SKILL.md"));
    assert.equal(skill.autoinvoke, true, name);
    assert.ok(!commands.has(`rflow:${name}`), name);
  }
});

test("every file of the copied practices is free of Claude-only text and Pocock ids, supporting files included", async () => {
  const skills = await registeredSkills();

  for (const { name, files } of practiceCopies) {
    for (const file of files) {
      // OpenCode reads SKILL.md as the plugin rewrote it and every other file as written.
      const text = file === "SKILL.md"
        ? skills.get(`rflow:${name}`).content
        : readFileSync(join(repoRoot, "practices", name, file), "utf8");
      assert.doesNotMatch(text, leftoverText, `${name}/${file}`);
    }
  }
});

test("design-code holds the suspect questions and the deletion test, and the audit's Design question points there", async () => {
  const skills = await registeredSkills();
  const designCode = skills.get("rflow:design-code").content;
  const audit = skills.get("rflow:audit").content;

  for (const question of [
    "Where does understanding one concept require bouncing between many small modules?",
    "Where is a module's interface nearly as complex as its implementation?",
    "Where have pure functions been extracted for testability while the bugs hide in how they are called?",
    "Where do tightly coupled modules leak across their seams?",
    "Which parts are untested, or hard to test through their current interface?",
  ]) {
    assert.ok(designCode.includes(question), `design-code holds no suspect question: ${question}`);
  }
  assert.match(designCode, /deletion test/);

  assert.match(audit, /practices\/design-code\/SKILL\.md/);
  for (const question of [
    "Where does understanding one concept require bouncing between many small modules?",
    "Where is a module's interface nearly as complex as its implementation?",
    "Where have pure functions been extracted for testability while the bugs hide in how they are called?",
    "Where do tightly coupled modules leak across their seams?",
    "Which parts are untested, or hard to test through their current interface?",
  ]) {
    assert.ok(!audit.includes(question), `audit restates a suspect question: ${question}`);
  }
});

test("the design-code adaptation comment names the files it ships and no others", () => {
  const { files } = practiceCopies.find(({ name }) => name === "design-code");
  const skill = readFileSync(join(repoRoot, "practices", "design-code", "SKILL.md"), "utf8");
  const comment = /^<!-- Adapted from .* -->$/m.exec(skill)?.[0];
  assert.ok(comment, "design-code SKILL.md opens with an adaptation comment");

  // The comment must not claim files the skill does not ship.
  assert.doesNotMatch(comment, /DEEPENING\.md|DESIGN-IT-TWICE\.md/);
  // Every supporting file the skill ships is named in the comment.
  for (const file of files) {
    if (file !== "SKILL.md") assert.ok(comment.includes(file), `comment names ${file}`);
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

test("no registered content contains $ARGUMENTS", async () => {
  const skills = await registeredSkills();

  for (const skill of skills.values()) {
    assert.doesNotMatch(skill.content, /\$ARGUMENTS/, skill.id);
  }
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

test(".claude/CLAUDE.md names no ADR that docs/adr/ does not hold", () => {
  const claudeMd = readFileSync(join(repoRoot, ".claude/CLAUDE.md"), "utf8");

  for (const [, name] of claudeMd.matchAll(/docs\/adr\/([\w.-]+)/g)) {
    assert.ok(existsSync(join(repoRoot, "docs/adr", name)), `.claude/CLAUDE.md names missing docs/adr/${name}`);
  }
});

test("write-tickets carves a Report's Evidence section out of the no-file-paths Body rule", async () => {
  const skills = await registeredSkills();
  const writeTickets = skills.get("rflow:write-tickets").content;

  // The Body rule names behaviour and decisions rather than file paths or code,
  // yet a Report's Evidence section keeps the file and line evidence at hand.
  assert.match(writeTickets, /names behaviour and decisions rather than file paths or code/);
  assert.match(writeTickets, /Report's Evidence section[^.]*keeps[^.]*file[^.]*evidence/);
});

test("the report template's Evidence section holds the file references and output at hand", () => {
  const template = readFileSync(
    join(repoRoot, "practices", "write-tickets", "templates", "report.md"),
    "utf8",
  );

  assert.match(template, /## Evidence\n\n<the commands, output and file references already at hand>/);
});

test("the glossary's Bug definition names the evidence the audit gathers", () => {
  const glossary = readFileSync(join(repoRoot, "docs/glossary.md"), "utf8");
  const audit = readFileSync(join(repoRoot, "flows/audit/SKILL.md"), "utf8");
  const glossaryBug = /\*\*Bug\*\*:\n([^\n]+)/.exec(glossary)?.[1];
  const auditBug = /### Bug\n\n([^\n]+)/.exec(audit)?.[1];

  assert.ok(glossaryBug, "the glossary has a Bug definition");
  assert.ok(auditBug, "the audit has a Bug question");
  for (const evidence of ["quote of the intent it breaks", "output of a command that already exists"]) {
    assert.ok(glossaryBug.includes(evidence), `the glossary Bug names "${evidence}"`);
    assert.ok(auditBug.includes(evidence), `the audit Bug names "${evidence}"`);
  }
  assert.doesNotMatch(glossaryBug, /red feedback loop/);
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

test("every agent in agents/ registers as an rflow:<file name> subagent with its body as the system prompt", async () => {
  const agents = await registeredAgents();
  const agentNames = readdirSync(join(repoRoot, "agents")).map((file) => file.replace(/\.md$/, ""));

  assert.deepEqual([...agents.keys()].sort(), agentNames.map((name) => `rflow:${name}`).sort());
  const reviewer = agents.get("rflow:reviewer");
  assert.equal(reviewer.name, "reviewer");
  assert.equal(reviewer.mode, "subagent");
  assert.match(reviewer.description, /^Answers one code review question/);
  assert.match(reviewer.system, /^\n?# Reviewer\n/);
  assert.doesNotMatch(reviewer.system, /^---/);
});

test("an agent's tools list becomes deny-all plus an allow per listed tool, so the reviewer cannot edit or delegate", async () => {
  const reviewer = (await registeredAgents()).get("rflow:reviewer");

  assert.deepEqual(reviewer.permissions[0], { action: "*", resource: "*", effect: "deny" });
  const allowed = reviewer.permissions.filter((rule) => rule.effect === "allow").map((rule) => rule.action);
  assert.deepEqual(allowed.sort(), ["external_directory", "glob", "grep", "read", "shell"]);
  for (const rule of reviewer.permissions) assert.equal(rule.resource, "*");
});

test("review-code starts each reviewer through OpenCode's subagent tool by a registered agent id", async () => {
  const { ctx, skills, agents } = fakeContext();
  await plugin.setup(ctx);
  const codeReview = skills.find((skill) => skill.id === "rflow:review-code").content;

  assert.match(codeReview, /through the `subagent` tool with `agent: "rflow:reviewer"`/);
  assert.doesNotMatch(codeReview, /subagent_type/);
  for (const [, id] of codeReview.matchAll(/agent: "([^"]+)"/g)) assert.ok(agents.has(id), id);
});

test("audit step 2 starts one reviewer per question in the same turn and waits for every report", async () => {
  const { ctx, skills, agents } = fakeContext();
  await plugin.setup(ctx);
  const audit = skills.find((skill) => skill.id === "rflow:audit").content;

  assert.doesNotMatch(audit, /foreground agents/);
  assert.match(audit, /Start one reviewer per question in the same turn/);
  assert.match(audit, /through the `subagent` tool with `agent: "rflow:reviewer"`/);
  assert.match(audit, /every reviewer's report is in before step 3 begins/);
  assert.ok(agents.has("rflow:reviewer"));
});

test("audit step 6 points to the tickets.md Reports routing instead of restating it", async () => {
  const { ctx, skills } = fakeContext();
  await plugin.setup(ctx);
  const audit = skills.find((skill) => skill.id === "rflow:audit").content;

  assert.match(audit, /the Reports section of `tickets\.md`/);
  assert.doesNotMatch(audit, /\/rflow:investigate/);
  assert.doesNotMatch(audit, /\/rflow:plan/);
});

test("research starts each researcher through OpenCode's subagent tool by a registered agent id", async () => {
  const { ctx, skills, agents } = fakeContext();
  await plugin.setup(ctx);
  const research = skills.find((skill) => skill.id === "rflow:research").content;

  assert.match(research, /through the `subagent` tool with `agent: "rflow:researcher"`/);
  assert.doesNotMatch(research, /subagent_type/);
  for (const [, id] of research.matchAll(/agent: "([^"]+)"/g)) assert.ok(agents.has(id), id);
});

test("develop starts each developer and integrator through OpenCode's subagent tool by a registered agent id", async () => {
  const { ctx, skills, agents } = fakeContext();
  await plugin.setup(ctx);
  const develop = skills.find((skill) => skill.id === "rflow:develop").content;

  assert.match(develop, /through the `subagent` tool with `agent: "rflow:developer"`/);
  assert.match(develop, /through the `subagent` tool with `agent: "rflow:integrator"`/);
  assert.doesNotMatch(develop, /subagent_type/);
  for (const [, id] of develop.matchAll(/agent: "([^"]+)"/g)) assert.ok(agents.has(id), id);
});

test("the developer can edit and call skills but cannot delegate or reach the web", async () => {
  const developer = (await registeredAgents()).get("rflow:developer");
  const allowed = developer.permissions.filter((rule) => rule.effect === "allow").map((rule) => rule.action);

  assert.deepEqual(developer.permissions[0], { action: "*", resource: "*", effect: "deny" });
  assert.deepEqual(allowed.sort(), ["edit", "external_directory", "glob", "grep", "read", "shell", "skill"]);
});

test("the integrator can edit and run commands but cannot call skills, delegate or reach the web", async () => {
  const integrator = (await registeredAgents()).get("rflow:integrator");
  const allowed = integrator.permissions.filter((rule) => rule.effect === "allow").map((rule) => rule.action);

  assert.deepEqual(integrator.permissions[0], { action: "*", resource: "*", effect: "deny" });
  assert.deepEqual(allowed.sort(), ["edit", "external_directory", "glob", "grep", "read", "shell"]);
});

test("the researcher can read and search the web but cannot edit or delegate", async () => {
  const researcher = (await registeredAgents()).get("rflow:researcher");

  const allowed = researcher.permissions.filter((rule) => rule.effect === "allow").map((rule) => rule.action);
  assert.deepEqual(allowed.sort(), ["external_directory", "glob", "grep", "read", "shell", "webfetch", "websearch"]);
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
