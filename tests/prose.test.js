// Tests invariants of skill, agent and reference prose that hold in either
// harness. It reads each file from disk, substituting the variables both
// harnesses substitute, rather than through the OpenCode plugin's setup. It also
// tests the settings template that rflow:setup merges, against the agents it serves.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { accessSync, constants, existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";

import { childDirectories, escapeRegExp, packedFiles, repoRoot, splitFrontmatter } from "./repo.js";

/** A pattern matching the repo root's absolute path, as a substituted path starts. */
const escapedRoot = escapeRegExp(repoRoot);

/**
 * One skill, agent or reference as a reader sees it.
 * @typedef {object} ProseFile
 * @property {string} id `rflow:<name>` for a skill or agent, the file name for a reference
 * @property {string} text the body, with `${CLAUDE_PLUGIN_ROOT}` and, in a skill, `${CLAUDE_SKILL_DIR}` substituted
 */

/**
 * One skill as a reader sees it, with the directory its other files sit in.
 * @typedef {ProseFile & { dir: string }} SkillFile
 */

/** The text after a file's frontmatter, which is all a harness substitutes in. */
const body = (text) => splitFrontmatter(text).body;

/**
 * Every skill in `flows/` and `practices/`. Claude Code and the OpenCode plugin
 * substitute both variables in a SKILL.md body.
 * @type {readonly SkillFile[]}
 */
const skills = ["flows", "practices"]
  .flatMap((section) => childDirectories(join(repoRoot, section)))
  .map((dir) => ({
    id: `rflow:${basename(dir)}`,
    dir,
    text: body(readFileSync(join(dir, "SKILL.md"), "utf8"))
      .replaceAll("${CLAUDE_PLUGIN_ROOT}", repoRoot)
      .replaceAll("${CLAUDE_SKILL_DIR}", dir),
  }));

/**
 * Every agent in `agents/`. Both harnesses substitute only the plugin root in an agent body.
 * @type {readonly ProseFile[]}
 */
const agents = readdirSync(join(repoRoot, "agents"))
  .filter((name) => name.endsWith(".md"))
  .map((name) => ({
    id: `rflow:${basename(name, ".md")}`,
    text: body(readFileSync(join(repoRoot, "agents", name), "utf8")).replaceAll("${CLAUDE_PLUGIN_ROOT}", repoRoot),
  }));

/**
 * Every reference in `references/`, which no harness substitutes in.
 * @type {readonly ProseFile[]}
 */
const references = readdirSync(join(repoRoot, "references")).map((name) => ({
  id: name,
  text: readFileSync(join(repoRoot, "references", name), "utf8"),
}));

/**
 * Every doc about this repo, being `docs/`, the README, the LICENSE, the repo
 * guidance and the plugin description.
 * @type {readonly ProseFile[]}
 */
const repoDocs = [
  ...readdirSync(join(repoRoot, "docs"), { recursive: true })
    .filter((path) => path.endsWith(".md"))
    .map((path) => join("docs", path)),
  "README.md",
  "LICENSE",
  ".claude/CLAUDE.md",
  "AGENTS.md",
]
  .map((path) => ({ id: path, text: readFileSync(join(repoRoot, path), "utf8") }))
  .concat({
    id: ".claude-plugin/plugin.json description",
    text: JSON.parse(readFileSync(join(repoRoot, ".claude-plugin/plugin.json"), "utf8")).description,
  });

/** The opening comment of a skill adapted from an upstream skill. */
const adaptedComment = /^<!-- Adapted from [\s\S]*?-->/m;

const skillAndAgentIds = new Set([...skills, ...agents].map(({ id }) => id));

test("every skill named in a Skill tool call exists", () => {
  const skillToolCall = /Skill tool (?:with|twice, for|three times, for) ((?:["`][^"`]+["`](?:, | and )?)+)/g;
  const skillIds = new Set(skills.map(({ id }) => id));
  let calls = 0;

  for (const skill of skills) {
    for (const call of skill.text.matchAll(skillToolCall)) {
      for (const [, id] of call[1].matchAll(/["`]([^"`]+)["`]/g)) {
        assert.ok(skillIds.has(id), `${skill.id} calls the Skill tool with missing ${id}`);
        calls += 1;
      }
    }
  }
  assert.ok(calls > 0, "found no Skill tool calls");
});

// A skill names another as `rflow:<name>` or as its bare name in backticks, and a
// name that matches no skill or agent points the reader at nothing.
test("every skill or agent that a skill, agent or reference names exists", () => {
  const named = /rflow:([a-z]+(?:-[a-z]+)*)|`([a-z]+(?:-[a-z]+)+)`/g;

  for (const { id: source, text } of [...skills, ...agents, ...references]) {
    for (const [, prefixed, bare] of text.matchAll(named)) {
      assert.ok(skillAndAgentIds.has(`rflow:${prefixed ?? bare}`), `${source} names missing ${prefixed ?? bare}`);
    }
  }
});

