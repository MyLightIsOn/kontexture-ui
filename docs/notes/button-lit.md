# Rebuilding Button in Lit (#20)

Compared with [the vanilla build](button-vanilla.md). Both pass the same tests.

The sizes below are from the end of #20 (commit 74bd776). #21 then moved the form, naming and focus
code into a base class, and stopped using Lit's reflection (#64).

## Size

| | Vanilla | Lit |
| --- | --- | --- |
| `button.ts`, lines without blanks and comments | 126 | 135 |
| Bundle, minified and gzipped | 1.8 kB | 7.5 kB |

The Lit bundle includes Lit itself, which later components share. Sizes are from esbuild and include
the styles but not the tokens.

Lit did not make Button shorter. Most of the file is form association, naming, cancelling and
disabled handling, and Lit does none of those. Button has one element to render, so there is little
for templates to save. A component with more changing content should show more of a difference.

## What Lit replaced

- Creating the shadow root and sharing one stylesheet between instances.
- Keeping attributes and properties in step, until #21 wrote attributes in the setters instead.
- Updating the inner button. One `render()` replaces the hand-written sync.
- Replaying properties set before the element was defined.

## Update model

Vanilla changes the inner button as soon as something changes. Lit marks the element as needing an
update and renders once, a moment later. Several changes cost one render, but the inner button is
behind until `updateComplete` resolves. Attributes are not: since #21 the setters write them at once.

The first render is the other exception. Left to Lit, a newly inserted button measures 0 by 0, and a
property set before the element was defined is not applied yet. Button renders as soon as it is
connected, to avoid both.

The shared tests had to wait for `updateComplete` to run against both.

## Pitfalls

- **Reflection.** Lit's `reflect` with a custom getter writes the getter's value back, and writes it
  late. Both caused trouble, so it is no longer used.
- **Properties set before definition.** Lit only replays properties it knows about, so the public
  accessors are listed too, with `noAccessor`.
- **Class fields.** Reactive properties are declared with `declare`. A real class field would hide
  Lit's accessor.
- **Attributes that are already native properties.** `title` and `aria-label` are added to
  `observedAttributes` by hand so that a change causes a render.
- **State Lit cannot see.** Label changes and a disabled fieldset need `requestUpdate()`.

Two of these were bugs that the first version of the shared tests did not catch:

- **Reflecting `disabled`.** The browser reports the host's own `disabled` attribute through
  `formDisabledCallback`. Lit reflects in the middle of an update, so that report arrived too late
  to render, and `button.disabled = false` left the button disabled.
- **`focus()` before a render.** There was nothing to focus yet. `focus()` now renders first if a
  change is waiting.

## The vanilla version

It stays in `packages/components/src/button-vanilla/` as a reference. It is not exported, and the
shared tests still run against it. Revisit after the write-up (#31).
