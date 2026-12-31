# Kontexture UI decision record

Dec 22, 2026 · Lawrence Moore

## Purpose and status

This record keeps every decision made on Kontexture UI from the semantic token inventory through the stack choice, with the alternatives considered and the reason for each pick. It is the source for the Kanban board and the public case study, so it records reasoning, not only outcomes.

Each decision carries one of four labels:

- **Decided**: agreed in conversation, safe to build on.
- **Provisional**: agreed for now, with a named condition for revisiting it.
- **Open**: raised but not settled.
- **Proposed**: recommended in conversation and not yet confirmed.

The project has no timeline. Work is ordered by dependency and tracked as tasks with done criteria.

## Positioning and scope

Kontexture UI is an independent, open source design system that doubles as the author’s go-to component library for prototypes. It is also a design-engineer portfolio project, published as a work-in-progress case study at thelawrencemoore.com/work/kontexture-ui.

- **Target consumers (Decided).** Web apps and browser extensions built in React.
- **Not an accessibility design system (Decided).** Accessibility is a first-class concern of the system, not its brand. The goal is to be read as a design engineer who made accessibility central, not as an accessibility specialist only.
- **Character (Decided).** Precise, technical and calm. Color appears only where it carries meaning. Panels are the main container.
- **Light and dark (Decided).** Both are designed together from the first token, not derived from each other.
- **One identity, room for more (Decided).** v0.1 ships a single visual identity. The architecture must allow more later.
- **Inspiration (Decided).** Proto-UI for its web components, its style switching, and its habit of publishing a blog, a whitepaper and a retrospective alongside the code.
- **Scope (Decided).** The component inventory in the original blueprint is acceptable. Its 12-week timeline, its name, its teal visual direction and its employer-data material are dropped.
- **License (Decided, Dec 23, 2026).** MIT, for the code and tokens. It is short, familiar and puts little in the way of using the components. Apache 2.0 adds a patent grant, which a component library has little need for, and MPL 2.0 would ask users to share their changes, which the author does not need. The Inter and JetBrains Mono fonts keep their own licenses.

## Semantic inventory

v0.1 defines 52 semantic color roles per mode and 66 mode-independent roles. Severity, status and AI tokens are deliberately left out and will be added later as a worked contribution. Components read semantic tokens only and never read primitives.

| Group | Roles | Notes |
| --- | --- | --- |
| Surface (5) | canvas, panel, raised, sunken, scrim | Light canvas is an eggshell with white panels. Dark canvas is near-black with slightly lighter panels. |
| Text (5) | primary, secondary, disabled, link default, link hover | Links are blue. Blue is reserved for links and focus. |
| Border (4) | subtle, control, strong, focus | Borders replace shadows as the main separator. |
| Action (20) | primary, secondary, danger, each by state | Primary is ink: near-black in light, near-white in dark. States are default, hover, pressed, disabled. |
| Feedback (16) | error, warning, success, info | Each has background, border, foreground and icon. |
| Interaction (2) | hover, selected | Row and item states. |
| Base (66) | space, size, radius, border width, focus ring, typography, motion | Same in both modes. |

Naming rules: role first, dot-separated, lowercase. Names describe a role and never contain a hue or a mode.

### Left out of v0.1 (Decided)

Three product-specific families stay out of the core, because consuming apps will define them locally first.

- **Severity** uses the axe levels. Critical is red with an octagon, serious is orange with a triangle, moderate is yellow with a diamond, minor is gray with a circle. Chips are tinted and always carry a shape and a label, so color is never the only signal.
- **Status** covers open, in progress, ready for retest, resolved and reopened. Chips are outlined and neutral with ring icons. Resolved is not green, so status never competes with severity.
- **AI** is purple, with a sparkle icon and an “AI draft” label. Nothing else uses purple, so users can learn that purple means AI is involved.

