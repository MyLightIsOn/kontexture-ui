# @kontexture/fixture-extension

A hostile host page and a Manifest V3 extension that mounts a shadow root on it. It is the test bed
for the shadow-root spike (#16).

## Run it

Install the browser once:

```sh
pnpm --filter @kontexture/fixture-extension exec playwright install chromium
```

Then, from the root:

| Command              | What it does                                                        |
| -------------------- | ------------------------------------------------------------------- |
| `pnpm fixture`       | Builds, then opens the page in Chromium with the extension loaded   |
| `pnpm fixture:check` | Builds, then runs headless and fails if something below is not true |

The content script loads a custom elements polyfill and mounts the spike components. `/plain` loads
the same components as an ordinary page script, without the extension. The check covers mounting,
tokens, sizing at three browser font sizes, style leaks, the menu, labels and focus, axe, and that the
host page is still hostile.

## Found so far

`window.customElements` is **missing** in the content script (Chromium 161.0.8219.4), so it is
polyfilled. Native form association is not available there, and `rem` follows the host page. The
[spike write-up](../../docs/spikes/2026-12-26-shadow-root-spike.md) has the full results.
