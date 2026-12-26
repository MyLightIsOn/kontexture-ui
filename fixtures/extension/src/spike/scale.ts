// `rem` follows the host page's root font size, even inside a shadow root. An overlay has to follow
// the tester's own setting instead.

export const scaleRem = (css: string): string =>
  css.replace(/(-?\d*\.?\d+)rem\b/g, "calc($1 * var(--kx-rem))");

/** The browser's font size setting, which `medium` follows whatever the page's root says. */
export function measureUserFontSize(root: ShadowRoot): number {
  const probe = document.createElement("span");
  probe.style.setProperty("font-size", "medium", "important");
  root.append(probe);
  const size = parseFloat(getComputedStyle(probe).fontSize);
  probe.remove();
  return size;
}
