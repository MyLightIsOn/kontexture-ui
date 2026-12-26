import type { Harness } from "./harness.ts";

/**
 * One scripted check. `seam` is an ID from docs/experiments/seam-taxonomy.md, or "P" for behavior
 * that belongs to a single primitive. `run` returns true for a pass or a short note for a fail, and
 * throws Blocked when the page could not be driven far enough to tell.
 */
export interface Probe {
  id: string;
  seam: string;
  what: string;
  run(h: Harness): Promise<true | string>;
}

/** Drives a fresh page into a state worth scanning, such as an open dialog. */
export type State = (h: Harness) => Promise<void>;

export const includes = (haystack: string, needle: string) =>
  needle !== "" && haystack.toLowerCase().includes(needle.toLowerCase());
