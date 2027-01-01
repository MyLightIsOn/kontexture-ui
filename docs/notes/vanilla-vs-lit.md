# One button, built twice: vanilla and Lit

A draft for the case study (#31). The working notes it comes from are
[the vanilla build](button-vanilla.md) and [the Lit rebuild](button-lit.md).

## Why build it twice

The components had to be web components, because some of them run inside a browser extension, on
top of other people's pages. We planned to write them with [Lit](https://lit.dev). Before relying on
it, we wanted to know what it would be doing for us.

So we built Button with no framework, wrote its tests, then built it again in Lit and ran the same
tests against both.

## The numbers

Both builds at the point the comparison was made (commit `74bd776`):

|                                  | Vanilla | Lit    |
| -------------------------------- | ------- | ------ |
| `button.ts`, lines of code       | 126     | 135    |
| `styles.ts`, lines of code       | 77      | 80     |
| Bundle, minified and gzipped     | 1.8 kB  | 7.5 kB |

Lines leave out blanks and comments. Bundles include styles and leave out the design tokens.

The Lit version was longer and about four times the size. If Button were the only component, vanilla
would win.

## What was easy in vanilla

A real `<button>` inside the component did a lot of the work: Enter and Space, focus order, the
disabled state and naming from the text inside. Nothing had to be learned apart from the platform,
and every change to the screen was a line of code we could point at.

## What was hard in vanilla

Everything around that inner button was manual. Each property needed a getter and a setter. Values
set before the element was registered had to be caught and set again. `disabled`, `title` and the
accessible name had to be copied inward whenever they changed. Forgetting one copy is an easy bug to
write and a quiet one to have.

## What was easy in Lit

One `render()` replaced the copying. Lit also handled the shadow root, shared one stylesheet between
instances and picked up properties set early.

## What was hard in Lit

Lit has its own timing, and that is where the trouble came from.

- Lit draws after your code finishes, not as you change things. Code that added a button and focused
  it on the next line found nothing inside to focus, and the call was silently lost. The button also
  measured 0 by 0 until it was drawn.
- Lit can copy a property to an attribute for you, but only during its next redraw. With
  `disabled`, the browser reacted to that copy in the middle of the redraw, too late to be drawn.
  `button.disabled = false` left the button disabled.

The first version of the tests passed with both faults in place. Review found them. We fixed the
timing by drawing as soon as the element is added, and later stopped using the attribute copying
altogether, after it also broke cloned elements.

## What neither one did

Most of Button is work that has nothing to do with drawing it: taking part in a form, getting a name
from a `<label>` outside, letting a listener cancel a submit and respecting a disabled fieldset. Lit
does none of that, and it was the hard part of both builds.

## Why we are using Lit anyway

Button has one element to draw, which is the worst case for a templating library. The expectation
was that components with changing content would gain more, and that Lit's size would be paid once.

The second half can now be measured. Lit on its own is 5.9 kB gzipped. Today's build:

| Bundle, minified and gzipped | Size   |
| ---------------------------- | ------ |
| Button                       | 7.6 kB |
| Button, Input and Field      | 9.7 kB |

Two more components added about 2 kB. There is no vanilla Input or Field, so this shows what Lit costs
as the library grows, not what vanilla would have cost.

Button's own file has since shrunk from 135 lines to 56. Lit is not the reason. The form, focus and
naming code moved into a base class that Input and Field also use, and vanilla could have done the
same.

## What we would tell someone choosing

- For one or two small elements, skip the framework. The difference in code is small and the
  difference in size is not.
- For a library, Lit earns its place in the parts that redraw. Learn when it draws before you trust
  it.
- Either way, the hard work is forms, focus and names. Budget for that, and test what a person
  using the component would do.

## Limits of this comparison

It is one component, built once each way, in Chromium. The Lit build came second, so it started with
the answers to every problem the vanilla build had already solved.
