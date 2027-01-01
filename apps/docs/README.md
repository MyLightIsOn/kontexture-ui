# @kontexture/docs

The Storybook workbench (D23). Run it from the root:

```sh
pnpm storybook
```

It opens on port 6006. The Theme button in the toolbar switches between light and dark.

The config is in `.storybook/`. Component stories are not here: each one sits beside its component,
in `packages/components/src/<name>/<name>.stories.ts`.

The pages under Tokens are in `src/tokens/`. They are generated from the files in
`packages/tokens/tokens/`, so a changed or added token shows up by itself. A new top-level group has
to be claimed by a page in `src/tokens/rows.ts`, or `pnpm test` fails.

`pnpm test` runs every story as a test, once in each theme, and fails on an axe violation. The
"Run tests" button in the sidebar runs them in light only.
`pnpm build` builds the static site into `storybook-static/`. It is not published anywhere.
