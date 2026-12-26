// Builds the one prompt a run receives. A run sees the condition and the task and nothing else: no
// repository files, no taxonomy, no probes.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const names = (dir: string) =>
  readdirSync(join(root, dir))
    .filter((file) => file.endsWith(".md") && file !== "frame.md")
    .map((file) => file.slice(0, -3))
    .sort();

export const conditionNames = names("conditions");
export const taskNames = names("tasks");

export function buildPrompt(condition: string, task: string): string {
  const read = (dir: string, name: string) => readFileSync(join(root, dir, `${name}.md`), "utf8");
  return read("conditions", "frame")
    .replace("{{condition}}", read("conditions", condition).trim())
    .replace("{{task}}", read("tasks", task).trim());
}

// `node src/prompt.ts shoelace row-actions` prints one prompt, to read or to paste into another tool.
if (process.argv[1] === import.meta.filename) {
  const [condition, task] = process.argv.slice(2);
  if (!condition || !task || !conditionNames.includes(condition) || !taskNames.includes(task)) {
    console.error(
      `usage: node src/prompt.ts <${conditionNames.join("|")}> <${taskNames.join("|")}>`,
    );
    process.exitCode = 1;
  } else {
    process.stdout.write(buildPrompt(condition, task));
  }
}
