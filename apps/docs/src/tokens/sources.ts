/// <reference types="vite/client" />
// The token files themselves, so a new file or token shows up with no change here.
import type { Source } from "../../../../packages/tokens/src/check";

const files = import.meta.glob("../../../../packages/tokens/tokens/*.tokens.json", {
  eager: true,
  import: "default",
});

export const sources: Source[] = Object.entries(files)
  .map(([path, data]) => ({ file: path.slice(path.lastIndexOf("/") + 1), data }))
  .sort((a, b) => a.file.localeCompare(b.file));