// The review-code practice owns every review question, being each heading under
// its Questions section, so a question defined elsewhere can drift from it.
test("review-code defines each review question once and no other skill defines one", () => {
  const reviewCode = skills.find(({ id }) => id === "rflow:review-code").text;
  const questions = [...(/^## Questions\n([\s\S]*?)(?=^## )/m.exec(reviewCode)?.[1] ?? "").matchAll(/^### (.+)$/gm)]
    .map(([, name]) => name);
  const questionHeading = new RegExp(`^#+ (?:${questions.map(escapeRegExp).join("|")})$`, "gm");

  assert.ok(questions.length > 0, "found no review questions");
  assert.deepEqual(reviewCode.match(questionHeading).map((heading) => heading.replace(/^#+ /, "")), questions);
  for (const skill of skills) {
    if (skill.id === "rflow:review-code") continue;
    assert.deepEqual(skill.text.match(questionHeading) ?? [], [], skill.id);
  }
});

// A skill's other files are private to it and can be renamed without notice, so
// another skill reaches it only through its SKILL.md.
test("no skill names a file inside another skill's directory other than its SKILL.md", () => {
  const skillPath = new RegExp(`${escapedRoot}/(?:flows|practices)/([a-z-]+)/([\\w./-]*\\w)`, "g");

  for (const skill of skills) {
    for (const [path, owner, file] of skill.text.matchAll(skillPath)) {
      assert.ok(`rflow:${owner}` === skill.id || file === "SKILL.md", `${skill.id} names ${path}`);
    }
  }
});

test("no skill holds ${CLAUDE_ once substituted, and every plugin path it names exists", () => {
  const pluginPath = new RegExp(`${escapedRoot}/[\\w./-]+`, "g");
  let scriptCalls = 0;

  for (const skill of skills) {
    assert.doesNotMatch(skill.text, /\$\{CLAUDE_/, skill.id);
    for (const [path] of skill.text.matchAll(pluginPath)) {
      assert.ok(existsSync(path), `${skill.id} names missing ${path}`);
      if (path.endsWith("/scripts/rflow")) {
        accessSync(path, constants.X_OK);
        scriptCalls += 1;
      }
    }
  }
  assert.ok(scriptCalls > 0, "found no script calls");
});

// Prose cites a command as `rflow <command>`, `scripts/rflow <command>` or a
// script call such as "${CLAUDE_PLUGIN_ROOT}/scripts/rflow" <command>. A title
// such as setup's `rflow setup` is text for a branch name, not a command.
test("each rflow command cited in prose is one rflow help lists", () => {
  const help = execFileSync(join(repoRoot, "scripts", "rflow"), ["help"], { encoding: "utf8" });
  const commands = new Set([...help.matchAll(/^ {2}([a-z]+)\b/gm)].map(([, command]) => command));
  const cited = /(?:(?<!title )`(?:scripts\/)?rflow|\/scripts\/rflow") ([a-z][\w-]*)/g;
  let citations = 0;

  for (const { id, text } of [...skills, ...agents, ...references, ...repoDocs]) {
    for (const [citation, command] of text.matchAll(cited)) {
      assert.ok(commands.has(command), `${id} cites ${citation}, which rflow help does not list`);
      citations += 1;
    }
  }
  assert.ok(commands.has("open"), "read no commands from rflow help");
  assert.ok(citations > 0, "found no rflow commands cited");
});

/**
 * Whether a path relative to the repo root names a file or directory, or an ADR
 * by its number, such as docs/adr/0001.
 * @param {string} path
 */
function resolves(path) {
  if (existsSync(join(repoRoot, path))) return true;
  const dir = join(repoRoot, dirname(path));
  return /^\d+$/.test(basename(path)) && existsSync(dir) && readdirSync(dir).some((name) => name.startsWith(`${basename(path)}-`));
}

// A repo path starts with one of the repo's top-level directories, other than
// .claude/, where Claude Code also makes paths in every repo such as
// .claude/worktrees/. A path holding a placeholder such as <topic> names no file,
// and an adapted skill's opening comment names upstream paths, which the next
// test checks.
test("every repo path cited in skill prose, docs, the README, the LICENSE and the plugin description resolves", () => {
  const topDirectories = readdirSync(repoRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && ![".git", ".claude", "node_modules"].includes(entry.name))
    .map((entry) => entry.name.replace(/\./g, "\\."));
  const repoPath = new RegExp(`(?<![\\w./$}~-])(?:${topDirectories.join("|")})/[\\w./<>*-]*`, "g");
  let paths = 0;

  for (const { id, text } of [...skills, ...agents, ...references, ...repoDocs]) {
    for (const [cited] of text.replace(adaptedComment, "").matchAll(repoPath)) {
      const path = cited.replace(/[.,]+$/, "");
      if (/[<>*]|NNNN/.test(path)) continue;
      assert.ok(resolves(path), `${id} cites missing ${path}`);
      paths += 1;
    }
  }
  assert.ok(paths > 0, "found no repo paths cited");
});

// An adapted skill's opening comment names the upstream files it came from
// before its licence, then says what rflow changed. A file that change names is
// one rflow ships, resolved from the skill's directory or the plugin root, unless
// rflow leaves out, drops, replaces or moves it, or it sits under upstream's skills/.
test("each adapted upstream skill ships every file its opening comment names", () => {
  const changes = /Copyright[^.]*\.\s+([\s\S]*?)\s*-->/;
  const disowned = /\b(?:leaves out|drops|replaces|moves)\b.*?(?= to | into | with |, |$)/g;
  const fileName = /[\w.-]*\w\/[\w./-]*\w|[\w-]+\.(?:md|sh|js|json|ya?ml)\b/g;
  let adapted = 0;

  for (const { dir, text } of skills) {
    const comment = adaptedComment.exec(text)?.[0];
    if (!comment) continue;
    adapted += 1;
    const shipped = changes.exec(comment)[1].replace(disowned, "");
    for (const [name] of shipped.matchAll(fileName)) {
      if (name.startsWith("skills/")) continue;
      assert.ok(
        existsSync(join(dir, name)) || existsSync(join(repoRoot, name)),
        `${relative(repoRoot, dir)} names ${name} in its opening comment but does not ship it`,
      );
    }
  }
  assert.ok(adapted > 0, "found no adapted skills");
});

// The checkout holds files the package leaves out, such as .claude-plugin/, so a path
// that exists here can still be missing from an OpenCode install.
test("every path a skill or agent names under the plugin root is in the packed plugin", () => {
  const packed = packedFiles().map(({ path }) => `${repoRoot}/${path}`);
  const pluginPath = new RegExp(`${escapedRoot}/[\\w./-]*\\w`, "g");

  for (const { id, text } of [...skills, ...agents]) {
    for (const [path] of text.matchAll(pluginPath)) {
      assert.ok(packed.some((file) => file === path || file.startsWith(`${path}/`)), `${id} names unpacked ${path}`);
    }
  }
});

/** The Claude Code tools the frontmatter of the agent in `agents/<name>.md` lists. */
function agentTools(name) {
  const { frontmatter } = splitFrontmatter(readFileSync(join(repoRoot, "agents", `${name}.md`), "utf8"));
  return /^tools: (.*)$/m.exec(frontmatter)[1].split(",").map((tool) => tool.trim());
}

/** The tools the researcher holds beyond the reviewer's tools for reading the repo. */
function researcherOwnTools() {
  const reviewerTools = new Set(agentTools("reviewer"));
  return agentTools("researcher").filter((tool) => !reviewerTools.has(tool));
}

/** The settings `rflow:setup` merges into a repo's `.claude/settings.json`. */
const settingsTemplate = JSON.parse(readFileSync(join(repoRoot, "flows", "setup", "settings.json"), "utf8"));

// A researcher can run in the background, where Claude Code cannot ask for a
// permission, so a tool it needs that the template leaves out stops it.
test("the settings template allows each tool the researcher holds beyond the reviewer's", () => {
  const ownTools = researcherOwnTools();

  assert.ok(ownTools.length > 0, "the researcher holds no tool beyond the reviewer's");
  for (const tool of ownTools) {
    assert.ok(settingsTemplate.permissions.allow.includes(tool), `the template leaves out researcher tool ${tool}`);
  }
});

// The template's allows run unasked in every session of a repo that ran setup,
// so none of them may write to GitHub or run the script, which writes to both.
test("the settings template allows nothing beyond the researcher's own tools and gh reads that name no script", () => {
  const ownTools = new Set(researcherOwnTools());
  const ghRead = /^Bash\(gh [a-z-]+ (?:view|list)\b[^)]*\)$/;

  for (const rule of settingsTemplate.permissions.allow) {
    assert.ok(ownTools.has(rule) || (ghRead.test(rule) && !rule.includes("rflow")), `the template allows ${rule}`);
  }
});

test("the settings template registers only the marketplace .claude-plugin/marketplace.json names", () => {
  const { name } = JSON.parse(readFileSync(join(repoRoot, ".claude-plugin", "marketplace.json"), "utf8"));

  assert.deepEqual(Object.keys(settingsTemplate.extraKnownMarketplaces), [name]);
});
