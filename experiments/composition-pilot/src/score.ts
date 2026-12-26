// Scores every page under runs/ and writes results/scores.json and results/summary.md.
//
//   node src/score.ts
//
// A page is runs/<model>/<condition>/<task>/<run>.html. Where it came from does not matter, so pages
// made by hand or by another tool can be dropped into the same layout.
import { existsSync, readdirSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { launch } from "./harness.ts";
import { pool, scorePage, tasks } from "./run.ts";
import type { PageScore } from "./run.ts";

const root = join(import.meta.dirname, "..");
const dirs = (path: string) =>
  existsSync(path)
    ? readdirSync(path, { withFileTypes: true })
        .filter((e) => e.isDirectory())
        .map((e) => e.name)
    : [];

interface Entry {
  model: string;
  condition: string;
  task: string;
  run: string;
  file: string;
}

const entries: Entry[] = [];
for (const model of dirs(join(root, "runs"))) {
  for (const condition of dirs(join(root, "runs", model))) {
    for (const task of dirs(join(root, "runs", model, condition))) {
      if (!tasks[task]) continue;
      const dir = join(root, "runs", model, condition, task);
      for (const file of readdirSync(dir)
        .filter((f) => f.endsWith(".html"))
        .sort()) {
        entries.push({ model, condition, task, run: file.slice(0, -5), file: join(dir, file) });
      }
    }
  }
}
if (entries.length === 0) {
  console.error("No pages under runs/. Run `pnpm generate` first, or add pages by hand.");
  process.exit(1);
}

/** A model that wraps its reply in a code fence still gets scored. The saved file is not changed. */
const unfence = (text: string) => text.replace(/^\s*```[a-z]*\n/i, "").replace(/\n```\s*$/, "");

const browser = await launch();
let scores: PageScore[];
// Probes that do not pass on the reference page for a task and condition. They show a limit of the
// library or the probe, so they are not counted for or against a page scored here.
const baselines = new Map<string, Map<string, string>>();
try {
  for (const key of new Set(entries.map((e) => `${e.task}/${e.condition}`))) {
    const [task = "", condition = ""] = key.split("/");
    const reference = join(root, "fixtures", task, `${condition}.html`);
    if (!existsSync(reference)) continue;
    const { probes } = await scorePage(browser, task, await readFile(reference, "utf8"));
    baselines.set(
      key,
      new Map(
        probes.filter((p) => p.outcome !== "pass").map((p) => [p.id, `${p.outcome}: ${p.note}`]),
      ),
    );
  }

  scores = await pool(entries, 6, async (entry) => {
    const score = await scorePage(browser, entry.task, unfence(await readFile(entry.file, "utf8")));
    console.log(`${entry.model}/${entry.condition}/${entry.task}/${entry.run}`);
    return score;
  });
} finally {
  await browser.close();
}

const rows = entries.map(({ model, condition, task, run }, i) => ({
  model,
  condition,
  task,
  run,
  ...(scores[i] as PageScore),
  probes: (scores[i] as PageScore).probes.map((p) => ({
    ...p,
    baseline: baselines.get(`${task}/${condition}`)?.has(p.id) ?? false,
  })),
}));
// scores.json keeps every outcome. The summary counts only probes the reference page passes.
const counted = rows.map((r) => ({ ...r, probes: r.probes.filter((p) => !p.baseline) }));
await mkdir(join(root, "results"), { recursive: true });
await writeFile(join(root, "results", "scores.json"), JSON.stringify(rows, null, 2) + "\n");

// Summary: one line per model, condition and task, then failures by seam class.
const mean = (values: number[]) =>
  values.length === 0 ? "" : (values.reduce((a, b) => a + b, 0) / values.length).toFixed(1);
const range = (values: number[]) =>
  values.length === 0 ? "" : `${Math.min(...values)} to ${Math.max(...values)}`;
const groupBy = <T>(items: T[], key: (item: T) => string) => {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(key(item), [...(groups.get(key(item)) ?? []), item]);
  return [...groups].sort(([a], [b]) => a.localeCompare(b));
};
const count = (row: PageScore, seam: boolean, outcome: string) =>
  row.probes.filter((p) => (p.seam !== "P") === seam && p.outcome === outcome).length;

const lines = [
  "# Pilot scores",
  "",
  "Written by `pnpm score`. Do not edit by hand.",
  "",
  "Counts are per page. A seam probe is any probe that is not primitive level (P). Blocked probes",
  "could not be judged and are not failures. Probes that do not pass on the reference page for the",
  "same task and condition are left out of every count and listed at the end.",
  "",
  "| Model | Condition | Task | Pages | Seam fails, mean | Seam fails, range | Seam blocked, mean | P fails, mean | axe rules, mean | Pages with refused requests |",
  "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
];
for (const [key, group] of groupBy(counted, (r) => `${r.model} | ${r.condition} | ${r.task}`)) {
  const fails = group.map((r) => count(r, true, "fail"));
  lines.push(
    `| ${key} | ${group.length} | ${mean(fails)} | ${range(fails)} | ${mean(group.map((r) => count(r, true, "blocked")))} | ${mean(group.map((r) => count(r, false, "fail")))} | ${mean(group.map((r) => r.axe.length))} | ${group.filter((r) => r.blockedRequests.length > 0).length} |`,
  );
}

lines.push(
  "",
  "## Failures by seam class",
  "",
  "Share of judged probes that failed. Blocked probes are left out of both numbers.",
  "",
  "| Model | Condition | Class | Failed | Judged |",
  "| --- | --- | --- | --- | --- |",
);
const flat = counted.flatMap((r) =>
  r.probes.map((p) => ({ key: `${r.model} | ${r.condition} | ${p.seam.split(".")[0]}`, ...p })),
);
for (const [key, group] of groupBy(flat, (p) => p.key)) {
  const judged = group.filter((p) => p.outcome !== "blocked");
  lines.push(
    `| ${key} | ${judged.filter((p) => p.outcome === "fail").length} | ${judged.length} |`,
  );
}

lines.push(
  "",
  "## Probes that failed most",
  "",
  "| Model | Condition | Task | Probe | Seam | Failed | Pages |",
  "| --- | --- | --- | --- | --- | --- | --- |",
);
const perProbe = counted.flatMap((r) =>
  r.probes.map((p) => ({
    key: `${r.model} | ${r.condition} | ${r.task} | ${p.id} | ${p.seam}`,
    ...p,
  })),
);
for (const [key, group] of groupBy(perProbe, (p) => p.key)) {
  const failedCount = group.filter((p) => p.outcome === "fail").length;
  if (failedCount > 0) lines.push(`| ${key} | ${failedCount} | ${group.length} |`);
}

lines.push(
  "",
  "## Left out as reference baselines",
  "",
  "| Task | Condition | Probe | On the reference page |",
  "| --- | --- | --- | --- |",
);
for (const [key, ids] of [...baselines].sort(([a], [b]) => a.localeCompare(b))) {
  for (const [id, why] of ids) lines.push(`| ${key.replace("/", " | ")} | ${id} | ${why} |`);
}

await writeFile(join(root, "results", "summary.md"), lines.join("\n") + "\n");
console.log(`\nScored ${rows.length} pages. See results/summary.md.`);
