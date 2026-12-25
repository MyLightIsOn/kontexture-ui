# Hostile host page and extension fixture (issue #15)

## Intent

Give the shadow-root spike (#16) a realistic place to test: a page that fights back, and a real
extension that mounts a shadow root on it.

## Design

All of it lives in `fixtures/extension`.

- **Host page.** One static page with aggressive element and `*` rules (some `!important`), odd
  inherited fonts, colors and line height, `content-box` sizing, a 10px root font size and a very high
  `z-index` overlay.
- **Extension.** Manifest V3, matching the local host page only. Its content script adds a host
  element, attaches an open shadow root, and puts `tokens.css` and a small panel stylesheet into the
  root with `adoptedStyleSheets`. The panel is plain HTML with a heading, some text and a button.
- **Build.** esbuild bundles the content script, with the CSS as text. The package depends on
  `@kontexture/tokens`, so `pnpm build` builds the tokens first.
- **One command.** `pnpm fixture` builds, serves the page on 127.0.0.1 and opens Playwright's
  Chromium with the extension loaded.
- **Check.** `pnpm fixture:check` does the same headless and fails unless the root mounted, a token
  resolves inside it, and `data-kx-theme="dark"` on the host changes that token.
- **`customElements`.** The content script reports whether `window.customElements` exists. The check
  prints the answer and does not fail on it, because either answer is a finding. It goes in the
  fixture README and in a comment on #16.
- **CI.** The `check` job installs Chromium and runs `pnpm fixture:check`, so the fixture cannot
  break unnoticed.

## Done when

- The host page overrides common selectors, inherited fonts and box sizing.
- The content script mounts a shadow root and injects a stylesheet into it.
- The fixture runs locally with one command.

## Approaches

- **Real extension launched by Playwright (chosen).** Behaves like the real thing and can run in CI.
  Adds Playwright now, which #23 needs anyway.
- **Real extension loaded by hand.** Fewer dependencies, but reloading is manual and CI cannot run it.
- **Plain page with a script tag.** Simplest, but skips the content script's isolated world, so it
  would hide problems such as a missing `customElements`.

## Not in scope

Recording or fixing leaks, menus, focus behavior and rem sizing (all #16). Lit and custom elements.
Firefox and Safari.
