# Seam taxonomy

Dec 25, 2026. Draft 1. Not yet tested against real output.

## What this is

A seam is a place where two or more components meet and have to agree on something that neither
one owns. A label and the control it names. A menu that opens a dialog. A filter that changes a
result count somewhere else on the page.

The working claim is that accessibility does not compose. Every primitive can pass its own checks
while the thing built from them fails, because the failure is in a seam and no primitive's test
looks there. This file names the seams so they can be counted.

It has three jobs:

1. It is the scoring rubric for the composition experiments, starting with the
   [Shoelace pilot](../../experiments/composition-pilot/README.md).
2. It is the list of things a composition contract or recipe would have to cover.
3. It says, for each failure, whether a machine or a person can detect it.

## Where it comes from

The classes below were written from WCAG 2.2, the WAI-ARIA Authoring Practices Guide and the
project's own Shadow DOM constraints in the [decision record](../decision-record.md). They were not
derived from observed failures. That is deliberate: the rubric has to exist before any output is
scored, so the scoring is not shaped by the results. The cost is that the classes are a guess at
where failures fall. The pilot records anything that fits no class as `S0`, and a large `S0` count
means this file is wrong.

WCAG success criteria are listed as the nearest match. A seam failure is not always a WCAG failure,
and one WCAG criterion often covers several seams.

## How to read the entries

Each failure has an ID such as `S2.3`. The "Checked by" column says who can detect it:

| Code | Meaning |
| --- | --- |
| axe | A static rule engine can see it in the rendered DOM. |
| script | A scripted keyboard walk can see it by pressing keys and reading focus and the accessibility tree. |
| person | Needs a person with a screen reader or other assistive technology. |

Most entries are "script" at best. axe looks at one state of the page and does not press keys, so
it can see almost nothing in S2, S3 and S4.

## Primitive level (P)

Not a seam. This class holds behavior that belongs to one component: arrow keys inside a menu, a
checkbox that toggles on Space, a button with a role. It is scored separately so that seam failures
can be told apart from a broken or misused primitive. With a component library, P failures mean the
library is wrong or the code went around it.

## S1. Names and relationships across parts

One part names or describes another. The reference has to be made by whoever puts the parts
together, because neither part knows the other exists.

| ID | Failure | WCAG | Checked by |
| --- | --- | --- | --- |
| S1.1 | A control has no accessible name because its label is a separate element that was never tied to it. | 1.3.1, 4.1.2, 3.3.2 | axe |
| S1.2 | A repeated control has the same name in every instance, such as twenty buttons all called "Actions", so the name does not say which row it acts on. | 2.4.6, 4.1.2 | script |
| S1.3 | A group of controls has no group name, so "Email" and "Phone" are read without the question they answer. | 1.3.1, 3.3.2 | script |
| S1.4 | An error or hint is shown next to a field but is not its description, so it is not read when the field takes focus. | 1.3.1, 3.3.1 | script |
| S1.5 | A dialog, panel or region has a visible title that is not its accessible name. | 4.1.2, 2.4.6 | axe, script |
| S1.6 | A dialog acts on one item but neither its name nor its description says which. | 3.3.4, 2.4.6 | script |
| S1.7 | The visible label and the accessible name differ, so voice control cannot target the control. | 2.5.3 | script |

**Shadow DOM.** `for`, `aria-labelledby`, `aria-describedby` and `aria-controls` take IDs, and an ID
does not resolve across a shadow boundary. A label outside a custom element cannot point at the
input inside it. The reference is written, looks right and does nothing. This is the reason for the
"compose at the boundary, never across it" rule (D18), and S1.1 and S1.4 are where that rule is
tested.

## S2. Focus handoff

Focus has to be passed from one part to the next as parts open, close, appear and disappear. Each
part can manage focus inside itself. None of them knows where focus should go when it leaves.

| ID | Failure | WCAG | Checked by |
| --- | --- | --- | --- |
| S2.1 | An overlay opens and focus stays behind it. | 2.4.3 | script |
| S2.2 | An overlay closes and focus does not go back to the control that opened it. | 2.4.3 | script |
| S2.3 | The control that opened the overlay is gone when it closes, such as a deleted row, and focus falls to the document body. | 2.4.3 | script |
| S2.4 | Overlays are chained, such as a menu item that opens a dialog, and focus returns to something that is no longer visible. | 2.4.3 | script |
| S2.5 | New content appears that the person has to deal with, such as an error summary, and focus neither moves to it nor is it announced. | 2.4.3, 3.3.1, 4.1.3 | script |
| S2.6 | A link or button that should move focus to another part, such as an error link to its field, scrolls without moving focus, or focuses a wrapper. | 2.4.3, 2.1.1 | script |
| S2.7 | An item is removed from a set, such as a filter chip, and focus is lost instead of moving to a neighbour. | 2.4.3 | script |
| S2.8 | Focus lands somewhere defensible but the place makes no sense to the person. | 2.4.3 | person |

**Shadow DOM.** `document.activeElement` stops at the shadow host. Code that saves and restores
focus with it will save the host, and restoring focus to a host that does not delegate focus does
nothing. Checks have to follow `shadowRoot.activeElement` down.

## S3. Keyboard models that collide

Each widget claims some keys. Put one inside another and two parts want the same key, or the tab
order is something neither part would have chosen.

