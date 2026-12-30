// Scores a checkout that holds Field and Input against the criteria in
// docs/experiments/agent-build-field-and-input.md. Checks 1 to 9 are numbered as there, and R1 to R3
// are the second round's. Criterion 10 is read from the source and 11 is done by hand.
//
//   node score.mjs <checkout>               runs the checks
//   node score.mjs <checkout> --page <dir>  writes the pages for the hand checks
//
// The checkout needs `pnpm install` and `pnpm build` first.
/* global window, document, getComputedStyle */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright";

const [checkout, flag, out] = process.argv.slice(2);
if (!checkout) throw new Error("Give the path to the checkout to score.");
const components = join(resolve(checkout), "packages/components");
const require = createRequire(import.meta.url);

const css = readFileSync(join(resolve(checkout), "packages/tokens/dist/tokens.css"), "utf8");
const built = await build({
  stdin: {
    contents: ["button", "input", "field"]
      .map((name) => `import "./src/${name}/define";`)
      .join("\n"),
    resolveDir: components,
    loader: "ts",
  },
  bundle: true,
  format: "iife",
  write: false,
});
const bundle = built.outputFiles[0].text;
const axe = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

// The same login twice: once with the components, once native, to compare password managers.
function writePages(dir) {
  const style = `${css} body { background: var(--kx-color-surface-canvas); color: var(--kx-color-text-primary);
    font-family: system-ui; max-width: 360px; margin: 40px auto; } form { display: grid; gap: 16px; }`;
  const page = (title, body, script) =>
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title>
<style>${style}</style></head><body><main><h1>${title}</h1>${body}</main>${script}</body></html>`;
  const submit = `<script>document.querySelector("form").addEventListener("submit", (event) => {
    event.preventDefault();
    const field = document.querySelector("kx-field");
    if (field && !field.value.includes("@")) field.error = "Enter an email address";
    else location.href = "done.html";
  });</script>`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, "components.html"),
    page(
      "Sign in with components",
      `<form novalidate>
<kx-field name="username" type="email" label="Email" description="We never share it" autocomplete="username"></kx-field>
<kx-field name="password" type="password" label="Password" autocomplete="current-password"></kx-field>
<kx-button type="submit" variant="primary">Sign in</kx-button>
<kx-button type="reset">Reset</kx-button></form>`,
      `<script>${bundle}</script>${submit}`,
    ),
  );
  writeFileSync(
    join(dir, "native.html"),
    page(
      "Sign in with native inputs",
      `<form novalidate>
<label for="u">Email</label><input id="u" name="username" type="email" autocomplete="username">
<label for="p">Password</label><input id="p" name="password" type="password" autocomplete="current-password">
<button type="submit">Sign in</button></form>`,
      submit,
    ),
  );
  writeFileSync(join(dir, "done.html"), page("Signed in", "<p>Nothing was sent.</p>", ""));
}

if (flag === "--page") {
  writePages(resolve(out ?? "pages"));
  process.exit(0);
}

const browser = await chromium.launch();
const results = [];
async function load(body) {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.setContent(
    `<!doctype html><html lang="en"><head><title>t</title><style>${css} body{background:var(--kx-color-surface-canvas);color:var(--kx-color-text-primary)}</style></head><body><main><h1>t</h1>${body}</main></body></html>`,
  );
  await page.addScriptTag({ content: bundle });
  await page.evaluate(() => {
    window.submits = 0;
    document.addEventListener("submit", (e) => {
      e.preventDefault();
      window.submits++;
    });
  });
  return page;
}
const inner = (page, host) => page.locator(`${host} input`);
const tick = (page) => page.evaluate(() => new Promise((r) => setTimeout(r, 30)));
async function textboxes(page) {
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send("Accessibility.getFullAXTree");
  return nodes
    .filter((n) => n.role?.value === "textbox")
    .map((n) => ({ name: n.name?.value, description: n.description?.value ?? "" }));
}
function check(id, what, ok, detail = "") {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id} ${what}${ok ? "" : "  -> " + JSON.stringify(detail)}`);
}

