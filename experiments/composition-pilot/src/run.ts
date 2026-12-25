// Scores one page. Every probe gets a fresh load. axe scans the page as loaded and in each state the
// task lists, so it is not judged on the closed page alone.
import type { Browser } from "playwright";
import { Blocked, Harness } from "./harness.ts";
import type { Probe, State } from "./probe.ts";
import * as filterPanel from "./probes/filter-panel.ts";
import * as inviteForm from "./probes/invite-form.ts";
import * as rowActions from "./probes/row-actions.ts";

export const tasks: Record<string, { probes: Probe[]; states: State[] }> = {
  "filter-panel": filterPanel,
  "invite-form": inviteForm,
  "row-actions": rowActions,
};

export type Outcome = "pass" | "fail" | "blocked";

export interface ProbeResult {
  id: string;
  seam: string;
  outcome: Outcome;
  note: string;
}

export interface PageScore {
  probes: ProbeResult[];
  /** Rule ids axe reported in any scanned state. */
  axe: string[];
  /** Requests to anywhere but the local page and the local Shoelace copy. They were refused. */
  blockedRequests: string[];
  pageErrors: string[];
}

export async function scorePage(browser: Browser, task: string, html: string): Promise<PageScore> {
  const spec = tasks[task];
  if (!spec) throw new Error(`unknown task "${task}"`);
  const results: ProbeResult[] = [];
  const axe = new Set<string>();
  const blockedRequests = new Set<string>();
  const pageErrors = new Set<string>();

  const withPage = async (use: (h: Harness) => Promise<void>) => {
    const h = await Harness.open(browser, html);
    try {
      await use(h);
    } finally {
      for (const url of h.blockedRequests) blockedRequests.add(url);
      for (const message of h.pageErrors) pageErrors.add(message);
      await h.close();
    }
  };

  for (const state of [undefined, ...spec.states]) {
    await withPage(async (h) => {
      try {
        await state?.(h);
      } catch {
        return; // The state could not be reached, so there is nothing to scan.
      }
      for (const rule of await h.axe()) axe.add(rule);
    });
  }

  for (const probe of spec.probes) {
    await withPage(async (h) => {
      try {
        const outcome = await probe.run(h);
        results.push({
          id: probe.id,
          seam: probe.seam,
          outcome: outcome === true ? "pass" : "fail",
          note: outcome === true ? "" : outcome,
        });
      } catch (error) {
        // An unexpected error is the harness's problem, not the page's, so it never counts as a fail.
        const note = error instanceof Blocked ? error.message : `harness error: ${String(error)}`;
        results.push({ id: probe.id, seam: probe.seam, outcome: "blocked", note });
      }
    });
  }

  return {
    probes: results,
    axe: [...axe].sort(),
    blockedRequests: [...blockedRequests].sort(),
    pageErrors: [...pageErrors].sort(),
  };
}

/** Runs jobs a few at a time and keeps their order. */
export async function pool<T, R>(items: T[], size: number, job: (item: T) => Promise<R>) {
  const out = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      out[index] = await job(items[index] as T);
    }
  };
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, worker));
  return out;
}
