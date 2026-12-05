// Reads the repo as the node tests see it, so each test file finds skills,
// agents, frontmatter and the packed plugin the same way.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

/** A pattern that matches `text` literally, such as the repo root's absolute path. */
export const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The absolute paths of the directories in a directory, leaving out files such as a Finder .DS_Store. */
export const childDirectories = (dir) =>
  readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(dir, entry.name));

/**
 * One file as `npm pack` would ship it.
 * @typedef {object} PackedFile
 * @property {string} path relative to the repo root
 * @property {number} mode
 */

/** @returns {PackedFile[]} the files `npm pack` would ship */
export function packedFiles() {
  const [pack] = JSON.parse(execFileSync("npm", ["pack", "--dry-run", "--json"], { cwd: repoRoot, encoding: "utf8" }));
  return pack.files;
}

/**
 * A skill or agent file split at the end of its frontmatter.
 * @typedef {object} SplitFile
 * @property {string} frontmatter the lines between the `---` fences, or "" when the file has none
 * @property {string} body the text after the frontmatter, which is all a harness substitutes in
 */

/** @returns {SplitFile} */
export function splitFrontmatter(text) {
  const [, frontmatter = "", body = text] = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text) ?? [];
  return { frontmatter, body };
}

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
export const agentFiles = readdirSync(join(repoRoot, "agents"))
  .filter((name) => name.endsWith(".md"))
  .map((name) => {
    const { frontmatter, body } = splitFrontmatter(readFileSync(join(repoRoot, "agents", name), "utf8"));
    const field = (key) => new RegExp(`^${key}: (.*)$`, "m").exec(frontmatter)?.[1];
    return {
      id: `rflow:${basename(name, ".md")}`,
      name: field("name"),
      description: field("description"),
      tools: field("tools")?.split(",").map((tool) => tool.trim()),
      body,
    };
  });