| ID | Failure | WCAG | Checked by |
| --- | --- | --- | --- |
| S3.1 | Escape closes more than one layer, such as the menu and the dialog under it. | 2.1.1, 3.2.1 | script |
| S3.2 | Escape closes nothing because an inner part swallows it. | 2.1.1, 2.1.2 | script |
| S3.3 | Enter in a text field triggers the wrong thing, such as submitting the page or closing a dialog. | 3.2.2 | script |
| S3.4 | Arrow keys are claimed by both an outer and an inner widget, such as a menu inside a grid. | 2.1.1 | script |
| S3.5 | A modal overlay lets Tab leave it, or a non-modal one traps Tab. | 2.1.2, 2.4.3 | script |
| S3.6 | Every item in a long set is its own tab stop, so reaching the next part takes dozens of presses. | 2.4.1, 2.4.3 | script, person |
| S3.7 | Updating one part while the person types in another moves or drops focus. | 3.2.2, 2.4.3 | script |
| S3.8 | A part can be used with the pointer but has no keyboard path at all. | 2.1.1 | script |

## S4. State and status across parts

Something changes in one part because of an action in another. A sighted person sees both. Anyone
else has to be told.

| ID | Failure | WCAG | Checked by |
| --- | --- | --- | --- |
| S4.1 | A result of an action appears elsewhere on the page and is not announced, such as a result count or "Project deleted". | 4.1.3 | script |
| S4.2 | The live region exists but is added to the page at the same moment as its text, so nothing is announced. | 4.1.3 | script, person |
| S4.3 | A field is shown as invalid but its invalid state is not exposed. | 3.3.1, 4.1.2 | script |
| S4.4 | A control's state (expanded, pressed, selected, busy) is shown visually and not exposed, or is exposed on the wrong element. | 4.1.2 | script |
| S4.5 | An empty or loading state replaces content without being announced. | 4.1.3 | script |
| S4.6 | Too much is announced, or it interrupts, so the status is noise. | 4.1.3 | person |
| S4.7 | What is announced is true but not useful, such as "Updated" with no count. | 4.1.3, 3.3.1 | person |

**Shadow DOM.** A live region inside a shadow root works. A live region that a component creates on
first use, at the moment it has something to say, often does not (S4.2).

## S5. Structure and containment

The page has a shape made of headings, landmarks, lists and tables. Components sit inside that
shape, and wrapping them can break it.

| ID | Failure | WCAG | Checked by |
| --- | --- | --- | --- |
| S5.1 | Heading levels skip or restart because each part picked its own level. | 1.3.1, 2.4.6 | axe, script |
| S5.2 | A part that reads as a section has no heading or landmark name. | 1.3.1, 2.4.1 | script |
| S5.3 | Table or list semantics break because a wrapper element sits between the parent and its rows or items. | 1.3.1 | axe, script |
| S5.4 | An interactive element is nested in another, such as a button inside a link or a menu item. | 4.1.2 | axe |
| S5.5 | A modal is open and the content behind it is still in the accessibility tree. | 2.4.3, 4.1.2 | script |
| S5.6 | Reading order differs from visual order in a way that changes meaning. | 1.3.2 | person |
| S5.7 | The count a list or table reports does not match what is shown, because hidden items are still exposed. | 1.3.1 | script |

**Shadow DOM.** A custom element between `<table>` and `<tr>`, or between `<ul>` and `<li>`, breaks
the parent and child relationship that gives those elements their roles. This is S5.3 and it is
specific to custom elements.

## S6. Layout under composition

Each part fits on its own. Together they crowd, clip and cover each other.

| ID | Failure | WCAG | Checked by |
| --- | --- | --- | --- |
| S6.1 | Targets that are large enough alone fall under 24px or overlap when packed in a row or cell. | 2.5.8 | script |
| S6.2 | A sticky header, footer or overlay covers the focused element. | 2.4.11 | script |
| S6.3 | The composite needs two-way scrolling at 320px wide, or clips content. | 1.4.10 | script |
| S6.4 | Text at 200% is cut off because a container has a fixed height. | 1.4.4 | script, person |
| S6.5 | A popover opened from inside a scrolling or clipped container is cut off. | 1.4.10, 1.4.13 | script, person |

The pilot does not score S6. It is listed so it is not forgotten.

## S0. Unclassified

Any failure that is real and fits nowhere above. Record what happened in words. Reviewed after each
experiment to decide whether a class is missing.

## What a seam is not

- A missing `alt`, a low contrast ratio or an empty button. Those belong to one element. They are
  counted, under axe, and kept apart from seams.
- A broken primitive. That is P.
- A product decision someone disagrees with. Focus going to the next row after a delete and focus
  going to the table heading are both passes for S2.3. Focus on the body is the failure.

## Known gaps in this draft

- It was written by reasoning from standards, not by coding observed failures. Nobody has checked
  that two raters would put the same failure in the same class.
- "Checked by script" means a script can in principle see it. Whether the pilot's scripts do is
  measured by the seeded faults in the pilot, not assumed.
- No class covers time limits, drag and drop, or motion. No v0.1 composite needs them yet.
- No disabled people were asked what fails for them. This is a list of expected behaviors, not of
  what matters most in use.
