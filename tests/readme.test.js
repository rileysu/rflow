// Tests the README's opening description against the flows table, so the
// prose and the table cannot drift apart on where a flow runs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const readme = readFileSync(join(repoRoot, "README.md"), "utf8");

/** The opening description: the first paragraph after the title. */
const opening = readme.split(/\n\n+/)[1];

/** The cells of the flows table row for a command, or undefined when absent. */
function flowRow(command) {
  const row = readme.split("\n").find((line) => line.startsWith(`| \`${command}`));
  return row?.split("|").map((cell) => cell.trim());
}

test("the README opening notes the audit runs in the current checkout", () => {
  assert.match(opening, /audit/i);
  assert.match(opening, /current checkout/i);
});

test("the README opening no longer implies every flow opens a worktree", () => {
  assert.doesNotMatch(opening, /each flow opens a worktree/i);
});

test("the README opening agrees with the flows table row for the audit", () => {
  const row = flowRow("/rflow:audit [scope]");
  const branch = row[2];
  assert.match(branch, /current checkout/i);
  assert.match(opening, /audit[^.]*current checkout/i);
});