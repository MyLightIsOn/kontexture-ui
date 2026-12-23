#!/usr/bin/env node
// Creates labels, issues and a GitHub Project for Kontexture UI from cards.json.
// Usage:
//   node scripts/board/setup-board.mjs            dry run, prints what it would create
//   node scripts/board/setup-board.mjs --run      creates everything
// One-time setup before --run:  gh auth refresh -s project
// Safe to re-run: issues already created are recorded in .state.json and skipped.

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const REPO = "MyLightIsOn/kontexture-ui";
const OWNER = "MyLightIsOn";
const TITLE = "Kontexture UI";
const RUN = process.argv.includes("--run");
const RECORD = `https://github.com/${REPO}/blob/main/docs/decision-record.md`;
const cards = JSON.parse(readFileSync(join(here, "cards.json"), "utf8"));
const statePath = join(here, ".state.json");
const state = existsSync(statePath)
  ? JSON.parse(readFileSync(statePath, "utf8"))
  : { issues: {}, project: null, items: {} };
const save = () => writeFileSync(statePath, JSON.stringify(state, null, 2));

const gh = (args, input) =>
  execFileSync("gh", args, { encoding: "utf8", input, stdio: ["pipe", "pipe", "pipe"] }).trim();

const AREAS = {
  Tokens: "0E8A16", Figma: "A259FF", Components: "1D76DB",
  Docs: "FBCA04", Tooling: "5319E7", Writing: "D93F0B",
};
const TYPES = { Spike: "C5DEF5", Build: "BFD4F2", Decision: "FEF2C0", "Write-up": "F9D0C4" };
const slug = (s) => s.toLowerCase();

function body(card) {
  const refs = card.decisions
    ? `**Decisions:** ${card.decisions.split(", ").map((d) => `${d}`).join(", ")} ([decision record](${RECORD}))\n\n`
    : "";
  const blocked = card.after.length
    ? `**Blocked by:** ${card.after.map((k) => state.issues[k]?.ref ?? `(${k})`).join(", ")}\n\n`
    : "";
  const done = card.done.map((d) => `- [ ] ${d}`).join("\n");
  return `${card.context}\n\n${refs}${blocked}## Done when\n\n${done}\n`;
}

if (!RUN) {
  for (const c of cards) {
    state.issues[c.key] = state.issues[c.key] ?? { ref: `#<${c.key}>` };
    console.log(`\n### ${c.title}\n[${c.area} / ${c.type}] ${c.after.length ? "Backlog" : "Ready"}\n${body(c)}`);
  }
  console.log(`\nDry run: ${cards.length} issues. Nothing was created. Re-run with --run.`);
  process.exit(0);
}

// 1. Auth check
const status = (() => { try { return execFileSync("gh", ["auth", "status"], { encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }); } catch (e) { return `${e.stdout ?? ""}${e.stderr ?? ""}`; } })();
if (!/project/.test(status)) {
  console.error("Your gh token has no 'project' scope. Run:  gh auth refresh -s project\nThen run this script again.");
  process.exit(1);
}

// 2. Labels
for (const [n, color] of Object.entries(AREAS))
  gh(["label", "create", `area:${slug(n)}`, "--color", color, "--force", "--repo", REPO, "--description", `Area: ${n}`]);
for (const [n, color] of Object.entries(TYPES))
  gh(["label", "create", `type:${slug(n)}`, "--color", color, "--force", "--repo", REPO, "--description", `Type: ${n}`]);
console.log("Labels ready.");

// 3. Issues, in dependency order so blockers already have numbers
for (const c of cards) {
  if (state.issues[c.key]?.url) continue;
  const url = gh(
    ["issue", "create", "--repo", REPO, "--title", c.title, "--body-file", "-",
     "--label", `area:${slug(c.area)},type:${slug(c.type)}`],
    body(c),
  );
  const num = url.split("/").pop();
  state.issues[c.key] = { url, number: num, ref: `#${num}` };
  save();
  console.log(`Created #${num}: ${c.title}`);
}

// 4. Project
if (!state.project) {
  const p = JSON.parse(gh(["project", "create", "--owner", OWNER, "--title", TITLE, "--format", "json"]));
  state.project = { id: p.id, number: p.number, url: p.url };
  save();
  gh(["project", "edit", String(p.number), "--owner", OWNER, "--visibility", "PUBLIC",
      "--description", "Task board for Kontexture UI. No dates. Cards are ordered by dependency."]);
  try { gh(["project", "link", String(p.number), "--owner", OWNER, "--repo", REPO]); } catch {}
  console.log(`Project created: ${p.url}`);
}
const pn = String(state.project.number);
const fields = () => JSON.parse(gh(["project", "field-list", pn, "--owner", OWNER, "--format", "json"])).fields;

// Custom fields, created separately so a re-run fills in any that are missing.
// GitHub reserves the field name "Type", hence "Work type".
const have = new Set(fields().map((f) => f.name));
const addField = (name, ...extra) => {
  if (!have.has(name)) gh(["project", "field-create", pn, "--owner", OWNER, "--name", name, ...extra]);
};
addField("Area", "--data-type", "SINGLE_SELECT", "--single-select-options", Object.keys(AREAS).join(","));
addField("Work type", "--data-type", "SINGLE_SELECT", "--single-select-options", Object.keys(TYPES).join(","));
addField("Decision ID", "--data-type", "TEXT");

// 5. Rename Status options to Backlog / Ready / In progress / Done
let statusField = fields().find((f) => f.name === "Status");
const wanted = ["Backlog", "Ready", "In progress", "Done"];
if (!wanted.every((w) => statusField.options?.some((o) => o.name === w))) {
  const opts = wanted.map((n, i) => `{name:"${n}",color:${["GRAY", "BLUE", "YELLOW", "GREEN"][i]},description:""}`).join(",");
  try {
    gh(["api", "graphql", "-f",
        `query=mutation{updateProjectV2Field(input:{fieldId:"${statusField.id}",singleSelectOptions:[${opts}]}){projectV2Field{... on ProjectV2SingleSelectField{id}}}}`]);
    statusField = fields().find((f) => f.name === "Status");
  } catch {
    console.warn("Could not rename Status options. Edit them in the board UI to Backlog, Ready, In progress, Done, then re-run.");
    process.exit(1);
  }
}

// 6. Add issues and set fields
const F = Object.fromEntries(fields().map((f) => [f.name, f]));
const opt = (field, name) => field.options.find((o) => o.name === name)?.id;
for (const c of cards) {
  let item = state.items[c.key];
  if (!item) {
    item = JSON.parse(gh(["project", "item-add", pn, "--owner", OWNER, "--url", state.issues[c.key].url, "--format", "json"])).id;
    state.items[c.key] = item;
    save();
  }
  const edit = (field, extra) =>
    gh(["project", "item-edit", "--id", item, "--project-id", state.project.id, "--field-id", field.id, ...extra]);
  edit(F.Status, ["--single-select-option-id", opt(F.Status, c.after.length ? "Backlog" : "Ready")]);
  edit(F.Area, ["--single-select-option-id", opt(F.Area, c.area)]);
  edit(F["Work type"], ["--single-select-option-id", opt(F["Work type"], c.type)]);
  if (c.decisions) edit(F["Decision ID"], ["--text", c.decisions]);
  console.log(`Board: ${c.title}`);
}
console.log(`\nDone. ${state.project.url}`);