**Why.** Pulling these in later mirrors what design-system maintainers do for real: a product invents something locally, then the system absorbs it. The contribution becomes case-study material, and it needs these steps: a proposal, a core-versus-extension decision, new purple and orange primitives, contrast pairs in both modes, a Figma update, and release notes.

## Visual direction

The look is panels on a quiet canvas, separated by borders, with color kept for meaning. It was set from two reference screenshots (a dark observability dashboard and a light component showcase) and a stated dislike of anything distracting or unserious.

| Decision | Choice | Alternatives and reasoning | Status |
| --- | --- | --- | --- |
| Main container | Panels. Every panel requires a heading, with an optional region landmark. | The required heading is part of the Panel component’s contract, so every region has a name. | Decided |
| Depth | Borders, not shadows. Shadows only on floating elements such as menus and dialogs. | Separation comes from the off-white canvas and borders. | Decided |
| Canvas | Light: eggshell canvas with white panels. Dark: near-black canvas with slightly lighter panels. | GitHub and Vercel dark modes were the reference for dark. | Decided |
| Radius | 2px on controls, 4px on panels. | Tight enough to be nearly imperceptible while softening corners. | Decided |
| Accent | Ink. Primary actions are near-black in light and near-white in dark. Blue is reserved for links and focus. | Cobalt and Indigo were also tested and all three passed contrast. Cobalt is the fallback if Ink feels too monochrome in use. | Provisional |
| Type voice | Sans for the app, mono for code. | Chosen directly by the author. Mono is reserved for code. | Decided |

**Focus.** The focus ring is 2px wide with a 2px offset, drawn in blue (blue 600 in light, blue 400 in dark).

**Contrast.** Fifty-eight required pairs per mode pass: text at 4.5:1 or better (WCAG 1.4.3) and graphics at 3:1 or better (1.4.11). The tightest light-mode margin is control borders on the canvas at 3.21:1. Early accent candidates all gave buttons, links and focus rings at 6.2:1 or better.

**Revisit condition.** Re-evaluate Ink against Cobalt after real components exist and have been used in a real app for a while.

## Typography

The system uses Inter for text and JetBrains Mono for code, on a 14px base. Both are open source under the SIL Open Font License, and both are self-hosted and pinned.

**Typeface choice (Decided).** The shortlist compared Geist, Inter, IBM Plex Sans with Plex Mono, and Atkinson Hyperlegible Next. Atkinson was rejected because its reputation would push the “accessibility-only” framing the project avoids. Plex Sans was the close second. Inter won on looks: it reads as fuller. JetBrains Mono is licensed under OFL 1.1, with its source code under Apache 2.0.

**Type scale (Decided).** Sizes are px size / line height, shown here in px and implemented in rem.

| Role | Size / line height | Weight | Family |
| --- | --- | --- | --- |
| title | 24 / 32 | 600 | sans |
| heading | 18 / 24 | 600 | sans |
| subheading | 14 / 20 | 600 | sans |
| body-lg | 16 / 24 | 400 | sans |
| body | 14 / 20 | 400 | sans |
| label | 14 / 20 | 500 | sans |
| small | 13 / 20 | 400 | sans |
| caption | 12 / 16 | 500 | sans |
| code | 13 / 20 | 400 | mono |

**Rules (Decided).**

- 12px is the minimum size. Weights are 400, 500 and 600 only.
- Labels use sentence case. No uppercase labels.
- Heading level and visual size are separate props, so document structure never dictates appearance.
- Sizes ship in rem, and no text container has a fixed height, so text can scale without clipping.
- Mono is one pixel smaller than sans, with ligatures off by default. Tables use tabular numbers.
- The font family is a token, so it can be swapped without touching components.

**Unverified.** Whether Figma supports Inter’s tabular numbers in the current Inter version is not confirmed. An early forum post suggested only Inter 3.0 worked. Check in the type panel by hand.

## Spacing, sizing and motion

Spacing runs on a 4px base with a single density, controls come in three heights, and motion uses four durations with two easing curves.

