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

The check asserts that the shadow root mounts, a color token resolves inside it,
`data-kx-theme="dark"` on the host changes that token, the page logs no errors and the host page is
still hostile. It does not check for style leaks. That is #16.

## Found so far

`window.customElements` is **missing** in the content script (Chromium 161.0.8219.4). Shadow roots
work there, but a content script cannot register custom elements. #16 has to choose a way around
this. The check prints the current answer and passes either way.
