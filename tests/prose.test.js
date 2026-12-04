// Tests invariants of skill, agent and reference prose that hold in either
// harness. It reads each file from disk, substituting the variables both
// harnesses substitute, rather than through the OpenCode plugin's setup.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { accessSync, constants, existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

/** A pattern matching the repo root's absolute path, as a substituted path starts. */
const escapedRoot = repoRoot.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * One skill, agent or reference as a reader sees it.
 * @typedef {object} ProseFile
 * @property {string} id `rflow:<name>` for a skill or agent, the file name for a reference
 * @property {string} text the body, with `${CLAUDE_PLUGIN_ROOT}` and, in a skill, `${CLAUDE_SKILL_DIR}` substituted
 */

/** The text after a file's frontmatter, which is all a harness substitutes in. */
const body = (text) => text.replace(/^---\n[\s\S]*?\n---\n?/, "");

/** The directories in a directory, leaving out files such as a Finder .DS_Store. */
const childDirectories = (dir) =>
  readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(dir, entry.name));

/**
 * Every skill in `flows/` and `practices/`. Claude Code and the OpenCode plugin
 * substitute both variables in a SKILL.md body.
 * @type {readonly ProseFile[]}
 */
const skills = ["flows", "practices"]
  .flatMap((section) => childDirectories(join(repoRoot, section)))
  .map((dir) => ({
    id: `rflow:${basename(dir)}`,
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

const skillAndAgentIds = new Set([...skills, ...agents].map(({ id }) => id));

/** The paths `npm pack` would ship, relative to the repo root. */
function packedPaths() {
  const [pack] = JSON.parse(execFileSync("npm", ["pack", "--dry-run", "--json"], { cwd: repoRoot, encoding: "utf8" }));
  return pack.files.map((file) => file.path);
}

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

// The checkout holds files the package leaves out, such as .claude-plugin/, so a path
// that exists here can still be missing from an OpenCode install.
test("every path a skill or agent names under the plugin root is in the packed plugin", () => {
  const packed = packedPaths().map((path) => `${repoRoot}/${path}`);
  const pluginPath = new RegExp(`${escapedRoot}/[\\w./-]*\\w`, "g");

  for (const { id, text } of [...skills, ...agents]) {
    for (const [path] of text.matchAll(pluginPath)) {
      assert.ok(packed.some((file) => file === path || file.startsWith(`${path}/`)), `${id} names unpacked ${path}`);
    }
  }
});
