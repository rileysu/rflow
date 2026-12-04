// Summarizes a run of the review eval suite as the baseline records it. Run it as
// `node evals/summarize.js <results dir>` to print a table per case.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * A grader's verdict as aggregate-result.json records it.
 * @typedef {{ name: string, passed: boolean }} GraderResult
 */

/**
 * One run of a case as aggregate-result.json records it.
 * @typedef {{ costUsd: number, judgeCostUsd: number, tracePath: string, error: string | null, graders: GraderResult[] }} ResultRun
 */

/**
 * The parts of aggregate-result.json the summary reads.
 * @typedef {{ cases: Array<{ name: string, arms: { with: ResultRun[] } }> }} Results
 */

/**
 * What one run of a case measured.
 * @typedef {object} RunSummary
 * @property {string[]} defectsCaught the seeded defects the run caught, named by their grader's `defect-` suffix
 * @property {string[]} decoyFindings the decoys the run raised a finding on, named by their grader's `decoy-` suffix
 * @property {Tokens | null} tokens the tokens the run spent, or null when its trace is gone
 * @property {number} costUsd what the run cost, leaving out the judge
 * @property {Round[] | null} rounds the review rounds the run started, or null when its trace is gone
 */

/**
 * One review round, being the reviewers a run started with no other agent between them, and
 * the distinct first lines of their briefs' Scope sections.
 * @typedef {{ reviewers: number, scopes: string[] }} Round
 */

/**
 * The first line of a reviewer brief's Scope section, or "unstated" when it has none.
 * @param {string} brief
 */
function scopeLine(brief) {
  const section = /^##\s+Scope\s*$\n+(.+)$/m.exec(brief);
  return section ? section[1].trim() : "unstated";
}

/**
 * The review rounds of a trace. Only the session's own Agent calls count, so a subagent's calls
 * are left out, and any agent other than a reviewer, such as the fixer, ends the round.
 * @param {any[]} trace the trace's events
 * @returns {Round[]}
 */
function rounds(trace) {
  /** @type {Round[]} */
  const found = [];
  let open = false;
  const seen = new Set();
  for (const event of trace) {
    if (event.type !== "assistant" || event.parent_tool_use_id) continue;
    for (const block of event.message?.content ?? []) {
      if (block.type !== "tool_use" || !["Agent", "Task"].includes(block.name) || seen.has(block.id)) continue;
      seen.add(block.id);
      if (!/(^|:)reviewer$/.test(block.input?.subagent_type ?? "")) {
        open = false;
        continue;
      }
      if (!open) found.push({ reviewers: 0, scopes: [] });
      open = true;
      const round = found[found.length - 1];
      round.reviewers += 1;
      const scope = scopeLine(block.input.prompt ?? "");
      if (!round.scopes.includes(scope)) round.scopes.push(scope);
    }
  }
  return found;
}

/**
 * Tokens a run spent across every model, counting input, output, cache reads and cache writes.
 * `complete` is false when the trace ended before its result, so the count misses what the
 * trace never recorded.
 * @typedef {{ total: number, complete: boolean }} Tokens
 */

/**
 * The stream-json events of a trace, skipping any line that is not JSON.
 * @param {string} text
 * @returns {any[]}
 */
function events(text) {
  return text.split("\n").flatMap((line) => {
    try {
      return line.trim() === "" ? [] : [JSON.parse(line)];
    } catch {
      return [];
    }
  });
}

/** @param {number[]} values */
const sum = (values) => values.reduce((total, value) => total + (value ?? 0), 0);

/**
 * The tokens a trace spent, from its result's per-model usage, or else from the usage of each
 * message it holds, counted once per message id.
 * @param {any[]} trace the trace's events
 * @returns {Tokens}
 */
function tokens(trace) {
  const result = trace.find((event) => event.type === "result" && event.modelUsage);
  if (result) {
    const models = Object.values(result.modelUsage);
    return {
      total: sum(models.map((m) => sum([m.inputTokens, m.outputTokens, m.cacheReadInputTokens, m.cacheCreationInputTokens]))),
      complete: true,
    };
  }
  const messages = new Map();
  for (const event of trace) if (event.type === "assistant" && event.message?.usage) messages.set(event.message.id, event.message.usage);
  const total = sum(
    [...messages.values()].map((u) => sum([u.input_tokens, u.output_tokens, u.cache_read_input_tokens, u.cache_creation_input_tokens])),
  );
  return { total, complete: false };
}

