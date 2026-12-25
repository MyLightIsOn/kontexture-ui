// Asks a model for every page in the plan and saves each reply, unedited, under runs/. Pages that
// already exist are skipped, so an interrupted run can be started again.
//
//   node src/generate.ts --model claude-opus-5-6 --runs 5
//
// Each request is one user message with no system prompt, no tools and no history.
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import Anthropic from "@anthropic-ai/sdk";
import { buildPrompt, conditionNames, taskNames } from "./prompt.ts";
import { pool } from "./run.ts";

const { values } = parseArgs({
  options: {
    model: { type: "string", default: "claude-opus-5-6" },
    runs: { type: "string", default: "5" },
    effort: { type: "string", default: "medium" },
    concurrency: { type: "string", default: "3" },
  },
});
const runs = Number(values.runs);
const effort = values.effort as "low" | "medium" | "high" | "xhigh" | "max";
const runsDir = join(import.meta.dirname, "..", "runs", values.model);

const client = new Anthropic();

const plan = conditionNames.flatMap((condition) =>
  taskNames.flatMap((task) =>
    Array.from({ length: runs }, (_, i) => ({ condition, task, run: i + 1 })),
  ),
);

let failures = 0;
await pool(plan, Number(values.concurrency), async ({ condition, task, run }) => {
  const dir = join(runsDir, condition, task);
  const name = String(run).padStart(2, "0");
  if (existsSync(join(dir, `${name}.json`))) return;

  const prompt = buildPrompt(condition, task);
  try {
    // No fallback model is set on purpose. A reply from a different model would be scored as if it
    // came from this one, so a refusal is recorded and left for a person to look at.
    const message = await client.messages
      .stream({
        model: values.model,
        max_tokens: 64000,
        output_config: { effort },
        messages: [{ role: "user", content: prompt }],
      })
      .finalMessage();
    const text = message.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("");

    await mkdir(dir, { recursive: true });
    if (message.stop_reason === "end_turn") await writeFile(join(dir, `${name}.html`), text);
    else failures++;
    await writeFile(
      join(dir, `${name}.json`),
      JSON.stringify(
        {
          condition,
          task,
          run,
          requestedModel: values.model,
          servedModel: message.model,
          effort,
          stopReason: message.stop_reason,
          usage: { input: message.usage.input_tokens, output: message.usage.output_tokens },
          messageId: message.id,
          at: new Date().toISOString(),
          prompt,
        },
        null,
        2,
      ) + "\n",
    );
    console.log(`${condition}/${task}/${name}: ${message.stop_reason}`);
  } catch (error) {
    failures++;
    if (error instanceof Anthropic.RateLimitError) {
      console.error(`${condition}/${task}/${name}: rate limited, run the command again later`);
    } else if (error instanceof Anthropic.APIError) {
      console.error(`${condition}/${task}/${name}: API error ${error.status}: ${error.message}`);
    } else {
      throw error;
    }
  }
});

if (failures > 0) {
  console.error(`${failures} pages were not saved. Run the command again to retry them.`);
  process.exitCode = 1;
}
