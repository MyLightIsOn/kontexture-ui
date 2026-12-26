/* global document */

export const HOST = "kx-fixture-host";

/** Opens a route and waits for the components to be mounted. Returns the host. */
export async function open(page, origin, path) {
  await page.goto(`${origin}${path}`);
  const host = page.locator(`${HOST}[data-kx-ready]`);
  await host.waitFor({ state: "attached", timeout: 5000 });
  return host;
}

export const styleOf = (locator, props) =>
  locator.evaluate((element, names) => {
    const style = element.ownerDocument.defaultView.getComputedStyle(element);
    return Object.fromEntries(names.map((name) => [name, style.getPropertyValue(name)]));
  }, props);

/** The innermost focused element, through open shadow roots. */
export const deepActive = (page) =>
  page.evaluate(() => {
    let element = document.activeElement;
    while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
    return element ? element.localName + (element.id ? `#${element.id}` : "") : "";
  });

/** Names and descriptions as the browser's accessibility tree has them. */
export async function axNode(context, page, role) {
  const session = await context.newCDPSession(page);
  const { nodes } = await session.send("Accessibility.getFullAXTree");
  await session.detach();
  return nodes
    .filter((node) => !node.ignored && node.role?.value === role)
    .map((node) => ({
      name: node.name?.value ?? "",
      description: node.description?.value ?? "",
    }));
}

/** What a leak in either direction would change. */
export const leakProps = [
  "font-family",
  "font-size",
  "font-weight",
  "line-height",
  "letter-spacing",
  "text-transform",
  "word-spacing",
  "text-indent",
  "font-style",
  "color",
  "background-color",
  "margin-top",
  "padding-top",
  "border-top-width",
  "border-top-style",
  "box-sizing",
];