**Spacing (Decided).** Primitive tokens are named by multiple of the base, so space.4 is 16px. The set is 0, 1, 2, 3, 4, 6, 8, 12 and 16. One density ships in v0.1; a second density is deferred until a real need appears.

| Semantic role | Value |
| --- | --- |
| space.control.inset-inline / space.control.gap | 12px / 8px |
| space.panel.inset / space.panel.gap | 16px / 16px |
| space.stack.tight / default / loose | 8px / 16px / 24px |
| space.inline.tight / default | 8px / 12px |
| space.page.inset | 24px |

**Sizing (Decided).**

- Control heights are 28 (sm), 32 (md) and 40 (lg).
- The minimum target is 24px. The touch target is 44px.
- Icons are 16px and 20px.
- Border widths are 1px and 2px.

**Motion (Decided).**

| Role | Duration | Use |
| --- | --- | --- |
| feedback | 100ms | Immediate response to input |
| transition | 150ms | State changes |
| overlay | 200ms | Menus, popovers, dialogs |
| layout | 300ms | Larger layout changes |

Easing is cubic-bezier(0.2, 0, 0, 1) for entering and cubic-bezier(0.4, 0, 1, 1) for exiting. Under reduced motion, travel is removed and only a fade of 100ms or less remains. Any looping animation needs a static alternative.

## Token architecture

Tokens live in the repository as DTCG 2025.10 JSON and are the source of truth; Figma variables mirror them. The v0.1 files exist and pass every check.

**Structure (Decided).**

- Two tiers: primitive, then semantic. The component tier stays empty until a component needs it.
- Names are role-first, dot-separated and lowercase, in the shape category.role.variant.property.state.
- CSS names use the `--kx-` prefix and the same path, for example `--kx-color-action-primary-background-hover`. Figma names use the same path with slashes.

**Format (Decided).**

- DTCG 2025.10 is a Final Community Group Report, not a W3C Standard.
- Sizes are written in px and converted to rem for CSS, because Figma’s DTCG import accepts px only.
- Extension overlays cannot use rem as it stands, because it follows the host page’s root font size. They use pixels scaled by the browser’s font size setting ([shadow-root spike](spikes/2026-12-26-shadow-root-spike.md), Dec 26, 2026). Web apps keep rem.
- Colors use the spec’s object form with colorSpace, components, alpha and a hex field, so files stay readable.
- Ramps are generated in OKLCH and clipped to sRGB. The neutrals sand and slate have 13 steps; blue, red, amber and green have 11.