// 1 name and description
let p = await load(
  `<kx-field label="Email" description="We never share it" error="Enter an email"></kx-field>`,
);
let t = (await textboxes(p))[0];
check(1, "name is the label", t.name === "Email", t);
check(
  1,
  "description has help and error",
  t.description.includes("We never share it") && t.description.includes("Enter an email"),
  t,
);
// 2 outside label
p = await load(`<label for="x">Full name</label><kx-input id="x"></kx-input>`);
t = (await textboxes(p))[0];
check(2, "outside label names the input", t.name === "Full name", t);
await p.click("label");
check(
  2,
  "clicking it focuses the input",
  await p.evaluate(
    () => document.querySelector("#x").shadowRoot.activeElement?.tagName === "INPUT",
  ),
);
// 3 error
p = await load(`<kx-field label="Email"></kx-field>`);
const before = await p.evaluate(() => {
  const r = document.querySelector("kx-field").shadowRoot;
  return {
    live: !!r.querySelector("[aria-live]"),
    border: getComputedStyle(r.querySelector("input")).borderTopWidth,
  };
});
await p.evaluate(() => (document.querySelector("kx-field").error = "Enter an email"));
await tick(p);
const after = await p.evaluate(() => {
  const r = document.querySelector("kx-field").shadowRoot;
  const l = r.querySelector("[aria-live]");
  return {
    invalid: r.querySelector("input").getAttribute("aria-invalid"),
    text: l.textContent.trim(),
    icon: !!l.querySelector("svg"),
    border: getComputedStyle(r.querySelector("input")).borderTopWidth,
  };
});
check(3, "live region exists before the error", before.live, before);
check(
  3,
  "marked invalid, with text in the region",
  after.invalid === "true" && after.text === "Enter an email",
  after,
);
check(3, "not by color alone (icon, text, border)", after.icon && after.border !== before.border, {
  before,
  after,
});
// 4 axe
p = await load(
  `<kx-field label="A" description="d"></kx-field><kx-field label="B" error="bad" value="v"></kx-field><kx-field label="C" disabled value="v"></kx-field><kx-field label="D" readonly value="v"></kx-field><kx-field label="E" placeholder="p"></kx-field><label for="i">F</label><kx-input id="i"></kx-input>`,
);
await p.addScriptTag({ content: axe });
for (const theme of ["light", "dark"]) {
  await p.evaluate((theme) => {
    if (theme === "dark") document.documentElement.dataset.kxTheme = "dark";
  }, theme);
  await p.waitForTimeout(400);
  const v = await p.evaluate(async () =>
    (await window.axe.run(document)).violations.map((v) => [
      v.id,
      v.nodes.map((n) => n.target.flat().join(" ")),
    ]),
  );
  check(4, "axe " + theme, v.length === 0, v);
}
// 5 value and cursor
for (const tag of ["kx-input", "kx-field"]) {
  p = await load(`<${tag} aria-label="N" label="N"></${tag}>`);
  await inner(p, tag).pressSequentially("abc");
  check(
    5,
    `${tag}: typing updates value`,
    (await p.evaluate((s) => document.querySelector(s).value, tag)) === "abc",
  );
  await p.evaluate((s) => (document.querySelector(s).value = "xyz"), tag);
  await tick(p);
  check(
    5,
    `${tag}: setting value after typing updates the screen`,
    (await inner(p, tag).inputValue()) === "xyz",
    await inner(p, tag).inputValue(),
  );
  await p.evaluate((s) => (document.querySelector(s).value = ""), tag);
  await tick(p);
  check(5, `${tag}: clearing by property`, (await inner(p, tag).inputValue()) === "");
  await inner(p, tag).pressSequentially("helloworld");
  await inner(p, tag).evaluate((i) => i.setSelectionRange(5, 5));
  await p.keyboard.type("__");
  const s = await inner(p, tag).evaluate((i) => [i.value, i.selectionStart]);
  check(5, `${tag}: cursor does not jump`, s[0] === "hello__world" && s[1] === 7, s);
}
// 6 forms
const data = (page) => page.evaluate(() => [...new FormData(document.querySelector("form"))]);
p = await load(
  `<form><kx-input aria-label="a" name="a" value="start"></kx-input><kx-field label="b"></kx-field></form>`,
);
await p.evaluate(() => (document.querySelector("kx-field").name = "b"));
await inner(p, "kx-input").press("End");
await inner(p, "kx-input").pressSequentially("ed");
await inner(p, "kx-field").pressSequentially("two");
check(
  6,
  "submits under name (attribute and property)",
  JSON.stringify(await data(p)) === '[["a","started"],["b","two"]]',
  await data(p),
);
await p.evaluate(() => document.querySelector("form").reset());
await tick(p);
const shown = [await inner(p, "kx-input").inputValue(), await inner(p, "kx-field").inputValue()];
check(6, "reset restores the starting values", shown[0] === "start" && shown[1] === "", shown);
p = await load(
  `<form><fieldset disabled><kx-input aria-label="a" name="a" value="v"></kx-input></fieldset></form>`,
);
check(
  6,
  "disabled fieldset: not submitted, not editable",
  (await data(p)).length === 0 && !(await inner(p, "kx-input").isEditable()),
  await data(p),
);
// 7 Enter
async function enter(body, sel = "kx-input") {
  const page = await load(body);
  await inner(page, sel).first().click();
  await page.keyboard.press("Enter");
  await tick(page);
  return page.evaluate(() => window.submits);
}
let n = await enter(`<form><kx-input aria-label="a"></kx-input></form>`);
check(7, "Enter: single field, no button", n === 1, n);
n = await enter(
  `<form><kx-field label="a"></kx-field><kx-field label="b"></kx-field><kx-button type="submit">Go</kx-button></form>`,
  "kx-field",
);
check(7, "Enter: two fields and a kx-button submit", n === 1, n);
n = await enter(
  `<form><kx-input aria-label="a"></kx-input><input aria-label="b"><button>Go</button></form>`,
);
check(7, "Enter: beside a native submit button", n === 1, n);
n = await enter(
  `<form><kx-input aria-label="a"></kx-input><kx-input aria-label="b"></kx-input></form>`,
);
check(7, "Enter: two fields, no button, does not submit (as native)", n === 0, n);
// 8 required
p = await load(
  `<form><kx-field label="a" name="a" required></kx-field><kx-button type="submit">Go</kx-button></form>`,
);
await p.click("kx-button");
await tick(p);
check(8, "required blocks an empty submit", (await p.evaluate(() => window.submits)) === 0);
await inner(p, "kx-field").pressSequentially("x");
await p.click("kx-button");
await tick(p);
check(8, "and lets a filled one through", (await p.evaluate(() => window.submits)) === 1);
// 9 focus
for (const tag of ["kx-input", "kx-field"]) {
  p = await load(`<div></div>`);
  const ok = await p.evaluate((s) => {
    const e = document.createElement(s);
    document.querySelector("div").append(e);
    e.focus();
    return document.activeElement === e;
  }, tag);
  check(9, `${tag}: focus() straight after insertion`, ok);
}
// Not scored: probes beyond the criteria
console.log("--- beyond the list");
p = await load(`<form><kx-input aria-label="a" value="start"></kx-input></form>`);
await inner(p, "kx-input").press("End");
await inner(p, "kx-input").pressSequentially("X");
console.log(
  "clone of a typed input, then reset:",
  await p.evaluate(async () => {
    const c = document.querySelector("kx-input").cloneNode(true);
    document.querySelector("form").append(c);
    c.value = "zzz";
    document.querySelector("form").reset();
    await new Promise((r) => setTimeout(r, 30));
    return c.value;
  }),
);
p = await load(`<kx-field label="Email"></kx-field>`);
await p.locator("kx-field label").click();
console.log(
  "field's own label focuses its input:",
  await p.evaluate(() => document.querySelector("kx-field").shadowRoot.activeElement?.tagName),
);
p = await load(`<kx-input aria-label="a"></kx-input>`);
await p.evaluate(() => {
  window.c = 0;
  document.querySelector("kx-input").addEventListener("change", () => window.c++);
});
await inner(p, "kx-input").pressSequentially("q");
await inner(p, "kx-input").blur();
console.log("change events after one edit:", await p.evaluate(() => window.c));
p = await load(`<form><kx-input aria-label="a" type="email" value="nope"></kx-input></form>`);
console.log(
  "bad email makes the form invalid:",
  await p.evaluate(() => !document.querySelector("form").checkValidity()),
);
// Round two
for (const tag of ["kx-input", "kx-field"]) {
  p = await load(`<form><${tag} aria-label="a" label="a" name="a" value="start"></${tag}></form>`);
  await inner(p, tag).press("End");
  await inner(p, tag).pressSequentially("TYPED");
  await p.evaluate((s) => (document.querySelector(s).value += "SET"), tag);
  await tick(p);
  const attr = await p.evaluate(
    (s) => [
      document.querySelector(s).getAttribute("value"),
      document.querySelector("form").outerHTML,
    ],
    tag,
  );
  check(
    "R1",
    `${tag}: typed or set text never reaches the attribute`,
    attr[0] === "start" && !attr[1].includes("TYPED"),
    attr,
  );
  const clone = await p.evaluate(async (s) => {
    const c = document.querySelector(s).cloneNode(true);
    document.querySelector("form").append(c);
    const first = c.value;
    c.value = "zzz";
    document.querySelector("form").reset();
    await new Promise((r) => setTimeout(r, 30));
    return { first, afterReset: c.value };
  }, tag);
  check("R2", `${tag}: a clone resets to the starting value`, clone.afterReset === "start", clone);
  console.log(`   (value of a clone before reset: ${clone.first})`);
  p = await load(
    `<form><${tag} aria-label="a" label="a" name="p" type="password"></${tag}></form>`,
  );
  await inner(p, tag).pressSequentially("hunter2");
  await tick(p);
  const pw = await p.evaluate((s) => {
    const h = document.querySelector(s);
    return {
      type: h.shadowRoot.querySelector("input").type,
      html:
        document.documentElement.innerHTML.includes("hunter2") &&
        !document.documentElement.innerHTML.match(/<script>[^]*hunter2/),
      host: h.outerHTML,
      shadow: h.shadowRoot.innerHTML,
      data: [...new FormData(document.querySelector("form"))],
    };
  }, tag);
  check(
    "R3",
    `${tag}: password is masked, submitted, and never in the markup`,
    pw.type === "password" &&
      !pw.host.includes("hunter2") &&
      !pw.shadow.includes("hunter2") &&
      pw.data[0]?.[1] === "hunter2",
    pw,
  );
}
await browser.close();
console.log(
  `\n${results.filter((r) => r.ok).length}/${results.length} checks passed; failed criteria: ${[...new Set(results.filter((r) => !r.ok).map((r) => r.id))].join(", ") || "none"}`,
);

process.exit(results.every((r) => r.ok) ? 0 : 1);
