// Tests the settings template that rflow:setup merges into a repo's Claude Code
// settings, against the agents it serves and the marketplace it registers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { agentFiles, repoRoot } from "./repo.js";

/** The Claude Code tools the frontmatter of the agent `rflow:<name>` lists. */
function agentTools(name) {
  const { tools } = agentFiles.find(({ id }) => id === `rflow:${name}`);
  assert.ok(tools, `rflow:${name} lists no tools, so it holds every tool`);
  return tools;
}

/**
 * The tools that need no allow rule in the template. This is a fact about
 * Claude Code rather than anything a repo file states.
 */
const toolsNeedingNoAllowRule = new Set([
  // Claude Code runs its read-only tools without asking for permission.
  "Read",
  "Grep",
  "Glob",
  // The template's `gh ... view|list` rules cover the commands an agent runs.
  "Bash",
]);

/** The researcher's tools that Claude Code would ask permission for. */
function researcherToolsNeedingAllowRule() {
  return agentTools("researcher").filter((tool) => !toolsNeedingNoAllowRule.has(tool));
}

/** The settings `rflow:setup` merges into a repo's `.claude/settings.json`. */
const settingsTemplate = JSON.parse(readFileSync(join(repoRoot, "flows", "setup", "settings.json"), "utf8"));

// A researcher can run in the background, where Claude Code cannot ask for a
// permission, so a tool it needs that the template leaves out stops it.
test("the settings template allows each tool of the researcher that Claude Code would ask permission for", () => {
  const tools = researcherToolsNeedingAllowRule();

  assert.ok(tools.length > 0, "the researcher holds no tool that Claude Code would ask permission for");
  for (const tool of tools) {
    assert.ok(settingsTemplate.permissions.allow.includes(tool), `the template leaves out researcher tool ${tool}`);
  }
});

// The template's allows run unasked in every session of a repo that ran setup,
// so none of them may write to GitHub or run the script, which writes to both.
test("the settings template allows nothing beyond the researcher's tools that need an allow rule and gh reads that name no script", () => {
  const tools = new Set(researcherToolsNeedingAllowRule());
  const ghRead = /^Bash\(gh [a-z-]+ (?:view|list)\b[^)]*\)$/;

  for (const rule of settingsTemplate.permissions.allow) {
    assert.ok(tools.has(rule) || (ghRead.test(rule) && !rule.includes("rflow")), `the template allows ${rule}`);
  }
});

test("the settings template registers only the marketplace .claude-plugin/marketplace.json names", () => {
  const { name } = JSON.parse(readFileSync(join(repoRoot, ".claude-plugin", "marketplace.json"), "utf8"));

  assert.deepEqual(Object.keys(settingsTemplate.extraKnownMarketplaces), [name]);
});
