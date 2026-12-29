import "@kontexture/tokens/tokens.css";
import axe from "axe-core";

export type Theme = "light" | "dark";

export interface Violation {
  theme: Theme;
  rule: string;
  target: string;
}

// Contrast has to be judged on a real surface, so the page uses the tokens a real app would.
document.body.style.background = "var(--kx-color-surface-canvas)";
document.body.style.color = "var(--kx-color-text-primary)";

function setTheme(theme: Theme | null) {
  if (theme === "dark") document.documentElement.dataset.kxTheme = "dark";
  else delete document.documentElement.dataset.kxTheme;
}

// axe calls text the same colour as its background "incomplete", not a violation. It cannot be
// read, so it fails here. Other incomplete results need a person, and are left out.
function invisibleText(result: axe.Result): axe.Result {
  const nodes = result.nodes.filter((node) =>
    node.any.some((check) => check.data?.messageKey === "equalRatio"),
  );
  return { ...result, nodes };
}

/** Renders the markup in each theme and returns what axe finds, through open shadow roots. */
export async function findViolations(markup: string): Promise<Violation[]> {
  const found: Violation[] = [];
  const before = document.documentElement.dataset.kxTheme;
  try {
    for (const theme of ["light", "dark"] as const) {
      // Set the theme before rendering, so no colour transition is caught half way.
      setTheme(theme);
      const container = document.createElement("div");
      container.innerHTML = markup;
      document.body.append(container);
      try {
        // Lit elements render after a microtask.
        await Promise.all(
          [...container.querySelectorAll("*")].map(
            (element) => (element as { updateComplete?: Promise<unknown> }).updateComplete,
          ),
        );
        const { violations, incomplete } = await axe.run(container);
        for (const violation of [...violations, ...incomplete.map(invisibleText)]) {
          for (const node of violation.nodes) {
            found.push({ theme, rule: violation.id, target: node.target.flat().join(" ") });
          }
        }
      } finally {
        container.remove();
      }
    }
  } finally {
    setTheme(before === "dark" ? "dark" : null);
  }
  return found;
}

export async function expectNoViolations(markup: string): Promise<void> {
  const found = await findViolations(markup);
  if (found.length === 0) return;
  const lines = found.map(({ theme, rule, target }) => `${theme} ${rule} ${target}`);
  throw new Error(`axe found violations:\n${lines.join("\n")}`);
}
