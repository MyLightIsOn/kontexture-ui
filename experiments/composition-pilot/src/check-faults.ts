// Scores each reference page and each seeded fault, then writes what was caught to
// reports/fault-detection.md. Run it after any change to a probe or a reference page.
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { applyFault, faults, variants } from "./faults.ts";
import { launch } from "./harness.ts";
import { pool, scorePage, tasks } from "./run.ts";
import type { PageScore } from "./run.ts";

const root = join(import.meta.dirname, "..");
const reference = (task: string, page: string) =>
  readFile(join(root, "fixtures", task, `${page}.html`), "utf8");

const failed = (score: PageScore) =>
  score.probes.filter((p) => p.outcome !== "pass").map((p) => p.id);

const browser = await launch();
try {
  const pages = Object.keys(tasks).flatMap((task) =>
    ["html", "shoelace"].map((page) => ({ task, page })),
  );
  const baselines = await pool(pages, 6, async ({ task, page }) =>
    scorePage(browser, task, await reference(task, page)),
  );
  const baseline = (task: string, page: string) =>
    baselines[pages.findIndex((p) => p.task === task && p.page === page)] as PageScore;

  const scores = await pool(faults, 6, async (fault) =>
    scorePage(browser, fault.task, applyFault(await reference(fault.task, fault.page), fault)),
  );

  const variantScores = await pool(variants, 6, async (variant) =>
    scorePage(
      browser,
      variant.task,
      applyFault(await reference(variant.task, variant.page), { ...variant, seam: "", expect: [] }),
    ),
  );

  const lines = [
    "# Fault detection",
    "",
    "Written by `pnpm faults`. Do not edit by hand.",
    "",
    "## Reference pages",
    "",
    "A probe that does not pass on a reference page is a limit of the library or of the probe. It",
    "is listed here so it is not counted against a generated page as a composition failure.",
    "",
    "| Task | Page | Probes | Not passing | axe |",
    "| --- | --- | --- | --- | --- |",
    ...pages.map(({ task, page }, i) => {
      const score = baselines[i] as PageScore;
      const notes = score.probes
        .filter((p) => p.outcome !== "pass")
        .map((p) => `${p.id} (${p.seam}, ${p.outcome}): ${p.note}`);
      return `| ${task} | ${page} | ${score.probes.length} | ${notes.join("; ") || "none"} | ${score.axe.join(", ") || "none"} |`;
    }),
    "",
    "## Seeded faults",
    "",
    'Each fault is one edit to a reference page. "New" means not already reported for the reference',
    "page. A fault with nothing expected is one only a person is expected to find.",
    "",
    "| Fault | Seam | What is wrong | Expected probes | New probe failures | New axe rules | Result |",
    "| --- | --- | --- | --- | --- | --- | --- |",
  ];

  let caught = 0;
  let byAxe = 0;
  let surprises = 0;
  faults.forEach((fault, i) => {
    const base = baseline(fault.task, fault.page);
    const score = scores[i] as PageScore;
    const newProbes = failed(score).filter((id) => !failed(base).includes(id));
    const newAxe = score.axe.filter((rule) => !base.axe.includes(rule));
    const missing = fault.expect.filter((id) => !newProbes.includes(id));
    const extra = newProbes.filter((id) => !fault.expect.includes(id));
    if (newProbes.length > 0) caught++;
    if (newAxe.length > 0) byAxe++;

    let result = newProbes.length > 0 ? "caught" : "missed";
    if (fault.expect.length === 0 && newProbes.length === 0) result = "missed, as expected";
    if (missing.length > 0 && newProbes.length > 0)
      result = `caught, but not by ${missing.join(", ")}`;
    if (extra.length > 0) result += `; also failed ${extra.join(", ")}`;
    if (missing.length > 0 || extra.length > 0) surprises++;

    lines.push(
      `| ${fault.id} (${fault.page}) | ${fault.seam} | ${fault.what} | ${fault.expect.join(", ") || "none"} | ${newProbes.join(", ") || "none"} | ${newAxe.join(", ") || "none"} | ${result} |`,
    );
  });

  lines.push(
    "",
    "## Correct variants",
    "",
    "Each is a reference page changed in a way that is still correct, so no probe should newly fail.",
    "",
    "| Variant | What is different | New probe failures |",
    "| --- | --- | --- |",
  );
  let falseFailures = 0;
  variants.forEach((variant, i) => {
    const base = failed(baseline(variant.task, variant.page));
    const newProbes = failed(variantScores[i] as PageScore).filter((id) => !base.includes(id));
    if (newProbes.length > 0) falseFailures++;
    lines.push(
      `| ${variant.id} (${variant.page}) | ${variant.what} | ${newProbes.join(", ") || "none"} |`,
    );
  });

  lines.push(
    "",
    "## Totals",
    "",
    `- ${faults.length} faults seeded.`,
    `- ${caught} caught by at least one probe.`,
    `- ${byAxe} caught by axe.`,
    `- ${surprises} where the probes that failed were not the ones expected.`,
    `- ${falseFailures} of ${variants.length} correct variants wrongly failed.`,
    "",
  );
  await writeFile(join(root, "reports", "fault-detection.md"), lines.join("\n"));
  console.log(lines.slice(lines.indexOf("## Totals")).join("\n"));
  if (surprises > 0 || falseFailures > 0) process.exitCode = 1;
} finally {
  await browser.close();
}
