# What a review caught in the Storybook setup (#22)

On Dec 30, 2026, the first version of the Storybook setup passed every check: 334 tests, from a clean
clone, with all 18 stories rendering in the browser. A planted dark-only contrast fault had also
failed the dark run, as it should. A second agent then reviewed the branch with no part in building
it, and tried to break it.

## Broken stories that passed

| Story                                              | Why it passed                                     |
| -------------------------------------------------- | ------------------------------------------------- |
| Uses `<kx-button>` without importing `define`      | An unregistered element gives axe nothing to fail |
| Renders nothing                                    | There is nothing to check                         |
| Grey text on the same grey                         | axe reports it as "incomplete", not a violation   |

The third was already handled for component tests, in `test/a11y.ts`. The stories did not use it,
so they were weaker than the tests beside them.

Each story now fails on all three, from a check that runs after it
(`packages/components/test/story-checks.ts`).

## A button that crashed

The "Run tests" button in Storybook's sidebar crashed. Only `pnpm test` had been run. The config
path was relative to the repo root while Storybook starts Vitest from `apps/docs`, and the two story
projects, one per theme, could not be told apart. The button now works, in light only (#70).

## Why it matters

Agents are expected to write stories from the [authoring guide](../../packages/components/AUTHORING.md).
A forgotten import is an easy mistake, and it would have shown as a pass. A green run has to mean the
component was on the page.

Planting one fault proved that the dark run happened. It did not show what else got through. The
planted fault tested the case the author had thought of, and the review found ones they had not.
