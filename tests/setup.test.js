// Tests the settings template that rflow:setup merges into a repo's Claude Code
// settings, against the agents it serves and the marketplace it registers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { repoRoot, splitFrontmatter } from "./repo.js";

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