**Modes (Decided).** The format itself has no theming. The spec’s separate Resolver Module handles modes and was still evolving when this was first decided, so v0.1 began with plain per-mode override files (semantic.light and semantic.dark define identical paths). Once Terrazzo was picked, a resolver file was added that says which files make up each mode (#10). The per-mode files are unchanged, and the output matches a build made from them one mode at a time.

| File | Contents |
| --- | --- |
| primitive.color.tokens.json | 76 tokens: sand, slate, blue, red, amber and green ramps, white, black, four alpha blacks |
| primitive.scale.tokens.json | 45 tokens: space, size, radius, border width, duration, easing, font family, weight, size and line height |
| semantic.base.tokens.json | 66 mode-independent roles |
| semantic.light / semantic.dark.tokens.json | 52 color roles plus the floating shadow, in each mode |
| contrast-pairs.json | 58 required pairs per mode, plus 4 informational disabled pairs |

**Checks that must pass (Decided).**

1. Every alias resolves, with no cycles and no type mismatches.
2. Light and dark define identical paths.
3. No two paths flatten to the same CSS name.
4. Every pair in the contrast manifest meets its minimum in both modes. CI enforces this (#7).
5. Output is deterministic.

The last run had 0 structural errors and 0 contrast failures across 116 results. The tightest margins were 0.21 for light-mode control borders on the canvas and 0.81 for dark-mode secondary text on the selected state. The validator also caught all five deliberately injected faults.

**Provisional items.** Generated ramp values differ slightly from the early hand-picked ones; the light canvas is now #F4F0E8, not #F4F1EA. Slate carries a faint blue tint, and its chroma can be lowered. Primary-button hover and pressed states are untested in real components. The floating shadow uses literal off-scale sizes (blur 24 and 6, offset 8 and 2).

## Figma foundations

Figma is a visual workbench, and the repository stays the source of truth. The foundations file is built: 239 variables, nine text styles, one effect style and a specimen page.

**Workflow (Decided).** Hybrid. Tokens live in the repo and Figma variables mirror them. Key pieces are explored visually in Figma, and components are built in code in parallel, so neither waits for the other.

**What exists** in the file [Kontexture UI](https://www.figma.com/design/BtZAmzcyQdNEqza3kX3D55):

| Item | Detail |
| --- | --- |
| Primitive collection | 121 variables, one mode. Hidden from property pickers. |
| Semantic color collection | 52 variables, modes Light and Dark. Every value aliases a primitive. |
| Semantic base collection | 66 variables, one mode. Aliases primitives. |
| Text styles | 9, one per type role. Size, line height and family are bound to variables. |
| Effect style | shadow/floating, two layers with colors bound to the alpha primitives. |
| Foundations page | Specimen of semantic colors in light and dark side by side, primitive ramps, type, spacing, radius, border and elevation. All bound to variables. |

Every variable has explicit scopes (none left on all scopes) and web code syntax such as `var(--kx-color-surface-canvas)`. The audit found no non-alias semantic values and no aliases pointing outside the primitive collection.

**Constraints (Decided).**

- The Professional plan allows up to four modes per collection. Light and dark use two.
- The plugin API has no variable types for duration or easing. Durations are numbers in milliseconds and easing curves are strings such as `cubic-bezier(0.2, 0, 0, 1)`.
- Font weight sits in the text style, because the API does not bind weight there.

**Open.**

- Primitive code syntax carries the `primitive` segment (`--kx-primitive-color-sand-100`), following the path rule literally. Confirm or shorten.
- Sync is manual and one-way, repo to Figma. A repeatable import or export step is not chosen. Terrazzo advertises native Figma import, which is one option.
- No components exist in Figma yet.

## Stack decisions

The components are web components with Shadow DOM, written in Lit, with behavior built from plain TypeScript. The author chose the first three rows below. The rest were recommendations, confirmed on Dec 23, 2026.

| Area | Choice | Main alternatives | Status |
| --- | --- | --- | --- |
| Component technology | Web components | React-first with a headless library; framework-neutral core with adapters | Decided |
| Encapsulation | Shadow DOM per component, with a composition rule | Light DOM components inside the extension’s single shadow root | Decided |
| Authoring | Lit, after building the first component in vanilla | Vanilla only; Lit’s reactive-element layer without templates | Decided |
| Behavior | Plain TypeScript controllers, independent of any element | A headless behavior library | Decided |
| Token pipeline | Terrazzo, with custom checks on top | Style Dictionary; a custom build | Decided |
| Styling | Plain CSS through Lit’s css tag, reading --kx- tokens | Utility frameworks | Decided |
| Docs | Storybook as workbench; separate site for writing | A fully custom docs site | Decided |
| Monorepo | pnpm workspaces | Turborepo, Nx | Decided |
| Testing | Playwright, axe, Vitest, strict TypeScript | None considered seriously | Decided |

### Component technology

The browser extension decides this. Its popup and options pages have their own document, so any approach works there. Overlays injected into the page under test share the host page’s document, so page CSS reaches them and theirs reaches the page. A shadow root stops that in both directions, so an overlay needs one regardless of the framework. Manifest-listed stylesheets go into the page document, not the shadow root, so styles must be injected into the root itself.

**Confirmed on Dec 26, 2026 (#16).** A content script has no `window.customElements`, so overlays load the `@webcomponents/custom-elements` polyfill before Lit. The [shadow-root spike](spikes/2026-12-26-shadow-root-spike.md) found Lit components working that way. The fallback, had they not, was an extension iframe.

- **React-first** with Base UI (v1.0.0 released Dec 11, 2025, 35 components) or React Aria Components was the fastest route to real components. Radix is still maintained, with WorkOS listed as its maintainer. The cost is React lock-in, plus portal handling: headless popovers usually render into `document.body`, outside the shadow root, so they lose their styles. Each library has a way to set the portal container, but that was not verified.
- **Web components** give native style encapsulation, one build for the web app, the extension and any framework, and the strongest under-the-hood story. React 19 passes the Custom Elements Everywhere tests, and Declarative Shadow DOM is now widely supported, so the old objections have weakened. The costs are real: menus, comboboxes and focus management must be written by hand, and ARIA references cannot cross shadow boundaries.
- **Framework-neutral core with adapters** matches the “one identity, room for more” principle but risks months spent on adapters.

**Why web components were chosen.** Consuming apps are in React and use them through React 19’s custom element support. The author wants to see what happens under the hood, accepts the extra work as portfolio value, and gets more control over components used in his own apps.

### Shadow DOM and the composition rule

Each component uses Shadow DOM. Tokens still reach inside, because CSS custom properties inherit across shadow boundaries.

**Composition rule: compose at the component boundary, never across it.** A Field component owns its label, control and error message inside one shadow root, so every ARIA reference stays within a single root. Components that are labelled from outside, such as inputs and buttons, are form-associated custom elements. The [shadow-root spike](spikes/2026-12-26-shadow-root-spike.md) confirmed on Dec 26, 2026 that a native label targets one in an ordinary page, though the component must copy the label text to its inner input for it to have a name. In extension overlays there is no form association, so outside labels and native forms do not work there: overlays use components that own their labels, and pass values through properties and events. Light DOM stays as the fallback if a later case is found that the rule cannot cover.

**Label forwarding accepted (Dec 26, 2026, #16).** A native label focuses a form-associated element and the element submits its value, but the label names the outer element, not the input inside its shadow root, so that input has no accessible name. The component copies the text from `internals.labels` to the input’s `aria-label`, and this counts as a native label working.

- **Why.** The association itself is native and the gap is only the name, which the component can close in a few lines without giving up Shadow DOM or the composition rule. The alternative was reopening D18.
- **Cost.** Every control labelled from outside must do this. The spike copied the text when the input first rendered and when it took focus. Button also watches the labels (#20, now in the authoring pattern), so a change shows at once; only a label added some time later waits for focus. Field and Input (#26) needs to carry it.

### Lit or vanilla

- **Lit** is about 5 KB minified and compressed. It handles reactive properties, attribute reflection, batched updates and scoped styles, and its reactive controllers fit the controller plan. It is a dependency with its own model, decorators can cause configuration friction (static property declarations avoid them), and its server-rendering support still sits in experimental packages.
- **Vanilla** has no dependency and shows every lifecycle callback. The cost is rebuilding what Lit provides. Naive innerHTML re-renders destroy focus and selection, which is a real bug class in an accessibility library.
- **Exercise (Decided).** Build Button in vanilla first, then rebuild it in Lit. The comparison shows what Lit replaces and becomes a case-study section.

### Component authoring pattern

**Decided (Dec 29, 2026, #21).** The pattern is written down in the [authoring guide](../packages/components/AUTHORING.md), with a tested template.

- **Shared base class.** Form association, disabled, focus and naming from outside live in one class that controls extend. Waiting for a second component would have shown more surely what is shared, but Input would have needed about half of Button again in the meantime.
- **Attributes hold the state.** Setters write them at once, and Lit's `reflect` is not used. Reflection writes late: a cloned element lost its properties (#64), and a disabled button could not be re-enabled. Lit still handles rendering and styles. Typed text is the exception, below.
- **Typed text is the exception (Dec 30, 2026, #26).** Input and Field work as a native input does. The `value` attribute is only the starting value, typing and setting the property do not write it, and a form reset goes back to it. Writing typed text to an attribute let page CSS and scripts read it through a selector, and made the markup differ from a native control. With that gone, Input takes the `password` type, and keeps it out of the state the browser saves. The cost is that a clone starts from the attribute, where a native input's clone keeps the typed text.
- **Events.** Native events where they exist. Otherwise `kx-` events that bubble, are composed, carry a `detail` object and fire only for user action.
- **No submitter.** A custom element cannot be one, so `event.submitter` is null. Submitting through a hidden native button would send `name` and `value` but report the stand-in, so the limit is accepted until a form needs several submit buttons (#61).

**Stories (Decided, Dec 30, 2026).** Each component's stories sit beside it, and Storybook in `apps/docs` reads them (D23), so a component and its stories change in one folder. The other choice was to keep stories in `apps/docs`, which leaves the components package free of Storybook but makes stories easier to forget. `pnpm test` runs every story with axe in light and dark, and fails on a violation (#22).

### Token pipeline, styling, docs, monorepo

- **Pipeline.** Terrazzo’s parser claims full DTCG 2025.10 support including resolvers, plus Figma import. Style Dictionary v5 appears to support the 2025.10 spec, but its handling of modes was not checked. Custom code is kept for the checks only: contrast pairs, mode parity and alias validation. Compared on the real tokens on Dec 23, 2026 (#8): both produced the same CSS, and Terrazzo built both modes from a resolver file, which Style Dictionary could not. See the [comparison](spikes/2026-12-23-terrazzo-vs-style-dictionary.md).
- **Shadow roots need a different selector.** A `:root` rule does not match inside the extension’s shadow root. The pipeline emits `:root, :host`, with the mode applied through an attribute on the host. The attribute is `data-kx-theme="dark"`, prefixed so it stays apart from an app’s own `data-theme`. Without it the result is light; the operating system setting is not read (#9).
- **Styling.** Lit’s css tag uses constructable stylesheets. Utility frameworks do not fit well inside shadow roots.
- **Docs.** Storybook supports web components, though some features work best with React. Its accessibility addon is built on axe-core, which catches up to 57% of WCAG issues, and it integrates with Vitest. The blog, whitepaper and retrospective that Proto-UI inspired belong on a separate site, which can be the author’s portfolio. A public site for the product, its front door, lives in this repo as `apps/site` (Dec 23, 2026), so it can use the tokens and components from the workspace and one pull request can change a component and its page together. It does not hold the case study or blog. A separate repo would suit a site that consumes only published releases. Its framework is not chosen.
- **Monorepo.** Start with plain pnpm workspaces and add Turborepo only when builds get slow. Packages: tokens, components, docs workbench, public site and an extension spike fixture. Set up on Dec 23, 2026 with Node 24 LTS, pnpm 12, strict TypeScript 6.0 (typescript-eslint does not yet support 7), ESLint and Prettier. ESLint was picked over Biome for its Lit and web component rules, which will be added with the first components.

**Sources checked** (search results, not full pages): [InfoQ on Base UI 1](https://www.infoq.com/news/2026/02/baseui-v1-accessible), [Base UI v1.0.0 notes](https://app.unpkg.com/@base-ui/react@1.6.0/files/docs/react/overview/releases/v1-0-0.md), [Brad Frost on React 19 custom elements](https://bradfrost.com/blog/post/web-component-continued-progress/), [Extension.js on shadow DOM](https://extension.js.org/docs/implementation-guide/shadow-dom.md), [Lit docs](https://lit.dev/docs/), [Terrazzo parser changelog](https://app.unpkg.com/@terrazzo/parser@2.4.0/files/CHANGELOG.md), [Storybook accessibility tests](https://storybook.js.org/docs/writing-tests/accessibility-testing), [monorepo tool comparison](https://dev.to/arenasbob2024cell/monorepo-in-2026-turborepo-vs-nx-vs-pnpm-workspaces-44l2).

## Open questions and spike checklist

Eight questions are open, and one spike is expected to close most of the technical ones before any component work. The spike renders a Panel and a Menu inside a shadow root on a deliberately hostile host page, with the pieces below.

**Open questions.**

- Ink versus Cobalt for the accent, after real use in an app.
- Whether to shorten primitive code syntax by dropping the `primitive` segment.
- Whether to lower slate’s chroma so dark mode reads more neutral.
- How token changes propagate to Figma after v0.1.
- When a second density becomes necessary.
- When and how to absorb severity, status and AI tokens from consuming apps.
- Whether Inter’s tabular numbers work in Figma.
- The case-study draft still needs the revised typeface paragraph pasted in, the sentence about the AI-drafted first plan confirmed, and its repo-status line checked.

**Spike checklist.**

- [x] Styles injected into the shadow root hold, and neither page CSS nor component CSS leaks across.
- [x] Tokens resolve through a `:root, :host` selector, with dark mode set by an attribute on the host.
- [x] Sizes in rem hold up on a host page that changes its root font size. **They do not;** overlays use scaled pixels.
- [x] Menu and popover surfaces keep their styles when they open.
- [x] Focus ring, focus order and focus return behave correctly across the boundary.
- [x] axe reports through open shadow roots.
- [x] A native label can target a form-associated custom element. **In an ordinary page only;** not under the overlay polyfill.
- [x] A Field keeps its ARIA references valid inside one root.
- [ ] React 19 can pass properties, receive events and participate in forms with the custom elements.

**First work items.** The spike comes first. The vanilla-then-Lit Button exercise comes second, because it settles the authoring pattern for every later component.

## Decision index

The index lists 26 decisions, 25 Decided and 1 Provisional, each with the section that holds its reasoning. It is the list to turn into board cards.

| ID | Decision | Status | Section |
| --- | --- | --- | --- |
| D1 | Independent open source system and personal prototype library | Decided | Positioning and scope |
| D2 | Not branded as an accessibility design system | Decided | Positioning and scope |
| D3 | Target consumers are React web apps and browser extensions | Decided | Positioning and scope |
| D4 | Light and dark designed together | Decided | Positioning and scope |
| D5 | Panels with required headings, borders over shadows | Decided | Visual direction |
| D6 | Radius 2px on controls, 4px on panels | Decided | Visual direction |
| D7 | Ink accent, with Cobalt as fallback | Provisional | Visual direction |
| D8 | Severity, status and AI tokens left out of v0.1 | Decided | Semantic inventory |
| D9 | Inter and JetBrains Mono | Decided | Typography |
| D10 | 14px base, nine type roles, sentence case | Decided | Typography |
| D11 | 4px spacing base, one density | Decided | Spacing, sizing and motion |
| D12 | Four durations, two easing curves, reduced-motion rules | Decided | Spacing, sizing and motion |
| D13 | Two token tiers, role-first names, --kx- prefix | Decided | Token architecture |
| D14 | DTCG 2025.10 source, px converted to rem | Decided | Token architecture |
| D15 | Per-mode token files, combined by a resolver file | Decided | Token architecture |
| D16 | Hybrid Figma workflow, repo as source of truth | Decided | Figma foundations |
| D17 | Web components as the component technology | Decided | Stack decisions |
| D18 | Shadow DOM with the composition rule | Decided | Stack decisions |
| D19 | Lit, with Button built in vanilla first, and one authoring pattern | Decided | Stack decisions |
| D20 | Behavior as plain TypeScript controllers | Decided | Stack decisions |
| D21 | Terrazzo for the token pipeline | Decided | Stack decisions |
| D22 | Plain CSS through Lit, no utility framework | Decided | Stack decisions |
| D23 | Storybook workbench, separate site for writing | Decided | Stack decisions |
| D24 | pnpm workspaces | Decided | Stack decisions |
| D25 | Playwright, axe, Vitest, strict TypeScript | Decided | Stack decisions |
| D26 | MIT license | Decided | Positioning and scope |
