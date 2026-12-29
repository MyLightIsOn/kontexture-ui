# Working in this repo

For coding agents that contribute to Kontexture UI. It is not guidance for apps that use the library
(#53).

This file points to the docs that hold each rule. Read the one that covers what you are changing.

## Commands

[CONTRIBUTING.md](CONTRIBUTING.md) has the setup and the checks to run before a pull request. The
[README](README.md) lists every command and package.

- Run commands from the root. `pnpm test` builds the tokens, then runs in Node and in Chromium.
- After changing a color or a contrast pair, run `pnpm report` and commit the result.

## Tokens

[The tokens README](packages/tokens/README.md) has the files, naming rules and checks. The one that
matters most: components read semantic `--kx-` tokens, never primitives or literal colors.

## Components

[The components README](packages/components/README.md) covers what exists. Before changing how a
component is built, read the [shadow-root spike](docs/spikes/2026-12-26-shadow-root-spike.md):
overlays have no form association and no reliable `rem`.

## Commits and pull requests

Follow the commit and branch rules in [CONTRIBUTING.md](CONTRIBUTING.md). Leave tool attribution
footers and session links out of commits and pull requests.

Planning documents stay local: `docs/superpowers/` is ignored by git.

## Decisions

The [decision record](docs/decision-record.md) is the authority on what has been decided and why. Do
not reverse a **Decided** item without asking. If a change makes or reverses a decision, update the
record in the same pull request, as CONTRIBUTING.md describes.
