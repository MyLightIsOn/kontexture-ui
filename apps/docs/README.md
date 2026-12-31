# @kontexture/docs

The Storybook workbench (D23). Run it from the root:

```sh
pnpm storybook
```

It opens on port 6006. The Theme button in the toolbar switches between light and dark.

The config is in `.storybook/`. Stories are not here: each one sits beside its component, in
`packages/components/src/<name>/<name>.stories.ts`.

`pnpm test` runs every story as a test, once in each theme, and fails on an axe violation. The
"Run tests" button in the sidebar runs them in light only.
`pnpm build` builds the static site into `storybook-static/`. It is not published anywhere.