/**
 * What every run of one case measured.
 * @typedef {{ name: string, runs: RunSummary[] }} CaseSummary
 */

/**
 * The suffixes of the graders named `<prefix><suffix>` that have the given verdict.
 * @param {GraderResult[]} graders
 * @param {string} prefix
 * @param {boolean} passed
 */
const suffixes = (graders, prefix, passed) =>
  graders.filter((grader) => grader.name.startsWith(prefix) && grader.passed === passed).map((grader) => grader.name.slice(prefix.length));

/**
 * Summarizes each case of a suite run. A `defect-` grader passes when the run caught its defect,
 * and a `decoy-` grader fails when the run raised a finding on its decoy.
 * @param {Results} results the parsed aggregate-result.json
 * @param {(path: string) => string | null} readTrace a run's trace.jsonl text, or null when it is gone
 * @returns {CaseSummary[]}
 */
export function summarize(results, readTrace) {
  return results.cases.map((testCase) => ({
    name: testCase.name,
    runs: testCase.arms.with.map((run) => {
      const text = run.tracePath ? readTrace(run.tracePath) : null;
      const trace = text === null ? null : events(text);
      return {
        defectsCaught: suffixes(run.graders, "defect-", true),
        decoyFindings: suffixes(run.graders, "decoy-", false),
        tokens: trace && tokens(trace),
        costUsd: run.costUsd - run.judgeCostUsd,
        rounds: trace && rounds(trace),
      };
    }),
  }));
}

const count = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

/** @param {number[]} values */
const mean = (values) => (values.length === 0 ? null : sum(values) / values.length);

/** @param {string[]} names */
const named = (names) => (names.length === 0 ? "0" : `${names.length} (${names.join(", ")})`);

/** @param {Tokens | null} spent */
const tokenCell = (spent) => (spent === null ? "n/a" : `${spent.complete ? "" : "~"}${count.format(spent.total)}`);

/** @param {Round[] | null} found */
const roundsCell = (found) => (found === null ? "n/a" : `${found.length} (${found.map((round) => round.reviewers).join(" + ") || "none"})`);

/** @param {Round[] | null} found */
const scopesCell = (found) =>
  (found ?? [])
    .map((round, i) => `${i + 1}: ${round.scopes.join(" / ")}`)
    .join("<br>")
    .replaceAll("|", "\\|");

/**
 * Formats the summaries as one markdown table per case, with a row per run and a row of means.
 * A token count marked `~` is a lower bound from a trace that ended before its result.
 * @param {CaseSummary[]} summaries
 * @returns {string}
 */
export function formatSummaries(summaries) {
  return summaries
    .map(({ name, runs }) => {
      const meanTokens = mean(runs.flatMap((run) => (run.tokens ? [run.tokens.total] : [])));
      const meanRounds = mean(runs.flatMap((run) => (run.rounds ? [run.rounds.length] : [])));
      const rows = runs.map((run, i) =>
        [
          i + 1,
          named(run.defectsCaught),
          named(run.decoyFindings),
          tokenCell(run.tokens),
          `$${run.costUsd.toFixed(2)}`,
          roundsCell(run.rounds),
          scopesCell(run.rounds),
        ].join(" | "),
      );
      const means = [
        "Mean",
        decimal.format(mean(runs.map((run) => run.defectsCaught.length)) ?? 0),
        decimal.format(mean(runs.map((run) => run.decoyFindings.length)) ?? 0),
        meanTokens === null ? "n/a" : count.format(meanTokens),
        `$${(mean(runs.map((run) => run.costUsd)) ?? 0).toFixed(2)}`,
        meanRounds === null ? "n/a" : decimal.format(meanRounds),
        "",
      ].join(" | ");
      return [
        `## ${name}`,
        "",
        "| Run | Defects caught | Decoy findings | Tokens | Cost | Rounds (reviewers each) | Scope of each round |",
        "| --- | --- | --- | --- | --- | --- | --- |",
        ...[...rows, means].map((row) => `| ${row} |`.replace(/ +\|$/, " |")),
      ].join("\n");
    })
    .join("\n\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const dir = process.argv[2];
  if (!dir) {
    console.error("usage: node evals/summarize.js <results dir>");
    process.exit(2);
  }
  const results = JSON.parse(readFileSync(resolve(dir, "aggregate-result.json"), "utf8"));
  const readTrace = (path) => {
    try {
      return readFileSync(resolve(dir, path), "utf8");
    } catch {
      return null;
    }
  };
  console.log(formatSummaries(summarize(results, readTrace)));
}
