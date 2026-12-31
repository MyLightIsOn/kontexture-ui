import type axe from "axe-core";

// axe calls text the same colour as its background "incomplete", not a violation. It cannot be
// read, so it fails. Other incomplete results need a person, and are left out.
export function invisibleText(result: axe.Result): axe.Result {
  const nodes = result.nodes.filter((node) =>
    node.any.some((check) => check.data?.messageKey === "equalRatio"),
  );
  return { ...result, nodes };
}
