# Token build and resolver file (issues #9 and #10)

## Intent

One build turns the token files into CSS that works in a web app and in an overlay injected into
another page. Decisions D15, D21 and D22.

## Design

- Terrazzo 2.11.0 in `packages/tokens`, fed by a resolver file (`tokens/kx.resolver.json`).
- `pnpm build` at the root writes `packages/tokens/dist/tokens.css`. Sizes are in rem.
- Light is under `:root, :host`. Dark applies when the host has `data-kx-theme="dark"`. The `kx`
  prefix keeps it apart from an app's own `data-theme`.
- Without the attribute the result is light, whatever the operating system is set to.
- CI builds after `pnpm test`. The build script also runs the token checks, so a local build stops
  on broken input.

## Tests

- The resolver output matches a build from the per-mode files.
- Two builds are byte-identical.
- The resolver lists every token file.

## Approaches

- **Resolver file from the start (chosen).** The spike showed it gives the same values.
- **Per-mode build first, then migrate.** A second config that would be thrown away.

## For later components

- Load `tokens.css` into the page or the overlay's outer shadow root only. A component that includes
  it would reset itself to light inside a dark app.
- In an overlay, rem follows the host page's root font size. To be tested in the spike (#15).

## Not in scope

Contrast checks (#7), components, switching the attribute from script.
